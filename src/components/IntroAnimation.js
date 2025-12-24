import React, { useEffect, useRef } from "react";
import { AudioEngine } from "../systems/AudioEngine";

// === 颜色常量 ===
const C = {
  RED: "#D32F2F",
  RED_L: "#FF5252",
  RED_D: "#B71C1C",
  WHITE: "#FFFFFF",
  WHITE_D: "#E0E0E0",
  BLACK: "#111111",
  GREY: "#333333",
  SKIN: "#FFCCBC",
  GOLD: "#FFD700",
  BLUE_NEON: "#00ffff",
  RED_NEON: "#ff0000",
  // Cat Colors
  CAT_W: "#E3F2FD",
  CAT_B: "#212121",
  CAT_O_L: "#FFECB3",
  CAT_O_D: "#FF9800",
  // CRT
  CRT_GREEN: "#00ff00",
};

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 400;

// === 时间轴配置 ===
const DUR_DANCE = 300; // 5秒
const DUR_ALERT = 120; // 2秒
const DUR_CCTV = 600; // 10秒
const DUR_DEPLOY = 300; // 5秒

const END_S1 = DUR_DANCE;
const END_S2 = END_S1 + DUR_ALERT;
const END_S3 = END_S2 + DUR_CCTV;
const END_S4 = END_S3 + DUR_DEPLOY;

