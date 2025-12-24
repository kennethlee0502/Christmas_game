import React, { useEffect } from "react";
import { AudioEngine } from "../systems/AudioEngine";

// ==========================================
// 1. 像素画 SVG 组件
// ==========================================

// ★★★ 修改：可爱的星星眼奶牛猫 ★★★
const CowCatPixel = () => (
  <svg
    width="140"
    height="140"
    viewBox="0 0 32 32"
    style={{ imageRendering: "pixelated", margin: "0 5px" }}
  >
    <path
      d="M22 22 h4 v2 h2 v4 h-2 v2 h-2 v-2 h-2 v-4 h2 v-2 z"
      fill="#212121"
    />
    <path d="M8 14 h16 v14 h-16 z" fill="#212121" />
    <rect x="8" y="28" width="5" height="3" fill="#fff" />
    <rect x="19" y="28" width="5" height="3" fill="#fff" />
    <path d="M12 16 h8 v12 h-8 z" fill="#fff" />
    <path d="M6 8 h20 v10 h-20 z" fill="#212121" />
    <path d="M6 4 h6 v4 h-6 z M20 4 h6 v4 h-6 z" fill="#212121" />
    <rect x="8" y="6" width="2" height="2" fill="#FFCCBC" />
    <rect x="22" y="6" width="2" height="2" fill="#FFCCBC" />
    <path d="M10 12 h12 v6 h-12 z" fill="#fff" />
    <rect x="15" y="13" width="2" height="2" fill="#FFAB91" />
    {/* --- 可爱的星星眼 (左) --- */}
    <rect x="8" y="10" width="3" height="3" fill="#FFD54F" /> {/* 黄底 */}
    <rect x="8" y="10" width="1" height="1" fill="#fff" /> {/* 左上角高光 */}
    {/* --- 可爱的星星眼 (右) --- */}
    <rect x="21" y="10" width="3" height="3" fill="#FFD54F" /> {/* 黄底 */}
    <rect x="21" y="10" width="1" height="1" fill="#fff" /> {/* 左上角高光 */}
    <rect x="7" y="14" width="3" height="1" fill="#BDBDBD" />
    <rect x="22" y="14" width="3" height="1" fill="#BDBDBD" />
    <path d="M8 3 h16 v4 h-16 z" fill="#fff" />
    <rect x="8" y="6" width="16" height="1" fill="#E0E0E0" />
    <path d="M10 -4 h12 v7 h-12 z" fill="#D32F2F" />
    <rect x="10" y="-4" width="3" height="7" fill="#B71C1C" />
    <rect x="20" y="-5" width="4" height="4" fill="#fff" />
  </svg>
);

// ★★★ 修改：可爱的星星眼狸花猫 ★★★
const TabbyCatPixel = () => (
  <svg
    width="140"
    height="140"
    viewBox="0 0 32 32"
    style={{ imageRendering: "pixelated", margin: "0 5px" }}
  >
    <path
      d="M24 20 h4 v2 h2 v6 h-2 v2 h-2 v-2 h2 v-2 h-2 v-2 h-2 v-4 z"
      fill="#8D6E63"
    />
    <rect x="26" y="22" width="2" height="2" fill="#3E2723" />
    <rect x="28" y="26" width="2" height="2" fill="#3E2723" />
    <path d="M8 14 h16 v14 h-16 z" fill="#8D6E63" />
    <rect x="10" y="16" width="12" height="2" fill="#3E2723" />
    <rect x="12" y="20" width="8" height="2" fill="#3E2723" />
    <rect x="10" y="24" width="12" height="2" fill="#3E2723" />
    <rect x="8" y="28" width="5" height="3" fill="#A1887F" />
    <rect x="19" y="28" width="5" height="3" fill="#A1887F" />
    <path d="M13 16 h6 v8 h-6 z" fill="#BCAAA4" />
    <path d="M6 8 h20 v10 h-20 z" fill="#8D6E63" />
    <rect x="14" y="6" width="4" height="3" fill="#3E2723" />
    <path d="M6 4 h6 v4 h-6 z M20 4 h6 v4 h-6 z" fill="#8D6E63" />
    <rect x="8" y="6" width="2" height="2" fill="#3E2723" />
    <rect x="22" y="6" width="2" height="2" fill="#3E2723" />
    <path d="M9 12 h14 v6 h-14 z" fill="#BCAAA4" />
    <rect x="15" y="13" width="2" height="2" fill="#FFAB91" />
    {/* --- 可爱的星星眼 (左) --- */}
    <rect x="8" y="10" width="3" height="3" fill="#64DD17" /> {/* 绿底 */}
    <rect x="8" y="10" width="1" height="1" fill="#fff" /> {/* 高光 */}
    {/* --- 可爱的星星眼 (右) --- */}
    <rect x="21" y="10" width="3" height="3" fill="#64DD17" /> {/* 绿底 */}
    <rect x="21" y="10" width="1" height="1" fill="#fff" /> {/* 高光 */}
    <rect x="6" y="14" width="3" height="1" fill="#3E2723" />
    <rect x="23" y="14" width="3" height="1" fill="#3E2723" />
    <path d="M8 3 h16 v4 h-16 z" fill="#fff" />
    <rect x="8" y="6" width="16" height="1" fill="#E0E0E0" />
    <path d="M10 -4 h12 v7 h-12 z" fill="#D32F2F" />
    <rect x="10" y="-4" width="3" height="7" fill="#B71C1C" />
    <rect x="20" y="-5" width="4" height="4" fill="#fff" />
  </svg>
);

