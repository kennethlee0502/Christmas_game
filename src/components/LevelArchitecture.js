import React, { useState, useRef, useMemo } from "react";
import {
  RigidBody,
  CuboidCollider,
  CylinderCollider,
} from "@react-three/rapier";
import { Grid, Environment, ContactShadows } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

// --- 材质库 ---
const materials = {
  floor: new THREE.MeshStandardMaterial({ color: "#1a1a1a", roughness: 0.8 }),
  wall: new THREE.MeshStandardMaterial({ color: "#333333", roughness: 0.9 }),
  pillar: new THREE.MeshStandardMaterial({ color: "#222222", roughness: 0.5 }),
  // 车辆材质
  carBody: new THREE.MeshStandardMaterial({
    color: "#111111",
    roughness: 0.6,
    metalness: 0.3,
  }),
  carWindow: new THREE.MeshStandardMaterial({
    color: "#050505",
    roughness: 0.2,
    metalness: 0.8,
  }),
  carBumper: new THREE.MeshStandardMaterial({
    color: "#555555",
    roughness: 0.4,
    metalness: 0.6,
  }),
  carLight: new THREE.MeshBasicMaterial({ color: "#ffffaa" }),
  carTailLight: new THREE.MeshBasicMaterial({ color: "#550000" }),
  // 其他
  rustMetal: new THREE.MeshStandardMaterial({
    color: "#5a4033",
    roughness: 0.9,
  }),
  barrelRed: new THREE.MeshStandardMaterial({
    color: "#8a2020",
    roughness: 0.4,
  }),
  fire: new THREE.MeshBasicMaterial({ color: "#ff5500", toneMapped: false }),
};

// === 1. 火焰特效 ===
const FireEffect = () => {
  const particles = useMemo(() => {
    return new Array(8).fill(0).map(() => ({
      offset: Math.random() * 10,
      speed: 0.5 + Math.random() * 0.5,
      x: (Math.random() - 0.5) * 1.5,
      z: (Math.random() - 0.5) * 1.5,
    }));
  }, []);

  const groupRef = useRef();

  useFrame((state) => {
    if (!groupRef.current) return;
    const time = state.clock.elapsedTime;

    groupRef.current.children.forEach((mesh, i) => {
      const p = particles[i];
      if (!p) return;

      const cycle = (time * p.speed + p.offset) % 1;
      mesh.position.y = cycle * 2.5;
      mesh.position.x = p.x + Math.sin(time * 2 + i) * 0.2;
      mesh.rotation.x = time * p.speed;
      mesh.rotation.y = time * p.speed;
      const scale = 1.0 - cycle;
      mesh.scale.setScalar(scale * 0.8);
    });
  });

  return (
    <group ref={groupRef} position={[0, 0.5, 0]}>
      {particles.map((_, i) => (
        <mesh key={i}>
          <boxGeometry args={[0.6, 0.6, 0.6]} />
          <meshBasicMaterial color="#ff5500" toneMapped={false} />
        </mesh>
      ))}
      <pointLight color="#ff5500" intensity={3} distance={10} decay={2} />
    </group>
  );
};

