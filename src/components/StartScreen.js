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

  // 内部分辨率保持 800x400，用于像素绘制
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
    ctx.fillRect(x, y, w, h);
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

  // 4. 舞蹈动作计算 (保持不变)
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

    // 绘制特工 (现在是红色的了!)
    const centerX = INTERNAL_WIDTH / 2;
    const centerY = INTERNAL_HEIGHT - 80;
    const avatarSize = 128;
    const pose = calculateDancePose(danceTimerRef.current);

    ctx.save();
    ctx.translate(centerX + pose.offsetX, centerY + pose.offsetY);
    ctx.rotate(pose.rotation);
    ctx.scale(pose.scaleX, pose.scaleY);
    // 添加一点阴影让他在地板上更真实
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
      <canvas
        ref={canvasRef}
        width={INTERNAL_WIDTH}
        height={INTERNAL_HEIGHT}
        style={styles.canvas}
      />
      <div style={styles.uiLayer}>
        {/* 使用像素风格字体的标题 */}
        <h1 style={styles.title}>AGENT YAN</h1>
        <p style={styles.subtitle}>CHRISTMAS MISSION</p>
        <p style={styles.blinkText}>PRESS ANY KEY TO START</p>
      </div>
    </div>
  );
};

// 定义像素风格字体栈
const pixelFontFamily = '"Press Start 2P", "Courier New", monospace';

const styles = {
  container: {
    position: "relative",
    width: 1200,
    height: 600,
    border: "6px solid #2c3e50",
    borderRadius: "4px",
    boxShadow:
      "0 0 50px rgba(231, 76, 60, 0.5), inset 0 0 20px rgba(0,0,0,0.5)",
    backgroundColor: "#000",
    overflow: "hidden",
  },
  canvas: {
    display: "block",
    width: "100%",
    height: "100%",
    imageRendering: "pixelated",
  },
  uiLayer: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "flex-start",
    pointerEvents: "none",
    paddingTop: "80px",
    textShadow: "4px 4px 0px #000", // 全局像素阴影
  },
  title: {
    fontSize: "80px",
    color: "#ffffff",
    margin: "0 0 10px 0",
    fontFamily: pixelFontFamily,
    letterSpacing: "4px",
  },
  subtitle: {
    fontSize: "36px",
    color: "#f1c40f", // 金色
    fontFamily: pixelFontFamily,
    marginTop: "0px",
    letterSpacing: "2px",
  },
  blinkText: {
    position: "absolute",
    bottom: "60px",
    fontSize: "24px",
    color: "#ffffff",
    fontFamily: pixelFontFamily,
    animation: "blink 0.8s step-end infinite", // 使用 step-end 让闪烁更有像素感
  },
  loading: { color: "white", fontFamily: pixelFontFamily, fontSize: "24px" },
};

if (!document.getElementById("blink-style")) {
  const styleSheet = document.createElement("style");
  styleSheet.id = "blink-style";
  styleSheet.type = "text/css";
  // 引入一个 Google 像素字体以获得最佳效果 (如果网络不通会回退到 Courier New)
  styleSheet.innerText = `
        @import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap');
        @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
    `;
  document.head.appendChild(styleSheet);
}

export default StartScreen;
