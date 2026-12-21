import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function createStarGeometry(outerR = 0.135, innerR = 0.058, depth = 0.04): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  geom.center();
  return geom;
}

export function ChristmasTree({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  const starGeo = useMemo(() => createStarGeometry(), []);
  useEffect(() => () => starGeo.dispose(), [starGeo]);

  const ornaments: { pos: [number, number, number]; color: string }[] = [
    { pos: [0.38, 0.34, 0.2], color: '#ef4444' },
    { pos: [-0.36, 0.35, 0.22], color: '#38bdf8' },
    { pos: [0.08, 0.33, 0.42], color: '#ecc44d' },
    { pos: [-0.14, 0.35, -0.39], color: '#f472b6' },
    { pos: [0.27, 0.68, 0.16], color: '#ecc44d' },
    { pos: [-0.26, 0.7, 0.18], color: '#ef4444' },
    { pos: [0.02, 0.69, -0.29], color: '#38bdf8' },
    { pos: [0.16, 0.99, 0.12], color: '#f472b6' },
    { pos: [-0.15, 1.0, 0.13], color: '#ecc44d' },
    { pos: [0.0, 1.24, 0.11], color: '#ef4444' },
  ];

  return (
    <group position={position} scale={scale} name="Figurine_ChristmasTree">
      {/* Tapered bark trunk with root flare */}
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.09, 0.135, 0.28, 16]} />
        <meshStandardMaterial color="#6b3410" roughness={0.88} />
      </mesh>

      {/* 4 layered pine tiers with subtle snow-dusted crowns */}
      <group position={[0, 0.42, 0]}>
        <mesh castShadow receiveShadow>
          <coneGeometry args={[0.53, 0.52, 24]} />
          <meshStandardMaterial color="#14532d" roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.11, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.36, 0.024, 8, 24]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.55} />
        </mesh>
      </group>

      <group position={[0, 0.72, 0]} rotation={[0, 0.3, 0]}>
        <mesh castShadow receiveShadow>
          <coneGeometry args={[0.42, 0.46, 24]} />
          <meshStandardMaterial color="#15803d" roughness={0.58} />
        </mesh>
        <mesh position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.27, 0.02, 8, 22]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.55} />
        </mesh>
      </group>

      <group position={[0, 1.0, 0]} rotation={[0, -0.25, 0]}>
        <mesh castShadow receiveShadow>
          <coneGeometry args={[0.31, 0.4, 22]} />
          <meshStandardMaterial color="#16a34a" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.09, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.18, 0.018, 8, 20]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.55} />
        </mesh>
      </group>

      <mesh position={[0, 1.24, 0]} castShadow receiveShadow>
        <coneGeometry args={[0.19, 0.32, 20]} />
        <meshStandardMaterial color="#22c55e" roughness={0.52} />
      </mesh>

      {/* Golden garland ring */}
      <mesh position={[0, 0.54, 0]} rotation={[Math.PI / 2 + 0.12, 0.08, 0]}>
        <torusGeometry args={[0.39, 0.014, 8, 28]} />
        <meshStandardMaterial color="#ecc44d" metalness={0.75} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0.85, 0]} rotation={[Math.PI / 2 - 0.12, -0.08, 0]}>
        <torusGeometry args={[0.27, 0.012, 8, 24]} />
        <meshStandardMaterial color="#ecc44d" metalness={0.75} roughness={0.22} />
      </mesh>

      {/* Extruded beveled 5-point golden star topper */}
      <mesh position={[0, 1.44, 0]} geometry={starGeo} castShadow>
        <meshStandardMaterial
          color="#fde047"
          emissive="#eab308"
          emissiveIntensity={0.45}
          metalness={0.65}
          roughness={0.2}
        />
      </mesh>

      {/* Glossy enamel ornaments with tiny gold caps */}
      {ornaments.map((o, idx) => (
        <group key={idx} position={o.pos}>
          <mesh castShadow>
            <sphereGeometry args={[0.052, 16, 16]} />
            <meshPhysicalMaterial
              color={o.color}
              metalness={0.35}
              roughness={0.16}
              clearcoat={1}
              clearcoatRoughness={0.1}
            />
          </mesh>
          <mesh position={[0, 0.052, 0]}>
            <cylinderGeometry args={[0.014, 0.016, 0.018, 8]} />
            <meshStandardMaterial color="#ecc44d" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function ReindeerFigurine({
  position,
  rotation = [0, 0, 0],
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  return (
    <group position={position} rotation={rotation} name="Figurine_Reindeer">
      {/* Sculpted body */}
      <mesh position={[0, 0.43, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <capsuleGeometry args={[0.165, 0.36, 14, 20]} />
        <meshStandardMaterial color="#9a5b13" roughness={0.6} />
      </mesh>
      {/* Cream chest tuft */}
      <mesh position={[0.18, 0.47, 0]} castShadow>
        <sphereGeometry args={[0.125, 14, 14]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.78} />
      </mesh>

      {/* 4 Legs with dark hooves */}
      {[
        [-0.18, 0.19, 0.08],
        [-0.18, 0.19, -0.08],
        [0.18, 0.19, 0.08],
        [0.18, 0.19, -0.08],
      ].map((pos, idx) => (
        <group key={idx} position={pos as [number, number, number]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.04, 0.032, 0.34, 12]} />
            <meshStandardMaterial color="#7c470c" roughness={0.68} />
          </mesh>
          <mesh position={[0, -0.165, 0]} castShadow>
            <cylinderGeometry args={[0.034, 0.04, 0.055, 12]} />
            <meshStandardMaterial color="#1f2937" roughness={0.35} />
          </mesh>
        </group>
      ))}

      {/* Fluffy tail */}
      <mesh position={[-0.35, 0.5, 0]} castShadow>
        <sphereGeometry args={[0.062, 12, 12]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.82} />
      </mesh>

      {/* Neck + Festive Red Collar & Gold Bell */}
      <mesh position={[0.23, 0.62, 0]} rotation={[0, 0, -0.28]} castShadow>
        <cylinderGeometry args={[0.075, 0.105, 0.28, 14]} />
        <meshStandardMaterial color="#9a5b13" roughness={0.6} />
      </mesh>
      <mesh position={[0.21, 0.56, 0]} rotation={[Math.PI / 2, -0.28, 0]}>
        <torusGeometry args={[0.105, 0.022, 10, 22]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.45} />
      </mesh>
      <mesh position={[0.31, 0.49, 0]}>
        <sphereGeometry args={[0.036, 12, 12]} />
        <meshStandardMaterial color="#ecc44d" metalness={0.85} roughness={0.2} />
      </mesh>

      {/* Head */}
      <mesh position={[0.34, 0.78, 0]} castShadow>
        <sphereGeometry args={[0.132, 18, 18]} />
        <meshStandardMaterial color="#b45309" roughness={0.55} />
      </mesh>

      {/* Snout & Glowing Rudolph Nose */}
      <mesh position={[0.45, 0.75, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <capsuleGeometry args={[0.058, 0.07, 10, 14]} />
        <meshStandardMaterial color="#d97706" roughness={0.55} />
      </mesh>
      <mesh position={[0.535, 0.76, 0]}>
        <sphereGeometry args={[0.044, 16, 16]} />
        <meshPhysicalMaterial
          color="#ef4444"
          emissive="#dc2626"
          emissiveIntensity={0.8}
          roughness={0.18}
          clearcoat={1}
        />
      </mesh>

      {/* Ears */}
      {[-1, 1].map((side) => (
        <mesh
          key={`ear-${side}`}
          position={[0.29, 0.85, side * 0.12]}
          rotation={[side * 0.65, 0, -0.3]}
          castShadow
        >
          <coneGeometry args={[0.036, 0.1, 10]} />
          <meshStandardMaterial color="#9a5b13" roughness={0.62} />
        </mesh>
      ))}

      {/* Glossy Eyes */}
      {[-1, 1].map((side) => (
        <mesh key={`eye-${side}`} position={[0.4, 0.83, side * 0.082]}>
          <sphereGeometry args={[0.023, 12, 12]} />
          <meshPhysicalMaterial color="#0f172a" roughness={0.1} clearcoat={1} />
        </mesh>
      ))}

      {/* Multi-branched Antlers */}
      {[-1, 1].map((side) => (
        <group key={side} position={[0.31, 0.9, side * 0.055]} rotation={[side * 0.35, 0, -0.18]}>
          <mesh position={[0, 0.11, 0]} castShadow>
            <cylinderGeometry args={[0.016, 0.024, 0.24, 10]} />
            <meshStandardMaterial color="#451a03" roughness={0.72} />
          </mesh>
          <mesh position={[0.045, 0.13, 0]} rotation={[0, 0, -0.7]}>
            <cylinderGeometry args={[0.012, 0.016, 0.11, 8]} />
            <meshStandardMaterial color="#451a03" roughness={0.72} />
          </mesh>
          <mesh position={[-0.035, 0.18, 0]} rotation={[0, 0, 0.55]}>
            <cylinderGeometry args={[0.011, 0.015, 0.09, 8]} />
            <meshStandardMaterial color="#451a03" roughness={0.72} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function WinterHouse({
  position,
  rotation = [0, 0, 0],
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  return (
    <group position={position} rotation={rotation} name="Figurine_WinterHouse">
      {/* Stone foundation plinth */}
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.94, 0.08, 0.84]} />
        <meshStandardMaterial color="#64748b" roughness={0.85} />
      </mesh>

      {/* Main cottage walls */}
      <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.88, 0.68, 0.78]} />
        <meshStandardMaterial color="#9a4a16" roughness={0.74} />
      </mesh>

      {/* Corner timber beams */}
      {[
        [-0.43, 0.4, 0.38],
        [0.43, 0.4, 0.38],
        [-0.43, 0.4, -0.38],
        [0.43, 0.4, -0.38],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]} castShadow>
          <boxGeometry args={[0.06, 0.7, 0.06]} />
          <meshStandardMaterial color="#451a03" roughness={0.78} />
        </mesh>
      ))}

      {/* Gable pitched roof + Snow roof cap */}
      <mesh position={[0, 0.93, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.78, 0.54, 4]} />
        <meshStandardMaterial color="#9f2d14" roughness={0.62} />
      </mesh>
      <mesh position={[0, 1.0, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.66, 0.44, 4]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.5} />
      </mesh>

      {/* Chimney with brick rim & snow cap */}
      <group position={[0.25, 1.03, -0.14]}>
        <mesh castShadow>
          <boxGeometry args={[0.15, 0.34, 0.15]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.18, 0]}>
          <boxGeometry args={[0.18, 0.04, 0.18]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.52} />
        </mesh>
      </group>

      {/* Framed cozy door + golden knob + step */}
      <mesh position={[0, 0.24, 0.395]}>
        <boxGeometry args={[0.24, 0.4, 0.03]} />
        <meshStandardMaterial color="#2d1202" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.23, 0.41]}>
        <boxGeometry args={[0.19, 0.36, 0.03]} />
        <meshStandardMaterial color="#5c280a" roughness={0.65} />
      </mesh>
      <mesh position={[0.06, 0.23, 0.43]}>
        <sphereGeometry args={[0.018, 10, 10]} />
        <meshStandardMaterial color="#ecc44d" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.03, 0.46]} receiveShadow>
        <boxGeometry args={[0.28, 0.05, 0.12]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.65} />
      </mesh>

      {/* Warm glowing windows with wooden frames & sills */}
      {[
        [-0.25, 0.4, 0.395],
        [0.25, 0.4, 0.395],
      ].map((pos, idx) => (
        <group key={idx} position={pos as [number, number, number]}>
          <mesh>
            <boxGeometry args={[0.22, 0.22, 0.025]} />
            <meshStandardMaterial color="#451a03" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0, 0.01]}>
            <boxGeometry args={[0.17, 0.17, 0.02]} />
            <meshStandardMaterial
              color="#fef08a"
              emissive="#facc15"
              emissiveIntensity={0.9}
              roughness={0.18}
            />
          </mesh>
          {/* Window cross mullions */}
          <mesh position={[0, 0, 0.022]}>
            <boxGeometry args={[0.17, 0.018, 0.01]} />
            <meshStandardMaterial color="#451a03" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0, 0.022]}>
            <boxGeometry args={[0.018, 0.17, 0.01]} />
            <meshStandardMaterial color="#451a03" roughness={0.7} />
          </mesh>
          {/* Snow sill */}
          <mesh position={[0, -0.115, 0.025]}>
            <boxGeometry args={[0.24, 0.03, 0.06]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.5} />
          </mesh>
        </group>
      ))}

      {/* Attic round window with frame */}
      <group position={[0, 0.65, 0.395]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.105, 0.105, 0.025, 20]} />
          <meshStandardMaterial color="#451a03" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0, 0.01]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.02, 20]} />
          <meshStandardMaterial
            color="#fef9c3"
            emissive="#fde047"
            emissiveIntensity={0.95}
          />
        </mesh>
      </group>
    </group>
  );
}

