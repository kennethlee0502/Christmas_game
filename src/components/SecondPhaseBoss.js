import React, { useRef, useState, useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody, CapsuleCollider, BallCollider } from "@react-three/rapier";
import { useGameStore } from "../stores/useGameStore";
import { audio } from "../systems/AudioEngine3";
import * as THREE from "three";

// --- 数值平衡 ---
const TIGER_HP = 4500;
const TIGER_SPEED = 10.0;
const TURN_SPEED = 0.15;
const ATTACK_COOLDOWN = 3.0;
const TAIL_COOLDOWN = 2.0;

// === 爆炸组件 (无物理，无需修复) ===
const MassiveExplosion = ({ position, onEnd }) => {
  const group = useRef();
  const debris = useMemo(
    () =>
      new Array(6).fill(0).map(() => ({
        dir: new THREE.Vector3(
          Math.random() - 0.5,
          Math.random(),
          Math.random() - 0.5
        ).normalize(),
        speed: 10 + Math.random() * 20,
        scale: Math.random() * 0.8 + 0.2,
      })),
    []
  );

  useFrame((state, delta) => {
    if (group.current) {
      const core = group.current.getObjectByName("core");
      if (core) {
        core.scale.addScalar(25 * delta);
        core.material.opacity -= delta * 2.0;
      }
      const wave = group.current.getObjectByName("wave");
      if (wave) {
        wave.scale.addScalar(20 * delta);
        wave.material.opacity -= delta * 1.0;
      }
      group.current.children.forEach((child) => {
        if (child.userData.isDebris) {
          child.position.addScaledVector(child.userData.velocity, delta);
          child.rotation.x += delta * 5;
          child.scale.multiplyScalar(0.9);
        }
      });
      if (core && core.material.opacity <= 0) onEnd();
    }
  });

  return (
    <group ref={group} position={position}>
      <mesh name="core">
        <icosahedronGeometry args={[2, 0]} />
        <meshBasicMaterial
          color="#ff5500"
          transparent
          opacity={1}
          toneMapped={false}
        />
      </mesh>
      <mesh name="wave" rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.1, 0.5, 16]} />
        <meshBasicMaterial
          color="#ffff00"
          transparent
          opacity={0.8}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
      <pointLight color="#ffaa00" intensity={10} distance={30} decay={2} />
      {debris.map((d, i) => (
        <mesh
          key={i}
          userData={{ isDebris: true, velocity: d.dir.multiplyScalar(d.speed) }}
        >
          <boxGeometry args={[d.scale, d.scale, d.scale]} />
          <meshBasicMaterial color={i % 2 === 0 ? "black" : "red"} />
        </mesh>
      ))}
    </group>
  );
};