const ChristmasTreePixel = () => (
  <svg
    width="140"
    height="180"
    viewBox="0 0 20 25"
    style={{ imageRendering: "pixelated" }}
  >
    <rect x="8" y="20" width="4" height="5" fill="#5D4037" />
    <path d="M2 20 h16 l-2 -5 h-12 z" fill="#2E7D32" />
    <path d="M4 15 h12 l-2 -5 h-8 z" fill="#388E3C" />
    <path d="M6 10 h8 l-4 -6 l-4 6 z" fill="#4CAF50" />
    <rect x="5" y="18" width="1" height="1" fill="#D32F2F" />
    <rect x="14" y="17" width="1" height="1" fill="#FFD700" />
    <rect x="9" y="12" width="1" height="1" fill="#00BFFF" />
    <rect x="9" y="2" width="2" height="2" fill="#FFD700" />
  </svg>
);

// ★★★ 重绘：顺序正确的圣诞老人和驯鹿 (驯鹿在前，面朝左) ★★★
const HighResSantaSleigh = () => (
  // 移除了 scaleX(-1)，完全重新定位内部元素
  <svg
    width="600"
    height="200"
    viewBox="0 0 150 50"
    style={{ imageRendering: "pixelated" }}
  >
    {/* --- 驯鹿 1 (领头 - 最左边) --- */}
    <g transform="translate(0, 15)">
      <rect x="10" y="15" width="2" height="5" fill="#5D4037" /> {/* 后腿 */}
      <rect x="3" y="8" width="12" height="8" fill="#8D6E63" /> {/* 身体 */}
      <rect
        x="1"
        y="14"
        width="2"
        height="4"
        fill="#5D4037"
        transform="rotate(15 1 14)"
      />{" "}
      {/* 前腿 */}
      <rect x="15" y="8" width="2" height="3" fill="#fff" /> {/* 尾巴 */}
      <rect x="2" y="5" width="4" height="6" fill="#8D6E63" /> {/* 脖子 */}
      <rect x="0" y="2" width="6" height="5" fill="#8D6E63" /> {/* 头 (朝左) */}
      <rect x="0" y="2" width="2" height="2" fill="#ff0000" />{" "}
      {/* 鼻子 (在最左) */}
      <rect x="3" y="3" width="1" height="1" fill="#000" /> {/* 眼睛 */}
      <path
        d="M4 2 V-2 H6 V-4 H2 V-2 H0 V1"
        fill="#3E2723"
        stroke="none"
      />{" "}
      {/* 角 */}
    </g>

    {/* --- 驯鹿 2 (后排) --- */}
    <g transform="translate(25, 18)">
      <rect x="10" y="15" width="2" height="5" fill="#5D4037" />
      <rect x="3" y="8" width="12" height="8" fill="#8D6E63" />
      <rect
        x="1"
        y="14"
        width="2"
        height="4"
        fill="#5D4037"
        transform="rotate(15 1 14)"
      />
      <rect x="15" y="8" width="2" height="3" fill="#fff" />
      <rect x="2" y="5" width="4" height="6" fill="#8D6E63" />
      <rect x="0" y="2" width="6" height="5" fill="#8D6E63" />
      <rect x="0" y="2" width="2" height="2" fill="#111" /> {/* 黑鼻子 */}
      <rect x="3" y="3" width="1" height="1" fill="#000" />
      <path d="M4 2 V-2 H6 V-4 H2 V-2 H0 V1" fill="#3E2723" stroke="none" />
      {/* 连接绳 */}
      <rect x="-10" y="9" width="20" height="1" fill="#FFD700" />
    </g>

    {/* --- 雪橇主体 (在右侧) --- */}
    <g transform="translate(60, 15)">
      <path d="M40 20 H0 L-3 15 H-1 L1 19 H35 L40 14 Z" fill="#C0C0C0" />
      <path d="M35 15 H5 V10 H10 V15 H30 V5 H35 Z" fill="#B71C1C" />
      <rect x="5" y="15" width="30" height="2" fill="#FFD700" />
    </g>

    {/* --- 礼物堆 (雪橇后部) --- */}
    <g transform="translate(85, 12)">
      <rect x="0" y="0" width="4" height="5" fill="#4CAF50" />
      <rect x="1" y="0" width="2" height="5" fill="#81C784" />
      <rect x="5" y="-2" width="5" height="7" fill="#2196F3" />
      <rect x="6" y="-2" width="1" height="7" fill="#fff" />
      <rect x="2" y="-4" width="4" height="4" fill="#FFEB3B" />
    </g>

    {/* --- 圣诞老人 (雪橇前部，面朝左) --- */}
    <g transform="translate(65, 8)">
      <rect x="3" y="5" width="12" height="10" fill="#D32F2F" />
      <rect x="8" y="5" width="2" height="10" fill="#fff" />
      <rect x="3" y="10" width="12" height="2" fill="#111" />
      <rect x="8" y="10" width="2" height="2" fill="#FFD700" />
      <rect x="5" y="14" width="4" height="4" fill="#111" />
      {/* 头 (面朝左) */}
      <rect x="6" y="0" width="6" height="5" fill="#FFCCBC" />
      <rect x="7" y="1" width="1" height="1" fill="#000" /> {/* 眼睛在左侧 */}
      <path d="M13 4 H5 V7 H7 V8 H11 V7 H13 Z" fill="#fff" /> {/* 胡子 */}
      {/* 帽子 */}
      <path d="M13 0 H5 V-3 H8 V-5 H10 V-2 Z" fill="#D32F2F" />
      <rect x="4" y="-1" width="10" height="2" fill="#fff" />
      <rect x="9" y="-6" width="2" height="2" fill="#fff" />
      <rect x="1" y="7" width="3" height="3" fill="#1B5E20" />
      {/* 缰绳连接到前面的鹿 */}
      <line x1="1" y1="8" x2="-30" y2="10" stroke="#8D6E63" strokeWidth="1" />
    </g>
  </svg>
);

