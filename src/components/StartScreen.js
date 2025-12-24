import React, { useEffect, useRef, useState } from "react";
import { AudioEngine } from "../systems/AudioEngine";
import { loadAllAssets } from "../data/Assets";

const StartScreen = ({ onStart }) => {
  const canvasRef = useRef(null);
  const requestRef = useRef(null);
  const avatarRef = useRef(null);
  const danceTimerRef = useRef(0);
  const snowflakesRef = useRef([]);
  const discoLightsRef = useRef([]);
  const [assetsLoaded, setAssetsLoaded] = useState(false);
  const canInteractRef = useRef(false);

  // === 新增：音乐合成器 Ref ===
  const introAudioCtxRef = useRef(null);
  const isIntroPlayingRef = useRef(false);

  // 内部分辨率保持 800x400 (2:1 比例)，用于像素绘制
  const INTERNAL_WIDTH = 800;
  const INTERNAL_HEIGHT = 400;

  // 颜色定义
  const C = {
    WALL: "#2c3e50",
    WALL_D: "#1a252f",
    PILLAR: "#34495e",
    PILLAR_L: "#46637f",
    FLOOR: "#3d2817",
    FLOOR_L: "#573a22",
    RED: "#e74c3c",
    GREEN: "#2ecc71",
    GOLD: "#f1c40f",
    WHITE: "#ffffff",
    BLACK: "#000000",
  };

  // =========================================================
  // ★★★ 新增部分：代码生成迪斯科音乐 (Web Audio API) ★★★
  // =========================================================
  useEffect(() => {
    const initIntroMusic = () => {
      // 防止重复初始化
      if (introAudioCtxRef.current) return;

      const AudioContext = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioContext();
      introAudioCtxRef.current = ctx;

      // 1. 乐器：合成器贝斯 (Sawtooth波形)
      const playBass = (freq, time, dur) => {
        if (ctx.state === "suspended") ctx.resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, time);

        // 低通滤波器，让声音更厚重
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(800, time);
        filter.frequency.exponentialRampToValueAtTime(200, time + dur);

        gain.gain.setValueAtTime(0.3, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + dur);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(time);
        osc.stop(time + dur);
      };

      // 2. 乐器：底鼓 (Kick Drum)
      const playKick = (time) => {
        if (ctx.state === "suspended") ctx.resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.setValueAtTime(150, time);
        osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.5);
        gain.gain.setValueAtTime(0.8, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 0.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(time);
        osc.stop(time + 0.5);
      };

      // 3. 乐器：军鼓/拍手 (Snare/Clap)
      const playSnare = (time) => {
        if (ctx.state === "suspended") ctx.resume();
        const noiseBuffer = ctx.createBuffer(
          1,
          ctx.sampleRate * 0.1,
          ctx.sampleRate
        );
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < output.length; i++) {
          output[i] = Math.random() * 2 - 1;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuffer;
        const noiseFilter = ctx.createBiquadFilter();
        noiseFilter.type = "highpass";
        noiseFilter.frequency.value = 1000;
        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.4, time);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, time + 0.1);
        noise.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(ctx.destination);
        noise.start(time);
      };

      // 4. 编曲：迪斯科循环 (120 BPM)
      // 贝斯线：C minor pentatonicish funky line
      const bassLine = [
        65.41,
        0,
        65.41,
        0,
        130.81,
        0,
        116.54,
        98.0, // C2, C3, Bb2, G2
        65.41,
        0,
        65.41,
        77.78,
        0,
        0,
        0,
        0, // C2, Eb2
      ];

      let noteIndex = 0;
      let nextNoteTime = ctx.currentTime;
      const tempo = 120;
      const secondsPerBeat = 60.0 / tempo;
      const quarterNoteTime = secondsPerBeat;

      const scheduler = () => {
        // 预调度 0.1秒内的音符
        while (nextNoteTime < ctx.currentTime + 0.1) {
          // 播放底鼓 (每拍一下: 1, 2, 3, 4) - 典型的 "Four on the floor"
          if (noteIndex % 2 === 0) {
            // 这里的索引是8分音符，所以%2是4分音符
            playKick(nextNoteTime);
          }
          // 播放军鼓 (每隔一拍: 2, 4)
          if (noteIndex % 4 === 2) {
            playSnare(nextNoteTime);
          }

          // 播放贝斯 (8分音符律动)
          const freq = bassLine[noteIndex % bassLine.length];
          if (freq > 0) {
            playBass(freq, nextNoteTime, quarterNoteTime / 2);
          }

          // 推进时间 (8分音符)
          nextNoteTime += quarterNoteTime / 2;
          noteIndex++;
        }

        if (isIntroPlayingRef.current) {
          requestAnimationFrame(scheduler);
        }
      };

      // 启动
      if (!isIntroPlayingRef.current) {
        isIntroPlayingRef.current = true;
        scheduler();
      }
    };

    // 尝试初始化音乐
    // 注意：浏览器通常需要用户交互(点击)后才允许播放声音
    // 如果你从 Splash Screen 点击进来，声音会自动播放
    initIntroMusic();

    // 监听任意点击来“解冻”音频上下文（如果被浏览器阻止了自动播放）
    const unlockAudio = () => {
      if (
        introAudioCtxRef.current &&
        introAudioCtxRef.current.state === "suspended"
      ) {
        introAudioCtxRef.current.resume();
      }
    };
    window.addEventListener("click", unlockAudio);
    window.addEventListener("keydown", unlockAudio);

    return () => {
      // 清理：组件卸载时停止音乐，销毁上下文
      isIntroPlayingRef.current = false;
      if (introAudioCtxRef.current) {
        introAudioCtxRef.current.close();
        introAudioCtxRef.current = null;
      }
      window.removeEventListener("click", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
    };
  }, []);
  // =========================================================
  // ★★★ 音乐部分结束 ★★★
  // =========================================================

  // 1. 初始化资源和粒子系统
  useEffect(() => {
    const timer = setTimeout(() => {
      canInteractRef.current = true;
    }, 500);
    const { sprites } = loadAllAssets();
    if (sprites && sprites["avatarAgent"]) {
      avatarRef.current = sprites["avatarAgent"];
    }

    // 初始化雪花
    snowflakesRef.current = Array.from({ length: 150 }, () => ({
      x: Math.random() * INTERNAL_WIDTH,
      y: Math.random() * INTERNAL_HEIGHT,
      size: Math.random() > 0.8 ? 2 : 1,
      speed: Math.random() * 1.5 + 0.5,
    }));

    // 初始化迪斯科地板灯光
    discoLightsRef.current = Array.from({ length: 50 }, () => ({
      x: INTERNAL_WIDTH / 2 - 150 + Math.random() * 300,
      y: INTERNAL_HEIGHT - 80 + Math.random() * 60,
      color: [C.RED, C.GREEN, C.GOLD, "#3498db", "#9b59b6"][
        Math.floor(Math.random() * 5)
      ],
      timer: Math.random() * 100,
    }));

    setAssetsLoaded(true);
    return () => clearTimeout(timer);
  }, []);

  // 2. 绘制辅助函数
  const drawRect = (ctx, x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  };

  // 绘制像素圣诞树
  const drawChristmasTree = (ctx, x, y, scale = 1) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    // 树干
    drawRect(ctx, -10, 80, 20, 20, "#5d4037");
    // 树叶
    const layers = [
      [-40, 40, 80, 40],
      [-30, 10, 60, 30],
      [-20, -10, 40, 20],
    ];
    layers.forEach(([lx, ly, lw, lh]) => {
      drawRect(ctx, lx, ly, lw, lh, C.GREEN);
      // 装饰灯
      for (let i = 0; i < 5; i++)
        drawRect(
          ctx,
          lx + Math.random() * (lw - 4),
          ly + Math.random() * (lh - 4),
          4,
          4,
          Math.random() > 0.5 ? C.RED : C.GOLD
        );
    });
    // 树顶星
    drawRect(ctx, -5, -20, 10, 10, C.GOLD);
    ctx.restore();
  };

  // 绘制圣诞装饰线
  const drawGarland = (ctx, x1, y1, x2, y2, drop) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, y1 + drop, x2, y2);
    ctx.strokeStyle = C.GREEN;
    ctx.lineWidth = 6;
    ctx.stroke();
    // 灯泡
    const points = 10;
    for (let i = 1; i < points; i++) {
      const t = i / points;
      const tx =
        (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
      const ty =
        (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (y1 + drop) + t * t * y2;
      drawRect(
        ctx,
        tx - 2,
        ty - 2,
        4,
        4,
        danceTimerRef.current % 20 > 10 ? C.RED : C.GOLD
      );
    }
  };

  // 3. 绘制大厅背景
  const drawBackground = (ctx) => {
    // 墙壁和天花板
    drawRect(ctx, 0, 0, INTERNAL_WIDTH, INTERNAL_HEIGHT, C.WALL);
    // 天花板横梁
    for (let i = 0; i < INTERNAL_HEIGHT / 2; i += 40)
      drawRect(ctx, 0, i, INTERNAL_WIDTH, 10, C.WALL_D);

    // 远景墙面
    drawRect(ctx, 200, 100, 400, 250, C.WALL_D);
    // 远景门
    drawRect(ctx, 360, 200, 80, 150, "#4a3121");

    // 地板 (透视效果)
    ctx.beginPath();
    ctx.moveTo(0, INTERNAL_HEIGHT);
    ctx.lineTo(800, INTERNAL_HEIGHT);
    ctx.lineTo(600, 350);
    ctx.lineTo(200, 350);
    ctx.fillStyle = C.FLOOR;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(200, 350);
    ctx.lineTo(600, 350);
    ctx.lineTo(550, 300);
    ctx.lineTo(250, 300);
    ctx.fillStyle = C.FLOOR_L;
    ctx.fill();

    // 柱子
    const pillars = [
      [50, 380, 1.2],
      [700, 380, 1.2],
      [200, 320, 0.8],
      [550, 320, 0.8],
    ];
    pillars.forEach(([px, py, s]) => {
      drawRect(ctx, px - 20 * s, 0, 40 * s, py, C.PILLAR);
      drawRect(ctx, px - 15 * s, 0, 10 * s, py, C.PILLAR_L);
      // 柱子上的装饰线
      drawGarland(ctx, px - 20 * s, 100 * s, px + 20 * s, 120 * s, 20 * s);
      drawGarland(ctx, px - 20 * s, 200 * s, px + 20 * s, 220 * s, 20 * s);
    });

    // 圣诞树
    drawChristmasTree(ctx, 150, 300, 0.8);
    drawChristmasTree(ctx, 650, 300, 0.8);
    drawChristmasTree(ctx, 400, 250, 0.6); // 远景中间的树
  };

  // 4. 舞蹈动作计算
  const calculateDancePose = (timer) => {
    const cycle = timer % 600;
    let offsetX = 0,
      offsetY = 0,
      rotation = 0,
      scaleX = 1,
      scaleY = 1;
    if (cycle < 200) {
      rotation = -0.05;
      offsetX = -5;
      if (cycle % 100 > 85) {
        rotation = 0.15;
        offsetX = 2;
      }
    } else if (cycle < 300) {
      const spinProgress = (cycle - 200) / 100;
      rotation = spinProgress * Math.PI * 4;
      scaleX = 1.0 - Math.abs(Math.sin(spinProgress * Math.PI * 2)) * 0.3;
      offsetY = -Math.sin(spinProgress * Math.PI) * 10;
    } else {
      const swayT = (cycle - 300) * 0.05;
      offsetX = Math.sin(swayT) * 30;
      rotation = Math.cos(swayT) * 0.2;
      offsetY = Math.abs(Math.sin(swayT * 2)) * 8;
      scaleY = 1.0 + Math.sin(swayT * 2) * 0.05;
    }
    return { offsetX, offsetY, rotation, scaleX, scaleY };
  };

  // 5. 主绘制循环
  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas || !avatarRef.current) return;
    const ctx = canvas.getContext("2d");

    // 关键：关闭平滑，保持像素锐利
    ctx.imageSmoothingEnabled = false;

    danceTimerRef.current++;

    // 绘制背景
    drawBackground(ctx);

    // 绘制迪斯科地板
    discoLightsRef.current.forEach((light) => {
      light.timer++;
      if (light.timer % 20 < 10)
        drawRect(ctx, light.x, light.y, 8, 4, light.color);
    });

    // 绘制特工
    const centerX = INTERNAL_WIDTH / 2;
    const centerY = INTERNAL_HEIGHT - 80;
    const avatarSize = 128;
    const pose = calculateDancePose(danceTimerRef.current);

    ctx.save();
    ctx.translate(centerX + pose.offsetX, centerY + pose.offsetY);
    ctx.rotate(pose.rotation);
    ctx.scale(pose.scaleX, pose.scaleY);
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(0, avatarSize / 2 - 5, 40, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(
      avatarRef.current,
      -avatarSize / 2,
      -avatarSize / 2,
      avatarSize,
      avatarSize
    );
    ctx.restore();

    // 绘制雪花
    ctx.fillStyle = C.WHITE;
    snowflakesRef.current.forEach((flake) => {
      ctx.fillRect(flake.x, flake.y, flake.size, flake.size);
      flake.y += flake.speed;
      if (flake.y > INTERNAL_HEIGHT) {
        flake.y = -flake.size;
        flake.x = Math.random() * INTERNAL_WIDTH;
      }
    });

    requestRef.current = requestAnimationFrame(draw);
  };

  useEffect(() => {
    if (assetsLoaded) requestRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(requestRef.current);
  }, [assetsLoaded]);

  const handleInteract = () => {
    if (!canInteractRef.current) return;

    // 停止 Intro 音乐
    if (introAudioCtxRef.current) {
      introAudioCtxRef.current.close();
      introAudioCtxRef.current = null;
    }
    isIntroPlayingRef.current = false;

    AudioEngine.init();
    AudioEngine.playBGM("menu");
    onStart();
  };

  useEffect(() => {
    window.addEventListener("keydown", handleInteract);
    window.addEventListener("click", handleInteract);
    return () => {
      window.removeEventListener("keydown", handleInteract);
      window.removeEventListener("click", handleInteract);
    };
  }, [onStart]);

  if (!assetsLoaded) return <div style={styles.loading}>LOADING...</div>;

  return (
    <div style={styles.container}>
      {/* 游戏画面容器，用于保持比例 */}
      <div style={styles.gameArea}>
        <canvas
          ref={canvasRef}
          width={INTERNAL_WIDTH}
          height={INTERNAL_HEIGHT}
          style={styles.canvas}
        />
        <div style={styles.uiLayer}>
          <h1 style={styles.title}>AGENT K</h1>
          <p style={styles.subtitle}>CHRISTMAS MISSION</p>
          <p style={styles.blinkText}>PRESS ANY KEY TO START</p>
        </div>
      </div>
    </div>
  );
};

