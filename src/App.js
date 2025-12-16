import React, { useState } from "react";
import StartScreen from "./components/StartScreen";
import LevelSelect from "./components/LevelSelect";
import LevelOne from "./levels/LevelOne";

const App = () => {
  // 控制当前显示的页面: 'start' | 'select' | 'game'
  const [screen, setScreen] = useState("start");

  // 1. 从开始画面 -> 进入选关
  const handleStart = () => {
    setScreen("select");
  };

  // 2. 从选关 -> 进入游戏 (这里默认进入 LevelOne)
  const handleSelectLevel = (levelId) => {
    console.log("Selected Level:", levelId);
    setScreen("game");
  };

  // 3. 【关键修复】从选关 -> 返回开始画面 (HQ)
  const handleBackToStart = () => {
    console.log("Back to HQ"); // 方便调试
    setScreen("start");
  };

  // 4. 游戏结束/退出 -> 返回选关
  const handleGameExit = () => {
    setScreen("select");
  };

  return (
    <div style={styles.appContainer}>
      {/* 页面 1: 开始画面 */}
      {screen === "start" && <StartScreen onStart={handleStart} />}

      {/* 页面 2: 选关画面 */}
      {screen === "select" && (
        <LevelSelect
          onSelectLevel={handleSelectLevel}
          // 之前按了没反应，是因为缺了下面这一行 ↓
          onBack={handleBackToStart}
        />
      )}

      {/* 页面 3: 游戏画面 (Level 1) */}
      {screen === "game" && (
        <LevelOne
          onComplete={handleGameExit} // 胜利后去哪里
          onExit={handleGameExit} // 暂停菜单点击退出后去哪里
        />
      )}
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
  },
};

export default App;
