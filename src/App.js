import React, { useState } from "react";
import StartScreen from "./components/StartScreen";
import LevelSelect from "./components/LevelSelect";
import LevelOne from "./levels/LevelOne";
import LevelTwo from "./levels/LevelTwo";
import Level3Factory from "./levels/Level3Factory";
import SplashScreen from "./components/SplashScreen"; // <--- 1. 引入新组件

import Audio from "./systems/AudioEngine2";
import { useGameStore } from "./stores/useGameStore";

const GameUI = () => {
  const isPaused = useGameStore((state) => state.isPaused);
  const controls = useGameStore((state) => state.controls);

  const handleStart = (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (controls) {
      setTimeout(() => {
        controls.lock();
      }, 100);
    }
  };

  if (!isPaused) return null;

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        background: "rgba(0,0,0,0.6)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        color: "white",
        zIndex: 1000,
        cursor: "pointer",
        pointerEvents: "auto",
      }}
      onClick={handleStart}
    >
      <h1
        style={{
          fontSize: "3rem",
          marginBottom: "20px",
          textShadow: "0 0 10px red",
          userSelect: "none",
        }}
      >
        PAUSED / CLICK TO START
      </h1>
      <p style={{ fontSize: "1.2rem", userSelect: "none" }}>
        WASD Move | R Reload | Click Shoot
      </p>
      <p style={{ marginTop: "20px", color: "#aaa", userSelect: "none" }}>
        (Click anywhere to resume)
      </p>
    </div>
  );
};

// =========================================================
// 主 App 组件
// =========================================================
const App = () => {
  // === 2. 修改初始状态为 'splash'，而不是 'start' ===
  const [screen, setScreen] = useState("splash");

  const [unlockedLevels, setUnlockedLevels] = useState(1);
  const [currentLevelId, setCurrentLevelId] = useState(1);
  const setIsPaused = useGameStore((state) => state.setIsPaused);

  // === 3. 新增：处理 Logo 动画结束 ===
  const handleSplashComplete = () => {
    setScreen("start"); // 动画播完了，进入原本的开始界面
  };

  // 1. 开始 -> 选关
  const handleStart = () => {
    Audio.init(); // 初始化音频 (浏览器策略要求用户交互后才能播放声音)
    setScreen("select");
  };

  // 2. 选关 -> 游戏
  const handleSelectLevel = (levelId) => {
    console.log("Starting Level:", levelId);
    Audio.stopBGM();
    Audio.stopEngine();

    if (levelId !== 3) {
      setIsPaused(false);
    } else {
      setIsPaused(false);
    }

    setCurrentLevelId(levelId);
    setScreen("game");
  };

  const handleBackToStart = () => {
    setScreen("start");
  };

  const handleGameExit = () => {
    Audio.stopBGM();
    Audio.stopEngine();
    if (document.pointerLockElement) document.exitPointerLock();
    setScreen("select");
  };

  const handleLevelWin = () => {
    if (currentLevelId >= unlockedLevels) {
      setUnlockedLevels((prev) => prev + 1);
    }
    if (document.pointerLockElement) document.exitPointerLock();
    setScreen("select");
  };

  const renderGameLevel = () => {
    if (currentLevelId === 1) {
      return (
        <>
          <GameUI />
          <LevelOne
            onWin={handleLevelWin}
            onBack={handleGameExit}
            onComplete={handleLevelWin}
            onExit={handleGameExit}
          />
        </>
      );
    } else if (currentLevelId === 2) {
      return (
        <>
          <GameUI />
          <LevelTwo onWin={handleLevelWin} onBack={handleGameExit} />
        </>
      );
    } else if (currentLevelId === 3) {
      return <Level3Factory onWin={handleLevelWin} onBack={handleGameExit} />;
    }
    return null;
  };

  return (
    <div style={styles.appContainer}>
      {/* === 4. 渲染 Splash Screen === */}
      {screen === "splash" && (
        <SplashScreen onComplete={handleSplashComplete} />
      )}

      {screen === "start" && <StartScreen onStart={handleStart} />}

      {screen === "select" && (
        <LevelSelect
          onSelectLevel={handleSelectLevel}
          onBack={handleBackToStart}
          unlockedLevels={unlockedLevels}
        />
      )}

      {screen === "game" && renderGameLevel()}
    </div>
  );
};

const styles = {
  appContainer: {
    width: "100vw",
    height: "100vh",
    backgroundColor: "#000",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    position: "relative",
  },
};

export default App;