// === 2. 燃烧的汽车 ===
const BurntCar = ({ position, rotation }) => {
  return (
    <group position={position} rotation={rotation}>
      <RigidBody type="fixed" colliders="hull">
        {/* 车身 */}
        <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.8, 0.8, 2.0]} />
          <meshStandardMaterial
            color="#880000"
            roughness={0.6}
            metalness={0.3}
          />
        </mesh>
        {/* 驾驶舱 */}
        <mesh position={[-0.3, 1.3, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 0.7, 1.8]} />
          <primitive object={materials.carWindow} />
        </mesh>
        {/* 保险杠 */}
        <mesh position={[2.45, 0.4, 0]}>
          <boxGeometry args={[0.2, 0.3, 2.1]} />
          <primitive object={materials.carBumper} />
        </mesh>
        <mesh position={[-2.45, 0.4, 0]}>
          <boxGeometry args={[0.2, 0.3, 2.1]} />
          <primitive object={materials.carBumper} />
        </mesh>
        {/* 车轮 */}
        <group>
          {[
            [1.6, 0.4, 1],
            [-1.6, 0.4, 1],
            [1.6, 0.4, -1],
            [-1.6, 0.4, -1],
          ].map((pos, idx) => (
            <mesh
              key={idx}
              position={pos}
              rotation={[Math.PI / 2, 0, 0]}
              castShadow
            >
              <cylinderGeometry args={[0.4, 0.4, 0.3, 16]} />
              <meshStandardMaterial color="#050505" roughness={0.9} />
            </mesh>
          ))}
        </group>
        {/* 车灯 */}
        <mesh position={[2.41, 0.7, 0.6]}>
          <boxGeometry args={[0.1, 0.2, 0.3]} />
          <primitive object={materials.carLight} />
        </mesh>
        <mesh position={[2.41, 0.7, -0.6]}>
          <boxGeometry args={[0.1, 0.2, 0.3]} />
          <primitive object={materials.carLight} />
        </mesh>
        <mesh position={[-2.41, 0.7, 0.6]}>
          <boxGeometry args={[0.1, 0.2, 0.3]} />
          <primitive object={materials.carTailLight} />
        </mesh>
        <mesh position={[-2.41, 0.7, -0.6]}>
          <boxGeometry args={[0.1, 0.2, 0.3]} />
          <primitive object={materials.carTailLight} />
        </mesh>
        {/* 火焰 */}
        <group position={[1.5, 0.6, 0]}>
          <FireEffect />
        </group>
      </RigidBody>
    </group>
  );
};

// === 3. 油桶 ===
const OilBarrel = ({ position }) => {
  return (
    <RigidBody type="fixed" position={position}>
      <mesh castShadow receiveShadow position={[0, 0.75, 0]}>
        <cylinderGeometry args={[0.5, 0.5, 1.5, 16]} />
        <meshStandardMaterial color="#8a2020" roughness={0.4} />
      </mesh>
      <CylinderCollider args={[0.75, 0.5]} position={[0, 0.75, 0]} />
    </RigidBody>
  );
};

// === 4. 管道 ===
const Pipe = ({ start, end }) => {
  const s = new THREE.Vector3(...start);
  const e = new THREE.Vector3(...end);
  const length = s.distanceTo(e);
  const mid = s.add(e).multiplyScalar(0.5);
  let rotation = [0, 0, Math.PI / 2];
  if (Math.abs(start[0] - end[0]) < 0.1) rotation = [0, 0, 0];
  if (Math.abs(start[1] - end[1]) < 0.1 && Math.abs(start[0] - end[0]) < 0.1)
    rotation = [Math.PI / 2, 0, 0];
  return (
    <mesh position={mid} rotation={rotation} castShadow receiveShadow>
      <cylinderGeometry args={[0.3, 0.3, length, 8]} />
      <meshStandardMaterial color="#5a4033" roughness={0.9} />
    </mesh>
  );
};

// --- 墙壁组件 ---
const WallBlock = ({ position, args = [4, 8, 4] }) => (
  <RigidBody type="fixed" position={position}>
    <mesh castShadow receiveShadow position={[0, args[1] / 2, 0]}>
      <boxGeometry args={args} />
      <meshStandardMaterial color="#333333" roughness={0.9} />
    </mesh>
  </RigidBody>
);

const Pillar = ({ position }) => (
  <RigidBody type="fixed" position={position}>
    <mesh castShadow receiveShadow position={[0, 7.5, 0]}>
      <boxGeometry args={[4, 15, 4]} />
      <meshStandardMaterial color="#222222" roughness={0.5} />
    </mesh>
  </RigidBody>
);

const Boundaries = () => (
  <RigidBody type="fixed">
    <CuboidCollider args={[30, 10, 1]} position={[0, 10, -30]} />
    <CuboidCollider args={[30, 10, 1]} position={[0, 10, 30]} />
    <CuboidCollider args={[1, 10, 30]} position={[30, 10, 0]} />
    <CuboidCollider args={[1, 10, 30]} position={[-30, 10, 0]} />
  </RigidBody>
);

