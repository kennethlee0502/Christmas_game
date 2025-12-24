import React, { useRef, useState, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import {
  RigidBody,
  CuboidCollider,
  BallCollider,
  CapsuleCollider,
} from "@react-three/rapier";
import { Html } from "@react-three/drei";
import { useGameStore } from "../stores/useGameStore";
import { audio } from "../systems/AudioEngine3"; // <--- 1. 引入音频
import * as THREE from "three";
import SecondPhaseBoss from "./SecondPhaseBoss";

const MAX_BOSS_HEALTH = 4000;
const WALK_SPEED = 2.0;
const FINGER_COOLDOWN = 0.15;
const BULLET_SPEED = 22;
const CANNON_COOLDOWN = 10.0;
const CANNON_SPEED = 25;

const AgentKAvatar = () => {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const C = {
      RED: "#d32f2f",
      WHITE: "#ffffff",
      WHITE_D: "#cccccc",
      BLACK: "#000000",
      GOLD: "#ffca28",
      SKIN: "#ffcc80",
      GUN: "#607d8b",
      GUN_D: "#455a64",
    };
    const D = {
      rect: (ctx, x, y, w, h, color) => {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w, h);
      },
    };
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#000055";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const p = 2;
    const ox = 16;
    const oy = 8;
    D.rect(ctx, ox + 2 * p, oy + 12 * p, 12 * p, 10 * p, C.RED);
    D.rect(ctx, ox + 7 * p, oy + 12 * p, 2 * p, 10 * p, C.WHITE);
    D.rect(ctx, ox + 2 * p, oy + 17 * p, 12 * p, 2 * p, C.BLACK);
    D.rect(ctx, ox + 7 * p, oy + 17 * p, 2 * p, 2 * p, C.GOLD);
    D.rect(ctx, ox + 4 * p, oy + 4 * p, 8 * p, 8 * p, C.SKIN);
    D.rect(ctx, ox + 4 * p, oy + 6 * p, 8 * p, 3 * p, C.BLACK);
    D.rect(ctx, ox + 5 * p, oy + 6 * p, 2 * p, 1 * p, C.WHITE_D);
    D.rect(ctx, ox + 3 * p, oy + 2 * p, 10 * p, 2 * p, C.WHITE);
    D.rect(ctx, ox + 4 * p, oy + 0 * p, 6 * p, 2 * p, C.RED);
    D.rect(ctx, ox + 12 * p, oy + 1 * p, 3 * p, 3 * p, C.WHITE);
    D.rect(ctx, ox + 13 * p, oy + 15 * p, 6 * p, 4 * p, C.GUN);
    D.rect(ctx, ox + 15 * p, oy + 13 * p, 8 * p, 3 * p, C.GUN_D);
    D.rect(ctx, ox + 21 * p, oy + 14 * p, 2 * p, 2 * p, C.BLACK);
  }, []);
  return (
    <canvas
      ref={canvasRef}
      width={68}
      height={68}
      style={{
        width: "160px",
        height: "160px",
        border: "4px solid white",
        imageRendering: "pixelated",
        marginRight: "30px",
        backgroundColor: "#000",
        flexShrink: 0,
      }}
    />
  );
};

