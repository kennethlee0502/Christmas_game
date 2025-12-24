import React, { useRef, useState, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RigidBody, CylinderCollider, BallCollider } from "@react-three/rapier";
import {
  Vector3,
  Color,
  Raycaster,
  BoxGeometry,
  MeshBasicMaterial,
} from "three";
import { useGameStore } from "../stores/useGameStore";

// --- 共享资源 ---
const boxGeo = new BoxGeometry(1, 1, 1);
const yellowMat = new MeshBasicMaterial({
  color: "#ffffaa",
  toneMapped: false,
});
const orangeMat = new MeshBasicMaterial({ color: "orange", toneMapped: false });
const redMat = new MeshBasicMaterial({ color: "red", toneMapped: false });

const COLORS = {
  grunt: new Color("#775555"),
  heavy: new Color("#445566"),
  boss: new Color("#222"),
  thruster: new Color("#00ffff"),
};

// --- 配置表 ---
const STATS = {
  grunt: { density: 0.6, drag: 3.0, moveForce: 15.0, stopDist: 15.0, hp: 80 },
  heavy: { density: 1.2, drag: 10.0, moveForce: 60.0, stopDist: 10.0, hp: 200 },
  boss: { density: 2.0, drag: 20.0, moveForce: 200.0, stopDist: 12.0, hp: 800 },
};

// --- 特效组件 ---
const MetalSparks = ({ position }) => {
  const particles = useMemo(
    () =>
      new Array(12).fill(0).map(() => ({
        velocity: new Vector3(
          (Math.random() - 0.5) * 8,
          Math.random() * 8,
          (Math.random() - 0.5) * 8
        ),
        life: 1.0,
        scale: Math.random() * 0.8 + 0.2,
      })),
    []
  );
  const group = useRef();
  useFrame((state, delta) => {
    if (!group.current) return;
    group.current.children.forEach((mesh, i) => {
      const p = particles[i];
      if (!p) return;
      if (p.life > 0) {
        mesh.position.addScaledVector(p.velocity, delta);
        p.velocity.y -= delta * 20;
        p.velocity.multiplyScalar(0.95);
        mesh.rotation.x += delta * 15;
        const s = p.scale * p.life;
        mesh.scale.set(0.05 * s, 0.05 * s, 0.3 * s);
        p.life -= delta * 3;
      } else {
        mesh.scale.set(0, 0, 0);
      }
    });
  });
  return (
    <group position={position} ref={group}>
      {particles.map((p, i) => (
        <mesh key={i} geometry={boxGeo} material={yellowMat} />
      ))}
      <pointLight distance={5} intensity={5} color="yellow" decay={2} />
    </group>
  );
};

const Explosion = ({ position }) => {
  const debris = useMemo(
    () =>
      new Array(15).fill(0).map(() => ({
        dir: new Vector3(
          Math.random() - 0.5,
          Math.random(),
          Math.random() - 0.5
        ).normalize(),
        speed: Math.random() * 10 + 5,
        scale: Math.random() * 0.8 + 0.3,
        useRed: Math.random() > 0.5,
      })),
    []
  );
  const group = useRef();
  const shockwaveRef = useRef();
  useFrame((state, delta) => {
    if (group.current) {
      group.current.children.forEach((mesh, i) => {
        const d = debris[i];
        if (!d) return;
        mesh.position.addScaledVector(d.dir, d.speed * delta);
        mesh.rotation.x += delta * 10;
        const s = d.scale * 0.98;
        d.scale = s;
        mesh.scale.set(s, s, s);
      });
    }
    if (shockwaveRef.current && shockwaveRef.current.material) {
      const s = shockwaveRef.current.scale.x + delta * 20;
      shockwaveRef.current.scale.set(s, s, s);
      shockwaveRef.current.material.opacity = Math.max(0, 1 - s / 6);
    }
  });
  return (
    <group position={position} ref={group}>
      <mesh ref={shockwaveRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.5, 0.8, 32]} />
        <meshBasicMaterial color="#ffffaa" transparent opacity={1} side={2} />
      </mesh>
      {debris.map((d, i) => (
        <mesh
          key={i}
          geometry={boxGeo}
          material={d.useRed ? redMat : orangeMat}
        />
      ))}
      <pointLight color="orange" intensity={10} distance={10} decay={2} />
    </group>
  );
};