// 定义像素风格字体栈
const pixelFontFamily = '"Press Start 2P", "Courier New", monospace';

const styles = {
  // 1. 全屏黑色背景容器
  container: {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100vw",
    height: "100vh",
    backgroundColor: "#000",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 9999,
  },
  // 2. 游戏画面区域，保持 2:1 比例 (800x400)
  // 使用 max-width/height 确保画面不会被拉伸变形
  gameArea: {
    position: "relative",
    width: "100%",
    height: "100%",
    maxWidth: "200vh", // 因为比例是 2:1 (宽:高)，所以最大宽度是高度的2倍
    maxHeight: "50vw", // 最大高度是宽度的0.5倍
    border: "6px solid #2c3e50",
    borderRadius: "4px",
    boxShadow:
      "0 0 50px rgba(231, 76, 60, 0.5), inset 0 0 20px rgba(0,0,0,0.5)",
    overflow: "hidden",
    backgroundColor: "#000",
  },
  // 3. Canvas 填满游戏区域，并开启像素化渲染
  canvas: {
    display: "block",
    width: "100%",
    height: "100%",
    imageRendering: "pixelated", // 关键：保持像素清晰
  },
  // 4. UI 层覆盖在游戏区域之上
  uiLayer: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "flex-start", // 靠上对齐
    pointerEvents: "none",
    paddingTop: "15%", // 使用百分比 padding 适应屏幕缩放
    textShadow: "4px 4px 0px #000",
  },
  title: {
    fontSize: "clamp(40px, 8vw, 80px)", // 响应式字体大小
    color: "#ffffff",
    margin: "0 0 10px 0",
    fontFamily: pixelFontFamily,
    letterSpacing: "4px",
  },
  subtitle: {
    fontSize: "clamp(18px, 4vw, 36px)", // 响应式字体大小
    color: "#f1c40f",
    fontFamily: pixelFontFamily,
    marginTop: "0px",
    letterSpacing: "2px",
  },
  blinkText: {
    position: "absolute",
    bottom: "10%", // 相对底部位置
    fontSize: "clamp(14px, 3vw, 24px)", // 响应式字体大小
    color: "#ffffff",
    fontFamily: pixelFontFamily,
    animation: "blink 0.8s step-end infinite",
  },
  loading: {
    color: "white",
    fontFamily: pixelFontFamily,
    fontSize: "24px",
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
  },
};

if (!document.getElementById("blink-style")) {
  const styleSheet = document.createElement("style");
  styleSheet.id = "blink-style";
  styleSheet.type = "text/css";
  styleSheet.innerText = `
        @import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap');
        @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
    `;
  document.head.appendChild(styleSheet);
}

export default StartScreen;
