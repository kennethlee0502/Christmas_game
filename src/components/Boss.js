import React, { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody, CuboidCollider } from "@react-three/rapier";
import { useGameStore } from "../stores/useGameStore";
import { Vector3 } from "three";

export default function Boss({ position }) {
  const [hp, setHp] = useState(500);
  const [dead, setDead] = useState(false);
  const [phase, setPhase] = useState(1);
  const bodyRef = useRef();
  const hitBoxRef = useRef();

  useFrame((state) => {
    if (dead || !bodyRef.current) return;

    // 受伤
    if (hitBoxRef.current && hitBoxRef.current.userData.hit) {
      setHp((prev) => prev - hitBoxRef.current.userData.damage);
      hitBoxRef.current.userData.hit = false;
    }

    // 阶段转换
    if (phase === 1 && hp < 250) setPhase(2);

    // 死亡
    if (hp <= 0) {
      setDead(true);
      useGameStore.getState().enemyDied(4); // Zone 4 is Boss
      return;
    }

    // AI: Boss 总是追击
    const playerPos = state.camera.position;
    const myPos = bodyRef.current.translation();

    // Phase 2 速度更快
    const speed = phase === 1 ? 4 : 7;

    const dir = new Vector3()
      .subVectors(playerPos, new Vector3(myPos.x, myPos.y, myPos.z))
      .normalize()
      .multiplyScalar(speed);

    bodyRef.current.setLinvel({ x: dir.x, y: -9.8, z: dir.z });

    // Boss 伤害更高
    const dist = new Vector3(myPos.x, myPos.y, myPos.z).distanceTo(playerPos);
    if (dist < 2.5) {
      useGameStore.getState().takeDamage(1);
    }
  });

  if (dead) return null;

  return (
    <RigidBody ref={bodyRef} position={position} lockRotations>
      <CuboidCollider args={[1.5, 2.5, 1.5]} />
      <mesh ref={hitBoxRef} userData={{ isEnemy: true }}>
        <boxGeometry args={[3, 5, 3]} />
        <meshStandardMaterial color={phase === 1 ? "#800000" : "#ff0000"} />
      </mesh>
      {/* 弱点核心 */}
      <mesh position={[0, 1, 1.6]} userData={{ isEnemy: true }} name="head">
        <sphereGeometry args={[0.5]} />
        <meshStandardMaterial
          color="yellow"
          emissive="yellow"
          emissiveIntensity={1}
        />
      </mesh>
    </RigidBody>
  );
}