const IntroAnimation = ({ onComplete }) => {
  const canvasRef = useRef(null);
  const requestRef = useRef(null);
  const frameRef = useRef(0);

  // 绘图辅助
  const drawRect = (ctx, x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  };

  const drawText = (
    ctx,
    text,
    x,
    y,
    color,
    size = 20,
    align = "left",
    font = "monospace"
  ) => {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.font = `bold ${size}px "${font}", "Microsoft YaHei", sans-serif`;
    ctx.fillText(text, x, y);
  };

  // --- 音乐控制逻辑 ---
  useEffect(() => {
    AudioEngine.init();
    AudioEngine.playBGM("intro_party");
    return () => {
      cancelAnimationFrame(requestRef.current);
      AudioEngine.stopBGM();
    };
  }, []);

  // --- 电影级 CRT & 特效叠加层 ---
  const drawCinematicOverlay = (ctx, frame) => {
    // 扫描线
    ctx.fillStyle = "rgba(0, 0, 0, 0.1)";
    for (let i = 0; i < CANVAS_HEIGHT; i += 2)
      ctx.fillRect(0, i, CANVAS_WIDTH, 1);

    // 晕影 (Vignette)
    const gradient = ctx.createRadialGradient(
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2,
      CANVAS_HEIGHT / 3,
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2,
      CANVAS_HEIGHT
    );
    gradient.addColorStop(0, "rgba(0,0,0,0)");
    gradient.addColorStop(1, "rgba(0,0,0,0.6)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // 胶片噪点
    if (frame % 3 === 0) {
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      for (let i = 0; i < 50; i++)
        ctx.fillRect(
          Math.random() * CANVAS_WIDTH,
          Math.random() * CANVAS_HEIGHT,
          1,
          1
        );
    }

    // 电影黑边
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, CANVAS_WIDTH, 40);
    ctx.fillRect(0, CANVAS_HEIGHT - 40, CANVAS_WIDTH, 40);
  };

  // --- 高精度 Agent 绘制 ---
  // 使用 p=2 像素作为基础单位，但在细节处使用 1px
  const drawDetailedAgent = (ctx, x, y, pose, isSalute = false) => {
    ctx.save();
    ctx.translate(x, y);
    const s = 3; // 整体放大倍数
    ctx.scale(s, s);

    const oy = pose % 30 < 15 ? 0 : -1;

    // 身体 (西装) - 红色圣诞版
    drawRect(ctx, -4, 0 + oy, 8, 10, C.RED);
    drawRect(ctx, -4, 10 + oy, 8, 1, C.WHITE); // 白边
    // 领带
    drawRect(ctx, -1, 1 + oy, 2, 6, C.BLACK);
    // 金扣子
    drawRect(ctx, -1, 8 + oy, 2, 1, C.GOLD);

    // 头部
    drawRect(ctx, -3, -5 + oy, 6, 5, C.SKIN); // 脸
    drawRect(ctx, -4, -4 + oy, 8, 2, C.BLACK); // 墨镜
    drawRect(ctx, -3, -4 + oy, 1, 1, "rgba(255,255,255,0.5)"); // 墨镜反光

    // 圣诞帽
    drawRect(ctx, -4, -7 + oy, 8, 2, C.WHITE); // 帽沿
    drawRect(ctx, -3, -10 + oy, 6, 3, C.RED); // 帽身
    drawRect(ctx, 3, -9 + oy, 2, 2, C.WHITE); // 帽球

    // 手臂动作
    if (isSalute) {
      drawRect(ctx, 4, -4 + oy, 2, 6, C.RED); // 右手敬礼
      drawRect(ctx, -6, 2 + oy, 2, 6, C.RED); // 左手放下
    } else if (pose % 40 < 20) {
      drawRect(ctx, -7, 1 + oy, 2, 6, C.RED); // 左摆
      drawRect(ctx, 5, 3 + oy, 2, 6, C.RED); // 右摆
    } else {
      drawRect(ctx, -6, 3 + oy, 2, 6, C.RED);
      drawRect(ctx, 6, 1 + oy, 2, 6, C.RED);
    }

    // 腿
    drawRect(ctx, -3, 11 + oy, 2, 5, C.BLACK);
    drawRect(ctx, 1, 11 + oy, 2, 5, C.BLACK);

    ctx.restore();
  };

  // --- 高精度 Cat 绘制 ---
  const drawDetailedCat = (ctx, x, y, type, pose) => {
    ctx.save();
    ctx.translate(x, y);
    const s = 3;
    ctx.scale(s, s);

    const c1 = type === "cow" ? C.CAT_W : C.CAT_O_L;
    const c2 = type === "cow" ? C.CAT_B : C.CAT_O_D;
    const oy = pose % 20 < 10 ? 0 : -2;

    // 身体
    drawRect(ctx, -5, 0 + oy, 10, 7, c1);
    // 花纹
    if (type === "cow") {
      drawRect(ctx, -3, 1 + oy, 3, 4, c2);
      drawRect(ctx, 2, 3 + oy, 2, 2, c2);
    } else {
      drawRect(ctx, -4, 1 + oy, 2, 5, c2);
      drawRect(ctx, 0, 1 + oy, 2, 5, c2);
      drawRect(ctx, 3, 1 + oy, 2, 5, c2);
    }

    // 头
    drawRect(ctx, -4, -5 + oy, 8, 5, c1);
    // 耳朵
    drawRect(ctx, -5, -7 + oy, 2, 2, c2);
    drawRect(ctx, 3, -7 + oy, 2, 2, c2);
    // 眼睛
    drawRect(ctx, -3, -3 + oy, 2, 1, C.BLACK);
    drawRect(ctx, 1, -3 + oy, 2, 1, C.BLACK);

    // 尾巴摇摆
    if (pose % 40 < 20) drawRect(ctx, 5, 1 + oy, 2, 4, c1);
    else drawRect(ctx, 6, 0 + oy, 2, 4, c1);

    ctx.restore();
  };

  // --- 主循环 ---
  const update = () => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    frameRef.current++;
    const f = frameRef.current;

    // 场景 1: 派对
    if (f < END_S1) {
      const hue = (f / 2) % 360;
      ctx.fillStyle = `hsla(${hue}, 60%, 20%, 1)`;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // 迪斯科灯光球
      const ballX = CANVAS_WIDTH / 2;
      const ballY = 70;
      for (let i = 0; i < 12; i++) {
        const angle = (f * 0.02 + (i * Math.PI) / 6) % (Math.PI * 2);
        ctx.fillStyle = `hsla(${(f + i * 30) % 360}, 100%, 70%, 0.2)`;
        ctx.beginPath();
        ctx.moveTo(ballX, ballY);
        ctx.lineTo(ballX + Math.cos(angle - 0.1) * 400, CANVAS_HEIGHT);
        ctx.lineTo(ballX + Math.cos(angle + 0.1) * 400, CANVAS_HEIGHT);
        ctx.fill();
      }
      // 绘制地板
      const grad = ctx.createLinearGradient(0, 300, 0, CANVAS_HEIGHT);
      grad.addColorStop(0, `hsla(${hue}, 80%, 40%, 0.4)`);
      grad.addColorStop(1, `hsla(${hue}, 80%, 10%, 0.8)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 300, CANVAS_WIDTH, 100);

      drawRect(ctx, ballX - 25, ballY - 25, 50, 50, "#D0D0D0"); // 灯球本体
      drawText(
        ctx,
        "✨ 特工的圣诞前夜派对 ✨",
        CANVAS_WIDTH / 2,
        340,
        "#fff",
        28,
        "center"
      );

      drawDetailedAgent(ctx, 400, 250, f);
      drawDetailedCat(ctx, 300, 270, "cow", f);
      drawDetailedCat(ctx, 500, 270, "orange", f + 15);

      // 场景 2: 紧急中断
    } else if (f < END_S2) {
      const localF = f - END_S1;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      if (localF === 1) {
        AudioEngine.stopBGM();
        AudioEngine.sfxHit();
      }
      if (Math.floor(localF / 10) % 2 === 0) {
        ctx.fillStyle = "rgba(255, 0, 0, 0.2)";
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      }

      drawDetailedAgent(ctx, 400, 250, 0); // 呆住

      // 手机
      drawRect(ctx, 392, 235, 16, 24, C.BLACK);
      if (localF % 10 < 5) drawRect(ctx, 394, 237, 12, 20, C.RED_NEON); // 闪烁屏幕

      drawText(
        ctx,
        "⚠️ 紧急加密通讯接入 ⚠️",
        CANVAS_WIDTH / 2,
        180,
        C.RED_NEON,
        32,
        "center"
      );

      // 场景 3: CCTV 简报
    } else if (f < END_S3) {
      const localF = f - END_S2;
      ctx.fillStyle = "#050505";
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      if (localF === 1) {
        AudioEngine.playBGM("intro_tense");
        AudioEngine.sfxTyping();
      }

      const textX = 50;
      const textY = 100;
      drawText(ctx, "[ HQ 指令 ]", textX, 80, C.BLUE_NEON, 22);
      const lines = [
        "特工，立刻停止休假。",
        "看这该死的监控...",
        "YETI-PRIME 偷光了礼物！",
        "这是宣战。",
        "任务：摧毁它，夺回圣诞。",
      ];
      lines.forEach((line, i) => {
        if (localF > i * 60) {
          drawText(
            ctx,
            line,
            textX,
            textY + i * 35,
            i > 1 ? C.RED_NEON : C.CRT_GREEN,
            18
          );
          if (localF === i * 60 + 1) AudioEngine.sfxTyping();
        }
      });

      // CCTV 屏幕
      const cctvX = 380;
      const cctvY = 80;
      const cctvW = 380;
      const cctvH = 240;
      ctx.strokeStyle = C.RED_NEON;
      ctx.lineWidth = 2;
      ctx.strokeRect(cctvX, cctvY, cctvW, cctvH);
      ctx.fillStyle = "#001100";
      ctx.fillRect(cctvX + 2, cctvY + 2, cctvW - 4, cctvH - 4);

      // CCTV 内容
      ctx.save();
      ctx.beginPath();
      ctx.rect(cctvX + 2, cctvY + 2, cctvW - 4, cctvH - 4);
      ctx.clip();
      const cx = cctvX + cctvW / 2;
      const cy = cctvY + cctvH / 2 + 20;
      const t = localF % 300;
      // 圣诞树底座
      ctx.fillStyle = "#3E2723";
      ctx.fillRect(cx - 10, cy, 20, 20);
      // 树叶 (被偷走动画)
      if (t < 150) {
        ctx.fillStyle = "#1B5E20";
        ctx.beginPath();
        ctx.moveTo(cx, cy - 80);
        ctx.lineTo(cx - 40, cy);
        ctx.lineTo(cx + 40, cy);
        ctx.fill();
        drawRect(ctx, cx - 15, cy - 20, 10, 10, C.RED); // 礼物
        drawRect(ctx, cx + 5, cy - 15, 15, 15, C.GOLD);
      }
      // 机械爪抓取
      if (t > 100 && t < 220) {
        const clawY = t < 150 ? cy - 60 + (t - 100) : cy - 10 - (t - 150) * 2;
        ctx.fillStyle = "#555";
        ctx.fillRect(cx - 5, cctvY, 10, clawY - cctvY); // 绳索
        const open = t < 140 || t > 160 ? 25 : 5; // 张开/抓紧
        ctx.beginPath();
        ctx.moveTo(cx, clawY);
        ctx.lineTo(cx - open, clawY + 20);
        ctx.lineTo(cx + open, clawY + 20);
        ctx.fill();
        if (t === 150) AudioEngine.sfxHit();
      }
      ctx.restore();

      drawText(
        ctx,
        "🔴 REC 12-24 23:55:01",
        cctvX + 10,
        cctvY + 25,
        C.RED_NEON,
        14
      );
      // 扫描线
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.fillRect(cctvX, cctvY + ((localF * 2) % cctvH), cctvW, 2);

      // 场景 4: 出击
    } else if (f < END_S4) {
      const localF = f - END_S3;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      if (localF === 1) AudioEngine.stopBGM();

      if (localF < 60) {
        drawDetailedAgent(ctx, 400, 250, 0, true); // 敬礼
        drawText(
          ctx,
          "“收到，长官。圣诞节由我来守护。”",
          400,
          200,
          C.WHITE,
          24,
          "center"
        );
      } else {
        if (localF === 60) AudioEngine.sfxPowerUp();
        // 极速线
        const speed = (localF - 60) * 4;
        for (let i = 0; i < 20; i++) {
          const lx = Math.random() * CANVAS_WIDTH;
          const ly = CANVAS_HEIGHT / 2 + (Math.random() - 0.5) * 100;
          drawRect(
            ctx,
            lx - speed * 3,
            ly,
            Math.random() * 100 + 50,
            2,
            C.BLUE_NEON
          );
        }
        // 跑车冲刺 (简易侧视图)
        const carX = 400 + speed;
        drawRect(ctx, carX - 40, 260, 80, 20, C.RED);
        drawRect(ctx, carX - 10, 250, 40, 10, "#333"); // 窗户
        drawRect(ctx, carX - 30, 275, 15, 15, C.BLACK); // 轮子
        drawRect(ctx, carX + 20, 275, 15, 15, C.BLACK);

        drawText(ctx, "出击!!!", carX, 220, C.RED_NEON, 40, "center", "Impact");
      }
    } else {
      onComplete();
      return;
    }

    drawCinematicOverlay(ctx, f);
    requestRef.current = requestAnimationFrame(update);
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(update);
    return () => cancelAnimationFrame(requestRef.current);
  }, []);

  return (
    <div style={styles.container}>
      <div style={styles.gameArea}>
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          style={styles.canvas}
        />
      </div>
    </div>
  );
};

const styles = {
  // 全屏黑色背景容器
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
  // 保持比例的显示区域
  gameArea: {
    position: "relative",
    width: "100%",
    height: "100%",
    maxWidth: "200vh", // 2:1 比例
    maxHeight: "50vw",
    border: "2px solid #111",
    boxShadow: "0 0 50px rgba(0,0,0,0.8)",
    backgroundColor: "#000",
    overflow: "hidden",
  },
  // 填充显示区域
  canvas: {
    width: "100%",
    height: "100%",
    display: "block",
    imageRendering: "pixelated", // 关键：像素化缩放
  },
};

export default IntroAnimation;
