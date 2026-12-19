import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';

export function ChristmasTree({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  const ornaments: { pos: [number, number, number]; color: string }[] = [
    { pos: [0.36, 0.34, 0.22], color: '#ef4444' },
    { pos: [-0.34, 0.36, 0.25], color: '#38bdf8' },
    { pos: [0.1, 0.32, 0.41], color: '#facc15' },
    { pos: [-0.12, 0.35, -0.39], color: '#f472b6' },
    { pos: [0.25, 0.72, 0.16], color: '#facc15' },
    { pos: [-0.24, 0.74, 0.18], color: '#ef4444' },
    { pos: [0.02, 0.72, -0.28], color: '#38bdf8' },
    { pos: [0.14, 1.06, 0.1], color: '#f472b6' },
    { pos: [-0.14, 1.06, 0.12], color: '#facc15' },
  ];

  return (
    <group position={position} scale={scale} name="Figurine_ChristmasTree">
      {/* Trunk */}
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.1, 0.12, 0.28, 12]} />
        <meshStandardMaterial color="#78350f" roughness={0.8} />
      </mesh>
      {/* 3 tiered pine cones */}
      <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
        <coneGeometry args={[0.52, 0.56, 20]} />
        <meshStandardMaterial color="#16a34a" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
        <coneGeometry args={[0.4, 0.5, 20]} />
        <meshStandardMaterial color="#15803d" roughness={0.55} />
      </mesh>
      <mesh position={[0, 1.08, 0]} castShadow receiveShadow>
        <coneGeometry args={[0.27, 0.42, 20]} />
        <meshStandardMaterial color="#22c55e" roughness={0.55} />
      </mesh>
      {/* Golden star diamond topper */}
      <mesh position={[0, 1.36, 0]} rotation={[0, 0, Math.PI / 4]} castShadow>
        <octahedronGeometry args={[0.13, 0]} />
        <meshStandardMaterial
          color="#facc15"
          emissive="#eab308"
          emissiveIntensity={0.45}
          metalness={0.5}
          roughness={0.25}
        />
      </mesh>
      {/* Colorful ornaments */}
      {ornaments.map((o, idx) => (
        <mesh key={idx} position={o.pos} castShadow>
          <sphereGeometry args={[0.055, 12, 12]} />
          <meshStandardMaterial color={o.color} metalness={0.35} roughness={0.25} />
        </mesh>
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
      {/* Body */}
      <mesh position={[0, 0.42, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <capsuleGeometry args={[0.17, 0.36, 12, 16]} />
        <meshStandardMaterial color="#a16207" roughness={0.65} />
      </mesh>
      {/* 4 Legs */}
      {[
        [-0.18, 0.18, 0.08],
        [-0.18, 0.18, -0.08],
        [0.18, 0.18, 0.08],
        [0.18, 0.18, -0.08],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]} castShadow>
          <cylinderGeometry args={[0.04, 0.035, 0.36, 10]} />
          <meshStandardMaterial color="#854d0e" roughness={0.7} />
        </mesh>
      ))}
      {/* Tail */}
      <mesh position={[-0.35, 0.49, 0]} castShadow>
        <sphereGeometry args={[0.06, 10, 10]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.8} />
      </mesh>
      {/* Neck & Head */}
      <mesh position={[0.24, 0.62, 0]} rotation={[0, 0, -0.3]} castShadow>
        <cylinderGeometry args={[0.075, 0.1, 0.28, 12]} />
        <meshStandardMaterial color="#a16207" roughness={0.65} />
      </mesh>
      <mesh position={[0.34, 0.77, 0]} castShadow>
        <sphereGeometry args={[0.13, 14, 14]} />
        <meshStandardMaterial color="#b45309" roughness={0.6} />
      </mesh>
      {/* Snout & Glowing Rudolph Nose */}
      <mesh position={[0.45, 0.74, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.055, 0.075, 0.12, 10]} />
        <meshStandardMaterial color="#d97706" roughness={0.6} />
      </mesh>
      <mesh position={[0.52, 0.75, 0]}>
        <sphereGeometry args={[0.042, 12, 12]} />
        <meshStandardMaterial
          color="#ef4444"
          emissive="#dc2626"
          emissiveIntensity={0.7}
          roughness={0.25}
        />
      </mesh>
      {/* Eyes */}
      <mesh position={[0.4, 0.82, 0.08]}>
        <sphereGeometry args={[0.022, 8, 8]} />
        <meshStandardMaterial color="#111827" roughness={0.2} />
      </mesh>
      <mesh position={[0.4, 0.82, -0.08]}>
        <sphereGeometry args={[0.022, 8, 8]} />
        <meshStandardMaterial color="#111827" roughness={0.2} />
      </mesh>
      {/* Antlers */}
      {[-1, 1].map((side) => (
        <group key={side} position={[0.31, 0.9, side * 0.06]} rotation={[side * 0.35, 0, -0.2]}>
          <mesh position={[0, 0.1, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.022, 0.22, 8]} />
            <meshStandardMaterial color="#451a03" roughness={0.75} />
          </mesh>
          <mesh position={[0.05, 0.14, 0]} rotation={[0, 0, -0.7]}>
            <cylinderGeometry args={[0.014, 0.016, 0.11, 8]} />
            <meshStandardMaterial color="#451a03" roughness={0.75} />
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
      {/* Main cottage walls */}
      <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.88, 0.76, 0.78]} />
        <meshStandardMaterial color="#92400e" roughness={0.75} />
      </mesh>
      {/* Gable pitched roof */}
      <mesh position={[0, 0.92, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.76, 0.56, 4]} />
        <meshStandardMaterial color="#c2410c" roughness={0.65} />
      </mesh>
      {/* Snow roof cap */}
      <mesh position={[0, 0.99, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.62, 0.44, 4]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.5} />
      </mesh>
      {/* Chimney */}
      <mesh position={[0.24, 1.04, -0.14]} castShadow>
        <boxGeometry args={[0.15, 0.34, 0.15]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.7} />
      </mesh>
      {/* Cozy door */}
      <mesh position={[0, 0.22, 0.4]}>
        <boxGeometry args={[0.2, 0.38, 0.03]} />
        <meshStandardMaterial color="#451a03" roughness={0.7} />
      </mesh>
      {/* Warm glowing windows */}
      {[
        [-0.25, 0.38, 0.4],
        [0.25, 0.38, 0.4],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]}>
          <boxGeometry args={[0.18, 0.18, 0.03]} />
          <meshStandardMaterial
            color="#fef08a"
            emissive="#facc15"
            emissiveIntensity={0.85}
            roughness={0.2}
          />
        </mesh>
      ))}
      {/* Attic round window */}
      <mesh position={[0, 0.65, 0.4]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.03, 16]} />
        <meshStandardMaterial
          color="#fef9c3"
          emissive="#fde047"
          emissiveIntensity={0.9}
        />
      </mesh>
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
      {/* Body */}
      <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.24, 18, 18]} />
        <meshStandardMaterial color="#1f2937" roughness={0.45} />
      </mesh>
      {/* White belly */}
      <mesh position={[0, 0.3, 0.11]}>
        <sphereGeometry args={[0.18, 16, 16]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.5} />
      </mesh>
      {/* Eyes */}
      <mesh position={[-0.075, 0.42, 0.21]}>
        <sphereGeometry args={[0.025, 10, 10]} />
        <meshStandardMaterial color="#030712" />
      </mesh>
      <mesh position={[0.075, 0.42, 0.21]}>
        <sphereGeometry args={[0.025, 10, 10]} />
        <meshStandardMaterial color="#030712" />
      </mesh>
      {/* Beak */}
      <mesh position={[0, 0.36, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.045, 0.1, 10]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.4} />
      </mesh>
      {/* Feet */}
      <mesh position={[-0.09, 0.06, 0.06]}>
        <boxGeometry args={[0.09, 0.04, 0.14]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.5} />
      </mesh>
      <mesh position={[0.09, 0.06, 0.06]}>
        <boxGeometry args={[0.09, 0.04, 0.14]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.5} />
      </mesh>
      {/* Santa hat */}
      <mesh position={[0, 0.56, 0]} rotation={[0.1, 0, 0]} castShadow>
        <coneGeometry args={[0.15, 0.26, 16]} />
        <meshStandardMaterial color="#dc2626" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.48, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.14, 0.035, 10, 20]} />
        <meshStandardMaterial color="#ffffff" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.7, 0.02]}>
        <sphereGeometry args={[0.045, 10, 10]} />
        <meshStandardMaterial color="#ffffff" roughness={0.7} />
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
      {/* Bottom & torso & head */}
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.25, 18, 18]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.54, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.19, 18, 18]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.78, 0]} castShadow>
        <sphereGeometry args={[0.14, 16, 16]} />
        <meshStandardMaterial color="#ffffff" roughness={0.5} />
      </mesh>
      {/* Red scarf */}
      <mesh position={[0, 0.66, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.14, 0.04, 10, 20]} />
        <meshStandardMaterial color="#dc2626" roughness={0.6} />
      </mesh>
      {/* Carrot nose */}
      <mesh position={[0, 0.78, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.028, 0.12, 10]} />
        <meshStandardMaterial color="#f97316" roughness={0.4} />
      </mesh>
      {/* Eyes */}
      <mesh position={[-0.05, 0.82, 0.12]}>
        <sphereGeometry args={[0.018, 8, 8]} />
        <meshStandardMaterial color="#111827" />
      </mesh>
      <mesh position={[0.05, 0.82, 0.12]}>
        <sphereGeometry args={[0.018, 8, 8]} />
        <meshStandardMaterial color="#111827" />
      </mesh>
      {/* Black Top Hat */}
      <mesh position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.17, 0.17, 0.03, 18]} />
        <meshStandardMaterial color="#1e293b" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.0, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.12, 0.18, 18]} />
        <meshStandardMaterial color="#1e293b" roughness={0.6} />
      </mesh>
    </group>
  );
}

