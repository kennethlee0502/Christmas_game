import React, { useEffect, useState, useRef } from "react";

const SplashScreen = ({ onComplete }) => {
  const [animationClass, setAnimationClass] = useState("stage-1-block-drop");

  // 音频上下文引用，用于播放复古音效
  const audioCtxRef = useRef(null);

  useEffect(() => {
    // ============================================
    // ★★★ 纯代码生成复古音效 (Nintendo Style) ★★★
    // ============================================
    const playRetroSounds = async () => {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioContext();
        audioCtxRef.current = ctx;

        // 辅助函数：播放掉落音效 (滑音)
        const playDropSound = (time) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = "triangle"; // 三角波适合做这种卡通掉落声
          // 频率从高到低快速滑落
          osc.frequency.setValueAtTime(600, time);
          osc.frequency.exponentialRampToValueAtTime(50, time + 0.6);

          gain.gain.setValueAtTime(0.3, time);
          gain.gain.linearRampToValueAtTime(0, time + 0.6);

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(time);
          osc.stop(time + 0.6);
        };

        // 辅助函数：播放经典的 "叮!" (Coin/Chime)
        // 模仿 Game Boy 开机音：两个方波快速切换
        const playChime = (time) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = "square"; // 方波最有 8-bit 味道

          // 第一声：高音 B (约 987Hz) -> 更高音 E (约 2637Hz)
          osc.frequency.setValueAtTime(1000, time);
          osc.frequency.setValueAtTime(2000, time + 0.1);

          // 音量包络：快速响起到消失
          gain.gain.setValueAtTime(0.1, time);
          gain.gain.exponentialRampToValueAtTime(0.001, time + 0.6);

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(time);
          osc.stop(time + 0.6);
        };

        // --- 调度声音 ---
        const now = ctx.currentTime;

        // 1. 立即播放掉落声 (配合方块掉落)
        playDropSound(now);

        // 2. 1.5秒后播放 "叮!" (配合文字出现)
        playChime(now + 1.4);
      } catch (e) {
        console.warn("Audio blocked by browser autoplay policy");
      }
    };

    playRetroSounds();

    // ============================================
    // ★★★ 动画逻辑 ★★★
    // ============================================

    // 1.5秒后，方块变成文字
    const timer1 = setTimeout(() => {
      setAnimationClass("stage-2-text-reveal");
    }, 1500);

    // 3.5秒后，整体淡出
    const timer2 = setTimeout(() => {
      setAnimationClass("stage-3-fade-out");
    }, 3500);

    // 4.5秒后，通知 App.js 动画结束
    const timer3 = setTimeout(() => {
      onComplete();
    }, 4500);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
      }
    };
  }, [onComplete]);

  // 处理点击：如果因为浏览器策略导致静音，用户一点击就能解锁
  const handleInteraction = () => {
    if (audioCtxRef.current && audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
  };

  return (
    <div
      style={styles.container}
      className={animationClass}
      onClick={handleInteraction} // 点击解锁声音
    >
      {/* CRT 扫描线效果层 */}
      <div style={styles.scanlines}></div>

      <div style={styles.logoContainer}>
        {/* 红色方块 */}
        <div className="nintendo-block"></div>

        {/* 恶搞文字：Kentendo */}
        <div className="nintendo-text">
          <span>K</span>
          <span>e</span>
          <span>n</span>
          <span>t</span>
          <span>e</span>
          <span>n</span>
          <span>d</span>
          <span>o</span>
          <sup style={styles.tm}>®</sup>
        </div>
      </div>

      <style>
        {`
          /* --- 动画关键帧 --- */
          @keyframes blockDrop {
            0% { transform: translateY(-300px) scale(0.1); opacity: 0; }
            60% { transform: translateY(20px) scale(1.2); opacity: 1; }
            80% { transform: translateY(-10px) scale(0.9); }
            100% { transform: translateY(0) scale(1); }
          }
          @keyframes blockVanish { to { transform: scale(0); opacity: 0; } }
          @keyframes textAppear { 
            from { transform: scale(0.5); opacity: 0; filter: blur(5px); }
            to { transform: scale(1); opacity: 1; filter: blur(0); }
          }
          @keyframes fadeOutTotal { to { opacity: 0; filter: brightness(5); } }

          /* --- 阶段控制 --- */
          .stage-1-block-drop .nintendo-block {
            animation: blockDrop 1s cubic-bezier(0.25, 1.5, 0.5, 1) forwards;
          }
          .stage-1-block-drop .nintendo-text { opacity: 0; }

          .stage-2-text-reveal .nintendo-block {
            animation: blockVanish 0.3s ease-in forwards;
          }
          .stage-2-text-reveal .nintendo-text {
            animation: textAppear 0.5s ease-out 0.3s forwards;
            display: flex;
          }
          
          .stage-3-fade-out {
            animation: fadeOutTotal 1s forwards;
          }

          /* --- Logo 样式 --- */
          .logoContainer {
            position: relative;
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100px;
          }

          .nintendo-block {
            position: absolute;
            width: 280px; /* ★★★ 修改：加宽到 280px 以覆盖 Kentendo ★★★ */
            height: 50px;
            background: #E60012;
            border-radius: 25px;
            box-shadow: 0 5px 0 #8B0000, 0 10px 20px rgba(230, 0, 18, 0.5);
          }

          .nintendo-text {
            position: relative;
            z-index: 2;
            font-family: 'Arial Black', 'Impact', sans-serif;
            font-size: 3rem;
            font-weight: 900;
            letter-spacing: 2px;
            background: linear-gradient(to right, #FFD700, #FF4500, #E60012, #9400D3, #0000FF);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            text-shadow: 2px 2px 0 #000, -2px -2px 0 #fff;
            filter: drop-shadow(0 5px 5px rgba(0,0,0,0.5));
          }
          .nintendo-text span {
            display: inline-block;
            animation: bounce 1s infinite alternate ease-in-out;
          }
          .nintendo-text span:nth-child(odd) { animation-delay: 0.1s; }
          @keyframes bounce { from { transform: translateY(0); } to { transform: translateY(-5px); } }
        `}
      </style>
    </div>
  );
};

const styles = {
  container: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    background: "linear-gradient(135deg, #000046, #1CB5E0)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 9999,
    overflow: "hidden",
    cursor: "pointer",
  },
  tm: {
    fontSize: "1rem",
    verticalAlign: "top",
    color: "#FFD700",
    WebkitTextFillColor: "#FFD700",
    textShadow: "1px 1px 0 #000",
  },
  scanlines: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    background:
      "linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.06), rgba(0, 255, 0, 0.02), rgba(0, 0, 255, 0.06))",
    backgroundSize: "100% 4px, 6px 100%",
    pointerEvents: "none",
    zIndex: 10,
    opacity: 0.6,
  },
};

export default SplashScreen;
