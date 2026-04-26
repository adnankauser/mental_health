import React, { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Text, Float } from "@react-three/drei";
import { useMood } from "../context/MoodContext";

// Single floating emoji mesh
function FloatingEmoji({ emoji, position, speed = 1, rotSpeed = 0.5 }) {
  const ref = useRef();
  const offset = useMemo(() => Math.random() * Math.PI * 2, []);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime() * speed;
    ref.current.position.y = position[1] + Math.sin(t + offset) * 0.4;
    ref.current.rotation.y = t * rotSpeed;
    ref.current.rotation.z = Math.sin(t * 0.5 + offset) * 0.15;
  });

  return (
    <Float speed={speed * 1.5} rotationIntensity={0.3} floatIntensity={0.5}>
      <Text
        ref={ref}
        position={position}
        fontSize={0.55}
        anchorX="center"
        anchorY="middle"
      >
        {emoji}
      </Text>
    </Float>
  );
}

// Pulsing sphere for anxious mood
function PulsingSphere({ color }) {
  const ref = useRef();
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const s = 1 + Math.sin(clock.getElapsedTime() * 2) * 0.08;
    ref.current.scale.set(s, s, s);
  });
  return (
    <mesh ref={ref} position={[0, 0, -2]}>
      <sphereGeometry args={[1.2, 32, 32]} />
      <meshStandardMaterial color={color} transparent opacity={0.08} wireframe />
    </mesh>
  );
}

// Shaking particles for angry mood
function ShakeParticles() {
  const ref = useRef();
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.z = Math.sin(clock.getElapsedTime() * 12) * 0.04;
  });
  return (
    <group ref={ref}>
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={i} position={[
          Math.cos((i / 8) * Math.PI * 2) * 2.5,
          Math.sin((i / 8) * Math.PI * 2) * 1.5,
          -1,
        ]}>
          <sphereGeometry args={[0.06, 8, 8]} />
          <meshStandardMaterial color="#f87171" emissive="#f87171" emissiveIntensity={0.5} />
        </mesh>
      ))}
    </group>
  );
}

export default function MoodScene3D({ height = 180 }) {
  const { currentMood, moodData } = useMood();
  const emojis = moodData.floatingEmojis || [];
  const speed = moodData.animSpeed || 1;

  if (emojis.length === 0) return null;

  const positions = [
    [-2.5, 0.5, 0], [2.5, 0.8, 0], [-1.5, -0.8, 0],
    [1.8, -0.5, 0], [0, 1.2, 0], [-3, -0.2, 0],
  ];

  return (
    <div style={{ width: "100%", height, pointerEvents: "none" }}>
      <Canvas camera={{ position: [0, 0, 5], fov: 60 }} gl={{ alpha: true }}>
        <ambientLight intensity={0.8} />
        <pointLight position={[5, 5, 5]} intensity={0.5} />

        {emojis.map((emoji, i) => (
          <FloatingEmoji
            key={i}
            emoji={emoji}
            position={positions[i % positions.length]}
            speed={speed * (0.6 + i * 0.15)}
            rotSpeed={0.3 + i * 0.1}
          />
        ))}

        {currentMood === "anxious" && <PulsingSphere color={moodData.accent} />}
        {currentMood === "angry" && <ShakeParticles />}
      </Canvas>
    </div>
  );
}
