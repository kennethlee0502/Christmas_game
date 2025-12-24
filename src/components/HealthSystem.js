import React, { useState, useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";

// === 配置区域 ===
const MAX_PACKS = 2; // 场上最多2个
const RESPAWN_TIME = 25000; // 25秒刷新
const HEAL_AMOUNT = 20; // 加20血
const PICKUP_RANGE = 2.5; // 2.5米内能吃到

// 生成随机位置 (根据你的工厂大小调整 x, z)
const getRandomPosition = () => {
  const x = (Math.random() - 0.5) * 30; // 假设工厂范围是 30x30
  const z = (Math.random() - 0.5) * 30;
  return [x, 1, z]; // y=1 悬浮在空中
};

// 单个急救包
const HealthPack = ({ id, position, onConsume }) => {
  const ref = useRef();
  const { camera } = useThree();

  useFrame((state, delta) => {
    if (!ref.current) return;

    // 旋转浮动动画
    ref.current.rotation.y += delta * 2;
    ref.current.position.y =
      position[1] + Math.sin(state.clock.elapsedTime * 3) * 0.2;

    // 距离检测 (核心逻辑)
    if (camera.position.distanceTo(ref.current.position) < PICKUP_RANGE) {
      onConsume(id);
    }
  });

  return (
    <mesh ref={ref} position={position}>
      {/* 红色正方体代表血包 */}
      <boxGeometry args={[0.5, 0.5, 0.5]} />
      <meshBasicMaterial color="red" toneMapped={false} />
    </mesh>
  );
};

// 管理器组件
export const HealthSystem = ({ setPlayerHp }) => {
  const [packs, setPacks] = useState([
    { id: 1, pos: getRandomPosition() },
    { id: 2, pos: getRandomPosition() },
  ]);

  // 使用 ref 防止闭包问题
  const packsRef = useRef(packs);
  packsRef.current = packs;

  const spawnNewPack = () => {
    if (packsRef.current.length < MAX_PACKS) {
      const newPack = { id: Date.now(), pos: getRandomPosition() };
      setPacks((prev) => [...prev, newPack]);
    }
  };

  const handleConsume = (id) => {
    // 1. 移除
    setPacks((prev) => prev.filter((p) => p.id !== id));
    // 2. 加血
    if (setPlayerHp) setPlayerHp((prev) => Math.min(prev + HEAL_AMOUNT, 100));
    // 3. 25秒后生成新的
    setTimeout(spawnNewPack, RESPAWN_TIME);
  };

  return (
    <group>
      {packs.map((pack) => (
        <HealthPack key={pack.id} {...pack} onConsume={handleConsume} />
      ))}
    </group>
  );
};
