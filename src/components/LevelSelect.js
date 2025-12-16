import React, { useEffect } from "react";
import { AudioEngine } from "../systems/AudioEngine";

const LevelSelect = ({ onSelectLevel, onBack }) => {
  useEffect(() => {
    // 安全播放音乐：先检查函数是否存在
    if (AudioEngine && typeof AudioEngine.playBGM === "function") {
      AudioEngine.playBGM("menu");
    }

    return () => {
      if (AudioEngine && typeof AudioEngine.stopBGM === "function") {
        AudioEngine.stopBGM();
      }
    };
  }, []);

  const handleLevelClick = (level) => {
    // 尝试播放确认音效，如果报错则忽略，确保能进入关卡
    try {
      if (AudioEngine && typeof AudioEngine.sfxConfirm === "function") {
        AudioEngine.sfxConfirm();
      }
      if (AudioEngine && typeof AudioEngine.stopBGM === "function") {
        AudioEngine.stopBGM();
      }
    } catch (e) {
      console.warn("Audio error ignored:", e);
    }

    // 【关键】无论声音是否播放成功，都必须执行跳转
    onSelectLevel(level);
  };

  const handleBack = () => {
    // 尝试播放取消音效
    try {
      if (AudioEngine && typeof AudioEngine.sfxCancel === "function") {
        AudioEngine.sfxCancel();
      }
      if (AudioEngine && typeof AudioEngine.stopBGM === "function") {
        AudioEngine.stopBGM();
      }
    } catch (e) {
      console.warn("Audio error ignored:", e);
    }

    // 【关键】无论声音是否播放成功，都必须执行返回
    if (onBack) {
      onBack();
    } else {
      console.error("onBack function is missing!");
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.content}>
        <h2 style={styles.title}>SELECT MISSION</h2>

        <div style={styles.grid}>
          <button style={styles.levelBtn} onClick={() => handleLevelClick(1)}>
            <span style={styles.levelNum}>01</span>
            <span style={styles.levelName}>CITY ROOFTOPS</span>
          </button>

          <button style={{ ...styles.levelBtn, ...styles.locked }}>
            <span style={styles.levelNum}>02</span>
            <span style={styles.levelName}>LOCKED</span>
          </button>
          <button style={{ ...styles.levelBtn, ...styles.locked }}>
            <span style={styles.levelNum}>03</span>
            <span style={styles.levelName}>LOCKED</span>
          </button>
        </div>

        <button style={styles.backBtn} onClick={handleBack}>
          BACK TO HQ
        </button>
      </div>

      <div style={styles.scanline}></div>
    </div>
  );
};

const styles = {
  container: {
    width: 1200,
    height: 600,
    backgroundColor: "#020617",
    border: "4px solid #333",
    boxShadow: "0 0 40px rgba(0,0,0,0.9)",
    position: "relative",
    overflow: "hidden",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    fontFamily: '"Courier New", monospace',
  },
  content: {
    zIndex: 2,
    width: "100%",
    textAlign: "center",
  },
  title: {
    fontSize: "64px",
    color: "#fff",
    textShadow: "0 0 10px rgba(255,255,255,0.5)",
    marginBottom: "60px",
    letterSpacing: "6px",
  },
  grid: {
    display: "flex",
    justifyContent: "center",
    gap: "40px",
    marginBottom: "60px",
  },
  levelBtn: {
    width: "240px",
    height: "160px",
    backgroundColor: "#1e3a8a",
    border: "2px solid #60a5fa",
    color: "white",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    cursor: "pointer",
    transition: "all 0.2s",
    boxShadow: "0 0 15px rgba(30, 58, 138, 0.5)",
  },
  locked: {
    backgroundColor: "#111",
    border: "2px solid #333",
    color: "#555",
    cursor: "not-allowed",
    boxShadow: "none",
  },
  levelNum: {
    fontSize: "48px",
    fontWeight: "bold",
    marginBottom: "10px",
  },
  levelName: {
    fontSize: "16px",
    letterSpacing: "2px",
  },
  backBtn: {
    padding: "15px 40px",
    fontSize: "20px",
    backgroundColor: "transparent",
    color: "#888",
    border: "2px solid #888",
    cursor: "pointer",
    fontFamily: "inherit",
    transition: "all 0.2s",
  },
  scanline: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    background:
      "linear-gradient(to bottom, rgba(255,255,255,0), rgba(255,255,255,0) 50%, rgba(0,0,0,0.1) 50%, rgba(0,0,0,0.1))",
    backgroundSize: "100% 4px",
    pointerEvents: "none",
    zIndex: 1,
  },
};

export default LevelSelect;