// --- 机器人模型 ---
const GruntBot = ({ isDead }) => (
  <group scale={0.8}>
    <mesh castShadow position={[0, 0.8, 0]} name="body">
      <sphereGeometry args={[0.6, 8, 8]} />
      <meshStandardMaterial color={COLORS.grunt} roughness={0.6} flatShading />
    </mesh>
    <mesh position={[0, 0.8, 0.5]} userData={{ weakpoint: true }}>
      <boxGeometry args={[0.4, 0.2, 0.2]} />
      <meshStandardMaterial
        color={COLORS.red}
        emissive={COLORS.red}
        emissiveIntensity={isDead ? 0 : 2}
        toneMapped={false}
      />
    </mesh>
    <group position={[0, 0.3, 0]}>
      <mesh position={[0.3, 0, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.15, 0.3, 8]} />
        <meshStandardMaterial color="#333" />
        <mesh position={[0, -0.15, 0]}>
          <sphereGeometry args={[0.08]} />
          <meshBasicMaterial color={COLORS.thruster} toneMapped={false} />
        </mesh>
      </mesh>
      <mesh position={[-0.3, 0, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.15, 0.3, 8]} />
        <meshStandardMaterial color="#333" />
        <mesh position={[0, -0.15, 0]}>
          <sphereGeometry args={[0.08]} />
          <meshBasicMaterial color={COLORS.thruster} toneMapped={false} />
        </mesh>
      </mesh>
    </group>
  </group>
);
const HeavyBot = ({ isDead }) => (
  <group scale={1.2}>
    <mesh castShadow position={[0, 1.5, 0]} name="body">
      <boxGeometry args={[1.8, 1.5, 1.2]} />
      <meshStandardMaterial color={COLORS.heavy} roughness={0.5} />
    </mesh>
    <group position={[0, 2.4, 0]}>
      <mesh castShadow>
        <boxGeometry args={[1, 0.8, 1]} />
        <meshStandardMaterial color="#334455" />
      </mesh>
      <mesh position={[-0.25, 0.1, 0.51]} userData={{ weakpoint: true }}>
        <boxGeometry args={[0.2, 0.2, 0.1]} />
        <meshStandardMaterial
          color={COLORS.orange}
          emissive={COLORS.orange}
          emissiveIntensity={isDead ? 0 : 3}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0.25, 0.1, 0.51]} userData={{ weakpoint: true }}>
        <boxGeometry args={[0.2, 0.2, 0.1]} />
        <meshStandardMaterial
          color={COLORS.orange}
          emissive={COLORS.orange}
          emissiveIntensity={isDead ? 0 : 3}
          toneMapped={false}
        />
      </mesh>
    </group>
    <mesh position={[-1.3, 1.5, 0]} castShadow>
      <boxGeometry args={[0.8, 2, 1]} />
      <meshStandardMaterial color="#334455" />
    </mesh>
    <group position={[1.4, 1.5, 0.3]}>
      <mesh castShadow>
        <boxGeometry args={[0.8, 1.2, 2]} />
        <meshStandardMaterial color="#223344" />
      </mesh>
      <mesh position={[0, 0, 1.1]} emissive={COLORS.orange}>
        <boxGeometry args={[0.4, 0.4, 0.2]} />
        <meshStandardMaterial
          color={COLORS.orange}
          emissive={COLORS.orange}
          emissiveIntensity={1}
        />
      </mesh>
    </group>
    <mesh position={[-0.5, 0.4, 0]} castShadow>
      <boxGeometry args={[0.8, 0.8, 1]} />
      <meshStandardMaterial color="#222" />
    </mesh>
    <mesh position={[0.5, 0.4, 0]} castShadow>
      <boxGeometry args={[0.8, 0.8, 1]} />
      <meshStandardMaterial color="#222" />
    </mesh>
  </group>
);
const BossBot = ({ isDead }) => (
  <group scale={2.5} position={[0, 2, 0]}>
    <mesh castShadow position={[0, 0, 0]} name="body">
      <boxGeometry args={[2, 3, 2]} />
      <meshStandardMaterial
        color={COLORS.boss}
        metalness={0.8}
        roughness={0.2}
      />
    </mesh>
    <mesh position={[0, 0.5, 1.1]} userData={{ weakpoint: true }}>
      <sphereGeometry args={[0.6, 16, 16]} />
      <meshStandardMaterial
        color={COLORS.red}
        emissive={COLORS.red}
        emissiveIntensity={isDead ? 0 : 5}
        toneMapped={false}
      />
    </mesh>
  </group>
);