const LevelSelect = ({ onSelectLevel, onBack, unlockedLevels = 1 }) => {
  // --- 音乐控制 ---
  useEffect(() => {
    if (AudioEngine) {
      AudioEngine.init();
      AudioEngine.playBGM("menu");
    }
    return () => {
      if (AudioEngine) AudioEngine.stopBGM();
    };
  }, []);

  const handleLevelClick = (level) => {
    if (level > unlockedLevels) {
      if (AudioEngine) AudioEngine.sfxCancel();
      return;
    }
    try {
      if (AudioEngine) {
        AudioEngine.sfxConfirm();
        AudioEngine.stopBGM();
      }
    } catch (e) {
      console.warn("Audio error ignored:", e);
    }
    onSelectLevel(level);
  };

  const handleBack = () => {
    try {
      if (AudioEngine) {
        AudioEngine.sfxCancel();
        AudioEngine.stopBGM();
      }
    } catch (e) {}
    if (onBack) onBack();
  };

  const getBtnStyle = (level) => {
    if (level <= unlockedLevels) {
      return styles.levelBtn;
    } else {
      return { ...styles.levelBtn, ...styles.locked };
    }
  };

  // --- 生成彩灯 (50个) ---
  const lights = Array.from({ length: 50 }).map((_, i) => {
    const colors = ["#ff0000", "#00ff00", "#ffff00", "#00ffff", "#ff00ff"];
    return {
      color: colors[i % 5],
      delay: `${Math.random() * 2}s`,
    };
  });

  // --- 生成雪花 (150片) ---
  const snowflakes = Array.from({ length: 150 }).map((_, i) => ({
    left: `${Math.floor(Math.random() * 100)}%`,
    animationDuration: `${Math.floor(Math.random() * 10 + 5)}s`,
    animationDelay: `${Math.random() * -10}s`,
    size: Math.random() > 0.7 ? "8px" : Math.random() > 0.4 ? "5px" : "3px",
  }));

  return (
    <div style={styles.container}>
      <style>
        {`
          * { image-rendering: pixelated; }
          
          @keyframes snowfall {
            0% { transform: translateY(-20px); }
            100% { transform: translateY(110vh); }
          }
          
          @keyframes blink {
            0%, 100% { opacity: 0.4; box-shadow: 0 0 0 transparent; }
            50% { opacity: 1; box-shadow: 0 0 15px currentColor; }
          }
          
          /* 圣诞老人飞行轨迹 */
          @keyframes santaFly {
            0% { left: 110%; top: 10%; transform: rotate(5deg); }
            25% { left: 75%; top: 15%; transform: rotate(0deg); }
            50% { left: 50%; top: 8%; transform: rotate(-5deg); }
            75% { left: 25%; top: 15%; transform: rotate(0deg); }
            100% { left: -50%; top: 10%; transform: rotate(5deg); }
          }

          @keyframes bobbing {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-5px); }
          }

          .snowflake {
            position: absolute;
            top: -20px;
            background: white;
            border-radius: 0;
            box-shadow: 1px 1px 0 rgba(0,0,0,0.1);
          }

          .light-bulb {
            width: 14px;
            height: 14px;
            border-radius: 50%;
            margin: 0 10px;
            position: relative;
            z-index: 10;
          }
          .light-wire {
             position: absolute;
             top: 0;
             left: 0;
             width: 100%;
             height: 35px;
             border-bottom: 3px solid #111;
             z-index: 9;
             border-radius: 50%;
             transform: translateY(-25px);
          }
        `}
      </style>

      {/* --- 1. 背景层：圣诞老人 (带轨迹动画) --- */}
      <div
        style={{
          position: "absolute",
          width: "600px",
          height: "200px",
          zIndex: 3,
          pointerEvents: "none",
          animation: "santaFly 25s linear infinite",
        }}
      >
        <div style={{ animation: "bobbing 2s ease-in-out infinite" }}>
          <HighResSantaSleigh />
        </div>
      </div>

      {/* --- 2. 装饰层：暴雪 --- */}
      <div
        style={{
          position: "absolute",
          width: "100%",
          height: "100%",
          overflow: "hidden",
          zIndex: 1,
          pointerEvents: "none",
        }}
      >
        {snowflakes.map((flake, i) => (
          <div
            key={i}
            className="snowflake"
            style={{
              left: flake.left,
              width: flake.size,
              height: flake.size,
              animation: `snowfall ${flake.animationDuration} linear infinite`,
              animationDelay: flake.animationDelay,
            }}
          />
        ))}
      </div>

      {/* --- 3. 顶部：密集彩灯 --- */}
      <div
        style={{
          position: "absolute",
          top: 15,
          width: "120%",
          left: "-10%",
          display: "flex",
          justifyContent: "center",
          overflow: "visible",
          zIndex: 5,
        }}
      >
        <div className="light-wire"></div>
        {lights.map((l, i) => (
          <div
            key={i}
            className="light-bulb"
            style={{
              backgroundColor: l.color,
              color: l.color,
              animation: `blink 1s infinite ${l.delay}`,
            }}
          />
        ))}
      </div>

      {/* --- 4. 主内容区 --- */}
      <div style={styles.content}>
        <div style={styles.headerArea}>
          <div style={{ transform: "rotate(-5deg)" }}>
            <ChristmasTreePixel />
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              margin: "0 10px",
            }}
          >
            <h2 style={styles.title}>CHRISTMAS MISSION</h2>
            <div
              style={{
                display: "flex",
                marginTop: "-25px",
                alignItems: "flex-end",
              }}
            >
              <CowCatPixel />
              <TabbyCatPixel />
            </div>
          </div>

          <div style={{ transform: "rotate(5deg)" }}>
            <ChristmasTreePixel />
          </div>
        </div>

        <div style={styles.grid}>
          <button style={getBtnStyle(1)} onClick={() => handleLevelClick(1)}>
            <span style={styles.levelNum}>01</span>
            <span style={styles.levelName}>礼物呢？</span>
          </button>

          <button style={getBtnStyle(2)} onClick={() => handleLevelClick(2)}>
            <span style={styles.levelNum}>02</span>
            <span style={styles.levelName}>
              {unlockedLevels >= 2 ? "礼物再次不见！" : "LOCKED"}
            </span>
          </button>

          <button style={getBtnStyle(3)} onClick={() => handleLevelClick(3)}>
            <span style={styles.levelNum}>03</span>
            <span style={styles.levelName}>
              {unlockedLevels >= 3 ? "礼物的最终战！" : "LOCKED"}
            </span>
          </button>
        </div>

        <button style={styles.backBtn} onClick={handleBack}>
          Back to HQ
        </button>
      </div>
    </div>
  );
};