export default function LevelArchitecture() {
  return (
    <group>
      {/* === A. 阴影与光照修复 === */}
      <ContactShadows
        position={[0, 0.01, 0]}
        opacity={0.6}
        scale={60}
        blur={1.5}
        far={1.0}
        resolution={512}
        color="#000000"
        frames={1}
      />

      <hemisphereLight
        skyColor="#ffffff"
        groundColor="#444444"
        intensity={0.5}
      />

      <directionalLight
        position={[30, 50, 20]}
        intensity={0.8}
        castShadow
        color="#ffffff"
        shadow-mapSize={[2048, 2048]}
      />

      <Environment preset="city" background={false} />

      {/* === B. 地面 === */}
      <RigidBody type="fixed" position={[0, -1, 0]} friction={0.5}>
        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[80, 80]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.6} />
        </mesh>
        <CuboidCollider args={[40, 1, 40]} position={[0, -1, 0]} />
      </RigidBody>

      <Grid
        position={[0, -0.98, 0]}
        args={[80, 80]}
        cellSize={2}
        cellThickness={1}
        cellColor="#444444"
        sectionSize={10}
        sectionThickness={1.5}
        sectionColor="#666666"
        fadeDistance={40}
        infiniteGrid
      />

      <Boundaries />

      {/* === C. 场景元素 (开阔版) === */}

      {/* 1. 燃烧的汽车 (移到侧面，留出中间通道) */}
      <BurntCar position={[-10, 0, 10]} rotation={[0.1, 0.5, 0]} />

      {/* 2. 油桶堆 (分散布局) */}
      <OilBarrel position={[15, 0, 15]} />
      <OilBarrel position={[16, 0, 14.5]} />
      <OilBarrel position={[15.5, 0, 16]} />
      <OilBarrel position={[-20, 0, -20]} />
      <OilBarrel position={[-21, 0, -19]} />

      {/* 3. 管道系统 */}
      <Pipe start={[-30, 8, -30]} end={[30, 8, -30]} />
      <Pipe start={[-30, 6, -30]} end={[30, 6, -30]} />
      <Pipe start={[-20, 12, -20]} end={[20, 12, -20]} />

      {/* 4. 柱子 (大间距) */}
      {/* 从 +/-15 改为 +/-20，让中间更宽敞 */}
      <Pillar position={[-20, 0, -20]} />
      <Pillar position={[20, 0, -20]} />
      <Pillar position={[-20, 0, 20]} />
      <Pillar position={[20, 0, 20]} />

      {/* 5. 外围墙壁 (边界) */}
      <WallBlock position={[0, 0, -30]} args={[60, 10, 2]} />
      <WallBlock position={[0, 0, 30]} args={[60, 10, 2]} />
      <WallBlock position={[30, 0, 0]} args={[2, 10, 60]} />
      <WallBlock position={[-30, 0, 0]} args={[2, 10, 60]} />

      {/* 【删除】这里删除了原本的 "内侧掩体" (Inner Walls)，把场地变为空旷的大厅 */}

      {/* 顶部灯光 */}
      <group position={[0, 12, 0]}>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[10, 0.5, 0.5]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <pointLight
          position={[0, 0, 0]}
          intensity={1.5}
          distance={30}
          decay={2}
          color="#ffffff"
        />
        <mesh position={[20, 0, 20]} rotation={[0, Math.PI / 4, 0]}>
          <boxGeometry args={[5, 0.5, 0.5]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <pointLight
          position={[20, 0, 20]}
          intensity={1.0}
          distance={20}
          decay={2}
          color="#ffffff"
        />
        <mesh position={[-20, 0, -20]} rotation={[0, Math.PI / 4, 0]}>
          <boxGeometry args={[5, 0.5, 0.5]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <pointLight
          position={[-20, 0, -20]}
          intensity={1.0}
          distance={20}
          decay={2}
          color="#ffffff"
        />
      </group>
    </group>
  );
}
