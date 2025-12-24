import React, { Suspense, useRef, useEffect, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Physics, RigidBody, BallCollider } from "@react-three/rapier";
import { KeyboardControls, PointerLockControls } from "@react-three/drei";
import { useGameStore } from "../stores/useGameStore";
import UI from "../components/UI";
import SceneEffects from "../components/SceneEffects";
import LevelArchitecture from "../components/LevelArchitecture";
import PlayerController from "../components/PlayerController";
import PlayerControls from "../components/PlayerControls";
import TwoPhaseBoss from "../components/TwoPhaseBoss";
import WeaponSystem from "../components/WeaponSystem";
import { audio } from "../systems/AudioEngine3";
import * as THREE from "three";

// 引入 Intro 和 Ending
import Level3IntroAnimation from "../components/Leve3Intro";
import Ending from "../components/Ending";

// ... (Bullet, BulletManager, SparksEffect, SparkParticle, HP_CONFIG, HealthPackUnit, HealthSystem 保持不变，为了节省篇幅我省略了这部分通用代码，请保留你原来的定义) ...
// 请务必保留 Bullet 到 HealthSystem 这一大段代码!
// ... (为了确保代码完整性，建议你把上一版 factory 里的这些辅助组件直接复制过来) ...

// ---- 辅助组件定义开始 (防丢失) ----
const Bullet = ({
  id,
  position = [0, 0, 0],
  velocity = [0, 0, 0],
  onRemove,
}) => {
  const rigidBody = useRef();
  useEffect(() => {
    if (rigidBody.current) {
      const vX = velocity?.[0] || 0;
      const vY = velocity?.[1] || 0;
      const vZ = velocity?.[2] || 0;
      rigidBody.current.setLinvel({ x: vX, y: vY, z: vZ }, true);
    }
    const t = setTimeout(onRemove, 2000);
    return () => clearTimeout(t);
  }, []);
  return (
    <RigidBody
      ref={rigidBody}
      position={position}
      gravityScale={0}
      name="playerBullet"
      userData={{ isBullet: true, damage: 50 }}
      sensor={true}
      ccd={true}
      onIntersectionEnter={(e) => {
        if (e.other.rigidBodyObject?.name !== "player") {
          onRemove();
        }
      }}
    >
      <BallCollider args={[0.05]} />
      <mesh>
        <sphereGeometry args={[0.05]} />
        <meshBasicMaterial color="yellow" toneMapped={false} />
      </mesh>
    </RigidBody>
  );
};
const BulletManager = () => {
  const bullets = useGameStore((state) => state.bullets);
  const removeBullet = useGameStore((state) => state.removeBullet);
  const validBullets = bullets.filter((b) => b && b.position && b.velocity);
  return (
    <>
      {validBullets.map((b) => (
        <Bullet key={b.id} {...b} onRemove={() => removeBullet(b.id)} />
      ))}
    </>
  );
};
const SparksEffect = () => {
  const sparks = useGameStore((state) => state.sparks);
  const removeOldSparks = useGameStore((state) => state.removeOldSparks);
  useFrame(() => {
    if (sparks.length > 0) removeOldSparks();
  });
  const validSparks = sparks.filter((s) => s && s.position && s.velocity);
  return (
    <>
      {validSparks.map((spark) => (
        <SparkParticle key={spark.id} {...spark} />
      ))}
    </>
  );
};
const SparkParticle = ({ position = [0, 0, 0], velocity = [0, 0, 0] }) => {
  const ref = useRef();
  const velRef = useRef([...velocity]);
  useFrame((state, delta) => {
    if (!ref.current) return;
    const v = velRef.current;
    ref.current.position.x += v[0] * delta;
    ref.current.position.y += v[1] * delta;
    ref.current.position.z += v[2] * delta;
    v[1] -= 20 * delta;
    ref.current.scale.multiplyScalar(0.9);
  });
  return (
    <mesh ref={ref} position={position}>
      <boxGeometry args={[0.1, 0.1, 0.1]} />
      <meshBasicMaterial color="orange" toneMapped={false} />
    </mesh>
  );
};
const HP_CONFIG = {
  MAX_PACKS: 2,
  RESPAWN_TIME: 25000,
  HEAL_AMOUNT: 20,
  PICKUP_RANGE: 2.5,
  SPAWN_RANGE: 25,
};
const getRandomPos = () => [
  (Math.random() - 0.5) * 50,
  1,
  (Math.random() - 0.5) * 50,
];
const HealthPackUnit = ({ id, position = [0, 1, 0], onConsume }) => {
  const ref = useRef();
  const { camera } = useThree();
  useFrame((state, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += delta * 2;
    ref.current.position.y =
      position[1] + Math.sin(state.clock.elapsedTime * 3) * 0.2;
    if (
      camera.position.distanceTo(ref.current.position) < HP_CONFIG.PICKUP_RANGE
    ) {
      onConsume(id);
    }
  });
  return (
    <mesh ref={ref} position={position}>
      <group>
        <mesh>
          <boxGeometry args={[0.6, 0.6, 0.6]} />
          <meshBasicMaterial color="#ff0000" toneMapped={false} />
        </mesh>
        <mesh scale={[1.1, 0.3, 0.3]}>
          <boxGeometry args={[0.6, 0.6, 0.6]} />
          <meshBasicMaterial color="white" toneMapped={false} />
        </mesh>
        <mesh scale={[0.3, 1.1, 0.3]}>
          <boxGeometry args={[0.6, 0.6, 0.6]} />
          <meshBasicMaterial color="white" toneMapped={false} />
        </mesh>
      </group>
      <pointLight distance={3} intensity={2} color="red" />
    </mesh>
  );
};
const HealthSystem = () => {
  const healPlayer = useGameStore((state) => state.healPlayer);
  const [packs, setPacks] = useState([
    { id: 1, pos: getRandomPos() },
    { id: 2, pos: getRandomPos() },
  ]);
  const packsRef = useRef(packs);
  packsRef.current = packs;
  const spawnNewPack = () => {
    if (packsRef.current.length < HP_CONFIG.MAX_PACKS)
      setPacks((prev) => [...prev, { id: Date.now(), pos: getRandomPos() }]);
  };
  const handleConsume = (id) => {
    setPacks((prev) => prev.filter((p) => p.id !== id));
    healPlayer(HP_CONFIG.HEAL_AMOUNT);
    setTimeout(spawnNewPack, HP_CONFIG.RESPAWN_TIME);
  };
  return (
    <group>
      {packs.map((p) => (
        <HealthPackUnit key={p.id} {...p} onConsume={handleConsume} />
      ))}
    </group>
  );
};
// ---- 辅助组件定义结束 ----