const styles = {
  container: {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100vw",
    height: "100vh",
    background: "radial-gradient(circle at 50% 30%, #1a472a, #05100a)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    fontFamily: '"Courier New", monospace, sans-serif',
    zIndex: 9999,
    overflow: "hidden",
  },
  content: {
    zIndex: 2,
    width: "100%",
    maxWidth: "1400px",
    textAlign: "center",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    padding: "40px",
    border: "10px solid #5D4037",
    backgroundColor: "rgba(20, 40, 30, 0.9)",
    boxShadow: "0 20px 50px rgba(0,0,0,0.9)",
    borderRadius: "8px",
  },
  headerArea: {
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "center",
    marginBottom: "30px",
    borderBottom: "6px dashed #fff",
    paddingBottom: "20px",
    width: "100%",
  },
  title: {
    fontSize: "clamp(40px, 6vw, 80px)",
    color: "#fcd34d",
    textShadow: "5px 5px 0px #b91c1c, 3px 3px 0 #000",
    marginBottom: "10px",
    letterSpacing: "0.15em",
    fontFamily: '"Arial Black", monospace, sans-serif',
    zIndex: 2,
  },
  grid: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: "40px",
    marginBottom: "50px",
    width: "100%",
    padding: "20px",
  },
  levelBtn: {
    width: "240px",
    height: "180px",
    backgroundColor: "#C62828",
    color: "#fff",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    cursor: "pointer",
    borderRadius: "4px",
    border: "none",
    boxShadow: `
      inset 5px 5px 0px #EF5350, 
      inset -5px -5px 0px #8E0000,
      5px 5px 0px #000
    `,
    transition: "transform 0.1s",
    position: "relative",
  },
  locked: {
    backgroundColor: "#455A64",
    color: "#90A4AE",
    cursor: "not-allowed",
    boxShadow: `
      inset 5px 5px 0px #607D8B, 
      inset -5px -5px 0px #263238,
      5px 5px 0px #000
    `,
  },
  levelNum: {
    fontSize: "56px",
    fontWeight: "bold",
    marginBottom: "10px",
    fontFamily: '"Arial Black", sans-serif',
    color: "#FFD54F",
    textShadow: "3px 3px 0px #000",
  },
  levelName: {
    fontSize: "16px",
    letterSpacing: "1px",
    fontFamily: '"Courier New", monospace',
    fontWeight: "bold",
    backgroundColor: "rgba(0,0,0,0.5)",
    padding: "6px 12px",
    borderRadius: "6px",
  },
  backBtn: {
    padding: "15px 40px",
    fontSize: "20px",
    backgroundColor: "#1B5E20",
    color: "#fff",
    border: "3px solid #fff",
    cursor: "pointer",
    fontFamily: '"Courier New", monospace',
    fontWeight: "bold",
    textTransform: "uppercase",
    letterSpacing: "2px",
    boxShadow: "4px 4px 0px #000",
    textShadow: "2px 2px 0 #000",
  },
};

export default LevelSelect;
