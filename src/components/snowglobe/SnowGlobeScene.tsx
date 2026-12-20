import { useEffect, useMemo, useRef, type ComponentRef, type ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { GLOBE_BASE_COLORS } from '../../data/frames';
import { useBoothStore } from '../../store/useBoothStore';
import {
  STRIP_HEIGHT,
  STRIP_WIDTH,
  renderPhotoStripToCanvas,
} from '../../utils/canvasRender';
import {
  CandleFigurine,
  ChristmasTree,
  GiftPileFigurine,
  LanternFigurine,
  PenguinFigurine,
  ReindeerFigurine,
  SnowmanFigurine,
  WinterHouse,
} from './figurines/Figurines';

const DOME_RADIUS = 2.68;
const DOME_CENTER_Y = 1.55;

/**
 * Generates a curved gold engraving texture wrapped around the snow globe pedestal.
 */
function createEngravingTexture(caption: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Subtle festive gold gradient text centered on the front face (UV x = 0.5)
    const grad = ctx.createLinearGradient(0, 50, 0, 200);
    grad.addColorStop(0, '#fef08a');
    grad.addColorStop(0.5, '#facc15');
    grad.addColorStop(1, '#ca8a04');

    ctx.fillStyle = grad;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 5;
    ctx.font = '400 80px "Berkshire Swash", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = caption.trim() || 'Happy Holidays 2026';
    ctx.fillText(label, canvas.width * 0.5, canvas.height * 0.54, canvas.width * 0.31);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Creates a crisp circular snowflake sprite texture for 3D snow particles.
 */
function createSnowflakeSprite(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(240,249,255,0.9)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    // Subtle 6-branch snowflake star inside
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(32, 32);
      ctx.lineTo(32 + Math.cos(a) * 20, 32 + Math.sin(a) * 20);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

const MAX_SNOW_COUNT = 360;

function FallingSnow({
  intensity,
  shakeImpulseRef,
}: {
  intensity: number;
  shakeImpulseRef: React.MutableRefObject<number>;
}) {
  const activeCount = Math.min(
    MAX_SNOW_COUNT,
    Math.max(40, Math.round(180 * Math.max(0.35, Math.min(2, intensity)))),
  );
  const pointsRef = useRef<THREE.Points | null>(null);
  const sprite = useMemo(() => createSnowflakeSprite(), []);

  useEffect(() => () => sprite.dispose(), [sprite]);

  // Pre-allocate a fixed-size GPU buffer once; never resize Float32Array at runtime (prevents WebGL freeze!)
  const { positions, speeds, phases } = useMemo(() => {
    const pos = new Float32Array(MAX_SNOW_COUNT * 3);
    const spd = new Float32Array(MAX_SNOW_COUNT);
    const ph = new Float32Array(MAX_SNOW_COUNT);

    for (let i = 0; i < MAX_SNOW_COUNT; i++) {
      let x = 0;
      let y = 0;
      let z = 0;
      for (let tries = 0; tries < 10; tries++) {
        x = (Math.random() * 2 - 1) * (DOME_RADIUS - 0.25);
        y = Math.random() * (DOME_RADIUS * 1.35) + 0.12;
        z = (Math.random() * 2 - 1) * (DOME_RADIUS - 0.25);
        const dist = Math.hypot(x, y - DOME_CENTER_Y, z);
        if (dist < DOME_RADIUS - 0.22) break;
      }
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      spd[i] = 0.22 + Math.random() * 0.42;
      ph[i] = Math.random() * Math.PI * 2;
    }
    return { positions: pos, speeds: spd, phases: ph };
  }, []);

  // Safely update visible particle count via WebGL drawRange without reallocating GPU buffers
  useEffect(() => {
    const geom = pointsRef.current?.geometry;
    if (geom) {
      geom.setDrawRange(0, activeCount);
    }
  }, [activeCount]);

  useFrame(({ clock }, delta) => {
    const pts = pointsRef.current;
    if (!pts) return;
    const attr = pts.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const t = clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);
    const swirl = shakeImpulseRef.current;

    for (let i = 0; i < activeCount; i++) {
      const idx = i * 3;
      let x = arr[idx];
      let y = arr[idx + 1];
      let z = arr[idx + 2];

      const fallSpeed = speeds[i] * (1 + swirl * 1.4);
      y -= fallSpeed * dt;
      x += (Math.sin(t * 1.2 + phases[i]) * 0.16 + -z * swirl * 2.4) * dt;
      z += (Math.cos(t * 1.0 + phases[i]) * 0.16 + x * swirl * 2.4) * dt;

      if (swirl > 0.2) {
        y += swirl * 0.9 * dt * Math.sin(phases[i] + t * 5);
      }

      const dist = Math.hypot(x, y - DOME_CENTER_Y, z);
      if (y < 0.08 || dist > DOME_RADIUS - 0.16) {
        const angle = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * (DOME_RADIUS * 0.72);
        x = Math.cos(angle) * r;
        z = Math.sin(angle) * r;
        y =
          DOME_CENTER_Y +
          Math.sqrt(Math.max(0.1, (DOME_RADIUS - 0.25) ** 2 - r * r)) *
            (0.4 + Math.random() * 0.55);
      }

      arr[idx] = x;
      arr[idx + 1] = y;
      arr[idx + 2] = z;
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} name="SnowParticles">
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={MAX_SNOW_COUNT}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        map={sprite}
        size={0.14}
        transparent
        opacity={0.92}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/**
 * Smooth elastic pop-in / shrink-out wrapper so toggling any 3D figurine
 * feels tactile and joyful on the snow stage.
 */
function AnimatedFigurineSlot({
  active,
  children,
}: {
  active: boolean;
  children: ReactNode;
}) {
  const grpRef = useRef<THREE.Group | null>(null);
  const progressRef = useRef(active ? 1 : 0);

  useFrame((_, delta) => {
    const grp = grpRef.current;
    if (!grp) return;

    const target = active ? 1 : 0;
    const speed = active ? 7.5 : 10;
    const next = THREE.MathUtils.lerp(progressRef.current, target, Math.min(1, delta * speed));
    progressRef.current = Math.abs(next - target) < 0.002 ? target : next;

    const p = progressRef.current;
    // Slight overshoot bounce when popping in
    const scale = active && p < 1 ? p + Math.sin(p * Math.PI) * 0.14 : p;
    grp.visible = p > 0.01;
    grp.scale.setScalar(Math.max(0.001, scale));
    grp.position.y = (1 - p) * 0.28;
  });

  return <group ref={grpRef}>{children}</group>;
}

interface SnowGlobeSceneProps {
  exportGroupRef?: React.MutableRefObject<THREE.Group | null>;
  snapToFrontRef?: React.MutableRefObject<(() => void) | null>;
  forceSpinSpeed?: number;
  pauseAutoRotate?: boolean;
}

export function SnowGlobeScene({
  exportGroupRef,
  snapToFrontRef,
  forceSpinSpeed = 0,
  pauseAutoRotate = false,
}: SnowGlobeSceneProps) {
  const { camera, gl, scene } = useThree();
  const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null);
  const photos = useBoothStore((s) => s.photos);
  const frameId = useBoothStore((s) => s.frameId);
  const caption = useBoothStore((s) => s.caption);
  const globeCaption = useBoothStore((s) => s.globeCaption);
  const strokes = useBoothStore((s) => s.strokes);
  const stickers = useBoothStore((s) => s.stickers);
  const globe = useBoothStore((s) => s.globe);

  const rootGroupRef = useRef<THREE.Group | null>(null);
  const shakeImpulseRef = useRef(0);
  const lastShakeCountRef = useRef(globe.shakeCount);

  const baseColor =
    GLOBE_BASE_COLORS.find((c) => c.id === globe.baseColorId) ?? GLOBE_BASE_COLORS[0];

  // Trigger gentle snow swirl burst whenever globe.shakeCount increments
  useEffect(() => {
    if (globe.shakeCount !== lastShakeCountRef.current) {
      lastShakeCountRef.current = globe.shakeCount;
      shakeImpulseRef.current = 0.95;
    }
  }, [globe.shakeCount]);

  // Build dynamic decorated photo strip texture
  const stripCanvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = STRIP_WIDTH;
    c.height = STRIP_HEIGHT;
    return c;
  }, []);

  const stripTexture = useMemo(() => {
    const tex = new THREE.CanvasTexture(stripCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }, [stripCanvas]);

  useEffect(() => {
    let cancelled = false;
    renderPhotoStripToCanvas(stripCanvas, {
      photos,
      frameId,
      caption,
      strokes,
      stickers,
      showWatermark: globe.showWatermark,
    }).then(() => {
      if (!cancelled) {
        stripTexture.needsUpdate = true;
      }
    });
    return () => {
      cancelled = true;
    };
  }, [stripCanvas, stripTexture, photos, frameId, caption, strokes, stickers, globe.showWatermark]);

  useEffect(() => () => stripTexture.dispose(), [stripTexture]);

  // Curved gold engraving texture on the pedestal (independent from strip caption)
  const engravingTexture = useMemo(() => createEngravingTexture(globeCaption), [globeCaption]);
  useEffect(() => () => engravingTexture.dispose(), [engravingTexture]);

  // Sync exported group ref and front-view snap helper
  useEffect(() => {
    if (exportGroupRef) {
      exportGroupRef.current = rootGroupRef.current;
    }
  }, [exportGroupRef]);

  useEffect(() => {
    if (!snapToFrontRef) return;
    snapToFrontRef.current = () => {
      camera.position.set(0, 2.35, 10.1);
      camera.lookAt(0, 0.58, 0);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, 0.58, 0);
        controlsRef.current.update();
      }
      if (rootGroupRef.current) {
        rootGroupRef.current.rotation.set(0, 0, 0);
        rootGroupRef.current.position.set(0, -0.52, 0);
      }
      gl.render(scene, camera);
    };
    return () => {
      snapToFrontRef.current = null;
    };
  }, [snapToFrontRef, camera, gl, scene]);

  // Animate gentle glass-globe sway + smooth recording spin
  useFrame(({ clock }, delta) => {
    const grp = rootGroupRef.current;
    if (!grp) return;

    if (shakeImpulseRef.current > 0.01) {
      const t = clock.getElapsedTime();
      const s = shakeImpulseRef.current;
      grp.rotation.z = Math.sin(t * 13) * 0.032 * Math.min(1, s);
      grp.position.x = Math.cos(t * 11) * 0.025 * Math.min(1, s);
      shakeImpulseRef.current = Math.max(0, s - delta * 0.55);
    } else {
      grp.rotation.z = THREE.MathUtils.lerp(grp.rotation.z, 0, 0.12);
      grp.position.x = THREE.MathUtils.lerp(grp.position.x, 0, 0.12);
    }

    if (forceSpinSpeed > 0) {
      grp.rotation.y += forceSpinSpeed * delta;
    }
  });

  // 6 materials for the photo strip standee box (front & back show the decorated strip)
  const stripMaterials = useMemo(() => {
    const edgeMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.45 });
    const faceMat = new THREE.MeshStandardMaterial({
      map: stripTexture,
      roughness: 0.32,
      metalness: 0.04,
    });
    return [edgeMat, edgeMat, edgeMat, edgeMat, faceMat, faceMat];
  }, [stripTexture]);

  useEffect(
    () => () => {
      stripMaterials.forEach((m) => m.dispose());
    },
    [stripMaterials],
  );

  return (
    <>
      {/* Studio Holiday Lighting */}
      <ambientLight intensity={0.85} />
      <directionalLight
        position={[4.5, 7.5, 5.5]}
        intensity={1.55}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-5, 3, -4]} intensity={0.55} color="#bae6fd" />
      <pointLight position={[1.2, 1.0, 1.5]} intensity={0.65} color="#fde68a" distance={5} />

      <group ref={rootGroupRef} position={[0, -0.52, 0]} name="MerrySnowGlobe">
        {/* SCULPTED PEDESTAL BASE (proportionally narrower than the glass dome) */}
        <group name="GlobeBase">
          <mesh position={[0, -0.44, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[2.28, 2.58, 0.8, 64]} />
            <meshStandardMaterial color={baseColor.hex} roughness={0.34} metalness={0.22} />
          </mesh>

          {/* Curved Gold Engraving Band rotated 180deg (Math.PI) so u=0.5 faces dead-center front (+Z) */}
          <mesh position={[0, -0.44, 0]} rotation={[0, Math.PI, 0]} name="BaseEngraving">
            <cylinderGeometry args={[2.31, 2.605, 0.72, 64, 1, true]} />
            <meshStandardMaterial
              map={engravingTexture}
              transparent
              alphaTest={0.05}
              roughness={0.28}
              metalness={0.6}
            />
          </mesh>

          {/* Top & Bottom Gold Trim Rings */}
          <mesh position={[0, -0.04, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[2.27, 0.065, 16, 72]} />
            <meshStandardMaterial color={baseColor.rim} metalness={0.82} roughness={0.22} />
          </mesh>
          <mesh position={[0, -0.84, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[2.58, 0.065, 16, 72]} />
            <meshStandardMaterial color={baseColor.rim} metalness={0.82} roughness={0.22} />
          </mesh>

          {/* Snowy Inner Stage Floor */}
          <mesh position={[0, -0.02, 0]} receiveShadow>
            <cylinderGeometry args={[2.18, 2.22, 0.1, 64]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.7} />
          </mesh>
        </group>

        {/* CENTERPIECE: 3D PHOTO STRIP STANDEE */}
        <group position={[0, 0.02, -0.14]} name="PhotoStripStandee">
          {/* Small stand slot holder (also great for 3D printing!) */}
          <mesh position={[0, 0.07, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.18, 0.14, 0.24]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.55} />
          </mesh>
          {/* The decorated 4-photo strip */}
          <mesh position={[0, 1.66, 0]} material={stripMaterials} castShadow receiveShadow>
            <boxGeometry args={[1.06, 3.18, 0.055]} />
          </mesh>
        </group>

        {/* HOLIDAY 3D FIGURINES with smooth elastic pop-in animation */}
        <AnimatedFigurineSlot active={globe.figurines.trees}>
          <ChristmasTree position={[-1.28, 0.02, 0.18]} scale={0.76} />
          <ChristmasTree position={[-0.68, 0.02, 0.94]} scale={0.95} />
          <ChristmasTree position={[0.42, 0.02, -0.84]} scale={0.7} />
        </AnimatedFigurineSlot>
        <AnimatedFigurineSlot active={globe.figurines.reindeer}>
          <ReindeerFigurine position={[0.24, 0.02, 0.62]} rotation={[0, -0.35, 0]} />
        </AnimatedFigurineSlot>
        <AnimatedFigurineSlot active={globe.figurines.house}>
          <WinterHouse position={[1.0, 0.02, -0.04]} rotation={[0, -0.45, 0]} />
        </AnimatedFigurineSlot>
        <AnimatedFigurineSlot active={globe.figurines.penguin}>
          <PenguinFigurine position={[0.96, 0.02, 0.84]} rotation={[0, -0.32, 0]} />
        </AnimatedFigurineSlot>
        <AnimatedFigurineSlot active={globe.figurines.snowman}>
          <SnowmanFigurine position={[1.42, 0.02, 0.48]} rotation={[0, -0.5, 0]} />
        </AnimatedFigurineSlot>
        <AnimatedFigurineSlot active={globe.figurines.candle}>
          <CandleFigurine position={[0.6, 0.02, 1.24]} />
        </AnimatedFigurineSlot>
        <AnimatedFigurineSlot active={globe.figurines.gifts}>
          <GiftPileFigurine position={[-0.08, 0.02, -1.16]} rotation={[0, 0.12, 0]} />
        </AnimatedFigurineSlot>
        <AnimatedFigurineSlot active={globe.figurines.lantern}>
          <LanternFigurine position={[-0.96, 0.02, -0.94]} />
        </AnimatedFigurineSlot>

        {/* FALLING 3D SNOWFLAKES */}
        <FallingSnow intensity={globe.snowIntensity} shakeImpulseRef={shakeImpulseRef} />

        {/* TRANSLUCENT GLASS DOME (Excluded from STL print mesh automatically via name) */}
        <mesh position={[0, DOME_CENTER_Y, 0]} name="GlassDome">
          <sphereGeometry args={[DOME_RADIUS, 48, 36]} />
          <meshPhysicalMaterial
            color="#e0f2fe"
            transparent
            opacity={0.18}
            roughness={0.08}
            metalness={0.05}
            reflectivity={0.9}
            clearcoat={1}
            clearcoatRoughness={0.06}
            depthWrite={false}
          />
        </mesh>
      </group>

      <ContactShadows
        position={[0, -1.42, 0]}
        opacity={0.42}
        scale={10}
        blur={2.2}
        far={3.5}
      />

      <OrbitControls
        ref={controlsRef}
        target={[0, 0.58, 0]}
        enablePan={false}
        minDistance={6.0}
        maxDistance={14.5}
        minPolarAngle={Math.PI * 0.14}
        maxPolarAngle={Math.PI * 0.54}
        autoRotate={globe.autoRotate && forceSpinSpeed === 0 && !pauseAutoRotate}
        autoRotateSpeed={1.15}
      />
    </>
  );
}
