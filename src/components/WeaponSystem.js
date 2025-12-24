import React, { useRef, useState, useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGameStore } from "../stores/useGameStore";
import { audio } from "../systems/AudioEngine3"; // <--- 新增：引入音频引擎
import * as THREE from "three";

const FIRE_RATE = 0.09;
const BULLET_SPEED = 120;
const RECOIL_Z = 0.15;
const RECOIL_PITCH = 0.03;
const RELOAD_TIME = 1.5;

// --- 粒子组件 (保持不变) ---
const MuzzleSparks = ({ count = 0 }) => {
  const [sparks, setSparks] = useState([]);
  useEffect(() => {
    if (count > 0) {
      const newSparks = Array.from({ length: 12 }).map(() => ({
        id: Math.random(),
        pos: new THREE.Vector3((Math.random() - 0.5) * 0.1, 0.05, -0.9),
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 5,
          (Math.random() - 0.5) * 5,
          -8 - Math.random() * 10
        ),
        life: 1.0,
      }));
      setSparks((prev) => [...prev, ...newSparks]);
    }
  }, [count]);

  useFrame((state, delta) => {
    if (sparks.length === 0) return;
    setSparks((prev) =>
      prev
        .map((p) => ({
          ...p,
          pos: p.pos.clone().add(p.vel.clone().multiplyScalar(delta)),
          life: p.life - delta * 6,
        }))
        .filter((p) => p.life > 0)
    );
  });

  return (
    <group>
      {sparks.map((p) => (
        <mesh key={p.id} position={p.pos} scale={p.life}>
          <boxGeometry args={[0.05, 0.05, 0.05]} />
          <meshBasicMaterial color="#ffdd00" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

// --- 枪模组件 (保持不变) ---
const TommyGunModel = ({ recoilState, isFiring }) => {
  // 创建一个目标对象让聚光灯指向前方
  const lightTarget = new THREE.Object3D();
  lightTarget.position.set(0, 0, -10); // 指向枪口前方远处

  return (
    <group
      position={[0, 0, recoilState * RECOIL_Z]}
      rotation={[recoilState * RECOIL_PITCH, 0, 0]}
    >
      {/* === 战术手电筒 === */}
      <primitive object={lightTarget} />
      <spotLight
        position={[0.2, 0.1, -0.5]} // 位于枪身右侧
        target={lightTarget} // 指向前方
        intensity={2.0} // 强度
        angle={0.6} // 照射角度
        penumbra={0.5} // 边缘柔化
        distance={60} // 照射距离
        castShadow
        color="#ffffff"
      />
      {/* 枪身补光 */}
      <pointLight position={[1, 1, 0]} intensity={1.0} distance={3} decay={2} />

      {/* 开火火光 */}
      <pointLight
        position={[0, 0.2, -1.5]}
        intensity={isFiring ? 2.5 : 0}
        distance={6}
        color="#ffaa00"
        decay={2}
      />

      {/* 枪模型材质 */}
      <mesh position={[0, 0.05, 0]} castShadow>
        <boxGeometry args={[0.18, 0.22, 0.7]} />
        <meshStandardMaterial color="#333333" roughness={0.5} metalness={0.6} />
      </mesh>
      <mesh position={[0, 0.16, 0]}>
        <boxGeometry args={[0.08, 0.04, 0.6]} />
        <meshStandardMaterial color="#222222" roughness={0.5} metalness={0.7} />
      </mesh>
      <mesh position={[0, 0.05, -0.6]} castShadow>
        <boxGeometry args={[0.08, 0.08, 0.6]} />
        <meshStandardMaterial color="#222222" roughness={0.5} metalness={0.7} />
      </mesh>
      <mesh position={[0, 0.08, -0.88]}>
        <boxGeometry args={[0.04, 0.08, 0.04]} />
        <meshStandardMaterial color="#111111" />
      </mesh>
      <mesh
        position={[0, -0.15, -0.1]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
      >
        <cylinderGeometry args={[0.2, 0.2, 0.15, 12]} />
        <meshStandardMaterial color="#2a2a2a" roughness={0.6} metalness={0.5} />
      </mesh>
      <group position={[0, -0.15, 0.25]}>
        <mesh rotation={[-0.4, 0, 0]} position={[0, -0.1, -0.05]} castShadow>
          <boxGeometry args={[0.1, 0.25, 0.12]} />
          <meshStandardMaterial color="#5c3a21" roughness={0.8} />
        </mesh>
      </group>
      <mesh position={[0, -0.25, -0.5]} castShadow>
        <boxGeometry args={[0.1, 0.25, 0.12]} />
        <meshStandardMaterial color="#5c3a21" roughness={0.8} />
      </mesh>
    </group>
  );
};

export default function WeaponSystem() {
  const { camera } = useThree();
  const decreaseAmmo = useGameStore((state) => state.decreaseAmmo);
  const addBullet = useGameStore((state) => state.addBullet);
  const reloadAmmo = useGameStore((state) => state.reloadAmmo);
  const ammo = useGameStore((state) => state.ammo);
  const maxAmmo = useGameStore((state) => state.maxAmmo);
  const gunRef = useRef();
  const [isTriggerHeld, setIsTriggerHeld] = useState(false);
  const [fireCounter, setFireCounter] = useState(0);
  const [recoilState, setRecoilState] = useState(0);
  const [isReloading, setIsReloading] = useState(false);
  const reloadTimer = useRef(0);
  const lastShootTime = useRef(0);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === "KeyR" && !isReloading && ammo < maxAmmo) startReload();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isReloading, ammo, maxAmmo]);

  useEffect(() => {
    const handleMouseDown = () => setIsTriggerHeld(true);
    const handleMouseUp = () => setIsTriggerHeld(false);
    window.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  const startReload = () => {
    setIsReloading(true);
    reloadTimer.current = 0;
    audio.playReload(); // <--- 新增：播放换弹音效
  };

  useFrame((state, delta) => {
    const now = state.clock.elapsedTime;
    let reloadOffsetRotation = 0;
    let reloadOffsetY = 0;

    if (isReloading) {
      reloadTimer.current += delta;
      const t = reloadTimer.current;
      const total = RELOAD_TIME;
      if (t < total * 0.2) {
        const p = t / (total * 0.2);
        reloadOffsetRotation = -Math.PI * 0.4 * p;
        reloadOffsetY = -0.5 * p;
      } else if (t < total * 0.8) {
        reloadOffsetRotation = -Math.PI * 0.4;
        reloadOffsetY = -0.5;
      } else if (t < total) {
        const p = (t - total * 0.8) / (total * 0.2);
        reloadOffsetRotation = -Math.PI * 0.4 * (1 - p);
        reloadOffsetY = -0.5 * (1 - p);
      } else {
        reloadAmmo();
        setIsReloading(false);
      }
    } else if (ammo <= 0 && !isReloading) {
      startReload();
    }

    if (gunRef.current) {
      gunRef.current.position.copy(camera.position);
      gunRef.current.quaternion.copy(camera.quaternion);
      gunRef.current.translateX(0.3);
      gunRef.current.translateY(-0.3 + reloadOffsetY);
      gunRef.current.translateZ(-0.4);
      gunRef.current.rotateX(reloadOffsetRotation);
    }

    if (
      isTriggerHeld &&
      !isReloading &&
      now - lastShootTime.current > FIRE_RATE
    ) {
      shoot(now);
    }
    if (recoilState > 0) setRecoilState((val) => Math.max(0, val - delta * 5));
  });

  const shoot = (now) => {
    if (ammo > 0) {
      decreaseAmmo();
      lastShootTime.current = now;
      setRecoilState(1.0);
      setFireCounter((c) => c + 1);

      audio.playShoot(); // <--- 新增：播放射击音效

      const direction = new THREE.Vector3(0, 0, -1);
      direction.applyQuaternion(camera.quaternion);
      direction.x += (Math.random() - 0.5) * 0.03;
      direction.y += (Math.random() - 0.5) * 0.03;
      const spawnPos = camera.position
        .clone()
        .add(direction.clone().multiplyScalar(1.5));
      addBullet({
        id: Math.random().toString(),
        position: [spawnPos.x, spawnPos.y, spawnPos.z],
        velocity: [
          direction.x * BULLET_SPEED,
          direction.y * BULLET_SPEED,
          direction.z * BULLET_SPEED,
        ],
      });
    }
  };

  return (
    <group ref={gunRef}>
      <TommyGunModel
        recoilState={recoilState}
        isFiring={
          isTriggerHeld && !isReloading && recoilState > 0.1 && ammo > 0
        }
      />
      <MuzzleSparks count={fireCounter} />
    </group>
  );
}