const LaserBeam = ({ start, end }) => {
  const mid = start.clone().add(end).multiplyScalar(0.5);
  const len = start.distanceTo(end);
  return (
    <mesh position={mid} lookAt={end}>
      <boxGeometry args={[0.08, 0.08, len]} />
      <meshBasicMaterial color="#ffaa00" toneMapped={false} />
      <mesh>
        <boxGeometry args={[0.2, 0.2, len]} />
        <meshBasicMaterial
          color="red"
          transparent
          opacity={0.3}
          toneMapped={false}
        />
      </mesh>
    </mesh>
  );
};

const Enemy = ({ position, zoneId, type = "grunt" }) => {
  const stats = STATS[type] || STATS.grunt;
  const [hp, setHp] = useState(stats.hp);
  const [dead, setDead] = useState(false);
  const [isFiring, setIsFiring] = useState(false);
  const [showExplosion, setShowExplosion] = useState(false);
  const [sparksPosition, setSparksPosition] = useState(null);

  const rigidBodyRef = useRef();
  const groupRef = useRef();
  const attackTimer = useRef(0);
  const { camera, scene } = useThree();

  const sightRaycaster = useMemo(() => new Raycaster(), []);
  const vec = useMemo(() => new Vector3(), []);
  const dir = useMemo(() => new Vector3(), []);
  const [laserTarget, setLaserTarget] = useState(new Vector3());

  const isFlying = type === "grunt";

  useFrame((state, delta) => {
    if (dead && !showExplosion) return;
    if (!rigidBodyRef.current || !groupRef.current) return;
    if (useGameStore.getState().gameState !== "playing") return;

    if (hp <= 0 && !dead) {
      setDead(true);
      setShowExplosion(true);
      useGameStore.getState().enemyDied(zoneId);
      rigidBodyRef.current.setTranslation({ x: 0, y: -100, z: 0 }, true);
      setTimeout(() => setShowExplosion(false), 800);
      return;
    }

    if (!dead && groupRef.current.userData.hit) {
      let dmg = groupRef.current.userData.damage;
      if (groupRef.current.userData.hitPart?.userData?.weakpoint) dmg *= 2;
      setHp((prev) => prev - dmg);

      if (groupRef.current.userData.hitPoint) {
        setSparksPosition(groupRef.current.userData.hitPoint.clone());
        setTimeout(() => setSparksPosition(null), 100);
      }

      const knockback = vec
        .subVectors(rigidBodyRef.current.translation(), camera.position)
        .normalize()
        .multiplyScalar(5);
      rigidBodyRef.current.applyImpulse(knockback, true);

      groupRef.current.userData.hit = false;
      groupRef.current.userData.hitPart = null;
      groupRef.current.userData.hitPoint = null;
    }

    // AI 逻辑
    if (!dead) {
      const playerPos = camera.position;
      const rawPos = rigidBodyRef.current.translation();
      const myPos = vec.copy(rawPos);

      const distance3D = myPos.distanceTo(playerPos);
      dir.subVectors(playerPos, myPos).normalize();
      groupRef.current.lookAt(playerPos);

      if (isFlying) {
        const targetHeight = playerPos.y + 2.5;
        const targetPos = new Vector3(playerPos.x, targetHeight, playerPos.z);
        const flyDir = new Vector3().subVectors(targetPos, myPos).normalize();

        if (distance3D > stats.stopDist) {
          const impulse = flyDir.multiplyScalar(stats.moveForce * delta);
          rigidBodyRef.current.applyImpulse(impulse, true);
        }
      } else {
        const groundDir = dir.clone().setY(0).normalize();
        const groundDist = new Vector3(playerPos.x, 0, playerPos.z).distanceTo(
          new Vector3(myPos.x, 0, myPos.z)
        );

        if (groundDist > stats.stopDist) {
          const impulse = groundDir.multiplyScalar(stats.moveForce * delta);
          rigidBodyRef.current.applyImpulse(
            { x: impulse.x, y: 0, z: impulse.z },
            true
          );
        }
      }

      const attackRange = type === "grunt" ? 20 : 25;
      if (distance3D < attackRange) {
        attackTimer.current += delta;
        const fireRate = type === "grunt" ? 1.5 : type === "heavy" ? 2.0 : 0.8;
        const damage = type === "grunt" ? 1 : type === "heavy" ? 2 : 5;

        if (attackTimer.current > fireRate) {
          // 【核心修改】抬高视线检测起点
          // 之前从 myPos (脚底) 发射，容易打地板。现在向上偏移 1.5 (大约眼睛位置)
          const eyePos = myPos.clone().add(new Vector3(0, 1.5, 0));

          sightRaycaster.set(eyePos, dir);
          const intersects = sightRaycaster.intersectObjects(
            scene.children,
            true
          );

          let canSee = true;
          for (let hit of intersects) {
            if (
              hit.distance < distance3D &&
              (hit.object.userData.isWall || hit.object.userData.isFloor)
            ) {
              canSee = false;
              break;
            }
            if (hit.distance > distance3D) break;
          }

          if (canSee) {
            attackTimer.current = 0;
            useGameStore.getState().takeDamage(damage);
            setIsFiring(true);
            setLaserTarget(playerPos.clone().add(new Vector3(0, -0.5, 0)));
            setTimeout(() => setIsFiring(false), 150);
          } else {
            attackTimer.current = fireRate * 0.9;
          }
        }
      }
    }
  });

  let RobotModel =
    type === "boss" ? BossBot : type === "heavy" ? HeavyBot : GruntBot;
  let ColliderType = isFlying ? BallCollider : CylinderCollider;
  let colliderArgs = isFlying
    ? [0.6]
    : type === "boss"
    ? [2, 1.25]
    : [1.5, 0.75];

  if (dead && !showExplosion) return null;

  return (
    <>
      {!dead && (
        <RigidBody
          ref={rigidBodyRef}
          type="dynamic"
          position={position}
          colliders={false}
          lockRotations
          friction={0}
          gravityScale={isFlying ? 0 : 1}
          linearDamping={stats.drag}
        >
          <ColliderType args={colliderArgs} density={stats.density} />
          <group
            ref={groupRef}
            userData={{ isEnemy: true, type: type, hit: false, damage: 0 }}
          >
            <RobotModel isDead={dead} />
            {isFiring && (
              <LaserBeam
                start={new Vector3(0, isFlying ? 0.8 : 1.5, 0)}
                end={groupRef.current.worldToLocal(laserTarget.clone())}
              />
            )}
          </group>
        </RigidBody>
      )}
      {sparksPosition && <MetalSparks position={sparksPosition} />}
      {showExplosion && (
        <Explosion position={[position[0], position[1] + 1, position[2]]} />
      )}
    </>
  );
};

export default Enemy;
