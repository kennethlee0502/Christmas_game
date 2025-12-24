import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Stars } from "@react-three/drei";
import { useGameStore } from "../stores/useGameStore";
import { audio } from "../systems/AudioEngine3"; // 引入音频
import * as THREE from "three";

// 简单的燃烧汽车
const BurningCar = ({ position }) => {
  const fireRef = useRef();

  useFrame((state, delta) => {
    // 火焰闪烁动画
    if (fireRef.current) {
      fireRef.current.scale.y =
        1 + Math.sin(state.clock.elapsedTime * 10) * 0.2;
      fireRef.current.material.opacity = 0.5 + Math.random() * 0.3;
    }

    // === 音频：燃烧声 ===
    // 只有当玩家距离比较近时才播放，节省资源
    const playerRef = useGameStore.getState().playerRef;
    if (playerRef && playerRef.current) {
      const pPos = playerRef.current.translation();
      const dist = new THREE.Vector3(
        position[0],
        position[1],
        position[2]
      ).distanceTo(new THREE.Vector3(pPos.x, pPos.y, pPos.z));

      if (dist < 15 && Math.random() > 0.95) {
        // 随机播放爆裂声
        audio.playFireCrackle();
      }
    }
  });

  return (
    <group position={position}>
      {/* 车身 */}
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[2, 1, 4]} />
        <meshStandardMaterial color="#222" />
      </mesh>
      {/* 火焰 */}
      <mesh ref={fireRef} position={[0, 1.5, 0]}>
        <coneGeometry args={[1, 2, 8]} />
        <meshBasicMaterial color="orange" transparent opacity={0.8} />
      </mesh>
      <pointLight color="orange" intensity={2} distance={10} decay={2} />
    </group>
  );
};

export default function SceneEffects() {
  return (
    <>
      <ambientLight intensity={0.2} />
      <directionalLight
        position={[10, 20, 10]}
        intensity={0.5}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <Stars
        radius={100}
        depth={50}
        count={5000}
        factor={4}
        saturation={0}
        fade
        speed={1}
      />

      {/* 雾气营造氛围 */}
      <fog attach="fog" args={["#111", 10, 60]} />

      {/* 地面 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[100, 100]} />
        <meshStandardMaterial color="#1a1a1a" roughness={0.8} metalness={0.2} />
      </mesh>
      <gridHelper args={[100, 20, "red", "#222"]} />

      {/* 场景装饰：燃烧的车 */}
      <BurningCar position={[-10, 0, -10]} />
      <BurningCar position={[15, 0, 5]} />
      <BurningCar position={[-8, 0, 20]} />
    </>
  );
}
