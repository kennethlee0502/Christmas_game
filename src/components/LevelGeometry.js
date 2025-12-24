import React from "react";
import { RigidBody } from "@react-three/rapier";
import { useGameStore } from "../stores/useGameStore";

// 门组件：如果区域敌人清空，门就会消失（或打开）
const SecurityDoor = ({ position, zoneId, color = "orange" }) => {
  const zoneCount = useGameStore((state) => state.zones[zoneId]);

  // 如果区域还有敌人，门存在
  if (zoneCount > 0) {
    return (
      <RigidBody type="fixed" position={position}>
        <mesh>
          <boxGeometry args={[8, 6, 1]} />
          <meshStandardMaterial color={color} transparent opacity={0.8} />
        </mesh>
        {/* 门上的锁图标提示 */}
        <mesh position={[0, 1, 0.6]}>
          <boxGeometry args={[1, 1, 0.1]} />
          <meshStandardMaterial color="red" />
        </mesh>
      </RigidBody>
    );
  }
  return null; // 敌人清空，门消失
};

export default function LevelGeometry() {
  return (
    <group>
      {/* 1. 地板 (贯穿全图) */}
      <RigidBody type="fixed" friction={1}>
        {/* Entrance Floor */}
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[20, 40]} />
          <meshStandardMaterial color="#333" />
        </mesh>
        {/* Conveyor Room Floor */}
        <mesh position={[0, 0, -50]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[30, 40]} />
          <meshStandardMaterial color="#222" />
        </mesh>
        {/* Boss Room Floor */}
        <mesh position={[0, 0, -110]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[60, 60]} />
          <meshStandardMaterial color="#111" />
        </mesh>
      </RigidBody>

      {/* 2. 传送带 (Kinematic Velocity) */}
      {/* 玩家站在上面会被带向 Boss 房 */}
      <RigidBody
        type="kinematicVelocity"
        position={[0, 0.1, -50]}
        linearVelocity={[0, 0, -3]}
      >
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[6, 30]} />
          <meshStandardMaterial color="#555" map={null} /> {/* 可以加纹理 */}
        </mesh>
      </RigidBody>

      {/* 3. 墙壁 (简单的围墙) */}
      <RigidBody type="fixed">
        {/* 左墙 */}
        <mesh position={[-10, 5, -60]}>
          <boxGeometry args={[1, 10, 160]} />
          <meshStandardMaterial color="#444" />
        </mesh>
        {/* 右墙 */}
        <mesh position={[10, 5, -60]}>
          <boxGeometry args={[1, 10, 160]} />
          <meshStandardMaterial color="#444" />
        </mesh>
        {/* Boss房后墙 */}
        <mesh position={[0, 5, -140]}>
          <boxGeometry args={[60, 10, 1]} />
          <meshStandardMaterial color="#222" />
        </mesh>
      </RigidBody>

      {/* 4. 掩体 (Crates) */}
      <RigidBody type="fixed" position={[5, 1.5, -5]}>
        <mesh>
          <boxGeometry args={[3, 3, 3]} />
          <meshStandardMaterial color="#8b4513" />
        </mesh>
      </RigidBody>
      <RigidBody type="fixed" position={[-4, 1.5, -45]}>
        <mesh>
          <boxGeometry args={[3, 3, 3]} />
          <meshStandardMaterial color="#8b4513" />
        </mesh>
      </RigidBody>

      {/* 5. 区域门 (Zone Gates) */}
      {/* Zone 1 Gate (Entrance -> Conveyor) */}
      <SecurityDoor position={[0, 3, -20]} zoneId={1} />

      {/* Zone 2 Gate (Conveyor -> Warehouse/Boss) */}
      <SecurityDoor position={[0, 3, -70]} zoneId={2} />

      {/* Boss Gate (End) - 其实Boss死了就直接胜利了，不需要门，但这可以挡住后面的虚空 */}
    </group>
  );
}