export function CandleFigurine({ position }: { position: [number, number, number] }) {
  const flameRef = useRef<THREE.Mesh | null>(null);

  useFrame(({ clock }) => {
    if (!flameRef.current) return;
    const t = clock.getElapsedTime();
    flameRef.current.scale.y = 1 + Math.sin(t * 10) * 0.14;
    flameRef.current.scale.x = 1 + Math.cos(t * 8) * 0.08;
  });

  return (
    <group position={position} name="Figurine_Candle">
      {/* Wooden holly saucer */}
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.22, 0.06, 18]} />
        <meshStandardMaterial color="#854d0e" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.14, 0.16, 0.03, 12]} />
        <meshStandardMaterial color="#15803d" roughness={0.6} />
      </mesh>
      {/* Red wax pillar */}
      <mesh position={[0, 0.28, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.08, 0.4, 16]} />
        <meshStandardMaterial color="#dc2626" roughness={0.35} />
      </mesh>
      {/* Flickering flame */}
      <mesh ref={flameRef} position={[0, 0.55, 0]}>
        <coneGeometry args={[0.045, 0.14, 12]} />
        <meshStandardMaterial
          color="#fef08a"
          emissive="#f59e0b"
          emissiveIntensity={1.5}
          roughness={0.1}
        />
      </mesh>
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
      {/* Large red gift box with gold ribbon */}
      <group position={[0.1, 0.17, 0]} rotation={[0, 0.18, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.34, 0.42]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.45} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.44, 0.35, 0.08]} />
          <meshStandardMaterial color="#ecc44d" metalness={0.45} roughness={0.25} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.08, 0.35, 0.44]} />
          <meshStandardMaterial color="#ecc44d" metalness={0.45} roughness={0.25} />
        </mesh>
        {/* Ribbon bow */}
        <mesh position={[-0.06, 0.21, 0]} rotation={[0, 0, 0.45]}>
          <torusGeometry args={[0.06, 0.02, 8, 16]} />
          <meshStandardMaterial color="#facc15" metalness={0.5} roughness={0.25} />
        </mesh>
        <mesh position={[0.06, 0.21, 0]} rotation={[0, 0, -0.45]}>
          <torusGeometry args={[0.06, 0.02, 8, 16]} />
          <meshStandardMaterial color="#facc15" metalness={0.5} roughness={0.25} />
        </mesh>
      </group>

      {/* Medium emerald pine gift box with red ribbon */}
      <group position={[-0.3, 0.13, 0.08]} rotation={[0, -0.28, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.3, 0.26, 0.3]} />
          <meshStandardMaterial color="#15803d" roughness={0.5} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.315, 0.27, 0.065]} />
          <meshStandardMaterial color="#dc2626" roughness={0.4} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.065, 0.27, 0.315]} />
          <meshStandardMaterial color="#dc2626" roughness={0.4} />
        </mesh>
      </group>

      {/* Small warm ivory gift box resting on top/front */}
      <group position={[-0.05, 0.11, -0.3]} rotation={[0, 0.42, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.22, 0.22, 0.22]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.5} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.23, 0.23, 0.05]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.4} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.05, 0.23, 0.23]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
}

export function LanternFigurine({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} name="Figurine_Lantern">
      {/* Cast-iron base & slim post */}
      <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.12, 0.16, 0.1, 14]} />
        <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.46, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.048, 0.74, 12]} />
        <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.45} />
      </mesh>
      {/* Lantern glowing glass housing */}
      <mesh position={[0, 0.92, 0]}>
        <cylinderGeometry args={[0.11, 0.085, 0.22, 6]} />
        <meshStandardMaterial
          color="#fef9c3"
          emissive="#facc15"
          emissiveIntensity={1.2}
          roughness={0.18}
        />
      </mesh>
      {/* Lantern cap + snow puff */}
      <mesh position={[0, 1.07, 0]} castShadow>
        <coneGeometry args={[0.15, 0.12, 6]} />
        <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.45} />
      </mesh>
      <mesh position={[0, 1.11, 0]}>
        <coneGeometry args={[0.11, 0.08, 6]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.6} />
      </mesh>
      {/* Soft warm glow illuminating the rear snow */}
      <pointLight position={[0, 0.92, 0]} intensity={0.45} color="#fde68a" distance={2.8} />
    </group>
  );
}