export function PenguinFigurine({
  position,
  rotation = [0, 0, 0],
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  return (
    <group position={position} rotation={rotation} name="Figurine_Penguin">
      {/* Sleek body */}
      <mesh position={[0, 0.33, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.24, 24, 24]} />
        <meshPhysicalMaterial color="#1e293b" roughness={0.38} clearcoat={0.3} />
      </mesh>
      {/* White belly */}
      <mesh position={[0, 0.31, 0.115]}>
        <sphereGeometry args={[0.185, 20, 20]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.5} />
      </mesh>

      {/* Angled flippers */}
      {[-1, 1].map((side) => (
        <mesh
          key={`flipper-${side}`}
          position={[side * 0.22, 0.31, 0.02]}
          rotation={[0.15, 0, side * -0.45]}
          castShadow
        >
          <capsuleGeometry args={[0.04, 0.16, 8, 12]} />
          <meshStandardMaterial color="#1e293b" roughness={0.42} />
        </mesh>
      ))}

      {/* Rosy cheeks */}
      {[-1, 1].map((side) => (
        <mesh key={`cheek-${side}`} position={[side * 0.11, 0.38, 0.195]}>
          <sphereGeometry args={[0.028, 10, 10]} />
          <meshStandardMaterial color="#fda4af" roughness={0.6} />
        </mesh>
      ))}

      {/* Glossy Eyes */}
      {[-1, 1].map((side) => (
        <mesh key={`eye-${side}`} position={[side * 0.075, 0.43, 0.212]}>
          <sphereGeometry args={[0.025, 12, 12]} />
          <meshPhysicalMaterial color="#030712" roughness={0.1} clearcoat={1} />
        </mesh>
      ))}

      {/* Beak */}
      <mesh position={[0, 0.37, 0.255]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.044, 0.1, 14]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.35} />
      </mesh>

      {/* Webbed Feet */}
      {[-1, 1].map((side) => (
        <mesh key={`foot-${side}`} position={[side * 0.09, 0.06, 0.07]} castShadow>
          <boxGeometry args={[0.095, 0.04, 0.14]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.45} />
        </mesh>
      ))}

      {/* Cozy Red Scarf */}
      <mesh position={[0, 0.48, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.175, 0.032, 10, 24]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.65} />
      </mesh>
      <mesh position={[0.1, 0.38, 0.16]} rotation={[0.25, 0, -0.2]}>
        <boxGeometry args={[0.055, 0.14, 0.025]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.65} />
      </mesh>

      {/* Santa hat with fluffy brim & pom-pom */}
      <mesh position={[0, 0.59, -0.01]} rotation={[0.12, 0, 0]} castShadow>
        <coneGeometry args={[0.145, 0.25, 20]} />
        <meshStandardMaterial color="#dc2626" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.51, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.14, 0.036, 12, 24]} />
        <meshStandardMaterial color="#ffffff" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.72, 0.02]}>
        <sphereGeometry args={[0.046, 12, 12]} />
        <meshStandardMaterial color="#ffffff" roughness={0.75} />
      </mesh>
    </group>
  );
}