const RetroDialogue = ({ text, onNext }) => {
  const [displayedText, setDisplayedText] = useState("");
  const [charIndex, setCharIndex] = useState(0);
  useEffect(() => {
    if (charIndex < text.length) {
      const timer = setTimeout(() => {
        setDisplayedText((prev) => prev + text[charIndex]);
        setCharIndex((prev) => prev + 1);
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [charIndex, text]);
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === "Space" || e.code === "Enter") {
        if (charIndex < text.length) {
          setDisplayedText(text);
          setCharIndex(text.length);
        } else {
          onNext();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [charIndex, text, onNext]);
  return (
    <Html fullscreen zIndexRange={[1000, 0]}>
      <div
        style={{
          position: "absolute",
          bottom: "10%",
          left: "50%",
          transform: "translateX(-50%)",
          width: "85%",
          maxWidth: "900px",
          height: "220px",
          backgroundColor: "#0000aa",
          border: "4px double white",
          display: "flex",
          alignItems: "center",
          padding: "25px",
          boxShadow: "0 0 0 4px #000, 10px 10px 0px rgba(0,0,0,0.5)",
          fontFamily: '"Courier New", Courier, monospace',
          color: "white",
          userSelect: "none",
        }}
      >
        <AgentKAvatar />
        <div
          style={{
            flex: 1,
            position: "relative",
            height: "100%",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <h3
            style={{
              margin: "0 0 15px 0",
              color: "#ffff55",
              textShadow: "2px 2px #000",
              fontSize: "28px",
            }}
          >
            AGENT K:
          </h3>
          <p
            style={{
              margin: 0,
              fontSize: "28px",
              lineHeight: "1.4",
              fontWeight: "bold",
              textShadow: "2px 2px #000",
              flex: 1,
            }}
          >
            {displayedText}
            <span style={{ animation: "blink 1s infinite" }}>_</span>
          </p>
          {charIndex >= text.length && (
            <div
              style={{
                alignSelf: "flex-end",
                fontSize: "18px",
                animation: "blink 0.5s infinite",
                color: "#ffff55",
              }}
            >
              ▼ PRESS SPACE TO CONTINUE
            </div>
          )}
        </div>
        <style>{`@keyframes blink { 50% { opacity: 0; } }`}</style>
      </div>
    </Html>
  );
};

const ExplosionShockwave = ({ position, onEnd }) => {
  const ref = useRef();
  useFrame((state, delta) => {
    if (ref.current) {
      ref.current.scale.addScalar(15 * delta);
      ref.current.material.opacity -= delta * 1.5;
      if (ref.current.material.opacity < 0.5)
        ref.current.material.color.set("red");
      if (ref.current.material.opacity <= 0) onEnd();
    }
  });
  return (
    <group position={position}>
      <mesh ref={ref}>
        <sphereGeometry args={[1, 32, 32]} />
        <meshBasicMaterial
          color="#ffffaa"
          transparent
          opacity={1}
          toneMapped={false}
        />
      </mesh>
      <pointLight color="#ffaa00" intensity={10} distance={20} decay={2} />
    </group>
  );
};

const RocketTrail = () => {
  const particles = useMemo(
    () =>
      new Array(15)
        .fill(0)
        .map(() => ({ offset: Math.random(), speed: 3 + Math.random() * 2 })),
    []
  );
  const group = useRef();
  useFrame((state) => {
    if (!group.current) return;
    const t = state.clock.elapsedTime;
    group.current.children.forEach((mesh, i) => {
      const p = particles[i];
      const cycle = (t * p.speed + p.offset) % 1;
      mesh.scale.setScalar(1.0 - cycle);
      mesh.position.z = 1.5 + cycle * 4;
      mesh.material.opacity = (1.0 - cycle) * 0.8;
    });
  });
  return (
    <group ref={group} rotation={[Math.PI, 0, 0]}>
      {particles.map((_, i) => (
        <mesh key={i}>
          <boxGeometry args={[0.2, 0.2, 0.2]} />
          <meshBasicMaterial
            color={i % 3 === 0 ? "#ff0000" : "orange"}
            transparent
          />
        </mesh>
      ))}
    </group>
  );
};

// === 子弹音效 (可选) ===
const BossBullet = ({ position, direction, onHit }) => {
  const ref = useRef();
  useEffect(() => {
    if (ref.current)
      try {
        ref.current.setLinvel(
          {
            x: direction.x * BULLET_SPEED,
            y: direction.y * BULLET_SPEED,
            z: direction.z * BULLET_SPEED,
          },
          true
        );
      } catch (e) {}
  }, []);
  useEffect(() => {
    const t = setTimeout(() => onHit(null), 2000);
    return () => clearTimeout(t);
  }, []);
  return (
    <RigidBody
      ref={ref}
      position={position}
      gravityScale={0}
      sensor
      name="bossBullet"
      onIntersectionEnter={(p) => {
        const t = p.other.rigidBodyObject;
        if (!t || ["boss", "bossBullet", "bossRocket"].includes(t.name)) return;
        const playerRef = useGameStore.getState().playerRef;
        let isPlayerHit = t.name === "player";
        if (playerRef?.current && !isPlayerHit) {
          const dist = new THREE.Vector3()
            .copy(playerRef.current.translation())
            .distanceTo(new THREE.Vector3().copy(ref.current.translation()));
          if (dist < 2.0) isPlayerHit = true;
        }
        onHit(isPlayerHit);
      }}
    >
      <BallCollider args={[0.3]} />
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.15, 0.15, 0.8, 8]} />
        <meshBasicMaterial color="#ff00ff" toneMapped={false} />
      </mesh>
    </RigidBody>
  );
};

// === 2. Boss 火箭 (添加爆炸音效) ===
const BossRocket = ({ position, direction, onExplode }) => {
  const ref = useRef();
  useEffect(() => {
    if (ref.current) {
      try {
        ref.current.setLinvel(
          {
            x: direction.x * CANNON_SPEED,
            y: direction.y * CANNON_SPEED,
            z: direction.z * CANNON_SPEED,
          },
          true
        );
        const dummy = new THREE.Object3D();
        dummy.position.set(0, 0, 0);
        dummy.lookAt(direction.x, direction.y, direction.z);
        ref.current.setRotation(dummy.quaternion, true);
      } catch (e) {}
    }
  }, []);
  useEffect(() => {
    const t = setTimeout(() => onExplode(ref.current?.translation()), 4000);
    return () => clearTimeout(t);
  }, []);

  return (
    <RigidBody
      ref={ref}
      position={position}
      gravityScale={0}
      sensor
      name="bossRocket"
      onIntersectionEnter={(p) => {
        const t = p.other.rigidBodyObject;
        if (!t || ["boss", "bossBullet", "bossRocket"].includes(t.name)) return;
        // 碰撞爆炸
        try {
          onExplode(ref.current.translation());
          audio.playExplosion(true); // <--- 播放爆炸音效
        } catch (e) {
          onExplode(null);
        }
      }}
    >
      <BallCollider args={[0.5]} />
      <group>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.35, 0.35, 1.8, 16]} />
          <meshStandardMaterial color="#222" />
        </mesh>
        <mesh position={[0, 0, 1.0]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.35, 0.8, 16]} />
          <meshStandardMaterial color="#880000" emissive="#330000" />
        </mesh>
        <group position={[0, 0, -1.2]}>
          <RocketTrail />
          <pointLight color="orange" intensity={5} distance={8} decay={2} />
        </group>
      </group>
    </RigidBody>
  );
};

const PhaseOneMech = ({ position, id, onPhaseComplete }) => {
  const ref = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const leftLegRef = useRef();
  const rightLegRef = useRef();
  const armsGroupRef = useRef();
  const leftGunTipRef = useRef();
  const rightGunTipRef = useRef();
  const leftCannonTipRef = useRef();
  const rightCannonTipRef = useRef();

  const isDeadTriggered = useRef(false);
  const cannonTimeoutRef = useRef(null);

  const updateEnemy = useGameStore((state) => state.updateEnemy);
  const damageEnemy = useGameStore((state) => state.damageEnemy);
  const takeDamage = useGameStore((state) => state.takeDamage);
  const addSparks = useGameStore((state) => state.addSparks);
  const playerRef = useGameStore((state) => state.playerRef);
  const isPaused = useGameStore((state) => state.isPaused);

  const [bullets, setBullets] = useState([]);
  const [cannonBalls, setCannonBalls] = useState([]);
  const [isChargingCannon, setIsChargingCannon] = useState(false);
  const fingerTimer = useRef(0);
  const cannonTimer = useRef(0);
  const objectIdCounter = useRef(0);

  useEffect(() => {
    isDeadTriggered.current = false;
    updateEnemy(id, { hp: MAX_BOSS_HEALTH, maxHp: MAX_BOSS_HEALTH });
    return () => {
      if (cannonTimeoutRef.current) clearTimeout(cannonTimeoutRef.current);
    };
  }, []);

  useFrame((state, delta) => {
    if (!ref.current || isPaused) return;
    if (isDeadTriggered.current) return;

    try {
      const store = useGameStore.getState();
      const bossData = store.enemies ? store.enemies[id] : null;

      if (bossData && bossData.hp <= 0) {
        isDeadTriggered.current = true;
        if (cannonTimeoutRef.current) clearTimeout(cannonTimeoutRef.current);
        onPhaseComplete(ref.current.translation());
        return;
      }

      if (playerRef && playerRef.current) {
        const myPos = ref.current.translation();
        const targetPos = playerRef.current.translation();
        const aimPos = new THREE.Vector3(
          targetPos.x,
          targetPos.y + 1.2,
          targetPos.z
        );
        const time = state.clock.elapsedTime;

        if (!isChargingCannon) {
          const moveDir = new THREE.Vector3()
            .subVectors(
              new THREE.Vector3(targetPos.x, 0, targetPos.z),
              new THREE.Vector3(myPos.x, 0, myPos.z)
            )
            .normalize();
          ref.current.setLinvel(
            {
              x: moveDir.x * WALK_SPEED,
              y: ref.current.linvel().y,
              z: moveDir.z * WALK_SPEED,
            },
            true
          );
          if (leftLegRef.current && rightLegRef.current) {
            leftLegRef.current.rotation.x = Math.sin(time * 3) * 0.5;
            rightLegRef.current.rotation.x = Math.sin(time * 3 + Math.PI) * 0.5;
          }
        } else {
          ref.current.setLinvel(
            { x: 0, y: ref.current.linvel().y, z: 0 },
            true
          );
        }

        dummy.position.set(myPos.x, myPos.y, myPos.z);
        dummy.lookAt(targetPos.x, myPos.y, targetPos.z);
        ref.current.setRotation(dummy.quaternion, true);

        if (armsGroupRef.current) {
          const heightDiff = aimPos.y - (myPos.y + 7.5);
          const dist = new THREE.Vector3(myPos.x, 0, myPos.z).distanceTo(
            new THREE.Vector3(targetPos.x, 0, targetPos.z)
          );
          armsGroupRef.current.rotation.x = -Math.max(
            Math.min(Math.atan2(heightDiff, dist), 0.5),
            -0.5
          );
        }

        fingerTimer.current += delta;
        cannonTimer.current += delta;

        if (
          fingerTimer.current > FINGER_COOLDOWN &&
          !isChargingCannon &&
          leftGunTipRef.current &&
          rightGunTipRef.current
        ) {
          fingerTimer.current = 0;
          spawnBullets(aimPos);
        }
        if (
          cannonTimer.current > CANNON_COOLDOWN &&
          leftCannonTipRef.current &&
          rightCannonTipRef.current
        ) {
          cannonTimer.current = 0;
          startCannonAttack(aimPos);
        }
      }
    } catch (e) {}
  });

  const spawnBullets = (targetPos) => {
    if (!leftGunTipRef.current || !rightGunTipRef.current) return;
    // === 3. 播放射击音效 ===
    if (Math.random() > 0.5) audio.playShoot();

    const lPos = new THREE.Vector3();
    leftGunTipRef.current.getWorldPosition(lPos);
    const rPos = new THREE.Vector3();
    rightGunTipRef.current.getWorldPosition(rPos);
    const dL = new THREE.Vector3()
      .subVectors(targetPos, lPos)
      .normalize()
      .addScalar((Math.random() - 0.5) * 0.08);
    const dR = new THREE.Vector3()
      .subVectors(targetPos, rPos)
      .normalize()
      .addScalar((Math.random() - 0.5) * 0.08);
    setBullets((p) => [
      ...p,
      {
        id: objectIdCounter.current++,
        position: [lPos.x, lPos.y, lPos.z],
        direction: dL,
      },
      {
        id: objectIdCounter.current++,
        position: [rPos.x, rPos.y, rPos.z],
        direction: dR,
      },
    ]);
  };

  const startCannonAttack = (targetPos) => {
    setIsChargingCannon(true);
    cannonTimeoutRef.current = setTimeout(() => {
      if (
        !leftCannonTipRef.current ||
        !rightCannonTipRef.current ||
        isDeadTriggered.current
      )
        return;

      // === 4. 播放导弹发射音效 ===
      audio.playRocketLaunch();

      setIsChargingCannon(false);
      const lPos = new THREE.Vector3();
      leftCannonTipRef.current.getWorldPosition(lPos);
      const rPos = new THREE.Vector3();
      rightCannonTipRef.current.getWorldPosition(rPos);
      const pRef = useGameStore.getState().playerRef;
      let finalT = targetPos;
      if (pRef?.current) {
        const t = pRef.current.translation();
        finalT = new THREE.Vector3(t.x, t.y + 1, t.z);
      }
      const dL = new THREE.Vector3().subVectors(finalT, lPos).normalize();
      const dR = new THREE.Vector3().subVectors(finalT, rPos).normalize();
      setCannonBalls((p) => [
        ...p,
        {
          id: objectIdCounter.current++,
          position: [lPos.x, lPos.y, lPos.z],
          direction: dL,
        },
        {
          id: objectIdCounter.current++,
          position: [rPos.x, rPos.y, rPos.z],
          direction: dR,
        },
      ]);
    }, 1000);
  };

  const handleIntersection = (payload) => {
    if (useGameStore.getState().isPaused) return;
    if (payload.other.rigidBodyObject) {
      const objName = payload.other.rigidBodyObject.name;
      if (
        objName === "playerBullet" ||
        payload.other.rigidBodyObject.userData?.isBullet
      ) {
        damageEnemy(id, 8);
        try {
          if (ref.current) {
            const h = ref.current.translation();
            addSparks([h.x, h.y + 3, h.z], 3);
          }
        } catch (e) {}
      }
    }
  };

  return (
    <>
      {bullets.map((b) => (
        <BossBullet
          key={b.id}
          {...b}
          onHit={(h) => {
            setBullets((prev) => prev.filter((x) => x.id !== b.id));
            if (h) {
              takeDamage(2);
              const p = playerRef?.current?.translation();
              if (p) addSparks([p.x, p.y + 1.5, p.z], 3);
            }
          }}
        />
      ))}
      {cannonBalls.map((b) => (
        <BossRocket
          key={b.id}
          {...b}
          onExplode={(p) => {
            setCannonBalls((prev) => prev.filter((x) => x.id !== b.id));
            if (p) {
              addSparks([p.x, p.y, p.z], 100);
              const pPos = playerRef?.current?.translation();
              if (
                pPos &&
                new THREE.Vector3(p.x, p.y, p.z).distanceTo(
                  new THREE.Vector3(pPos.x, pPos.y, pPos.z)
                ) < 8.0
              )
                takeDamage(8);
            }
          }}
        />
      ))}

      <RigidBody
        ref={ref}
        type="dynamic"
        position={position}
        colliders={false}
        enabledRotations={[false, true, false]}
        onIntersectionEnter={handleIntersection}
        name="boss"
        mass={10000}
        lockRotations
        friction={0}
      >
        <CuboidCollider args={[2.5, 5.5, 2.5]} position={[0, 5.5, 0]} />
        <group>
          <mesh castShadow position={[0, 7, 0]}>
            <boxGeometry args={[5, 5, 3.5]} />
            <meshStandardMaterial
              color="#110000"
              metalness={0.8}
              roughness={0.5}
            />
          </mesh>
          <mesh position={[0, 7, 1.8]}>
            <circleGeometry args={[1.0, 32]} />
            <meshBasicMaterial
              color={isChargingCannon ? "#ff5500" : "#aa0000"}
              toneMapped={false}
            />
          </mesh>
          <group position={[0, 10, 0]}>
            <mesh castShadow>
              <boxGeometry args={[2, 1.5, 2]} />
              <meshStandardMaterial color="#222" />
            </mesh>
            <mesh position={[0, 0, 1.05]} rotation={[0, 0, Math.PI / 4]}>
              <boxGeometry args={[1.2, 0.2, 0.1]} />
              <meshBasicMaterial color="red" toneMapped={false} />
            </mesh>
            <mesh position={[0, 0, 1.05]} rotation={[0, 0, -Math.PI / 4]}>
              <boxGeometry args={[1.2, 0.2, 0.1]} />
              <meshBasicMaterial color="red" toneMapped={false} />
            </mesh>
          </group>
          <group ref={armsGroupRef} position={[0, 8, 0]}>
            <group position={[-3.5, 0, 1.5]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <boxGeometry args={[1.2, 5, 1.2]} />
                <meshStandardMaterial color="#333" />
              </mesh>
              <group ref={leftGunTipRef} position={[0, 0, 2.5]} />
            </group>
            <group position={[3.5, 0, 1.5]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <boxGeometry args={[1.2, 5, 1.2]} />
                <meshStandardMaterial color="#333" />
              </mesh>
              <group ref={rightGunTipRef} position={[0, 0, 2.5]} />
            </group>
          </group>
          <group position={[-2.5, 9.5, 1]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 1.5]}>
              <cylinderGeometry args={[0.7, 0.7, 5, 16]} />
              <meshStandardMaterial
                color={isChargingCannon ? "#552200" : "#111"}
              />
            </mesh>
            <group ref={leftCannonTipRef} position={[0, 0, 4]} />
          </group>
          <group position={[2.5, 9.5, 1]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 1.5]}>
              <cylinderGeometry args={[0.7, 0.7, 5, 16]} />
              <meshStandardMaterial
                color={isChargingCannon ? "#552200" : "#111"}
              />
            </mesh>
            <group ref={rightCannonTipRef} position={[0, 0, 4]} />
          </group>
          <group ref={leftLegRef} position={[-2, 4.5, 0]}>
            <mesh position={[0, -2.5, 0]}>
              <boxGeometry args={[2, 5, 2]} />
              <meshStandardMaterial color="#220000" />
            </mesh>
          </group>
          <group ref={rightLegRef} position={[2, 4.5, 0]}>
            <mesh position={[0, -2.5, 0]}>
              <boxGeometry args={[2, 5, 2]} />
              <meshStandardMaterial color="#220000" />
            </mesh>
          </group>
        </group>
      </RigidBody>
    </>
  );
};

export default function TwoPhaseBoss({ position, id }) {
  const [phase, setPhase] = useState(1);
  const [explosionPos, setExplosionPos] = useState(null);

  const handlePhaseOneComplete = (finalPos) => {
    const safePos = finalPos || {
      x: position[0],
      y: position[1],
      z: position[2],
    };
    setExplosionPos([safePos.x, safePos.y, safePos.z]);
    setPhase("dialogue");
  };

  const handleDialogueNext = () => {
    setPhase("transforming");
    setTimeout(() => {
      setPhase(2);
    }, 3000);
  };

  return (
    <>
      {phase === 1 && (
        <PhaseOneMech
          position={position}
          id={id}
          onPhaseComplete={handlePhaseOneComplete}
        />
      )}
      {phase === "dialogue" && (
        <RetroDialogue
          text="等一下？它在变身？原来它是宇宙顽皮大魔王豆丁号！"
          onNext={handleDialogueNext}
        />
      )}
      {phase === "transforming" && explosionPos && (
        <group>
          <ExplosionShockwave
            position={explosionPos}
            onEnd={() => {
              useGameStore.setState({ bossPhase: 2 });
            }}
          />
          <pointLight
            position={explosionPos}
            intensity={10}
            color="red"
            distance={20}
          />
        </group>
      )}
      {phase === 2 && (
        <SecondPhaseBoss position={explosionPos || position} id={id} />
      )}
    </>
  );
}