// =========================================================
// 内部游戏组件
// =========================================================
function Level3Game({ onStartEnding, onBack }) {
  const gameState = useGameStore((state) => state.gameState);
  const hp = useGameStore((state) => state.hp);
  const reloadAmmo = useGameStore((state) => state.reloadAmmo);
  const [isReady, setIsReady] = useState(false);

  const initGame = () => {
    useGameStore.setState({
      gameState: "playing",
      hp: 100,
      ammo: 36,
      maxAmmo: 36,
      totalAmmo: 9999,
      bullets: [],
      sparks: [],
      enemies: {
        boss: { id: "boss", hp: 4000, maxHp: 4000, position: [0, 5, -20] },
      },
      isPaused: false,
    });
  };

  useEffect(() => {
    initGame();
    setIsReady(true);
    audio.playBossMusic();
    return () => {
      audio.stopBGM();
    };
  }, []);

  // 死亡逻辑
  useEffect(() => {
    if (gameState === "playing" && hp <= 0) {
      useGameStore.setState({ gameState: "gameover" });
      document.exitPointerLock();
      audio.stopBGM();
    }
  }, [hp, gameState]);

  // ★★★ 胜利逻辑修改 ★★★
  useEffect(() => {
    if (gameState === "victory") {
      // 胜利后，等待 3 秒让爆炸特效播完，然后切换到 Ending 动画
      const t = setTimeout(() => {
        document.exitPointerLock();
        onStartEnding(); // 调用父组件切换到 Ending
      }, 3000);
      return () => clearTimeout(t);
    }
  }, [gameState, onStartEnding]);

  const handleRetry = () => {
    initGame();
    audio.playBossMusic();
    setTimeout(() => {
      const canvas = document.querySelector("canvas");
      if (canvas) {
        canvas.requestPointerLock();
      }
    }, 100);
  };

  const keyboardMap = [
    { name: "forward", keys: ["ArrowUp", "KeyW"] },
    { name: "backward", keys: ["ArrowDown", "KeyS"] },
    { name: "left", keys: ["ArrowLeft", "KeyA"] },
    { name: "right", keys: ["ArrowRight", "KeyD"] },
    { name: "jump", keys: ["Space"] },
    { name: "reload", keys: ["KeyR"] },
    { name: "run", keys: ["Shift"] },
  ];

  useEffect(() => {
    const handleKey = (e) => {
      if (e.code === "KeyR" && gameState === "playing") {
        reloadAmmo();
        audio.playReload();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [gameState]);

  if (!isReady)
    return (
      <div style={{ background: "black", width: "100%", height: "100%" }} />
    );

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        background: "#111",
        position: "relative",
      }}
    >
      <UI />
      {gameState === "gameover" && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background: "rgba(50,0,0,0.8)",
            zIndex: 200,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            color: "red",
            fontFamily: "monospace",
          }}
        >
          <h1
            style={{
              fontSize: "5rem",
              margin: "0 0 20px 0",
              textShadow: "0 0 20px red",
            }}
          >
            YOU DIED
          </h1>
          <div style={{ display: "flex", gap: "20px" }}>
            <button
              onClick={handleRetry}
              style={{
                padding: "15px 40px",
                fontSize: "24px",
                background: "white",
                color: "black",
                border: "none",
                cursor: "pointer",
                fontWeight: "bold",
              }}
            >
              TRY AGAIN
            </button>
            <button
              onClick={onBack}
              style={{
                padding: "15px 40px",
                fontSize: "24px",
                background: "#333",
                color: "white",
                border: "2px solid white",
                cursor: "pointer",
                fontWeight: "bold",
              }}
            >
              EXIT
            </button>
          </div>
        </div>
      )}
      <KeyboardControls map={keyboardMap}>
        <Canvas
          shadows
          camera={{ fov: 75, far: 500 }}
          onPointerDown={(e) => {
            if (gameState === "playing") e.target.requestPointerLock();
          }}
        >
          <Suspense fallback={null}>
            <SceneEffects />
            <Physics gravity={[0, -20, 0]}>
              <PlayerController position={[0, 5, 25]} />
              {gameState === "playing" && <WeaponSystem />}
              <BulletManager />
              <SparksEffect />
              <TwoPhaseBoss position={[0, 5, -20]} id="boss" />
              <LevelArchitecture />
            </Physics>
            <HealthSystem />
            {gameState === "playing" && <PlayerControls />}
          </Suspense>
        </Canvas>
      </KeyboardControls>
    </div>
  );
}

// =========================================================
// 3. 最终导出：包装器组件 (管理 Intro -> Game -> Ending 流程)
// =========================================================
export default function Level3Factory(props) {
  // 状态：intro, game, ending
  const [phase, setPhase] = useState("intro");

  // 1. 开场动画
  if (phase === "intro") {
    return <Level3IntroAnimation onComplete={() => setPhase("game")} />;
    // return <Ending onComplete={() => setPhase("game")} />;
  }

  // 2. 结局动画
  if (phase === "ending") {
    return <Ending onComplete={props.onWin} />;
  }

  // 3. 游戏本体
  return (
    <Level3Game
      onStartEnding={() => setPhase("ending")} // 游戏胜利后切换到 ending
      onBack={props.onBack}
    />
  );
}