export function SnowmanFigurine({
  position,
  rotation = [0, 0, 0],
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  return (
    <group position={position} rotation={rotation} name="Figurine_Snowman">
      {/* Bottom, torso & head */}
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.25, 22, 22]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.58} />
      </mesh>
      <mesh position={[0, 0.54, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.19, 22, 22]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.58} />
      </mesh>
      <mesh position={[0, 0.78, 0]} castShadow>
        <sphereGeometry args={[0.14, 20, 20]} />
        <meshStandardMaterial color="#ffffff" roughness={0.52} />
      </mesh>

      {/* Coal buttons */}
      {[0.46, 0.54, 0.62].map((y, idx) => (
        <mesh key={idx} position={[0, y, 0.182 - idx * 0.01]}>
          <sphereGeometry args={[0.019, 10, 10]} />
          <meshStandardMaterial color="#0f172a" roughness={0.4} />
        </mesh>
      ))}

      {/* Twig arms */}
      {[-1, 1].map((side) => (
        <group
          key={`arm-${side}`}
          position={[side * 0.2, 0.56, 0]}
          rotation={[0, 0, side * -0.55]}
        >
          <mesh castShadow>
            <cylinderGeometry args={[0.014, 0.018, 0.24, 8]} />
            <meshStandardMaterial color="#5c3a21" roughness={0.85} />
          </mesh>
          <mesh position={[side * 0.03, 0.08, 0]} rotation={[0, 0, side * -0.6]}>
            <cylinderGeometry args={[0.009, 0.012, 0.08, 6]} />
            <meshStandardMaterial color="#5c3a21" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Red scarf with hanging tail */}
      <mesh position={[0, 0.66, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.142, 0.04, 12, 24]} />
        <meshStandardMaterial color="#dc2626" roughness={0.62} />
      </mesh>
      <mesh position={[0.085, 0.54, 0.145]} rotation={[0.18, 0, -0.15]}>
        <boxGeometry args={[0.055, 0.16, 0.025]} />
        <meshStandardMaterial color="#dc2626" roughness={0.62} />
      </mesh>

      {/* Carrot nose */}
      <mesh position={[0, 0.78, 0.165]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.028, 0.12, 12]} />
        <meshStandardMaterial color="#f97316" roughness={0.38} />
      </mesh>

      {/* Eyes */}
      {[-1, 1].map((side) => (
        <mesh key={`eye-${side}`} position={[side * 0.048, 0.82, 0.122]}>
          <sphereGeometry args={[0.018, 10, 10]} />
          <meshPhysicalMaterial color="#0f172a" roughness={0.1} clearcoat={1} />
        </mesh>
      ))}

      {/* Black Top Hat with festive red ribbon */}
      <mesh position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.17, 0.17, 0.028, 22]} />
        <meshStandardMaterial color="#1e293b" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.925, 0]}>
        <cylinderGeometry args={[0.116, 0.118, 0.036, 22]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.45} />
      </mesh>
      <mesh position={[0, 1.01, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.116, 0.16, 22]} />
        <meshStandardMaterial color="#1e293b" roughness={0.55} />
      </mesh>
    </group>
  );
}

