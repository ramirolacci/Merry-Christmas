import { useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { GLOBE_BASE_COLORS } from '../../data/frames';
import { useBoothStore, type DraggableFigurineId } from '../../store/useBoothStore';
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
    <points ref={pointsRef} name="SnowParticles" raycast={() => null}>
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

function clampFigurinePos(x: number, z: number): [number, number] {
  let cx = x;
  let cz = z;

  // Keep outside the center photo strip standee footprint
  const halfW = 0.72;
  const minZ = -0.34;
  const maxZ = 0.14;
  if (Math.abs(cx) < halfW && cz > minZ && cz < maxZ) {
    const pushX = cx >= 0 ? halfW - cx : -halfW - cx;
    const pushZ = cz - minZ < maxZ - cz ? minZ - cz : maxZ - cz;
    if (Math.abs(pushX) < Math.abs(pushZ)) {
      cx += pushX;
    } else {
      cz += pushZ;
    }
  }

  // Keep within the circular snow stage inside the glass dome
  const maxR = 1.82;
  const r = Math.hypot(cx, cz);
  if (r > maxR) {
    const scale = maxR / r;
    cx *= scale;
    cz *= scale;
  }

  return [Number(cx.toFixed(3)), Number(cz.toFixed(3))];
}

function DraggableFigurine({
  id,
  pos,
  rotY,
  allowDrag,
  allowSelect,
  selected,
  onSelect,
  onStartDrag,
  children,
}: {
  id: DraggableFigurineId;
  pos: [number, number];
  rotY: number;
  allowDrag: boolean;
  allowSelect: boolean;
  selected: boolean;
  onSelect?: (id: DraggableFigurineId) => void;
  onStartDrag: (id: DraggableFigurineId, e: ThreeEvent<PointerEvent>) => void;
  children: ReactNode;
}) {
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!allowDrag && hovered) setHovered(false);
  }, [allowDrag, hovered]);

  return (
    <group
      position={[pos[0], 0.02, pos[1]]}
      rotation={[0, rotY, 0]}
      onClick={
        allowSelect
          ? (e) => {
              e.stopPropagation();
              onSelect?.(id);
            }
          : undefined
      }
      onPointerOver={
        allowDrag
          ? (e) => {
              if (e.pointerType === 'touch') return;
              e.stopPropagation();
              setHovered(true);
              document.body.style.cursor = 'grab';
            }
          : undefined
      }
      onPointerOut={
        allowDrag
          ? () => {
              setHovered(false);
              if (document.body.style.cursor === 'grab') {
                document.body.style.cursor = '';
              }
            }
          : undefined
      }
      onPointerDown={
        allowDrag
          ? (e) => {
              if (e.pointerType === 'touch' || e.button !== 0) return;
              e.stopPropagation();
              onSelect?.(id);
              onStartDrag(id, e);
            }
          : undefined
      }
    >
      {((allowDrag && hovered) || (allowSelect && selected)) && (
        <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} name="DragHighlightRing">
          <ringGeometry args={[0.38, 0.43, 32]} />
          <meshBasicMaterial
            color="#ecc44d"
            transparent
            opacity={selected ? 0.9 : 0.65}
            depthWrite={false}
          />
        </mesh>
      )}
      {children}
    </group>
  );
}

interface SnowGlobeSceneProps {
  exportGroupRef?: React.MutableRefObject<THREE.Group | null>;
  snapToFrontRef?: React.MutableRefObject<(() => void) | null>;
  dropFigurineAtRef?: React.MutableRefObject<
    ((id: DraggableFigurineId, clientX: number, clientY: number) => void) | null
  >;
  forceSpinSpeed?: number;
  pauseAutoRotate?: boolean;
  cleanView?: boolean;
  allowFigurineDrag?: boolean;
  selectedFigurineId?: DraggableFigurineId | null;
  onSelectFigurine?: (id: DraggableFigurineId | null) => void;
}