// === 毁灭火箭 (修复 Physics 访问) ===
const DoomRocket = ({ position, direction, onExplode }) => {
  const ref = useRef();
  const trailRef = useRef();
  const particles = useMemo(
    () =>
      new Array(6)
        .fill(0)
        .map(() => ({ offset: Math.random(), speed: 2 + Math.random() })),
    []
  );

  useEffect(() => {
    if (ref.current) {
      try {
        ref.current.setLinvel(
          { x: direction.x * 35, y: direction.y * 35, z: direction.z * 35 },
          true
        );
        const dummy = new THREE.Object3D();
        dummy.position.set(0, 0, 0);
        dummy.lookAt(direction.x, direction.y, direction.z);
        ref.current.setRotation(dummy.quaternion, true);
      } catch (e) {}
    }
  }, []); // eslint-disable-line

  useEffect(() => {
    const t = setTimeout(() => onExplode(ref.current?.translation()), 3000);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line

  useFrame((state) => {
    if (trailRef.current) {
      const t = state.clock.elapsedTime;
      trailRef.current.children.forEach((mesh, i) => {
        const p = particles[i];
        const cycle = (t * p.speed + p.offset) % 1;
        mesh.scale.setScalar(1.0 - cycle);
        mesh.position.z = 1.5 + cycle * 3;
        mesh.material.opacity = 1.0 - cycle;
      });
    }
    try {
      if (ref.current) ref.current.setAngvel({ x: 0, y: 0, z: 10 }, true);
    } catch (e) {}
  });

  return (
    <RigidBody
      ref={ref}
      position={position}
      sensor
      gravityScale={0}
      name="bossRocket"
      onIntersectionEnter={(p) => {
        const t = p.other.rigidBodyObject;
        if (
          t &&
          t.name !== "boss" &&
          t.name !== "bossRocket" &&
          t.name !== "bossBullet"
        ) {
          try {
            onExplode(ref.current.translation());
          } catch (e) {
            onExplode(null);
          }
        }
      }}
    >
      <BallCollider args={[0.5]} />
      <group>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.4, 0.4, 2.0, 6]} />
          <meshStandardMaterial color="#111" />
        </mesh>
        <mesh position={[0, 0, 1.2]} rotation={[Math.PI / 2, 0, 0]}>
          <dodecahedronGeometry args={[0.42, 0]} />
          <meshStandardMaterial
            color="#ff0000"
            emissive="#ff0000"
            emissiveIntensity={2}
          />
        </mesh>
        <group ref={trailRef} position={[0, 0, -1.0]}>
          {particles.map((_, i) => (
            <mesh key={i}>
              <boxGeometry args={[0.2, 0.2, 0.2]} />
              <meshBasicMaterial
                color={i % 2 === 0 ? "#ffaa00" : "#555"}
                transparent
              />
            </mesh>
          ))}
        </group>
        <pointLight color="orange" intensity={3} distance={5} />
      </group>
    </RigidBody>
  );
};

// === 子弹 (修复) ===
const EyeBullet = ({ position, direction, onRemove }) => {
  const ref = useRef();
  useEffect(() => {
    if (ref.current) {
      try {
        ref.current.setLinvel(
          { x: direction.x * 50, y: direction.y * 50, z: direction.z * 50 },
          true
        );
      } catch (e) {}
    }
    const t = setTimeout(onRemove, 1500);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line

  return (
    <RigidBody
      ref={ref}
      position={position}
      sensor
      gravityScale={0}
      name="bossBullet"
      onIntersectionEnter={(p) => {
        const t = p.other.rigidBodyObject;
        if (t && t.name === "player") {
          useGameStore.getState().takeDamage(2);
          onRemove();
        } else if (t && t.name !== "boss") {
          onRemove();
        }
      }}
    >
      <BallCollider args={[0.2]} />
      <mesh>
        <dodecahedronGeometry args={[0.15, 0]} />
        <meshBasicMaterial color="yellow" toneMapped={false} />
      </mesh>
    </RigidBody>
  );
};

const WingLaser = ({ start, end }) => {
  const meshRef = useRef();
  const startVec = new THREE.Vector3(...start);
  const endVec = new THREE.Vector3(...end);
  const distance = startVec.distanceTo(endVec);
  const midPoint = startVec.clone().add(endVec).multiplyScalar(0.5);

  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.lookAt(endVec);
      meshRef.current.rotateX(Math.PI / 2);
      meshRef.current.material.opacity = 0.5 + Math.random() * 0.5;
    }
  });

  return (
    <mesh position={midPoint} ref={meshRef}>
      <cylinderGeometry args={[0.1, 0.4, distance, 6]} />
      <meshBasicMaterial
        color="#00ffff"
        transparent
        opacity={0.8}
        toneMapped={false}
      />
    </mesh>
  );
};