export function CandleFigurine({ position }: { position: [number, number, number] }) {
  const flameRef = useRef<THREE.Group | null>(null);

  useFrame(({ clock }) => {
    if (!flameRef.current) return;
    const t = clock.getElapsedTime();
    flameRef.current.scale.y = 1 + Math.sin(t * 10) * 0.14;
    flameRef.current.scale.x = 1 + Math.cos(t * 8) * 0.08;
  });

  return (
    <group position={position} name="Figurine_Candle">
      {/* Carved wooden saucer */}
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.21, 0.23, 0.06, 22]} />
        <meshStandardMaterial color="#78350f" roughness={0.68} />
      </mesh>
      <mesh position={[0, 0.075, 0]}>
        <cylinderGeometry args={[0.15, 0.17, 0.028, 18]} />
        <meshStandardMaterial color="#15803d" roughness={0.58} />
      </mesh>
      {/* Holly berries */}
      {[
        [0.11, 0.095, 0.08],
        [-0.11, 0.095, 0.09],
        [0.02, 0.095, -0.13],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]}>
          <sphereGeometry args={[0.024, 10, 10]} />
          <meshPhysicalMaterial color="#dc2626" roughness={0.18} clearcoat={1} />
        </mesh>
      ))}

      {/* Red wax pillar + melted top rim */}
      <mesh position={[0, 0.28, 0]} castShadow>
        <cylinderGeometry args={[0.076, 0.082, 0.4, 20]} />
        <meshStandardMaterial color="#dc2626" roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.475, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.068, 0.014, 8, 20]} />
        <meshStandardMaterial color="#ef4444" roughness={0.28} />
      </mesh>
      {/* Wick */}
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.007, 0.008, 0.04, 8]} />
        <meshStandardMaterial color="#1f2937" roughness={0.9} />
      </mesh>

      {/* Dual-layer flickering flame */}
      <group ref={flameRef} position={[0, 0.56, 0]}>
        <mesh>
          <coneGeometry args={[0.046, 0.145, 14]} />
          <meshStandardMaterial
            color="#f59e0b"
            emissive="#f59e0b"
            emissiveIntensity={1.4}
            transparent
            opacity={0.9}
            roughness={0.1}
          />
        </mesh>
        <mesh position={[0, -0.015, 0]}>
          <coneGeometry args={[0.024, 0.09, 12]} />
          <meshStandardMaterial
            color="#fef9c3"
            emissive="#fef08a"
            emissiveIntensity={2}
            roughness={0.1}
          />
        </mesh>
      </group>
    </group>
  );
}

