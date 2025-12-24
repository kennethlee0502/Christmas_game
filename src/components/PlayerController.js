import React, { useRef, useEffect } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useKeyboardControls } from "@react-three/drei";
import { CapsuleCollider, RigidBody, useRapier } from "@react-three/rapier";
import { useGameStore } from "../stores/useGameStore";

// --- 参数调整 ---
const MOVE_SPEED = 7;
const RUN_SPEED = 14; // 可以稍微调快一点，跑步感更强
const JUMP_FORCE = 28;

export default function PlayerController({ position }) {
  const rigidBody = useRef();
  const { camera } = useThree();
  // 获取按键状态，包括 run
  const [subscribeKeys, getKeys] = useKeyboardControls();

  const { rapier, world } = useRapier();
  const setPlayerRef = useGameStore((state) => state.setPlayerRef);

  useEffect(() => {
    if (rigidBody.current) {
      setPlayerRef(rigidBody);
    }
  }, [setPlayerRef]);

  const jump = () => {
    if (!rapier || !world || !rigidBody.current) return;

    try {
      const vel = rigidBody.current.linvel();
      if (Math.abs(vel.y) > 0.5) return;

      const playerPos = rigidBody.current.translation();
      const origin = { x: playerPos.x, y: playerPos.y - 1.3, z: playerPos.z };
      const direction = { x: 0, y: -1, z: 0 };
      const ray = new rapier.Ray(origin, direction);
      const hit = world.castRay(ray, 0.5, true);

      if (hit) {
        rigidBody.current.applyImpulse({ x: 0, y: JUMP_FORCE, z: 0 }, true);
      }
    } catch (e) {}
  };

  useEffect(() => {
    const unsubscribe = subscribeKeys(
      (state) => state.jump,
      (pressed) => {
        if (pressed) jump();
      }
    );
    return unsubscribe;
  }, [rapier, world]);

  useFrame((state, delta) => {
    if (!rigidBody.current) return;

    try {
      // 1. 解构出 run 状态
      const { forward, backward, left, right, run } = getKeys();

      // 2. 根据是否按住 Shift (run) 决定速度
      const speed = run ? RUN_SPEED : MOVE_SPEED;

      const linvel = rigidBody.current.linvel();
      if (!linvel) return;

      const frontVector = new THREE.Vector3(
        0,
        0,
        (backward ? 1 : 0) - (forward ? 1 : 0)
      );
      const sideVector = new THREE.Vector3(
        (left ? 1 : 0) - (right ? 1 : 0),
        0,
        0
      );
      const direction = new THREE.Vector3();

      direction
        .subVectors(frontVector, sideVector)
        .normalize()
        .multiplyScalar(speed) // 使用计算好的速度
        .applyEuler(camera.rotation);

      rigidBody.current.setLinvel(
        { x: direction.x, y: linvel.y, z: direction.z },
        true
      );

      const playerPos = rigidBody.current.translation();
      camera.position.x = playerPos.x;
      camera.position.y = playerPos.y + 1.5;
      camera.position.z = playerPos.z;
    } catch (e) {}
  });

  return (
    <RigidBody
      ref={rigidBody}
      position={position}
      colliders={false}
      enabledRotations={[false, false, false]}
      mass={1}
      type="dynamic"
      name="player"
      gravityScale={3.5}
    >
      <CapsuleCollider args={[0.75, 0.5]} />
    </RigidBody>
  );
}