// =====================================================================
// ★ 主组件：机械剑齿虎 (修复 useFrame 物理访问)
// =====================================================================
export default function SecondPhaseBoss({ position, id }) {
  const rigidBody = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const updateEnemy = useGameStore((state) => state.updateEnemy);
  const damageEnemy = useGameStore((state) => state.damageEnemy);
  const takeDamage = useGameStore((state) => state.takeDamage);
  const addSparks = useGameStore((state) => state.addSparks);
  const setGameState = useGameStore((state) => state.setGameState);

  const headRef = useRef();
  const jawRef = useRef();
  const mouthRef = useRef();
  const eyeLRef = useRef();
  const eyeRRef = useRef();
  const wingLRef = useRef();
  const wingRRef = useRef();
  const tailRef = useRef();
  const spineRef = useRef();
  const legFL = useRef();
  const legFR = useRef();
  const legBL = useRef();
  const legBR = useRef();

  const [rockets, setRockets] = useState([]);
  const [explosions, setExplosions] = useState([]);
  const [bullets, setBullets] = useState([]);
  const [isDead, setIsDead] = useState(false);
  const [actionState, setActionState] = useState("chase");
  const [laserActive, setLaserActive] = useState(false);

  const globalTimer = useRef(0);
  const tailTimer = useRef(0);
  const bulletInterval = useRef(0);
  const objectIdCounter = useRef(0);

  useEffect(() => {
    updateEnemy(id, { hp: TIGER_HP, maxHp: TIGER_HP });
  }, []); // eslint-disable-line

  useFrame((state, delta) => {
    if (!rigidBody.current || isDead) return;
    const { enemies, isPaused, playerRef } = useGameStore.getState();
    if (isPaused) return;

    // === 关键修复：用 Try-Catch 包裹物理逻辑 ===
    try {
      // === 1. 胜利判定 ===
      if (enemies[id]?.hp <= 0) {
        setIsDead(true);
        const deadPos = rigidBody.current.translation();
        audio.playExplosion(true);

        for (let i = 0; i < 5; i++) {
          setTimeout(() => {
            setExplosions((prev) => [
              ...prev,
              {
                id: objectIdCounter.current++,
                position: [
                  deadPos.x + (Math.random() - 0.5) * 5,
                  deadPos.y + i * 2,
                  deadPos.z + (Math.random() - 0.5) * 5,
                ],
              },
            ]);
            if (i % 2 === 0) audio.playExplosion(false);
          }, i * 200);
        }
        setTimeout(() => setGameState("victory"), 2000);
        return;
      }

      // === 2. 玩家定位 ===
      const bossPos = rigidBody.current.translation();
      const bossVec = new THREE.Vector3(bossPos.x, bossPos.y, bossPos.z);

      let targetVec = new THREE.Vector3(0, 0, 0);
      if (playerRef && playerRef.current) {
        const p = playerRef.current.translation();
        targetVec.set(p.x, p.y, p.z);
      }

      const distToPlayer = bossVec.distanceTo(targetVec);
      const dirToPlayer = new THREE.Vector3()
        .subVectors(targetVec, bossVec)
        .normalize();
      const bossForward = new THREE.Vector3(0, 0, 1).applyQuaternion(
        rigidBody.current.rotation()
      );
      const isPlayerBehind = bossForward.dot(dirToPlayer) < -0.2;

      globalTimer.current += delta;
      tailTimer.current += delta;

      if (
        actionState === "chase" &&
        isPlayerBehind &&
        distToPlayer < 12.0 &&
        tailTimer.current > TAIL_COOLDOWN
      ) {
        performTailSwipe();
      } else if (
        actionState === "chase" &&
        globalTimer.current > ATTACK_COOLDOWN
      ) {
        const rand = Math.random();
        if (rand < 0.4) performBulletAttack(targetVec);
        else if (rand < 0.7) performRocketAttack(targetVec);
        else performLaserAttack(targetVec);
        globalTimer.current = 0;
      }

      if (actionState === "chase") {
        rigidBody.current.setLinvel(
          {
            x: dirToPlayer.x * TIGER_SPEED,
            y: rigidBody.current.linvel().y,
            z: dirToPlayer.z * TIGER_SPEED,
          },
          true
        );
        dummy.position.copy(bossVec);
        dummy.lookAt(targetVec.x, bossVec.y, targetVec.z);
        const currentQ = new THREE.Quaternion().copy(
          rigidBody.current.rotation()
        );
        rigidBody.current.setRotation(
          currentQ.slerp(dummy.quaternion, TURN_SPEED),
          true
        );
        animateRunning(state.clock.elapsedTime);
        animateWings(false, state.clock.elapsedTime);
      } else {
        rigidBody.current.setLinvel(
          { x: 0, y: rigidBody.current.linvel().y, z: 0 },
          true
        );
        if (actionState === "tail_swipe")
          animateTailSwipe(state.clock.elapsedTime);
        if (actionState === "laser")
          animateWings(true, state.clock.elapsedTime);
        if (actionState === "bullet") handleBulletFiring(delta, targetVec);
        if (actionState !== "tail_swipe") {
          dummy.position.copy(bossVec);
          dummy.lookAt(targetVec.x, bossVec.y, targetVec.z);
          const currentQ = new THREE.Quaternion().copy(
            rigidBody.current.rotation()
          );
          rigidBody.current.setRotation(
            currentQ.slerp(dummy.quaternion, 0.05),
            true
          );
        }
        resetLimbs();
      }
    } catch (e) {
      // 忽略物理错误
    }
  });

  const animateRunning = (t) => {
    const speed = 25;
    if (legFL.current) legFL.current.rotation.x = Math.sin(t * speed) * 0.8;
    if (legFR.current)
      legFR.current.rotation.x = Math.sin(t * speed + 0.5) * 0.8;
    if (legBL.current) legBL.current.rotation.x = Math.cos(t * speed) * 0.9;
    if (legBR.current)
      legBR.current.rotation.x = Math.cos(t * speed + 0.5) * 0.9;
    if (spineRef.current)
      spineRef.current.position.y = 2.0 + Math.sin(t * speed * 2) * 0.05;
  };
  const resetLimbs = () => {
    [legFL, legFR, legBL, legBR].forEach((ref) => {
      if (ref.current)
        ref.current.rotation.x = THREE.MathUtils.lerp(
          ref.current.rotation.x,
          0,
          0.1
        );
    });
  };
  const animateTailSwipe = (t) => {
    if (tailRef.current) tailRef.current.rotation.y = Math.sin(t * 30) * 2.5;
  };
  const animateWings = (isAttacking, t) => {
    if (!wingLRef.current || !wingRRef.current) return;
    const targetZ = isAttacking ? 0.5 : 2.5;
    wingLRef.current.rotation.z = THREE.MathUtils.lerp(
      wingLRef.current.rotation.z,
      -targetZ,
      0.1
    );
    wingRRef.current.rotation.z = THREE.MathUtils.lerp(
      wingRRef.current.rotation.z,
      targetZ,
      0.1
    );
    if (isAttacking) {
      wingLRef.current.position.y = 1.0 + Math.sin(t * 50) * 0.05;
      wingRRef.current.position.y = 1.0 + Math.sin(t * 50) * 0.05;
    }
  };

  const performTailSwipe = () => {
    setActionState("tail_swipe");
    tailTimer.current = 0;
    setTimeout(() => {
      const { playerRef } = useGameStore.getState();
      if (playerRef?.current) {
        try {
          const p = playerRef.current.translation();
          const b = rigidBody.current.translation();
          if (
            new THREE.Vector3(p.x, p.y, p.z).distanceTo(
              new THREE.Vector3(b.x, b.y, b.z)
            ) < 12.0
          ) {
            takeDamage(15);
            addSparks([p.x, p.y + 1, p.z], 15);
            audio.playExplosion(false);
          }
        } catch (e) {}
      }
    }, 400);
    setTimeout(() => setActionState("chase"), 800);
  };

  const performRocketAttack = (targetPos) => {
    setActionState("rocket");
    console.log("BOSS: 毁灭火箭!");
    setTimeout(() => {
      if (!mouthRef.current) return;
      const startPos = new THREE.Vector3();
      mouthRef.current.getWorldPosition(startPos);
      startPos.y -= 0.5;
      startPos.add(
        new THREE.Vector3(0, 0, 2).applyQuaternion(headRef.current.quaternion)
      );
      const aimDir = new THREE.Vector3()
        .subVectors(targetPos, startPos)
        .normalize();
      setRockets((prev) => [
        ...prev,
        {
          id: objectIdCounter.current++,
          position: [startPos.x, startPos.y, startPos.z],
          direction: aimDir,
        },
      ]);
      addSparks([startPos.x, startPos.y, startPos.z], 20);
      audio.playRocketLaunch();
      setTimeout(() => setActionState("chase"), 800);
    }, 1000);
  };

  const performLaserAttack = (targetPos) => {
    setActionState("laser");
    console.log("BOSS: 铁翼激光!");
    audio.playLaser();
    setTimeout(() => {
      setLaserActive(true);
      const checkDamage = setInterval(() => {
        const { playerRef } = useGameStore.getState();
        if (playerRef?.current) {
          try {
            takeDamage(1);
            const p = playerRef.current.translation();
            addSparks([p.x, p.y + 1, p.z], 3);
          } catch (e) {}
        }
      }, 200);
      setTimeout(() => {
        clearInterval(checkDamage);
        setLaserActive(false);
        setActionState("chase");
      }, 1500);
    }, 800);
  };

  const performBulletAttack = () => {
    setActionState("bullet");
    console.log("BOSS: 机枪扫射!");
    setTimeout(() => setActionState("chase"), 2000);
  };

  const handleBulletFiring = (delta, targetPos) => {
    bulletInterval.current += delta;
    if (bulletInterval.current > 0.1) {
      bulletInterval.current = 0;
      if (!eyeLRef.current || !eyeRRef.current) return;
      if (Math.random() > 0.5) audio.playShoot();
      const eyes = [eyeLRef, eyeRRef];
      eyes.forEach((eye) => {
        const startPos = new THREE.Vector3();
        eye.current.getWorldPosition(startPos);
        const aimDir = new THREE.Vector3()
          .subVectors(targetPos, startPos)
          .normalize();
        aimDir.x += (Math.random() - 0.5) * 0.1;
        aimDir.y += (Math.random() - 0.5) * 0.1;
        setBullets((prev) => [
          ...prev,
          {
            id: objectIdCounter.current++,
            position: [startPos.x, startPos.y, startPos.z],
            direction: aimDir,
          },
        ]);
      });
    }
  };

  const handleRocketExplode = (rId, pos) => {
    setRockets((prev) => prev.filter((r) => r.id !== rId));
    if (pos) {
      setExplosions((prev) => [
        ...prev,
        { id: objectIdCounter.current++, position: [pos.x, pos.y, pos.z] },
      ]);
      audio.playExplosion(true);
      const { playerRef } = useGameStore.getState();
      if (playerRef?.current) {
        try {
          const p = playerRef.current.translation();
          const dist = new THREE.Vector3(pos.x, pos.y, pos.z).distanceTo(
            new THREE.Vector3(p.x, p.y, p.z)
          );
          if (dist < 7.0) takeDamage(8);
        } catch (e) {}
      }
    }
  };

  const handleCollision = (payload) => {
    if (useGameStore.getState().isPaused) return;
    if (payload.other.rigidBodyObject) {
      const name = payload.other.rigidBodyObject.name;
      if (
        name === "playerBullet" ||
        payload.other.rigidBodyObject.userData?.isBullet
      ) {
        damageEnemy(id, 6);
        try {
          if (rigidBody.current) {
            const h = rigidBody.current.translation();
            addSparks([h.x, h.y + 2, h.z], 2);
          }
        } catch (e) {}
      }
    }
  };

  if (isDead && explosions.length === 0) return null;

  return (
    <>
      {rockets.map((r) => (
        <DoomRocket
          key={r.id}
          position={r.position}
          direction={r.direction}
          onExplode={(p) => handleRocketExplode(r.id, p)}
        />
      ))}
      {explosions.map((e) => (
        <MassiveExplosion
          key={e.id}
          position={e.position}
          onEnd={() => setExplosions((p) => p.filter((x) => x.id !== e.id))}
        />
      ))}
      {bullets.map((b) => (
        <EyeBullet
          key={b.id}
          position={b.position}
          direction={b.direction}
          onRemove={() => setBullets((p) => p.filter((x) => x.id !== b.id))}
        />
      ))}

      <RigidBody
        ref={rigidBody}
        position={position}
        type="dynamic"
        colliders={false}
        lockRotations
        name="boss"
        mass={8000}
        onIntersectionEnter={handleCollision}
      >
        <CapsuleCollider args={[2.0, 2.0]} position={[0, 2.0, 0]} />

        <group scale={[2.0, 2.0, 2.0]}>
          <group ref={spineRef} position={[0, 2.0, 0]}>
            <mesh position={[0, 0, 0.8]} castShadow>
              <boxGeometry args={[1.6, 1.4, 2.0]} />
              <meshStandardMaterial
                color="#0a0a0a"
                metalness={0.9}
                roughness={0.3}
              />
            </mesh>
            <mesh position={[0, 0.1, -1.0]}>
              <boxGeometry args={[1.2, 1.0, 2.0]} />
              <meshStandardMaterial color="#111" />
            </mesh>

            <group ref={headRef} position={[0, 0.5, 2.0]}>
              <mesh castShadow>
                <boxGeometry args={[1.2, 1.0, 1.4]} />
                <meshStandardMaterial color="#222" />
              </mesh>
              <group ref={eyeLRef} position={[0.4, 0.2, 0.71]}>
                <boxGeometry args={[0.2, 0.1, 0.1]} />
                <meshStandardMaterial
                  color={actionState === "bullet" ? "yellow" : "#ff0000"}
                  toneMapped={false}
                  emissive={actionState === "bullet" ? "yellow" : "red"}
                />
              </group>
              <group ref={eyeRRef} position={[-0.4, 0.2, 0.71]}>
                <boxGeometry args={[0.2, 0.1, 0.1]} />
                <meshStandardMaterial
                  color={actionState === "bullet" ? "yellow" : "#ff0000"}
                  toneMapped={false}
                  emissive={actionState === "bullet" ? "yellow" : "red"}
                />
              </group>
              <mesh position={[0.4, -0.4, 0.7]} rotation={[Math.PI, 0, 0]}>
                <coneGeometry args={[0.1, 0.8, 8]} />
                <meshStandardMaterial color="#eee" metalness={0.5} />
              </mesh>
              <mesh position={[-0.4, -0.4, 0.7]} rotation={[Math.PI, 0, 0]}>
                <coneGeometry args={[0.1, 0.8, 8]} />
                <meshStandardMaterial color="#eee" metalness={0.5} />
              </mesh>
              <group ref={jawRef} position={[0, -0.4, 0.2]}>
                <mesh position={[0, 0, 0.4]}>
                  <boxGeometry args={[0.8, 0.2, 1.0]} />
                  <meshStandardMaterial color="#333" />
                </mesh>
                <group ref={mouthRef} position={[0, 0.2, 0.8]} />
              </group>
            </group>

            <group position={[0, 0.8, 0.5]}>
              <group
                ref={wingLRef}
                position={[-0.8, 0, 0]}
                rotation={[0, 0, 2.5]}
              >
                <mesh position={[-1.5, 0, 0]}>
                  <boxGeometry args={[3.0, 0.1, 1.0]} />
                  <meshStandardMaterial color="#333" metalness={0.8} />
                </mesh>
                <mesh position={[-3.0, 0, 0.5]}>
                  <boxGeometry args={[0.2, 0.2, 1.0]} />
                  <meshStandardMaterial color="#00ffff" toneMapped={false} />
                </mesh>
              </group>
              <group
                ref={wingRRef}
                position={[0.8, 0, 0]}
                rotation={[0, 0, -2.5]}
              >
                <mesh position={[1.5, 0, 0]}>
                  <boxGeometry args={[3.0, 0.1, 1.0]} />
                  <meshStandardMaterial color="#333" metalness={0.8} />
                </mesh>
                <mesh position={[3.0, 0, 0.5]}>
                  <boxGeometry args={[0.2, 0.2, 1.0]} />
                  <meshStandardMaterial color="#00ffff" toneMapped={false} />
                </mesh>
              </group>
            </group>

            <group ref={tailRef} position={[0, 0.5, -2.0]}>
              <mesh position={[0, 0, -1.5]} rotation={[-0.1, 0, 0]}>
                <boxGeometry args={[0.3, 0.3, 3.0]} />
                <meshStandardMaterial color="#444" />
              </mesh>
              <mesh position={[0, 0, -3.0]} rotation={[0, Math.PI / 2, 0]}>
                <boxGeometry args={[1.2, 0.1, 0.8]} />
                <meshStandardMaterial
                  color={actionState === "tail_swipe" ? "#ffaa00" : "#888"}
                  toneMapped={false}
                />
              </mesh>
            </group>
          </group>

          <group ref={legFL} position={[-1.0, 1.5, 1.2]}>
            <mesh position={[0, -0.8, 0]} rotation={[0.2, 0, 0]}>
              <boxGeometry args={[0.5, 1.8, 0.6]} />
              <meshStandardMaterial color="#333" />
            </mesh>
            <mesh position={[0, -1.8, 0.2]}>
              <boxGeometry args={[0.6, 0.4, 0.8]} />
              <meshStandardMaterial color="#111" />
            </mesh>
          </group>
          <group ref={legFR} position={[1.0, 1.5, 1.2]}>
            <mesh position={[0, -0.8, 0]} rotation={[0.2, 0, 0]}>
              <boxGeometry args={[0.5, 1.8, 0.6]} />
              <meshStandardMaterial color="#333" />
            </mesh>
            <mesh position={[0, -1.8, 0.2]}>
              <boxGeometry args={[0.6, 0.4, 0.8]} />
              <meshStandardMaterial color="#111" />
            </mesh>
          </group>
          <group ref={legBL} position={[-1.0, 1.5, -1.0]}>
            <mesh position={[0, -0.8, 0]} rotation={[-0.2, 0, 0]}>
              <boxGeometry args={[0.6, 2.0, 0.8]} />
              <meshStandardMaterial color="#333" />
            </mesh>
            <mesh position={[0, -1.8, 0.2]}>
              <boxGeometry args={[0.7, 0.4, 0.9]} />
              <meshStandardMaterial color="#111" />
            </mesh>
          </group>
          <group ref={legBR} position={[1.0, 1.5, -1.0]}>
            <mesh position={[0, -0.8, 0]} rotation={[-0.2, 0, 0]}>
              <boxGeometry args={[0.6, 2.0, 0.8]} />
              <meshStandardMaterial color="#333" />
            </mesh>
            <mesh position={[0, -1.8, 0.2]}>
              <boxGeometry args={[0.7, 0.4, 0.9]} />
              <meshStandardMaterial color="#111" />
            </mesh>
          </group>
        </group>
      </RigidBody>

      {laserActive && wingLRef.current && wingRRef.current && (
        <group>
          <WingLaser
            start={[
              rigidBody.current.translation().x - 6,
              rigidBody.current.translation().y + 4,
              rigidBody.current.translation().z,
            ]}
            end={[
              useGameStore.getState().playerRef?.current?.translation().x || 0,
              useGameStore.getState().playerRef?.current?.translation().y || 0,
              useGameStore.getState().playerRef?.current?.translation().z || 0,
            ]}
          />
          <WingLaser
            start={[
              rigidBody.current.translation().x + 6,
              rigidBody.current.translation().y + 4,
              rigidBody.current.translation().z,
            ]}
            end={[
              useGameStore.getState().playerRef?.current?.translation().x || 0,
              useGameStore.getState().playerRef?.current?.translation().y || 0,
              useGameStore.getState().playerRef?.current?.translation().z || 0,
            ]}
          />
        </group>
      )}
    </>
  );
}