export function GiftPileFigurine({
  position,
  rotation = [0, 0, 0],
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  return (
    <group position={position} rotation={rotation} name="Figurine_GiftPile">
      {/* Large red gift box with beveled lid & gold bow */}
      <group position={[0.1, 0.17, 0]} rotation={[0, 0.18, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.3, 0.42]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.42} />
        </mesh>
        {/* Lid */}
        <mesh position={[0, 0.14, 0]} castShadow>
          <boxGeometry args={[0.45, 0.07, 0.45]} />
          <meshStandardMaterial color="#991b1b" roughness={0.4} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.46, 0.36, 0.075]} />
          <meshStandardMaterial color="#ecc44d" metalness={0.6} roughness={0.22} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.075, 0.36, 0.46]} />
          <meshStandardMaterial color="#ecc44d" metalness={0.6} roughness={0.22} />
        </mesh>
        {/* Bow */}
        <mesh position={[0, 0.19, 0]}>
          <sphereGeometry args={[0.036, 12, 12]} />
          <meshStandardMaterial color="#facc15" metalness={0.65} roughness={0.2} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh
            key={side}
            position={[side * 0.065, 0.21, 0]}
            rotation={[0, 0, side * -0.45]}
          >
            <torusGeometry args={[0.058, 0.019, 10, 18]} />
            <meshStandardMaterial color="#facc15" metalness={0.65} roughness={0.2} />
          </mesh>
        ))}
      </group>

      {/* Medium emerald pine gift box with red ribbon */}
      <group position={[-0.3, 0.13, 0.08]} rotation={[0, -0.28, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.3, 0.23, 0.3]} />
          <meshStandardMaterial color="#15803d" roughness={0.48} />
        </mesh>
        <mesh position={[0, 0.11, 0]} castShadow>
          <boxGeometry args={[0.325, 0.055, 0.325]} />
          <meshStandardMaterial color="#166534" roughness={0.46} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.33, 0.275, 0.06]} />
          <meshPhysicalMaterial color="#dc2626" roughness={0.3} clearcoat={0.5} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.06, 0.275, 0.33]} />
          <meshPhysicalMaterial color="#dc2626" roughness={0.3} clearcoat={0.5} />
        </mesh>
      </group>

      {/* Small warm ivory gift box */}
      <group position={[-0.05, 0.11, -0.3]} rotation={[0, 0.42, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.22, 0.19, 0.22]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.48} />
        </mesh>
        <mesh position={[0, 0.09, 0]} castShadow>
          <boxGeometry args={[0.24, 0.045, 0.24]} />
          <meshStandardMaterial color="#fde68a" roughness={0.45} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.245, 0.23, 0.046]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.38} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.046, 0.23, 0.245]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.38} />
        </mesh>
      </group>
    </group>
  );
}