export function SnowGlobeScene({
  exportGroupRef,
  snapToFrontRef,
  dropFigurineAtRef,
  forceSpinSpeed = 0,
  pauseAutoRotate = false,
  cleanView = false,
  allowFigurineDrag = false,
  selectedFigurineId = null,
  onSelectFigurine,
}: SnowGlobeSceneProps) {
  const { camera, gl, scene, size } = useThree();
  const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null);
  const photos = useBoothStore((s) => s.photos);
  const frameId = useBoothStore((s) => s.frameId);
  const caption = useBoothStore((s) => s.caption);
  const globeCaption = useBoothStore((s) => s.globeCaption);
  const strokes = useBoothStore((s) => s.strokes);
  const stickers = useBoothStore((s) => s.stickers);
  const globe = useBoothStore((s) => s.globe);
  const setFigurinePosition = useBoothStore((s) => s.setFigurinePosition);

  const rootGroupRef = useRef<THREE.Group | null>(null);
  const shakeImpulseRef = useRef(0);
  const lastShakeCountRef = useRef(globe.shakeCount);
  const dragStateRef = useRef<{
    id: DraggableFigurineId;
    offsetX: number;
    offsetZ: number;
  } | null>(null);
  const raycasterRef = useMemo(() => new THREE.Raycaster(), []);
  const snowPlaneRef = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.5), []);

  const handleStartFigurineDrag = (id: DraggableFigurineId, e: ThreeEvent<PointerEvent>) => {
    if (!allowFigurineDrag || !rootGroupRef.current) return;
    const hitWorld = new THREE.Vector3();
    if (!e.ray.intersectPlane(snowPlaneRef, hitWorld)) return;
    const hitLocal = rootGroupRef.current.worldToLocal(hitWorld.clone());
    const cur = globe.figurinePositions[id];

    dragStateRef.current = {
      id,
      offsetX: cur[0] - hitLocal.x,
      offsetZ: cur[1] - hitLocal.z,
    };
    if (controlsRef.current) {
      controlsRef.current.enabled = false;
    }
    document.body.style.cursor = 'grabbing';
  };

  useEffect(() => {
    if (!allowFigurineDrag) return;

    const onPointerMove = (ev: PointerEvent) => {
      const drag = dragStateRef.current;
      const root = rootGroupRef.current;
      if (!drag || !root) return;

      const rect = gl.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const ndc = new THREE.Vector2(
        ((ev.clientX - rect.left) / rect.width) * 2 - 1,
        -((ev.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycasterRef.setFromCamera(ndc, camera);
      const hitWorld = new THREE.Vector3();
      if (!raycasterRef.ray.intersectPlane(snowPlaneRef, hitWorld)) return;
      const hitLocal = root.worldToLocal(hitWorld.clone());

      const clamped = clampFigurinePos(hitLocal.x + drag.offsetX, hitLocal.z + drag.offsetZ);
      setFigurinePosition(drag.id, clamped);
    };

    const onPointerUp = () => {
      if (!dragStateRef.current) return;
      dragStateRef.current = null;
      if (controlsRef.current) {
        controlsRef.current.enabled = true;
      }
      document.body.style.cursor = '';
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      if (controlsRef.current) {
        controlsRef.current.enabled = true;
      }
      document.body.style.cursor = '';
    };
  }, [allowFigurineDrag, camera, gl, raycasterRef, snowPlaneRef, setFigurinePosition]);

  const baseColor =
    GLOBE_BASE_COLORS.find((c) => c.id === globe.baseColorId) ?? GLOBE_BASE_COLORS[0];

  useEffect(() => {
    if (!dropFigurineAtRef) return;
    dropFigurineAtRef.current = (id, clientX, clientY) => {
      const root = rootGroupRef.current;
      if (!root) return;
      const rect = gl.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const ndc = new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycasterRef.setFromCamera(ndc, camera);
      const hitWorld = new THREE.Vector3();
      if (!raycasterRef.ray.intersectPlane(snowPlaneRef, hitWorld)) return;
      const hitLocal = root.worldToLocal(hitWorld.clone());
      const clamped = clampFigurinePos(hitLocal.x, hitLocal.z);
      setFigurinePosition(id, clamped);
    };
    return () => {
      dropFigurineAtRef.current = null;
    };
  }, [dropFigurineAtRef, camera, gl, raycasterRef, snowPlaneRef, setFigurinePosition]);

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

  // Keep the full snow globe framed when toggling fullscreen or resizing on narrow portrait screens
  useEffect(() => {
    if (!size.width || !size.height) return;
    const aspect = size.width / size.height;
    const target = new THREE.Vector3(0, 0.58, 0);
    const idealDist = Math.max(10.2, 8.8 / Math.max(0.35, aspect));

    const dir = camera.position.clone().sub(target);
    if (dir.lengthSq() < 0.001) {
      dir.set(0, 1.77, 10.1);
    }
    dir.normalize().multiplyScalar(idealDist);
    camera.position.copy(target).add(dir);
    camera.lookAt(target);
    if (controlsRef.current) {
      controlsRef.current.target.copy(target);
      controlsRef.current.update();
    }
  }, [size.width, size.height, cleanView, camera]);

  useEffect(() => {
    if (!snapToFrontRef) return;
    snapToFrontRef.current = () => {
      const aspect = size.width && size.height ? size.width / size.height : 1;
      const target = new THREE.Vector3(0, 0.58, 0);
      const idealDist = Math.max(10.2, 8.8 / Math.max(0.35, aspect));
      const frontDir = new THREE.Vector3(0, 1.77, 10.1).normalize();
      camera.position.copy(target).addScaledVector(frontDir, idealDist);
      camera.lookAt(target);
      if (controlsRef.current) {
        controlsRef.current.target.copy(target);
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
  }, [snapToFrontRef, camera, gl, scene, size.width, size.height]);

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

  // Sculpted stepped pedestal profile (matches BaseEngraving & top/bottom gold rings)
  const pedestalGeometry = useMemo(() => {
    const points = [
      new THREE.Vector2(0, -0.84),
      new THREE.Vector2(2.6, -0.84),
      new THREE.Vector2(2.6, -0.77),
      new THREE.Vector2(2.53, -0.73),
      new THREE.Vector2(2.43, -0.44),
      new THREE.Vector2(2.31, -0.14),
      new THREE.Vector2(2.26, -0.07),
      new THREE.Vector2(2.28, -0.04),
      new THREE.Vector2(0, -0.04),
    ];
    const geom = new THREE.LatheGeometry(points, 72);
    geom.computeVertexNormals();
    return geom;
  }, []);

  useEffect(() => () => pedestalGeometry.dispose(), [pedestalGeometry]);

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
      {/* Studio Holiday Lighting + Procedural IBL Environment for crisp glass & gold reflections */}
      <Environment resolution={256}>
        <group rotation={[-Math.PI / 3, 0, 0]}>
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#fffbeb"
            position={[0, 5, 2]}
            scale={[6, 3, 1]}
          />
          <Lightformer
            form="circle"
            intensity={1.8}
            color="#fde68a"
            position={[5, 2, 3]}
            scale={3}
          />
          <Lightformer
            form="rect"
            intensity={1.4}
            color="#bae6fd"
            position={[-6, 1, -2]}
            scale={[4, 4, 1]}
          />
          <Lightformer
            form="ring"
            intensity={0.9}
            color="#f7f3e3"
            position={[0, -4, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={5}
          />
        </group>
      </Environment>

      <ambientLight intensity={0.65} />
      <directionalLight
        position={[4.5, 7.5, 5.5]}
        intensity={1.65}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-5, 3, -4]} intensity={0.6} color="#bae6fd" />
      <pointLight position={[1.2, 1.0, 1.5]} intensity={0.65} color="#fde68a" distance={5} />

      <group ref={rootGroupRef} position={[0, -0.52, 0]} name="MerrySnowGlobe">
        {/* SCULPTED PEDESTAL BASE (proportionally narrower than the glass dome) */}
        <group name="GlobeBase">
          <mesh geometry={pedestalGeometry} castShadow receiveShadow>
            <meshPhysicalMaterial
              color={baseColor.hex}
              roughness={0.28}
              metalness={0.25}
              clearcoat={0.28}
              clearcoatRoughness={0.22}
            />
          </mesh>

          {/* Curved Gold Engraving Band rotated 180deg (Math.PI) so u=0.5 faces dead-center front (+Z) */}
          <mesh position={[0, -0.44, 0]} rotation={[0, Math.PI, 0]} name="BaseEngraving">
            <cylinderGeometry args={[2.33, 2.575, 0.68, 72, 1, true]} />
            <meshStandardMaterial
              map={engravingTexture}
              transparent
              alphaTest={0.05}
              roughness={0.24}
              metalness={0.68}
            />
          </mesh>

          {/* Top, Mid-plinth & Bottom Gold Trim Rings */}
          <mesh position={[0, -0.04, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[2.27, 0.065, 18, 72]} />
            <meshStandardMaterial color={baseColor.rim} metalness={0.86} roughness={0.18} />
          </mesh>
          <mesh position={[0, -0.74, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[2.54, 0.025, 12, 72]} />
            <meshStandardMaterial color={baseColor.rim} metalness={0.86} roughness={0.2} />
          </mesh>
          <mesh position={[0, -0.84, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[2.59, 0.065, 18, 72]} />
            <meshStandardMaterial color={baseColor.rim} metalness={0.86} roughness={0.18} />
          </mesh>

          {/* Snowy Inner Stage Floor + gentle perimeter snowdrifts */}
          <mesh position={[0, -0.02, 0]} receiveShadow>
            <cylinderGeometry args={[2.18, 2.22, 0.1, 64]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.62} />
          </mesh>
          {[
            { pos: [-1.45, -0.03, 0.65], scale: [0.65, 0.14, 0.52] },
            { pos: [1.35, -0.03, -0.68], scale: [0.7, 0.15, 0.55] },
            { pos: [-0.85, -0.03, -1.25], scale: [0.6, 0.13, 0.48] },
          ].map((drift, idx) => (
            <mesh
              key={idx}
              position={drift.pos as [number, number, number]}
              scale={drift.scale as [number, number, number]}
              receiveShadow
            >
              <sphereGeometry args={[1, 20, 14]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.6} />
            </mesh>
          ))}
        </group>

        {/* CENTERPIECE: 3D PHOTO STRIP STANDEE */}
        <group position={[0, 0.02, -0.14]} name="PhotoStripStandee">
          {/* Sculpted stand slot holder with brass end-caps */}
          <mesh position={[0, 0.065, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.18, 0.13, 0.24]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.42} metalness={0.08} />
          </mesh>
          <mesh position={[0, 0.13, 0]} castShadow>
            <boxGeometry args={[1.22, 0.025, 0.26]} />
            <meshStandardMaterial color={baseColor.rim} metalness={0.82} roughness={0.22} />
          </mesh>
          {/* The decorated 4-photo strip */}
          <mesh position={[0, 1.66, 0]} material={stripMaterials} castShadow receiveShadow>
            <boxGeometry args={[1.06, 3.18, 0.055]} />
          </mesh>
        </group>

        {/* HOLIDAY 3D FIGURINES with smooth elastic pop-in animation (draggable on Desktop) */}
        <AnimatedFigurineSlot active={globe.figurines.trees}>
          <DraggableFigurine
            id="tree1"
            pos={globe.figurinePositions.tree1}
            rotY={globe.figurineRotations.tree1}
            allowDrag={allowFigurineDrag}
            allowSelect={Boolean(onSelectFigurine)}
            selected={selectedFigurineId === 'tree1'}
            onSelect={onSelectFigurine}
            onStartDrag={handleStartFigurineDrag}
          >
            <ChristmasTree position={[0, 0, 0]} scale={0.76} />
          </DraggableFigurine>
          <DraggableFigurine
            id="tree2"
            pos={globe.figurinePositions.tree2}
            rotY={globe.figurineRotations.tree2}
            allowDrag={allowFigurineDrag}
            allowSelect={Boolean(onSelectFigurine)}
            selected={selectedFigurineId === 'tree2'}
            onSelect={onSelectFigurine}
            onStartDrag={handleStartFigurineDrag}
          >
            <ChristmasTree position={[0, 0, 0]} scale={0.95} />
          </DraggableFigurine>
          <DraggableFigurine
            id="tree3"
            pos={globe.figurinePositions.tree3}
            rotY={globe.figurineRotations.tree3}
            allowDrag={allowFigurineDrag}
            allowSelect={Boolean(onSelectFigurine)}
            selected={selectedFigurineId === 'tree3'}
            onSelect={onSelectFigurine}
            onStartDrag={handleStartFigurineDrag}
          >
            <ChristmasTree position={[0, 0, 0]} scale={0.7} />
          </DraggableFigurine>
        </AnimatedFigurineSlot>
        <AnimatedFigurineSlot active={globe.figurines.reindeer}>
          <DraggableFigurine
            id="reindeer"
            pos={globe.figurinePositions.reindeer}
            rotY={globe.figurineRotations.reindeer}
            allowDrag={allowFigurineDrag}
            allowSelect={Boolean(onSelectFigurine)}
            selected={selectedFigurineId === 'reindeer'}
            onSelect={onSelectFigurine}
            onStartDrag={handleStartFigurineDrag}
          >
            <ReindeerFigurine position={[0, 0, 0]} rotation={[0, -0.35, 0]} />
          </DraggableFigurine>
        </AnimatedFigurineSlot>
        <AnimatedFigurineSlot active={globe.figurines.house}>
          <DraggableFigurine
            id="house"
            pos={globe.figurinePositions.house}
            rotY={globe.figurineRotations.house}
            allowDrag={allowFigurineDrag}
            allowSelect={Boolean(onSelectFigurine)}
            selected={selectedFigurineId === 'house'}
            onSelect={onSelectFigurine}
            onStartDrag={handleStartFigurineDrag}
          >
            <WinterHouse position={[0, 0, 0]} rotation={[0, -0.45, 0]} />
          </DraggableFigurine>
        </AnimatedFigurineSlot>
        <AnimatedFigurineSlot active={globe.figurines.penguin}>
          <DraggableFigurine
            id="penguin"
            pos={globe.figurinePositions.penguin}
            rotY={globe.figurineRotations.penguin}
            allowDrag={allowFigurineDrag}
            allowSelect={Boolean(onSelectFigurine)}
            selected={selectedFigurineId === 'penguin'}
            onSelect={onSelectFigurine}
            onStartDrag={handleStartFigurineDrag}
          >
            <PenguinFigurine position={[0, 0, 0]} rotation={[0, -0.32, 0]} />
          </DraggableFigurine>
        </AnimatedFigurineSlot>
        <AnimatedFigurineSlot active={globe.figurines.snowman}>
          <DraggableFigurine
            id="snowman"
            pos={globe.figurinePositions.snowman}
            rotY={globe.figurineRotations.snowman}
            allowDrag={allowFigurineDrag}
            allowSelect={Boolean(onSelectFigurine)}
            selected={selectedFigurineId === 'snowman'}
            onSelect={onSelectFigurine}
            onStartDrag={handleStartFigurineDrag}
          >
            <SnowmanFigurine position={[0, 0, 0]} rotation={[0, -0.5, 0]} />
          </DraggableFigurine>
        </AnimatedFigurineSlot>
        <AnimatedFigurineSlot active={globe.figurines.candle}>
          <DraggableFigurine
            id="candle"
            pos={globe.figurinePositions.candle}
            rotY={globe.figurineRotations.candle}
            allowDrag={allowFigurineDrag}
            allowSelect={Boolean(onSelectFigurine)}
            selected={selectedFigurineId === 'candle'}
            onSelect={onSelectFigurine}
            onStartDrag={handleStartFigurineDrag}
          >
            <CandleFigurine position={[0, 0, 0]} />
          </DraggableFigurine>
        </AnimatedFigurineSlot>
        <AnimatedFigurineSlot active={globe.figurines.gifts}>
          <DraggableFigurine
            id="gifts"
            pos={globe.figurinePositions.gifts}
            rotY={globe.figurineRotations.gifts}
            allowDrag={allowFigurineDrag}
            allowSelect={Boolean(onSelectFigurine)}
            selected={selectedFigurineId === 'gifts'}
            onSelect={onSelectFigurine}
            onStartDrag={handleStartFigurineDrag}
          >
            <GiftPileFigurine position={[0, 0, 0]} rotation={[0, 0.12, 0]} />
          </DraggableFigurine>
          <DraggableFigurine
            id="giftsFront"
            pos={globe.figurinePositions.giftsFront}
            rotY={globe.figurineRotations.giftsFront}
            allowDrag={allowFigurineDrag}
            allowSelect={Boolean(onSelectFigurine)}
            selected={selectedFigurineId === 'giftsFront'}
            onSelect={onSelectFigurine}
            onStartDrag={handleStartFigurineDrag}
          >
            <GiftPileFigurine position={[0, 0, 0]} rotation={[0, -0.35, 0]} />
          </DraggableFigurine>
        </AnimatedFigurineSlot>
        <AnimatedFigurineSlot active={globe.figurines.lantern}>
          <DraggableFigurine
            id="lantern"
            pos={globe.figurinePositions.lantern}
            rotY={globe.figurineRotations.lantern}
            allowDrag={allowFigurineDrag}
            allowSelect={Boolean(onSelectFigurine)}
            selected={selectedFigurineId === 'lantern'}
            onSelect={onSelectFigurine}
            onStartDrag={handleStartFigurineDrag}
          >
            <LanternFigurine position={[0, 0, 0]} />
          </DraggableFigurine>
        </AnimatedFigurineSlot>

        {/* FALLING 3D SNOWFLAKES */}
        <FallingSnow intensity={globe.snowIntensity} shakeImpulseRef={shakeImpulseRef} />

        {/* TRANSLUCENT GLASS DOME (Excluded from STL print mesh automatically via name) */}
        <mesh position={[0, DOME_CENTER_Y, 0]} name="GlassDome" raycast={() => null}>
          <sphereGeometry args={[DOME_RADIUS, 56, 42]} />
          <meshPhysicalMaterial
            color="#e0f2fe"
            transparent
            opacity={0.16}
            roughness={0.05}
            metalness={0.04}
            ior={1.45}
            reflectivity={0.95}
            clearcoat={1}
            clearcoatRoughness={0.04}
            envMapIntensity={1.4}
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
        maxDistance={24}
        minPolarAngle={Math.PI * 0.14}
        maxPolarAngle={Math.PI * 0.54}
        autoRotate={globe.autoRotate && forceSpinSpeed === 0 && !pauseAutoRotate}
        autoRotateSpeed={1.15}
      />
    </>
  );
}