export function LanternFigurine({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} name="Figurine_Lantern">
      {/* Stepped cast-iron plinth & post */}
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.13, 0.17, 0.08, 16]} />
        <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.38} />
      </mesh>
      <mesh position={[0, 0.1, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.11, 0.05, 16]} />
        <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.38} />
      </mesh>
      <mesh position={[0, 0.46, 0]} castShadow>
        <cylinderGeometry args={[0.034, 0.046, 0.7, 14]} />
        <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.38} />
      </mesh>
      {/* Brass collar */}
      <mesh position={[0, 0.79, 0]}>
        <torusGeometry args={[0.075, 0.015, 8, 18]} />
        <meshStandardMaterial color="#ecc44d" metalness={0.82} roughness={0.22} />
      </mesh>

      {/* Lantern glowing glass housing */}
      <mesh position={[0, 0.92, 0]}>
        <cylinderGeometry args={[0.105, 0.082, 0.22, 6]} />
        <meshStandardMaterial
          color="#fef9c3"
          emissive="#facc15"
          emissiveIntensity={1.25}
          roughness={0.15}
        />
      </mesh>

      {/* 6 vertical iron cage bars around the glass */}
      {Array.from({ length: 6 }).map((_, idx) => {
        const angle = (idx * Math.PI) / 3;
        return (
          <mesh
            key={idx}
            position={[Math.cos(angle) * 0.098, 0.92, Math.sin(angle) * 0.098]}
            rotation={[0, -angle, 0]}
          >
            <cylinderGeometry args={[0.008, 0.008, 0.23, 6]} />
            <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.35} />
          </mesh>
        );
      })}

      {/* Lantern cap + snow puff + brass finial ring */}
      <mesh position={[0, 1.07, 0]} castShadow>
        <coneGeometry args={[0.155, 0.12, 6]} />
        <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.11, 0]}>
        <coneGeometry args={[0.115, 0.085, 6]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.58} />
      </mesh>
      <mesh position={[0, 1.17, 0]}>
        <torusGeometry args={[0.024, 0.007, 8, 16]} />
        <meshStandardMaterial color="#ecc44d" metalness={0.85} roughness={0.2} />
      </mesh>

      {/* Soft warm glow illuminating the rear snow */}
      <pointLight position={[0, 0.92, 0]} intensity={0.5} color="#fde68a" distance={2.8} />
    </group>
  );
}
