import React, { useEffect, useRef } from "react";
import { AudioEngine } from "../systems/AudioEngine";

// ==========================================
// 1. 核心颜色与调色板
// ==========================================
const C = {
  // Agent K (High Detail)
  SANTA_RED: "#D32F2F",
  SANTA_RED_L: "#FF5252",
  SANTA_RED_D: "#B71C1C",
  SANTA_TRIM: "#EEEEEE",
  SANTA_TRIM_S: "#BDBDBD",
  SKIN: "#FFCCBC",
  SHADE: "#111",
  SHADE_REFLECT: "#00E5FF",
  GOLD: "#FFD700",
  SACK_GREEN: "#2E7D32",
  SACK_HIGHLIGHT: "#4CAF50",
  GLOVE_BOOT: "#1a1a1a",
  GLOVE_HIGHLIGHT: "#333",

  // Villain (Mecha)
  MECHA_DARK: "#1a1a1a",
  MECHA_MID: "#37474F",
  MECHA_LIGHT: "#78909C",
  EYE_PURPLE: "#D500F9",
  EYE_GLOW: "#EA80FC",

  // Environment & Effects
  NIGHT_SKY: "#050510",
  RAIN_BLUE: "rgba(100, 200, 255, 0.5)",
  NEON_PINK: "#FF0055",
  NEON_CYAN: "#00E5FF",
  GROUND_DARK: "#080808",
  SPARK_YELLOW: "#FFFF00",
  NITRO_BLUE: "#00E5FF",

  // Cars (Miata & Sedan)
  CAR_RED: "#D50000",
  CAR_RED_SHADE: "#8a0000",
  CAR_BLACK: "#080808",
  CAR_WINDSHIELD: "rgba(50,50,50,0.8)",
  CAR_TIRE: "#111",
  RIM_SILVER: "#CCC",
  TAIL_RED: "#FF0000",
  TAIL_ORANGE: "#FFA500",
  WINDSHIELD_REAR: "rgba(100, 200, 255, 0.4)",
  GEAR_TEXT: "#888", // 档位文字颜色

  // UI
  UI_BG: "rgba(0, 10, 20, 0.85)",
  UI_BORDER: "#00E5FF",
  TEXT_MAIN: "#FFF",
  TEXT_ACCENT: "#00E5FF",
};

const WIDTH = 800;
const HEIGHT = 400;
const FPS = 60;

// === 时间轴 (总时长约 23秒) ===
const S1_WALK = 4 * FPS;
const S2_AMBUSH = 2 * FPS;
const S3_SNATCH_CLEAR = 2 * FPS;
const S4_DIALOG = 4 * FPS;
const S5_VILLAIN_ESCAPE = 3 * FPS;
const S6_K_TO_CAR = 3 * FPS;
const S7_GEAR_SHIFT = 3 * FPS;
const S8_FINAL_DRIVE = 4 * FPS;

const END_S1 = S1_WALK;
const END_S2 = END_S1 + S2_AMBUSH;
const END_S3 = END_S2 + S3_SNATCH_CLEAR;
const END_S4 = END_S3 + S4_DIALOG;
const END_S5 = END_S4 + S5_VILLAIN_ESCAPE;
const END_S6 = END_S5 + S6_K_TO_CAR;
const END_S7 = END_S6 + S7_GEAR_SHIFT;
const TOTAL_FRAMES = END_S7 + S8_FINAL_DRIVE;

const Level2IntroAnimation = ({ onComplete }) => {
  const canvasRef = useRef(null);
  const frameRef = useRef(0);
  const requestRef = useRef(null);
  const particlesRef = useRef([]);

  useEffect(() => {
    particlesRef.current = [];
    for (let i = 0; i < 200; i++) {
      particlesRef.current.push({
        x: Math.random() * WIDTH,
        y: Math.random() * HEIGHT,
        vx: -1 - Math.random() * 3,
        vy: 5 + Math.random() * 5,
        type: Math.random() > 0.7 ? "snow" : "rain",
        length: Math.random() * 12 + 5,
      });
    }
  }, []);

  // --- 绘图助手 ---
  const drawRect = (ctx, x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  };

  // 【修复】补充 drawRim 函数定义
  const drawRim = (ctx, x, y, w, h, color) => {
    ctx.fillStyle = color;
    // 这里 w 参数虽然传入，但通常 rim light 只画 1px 宽
    ctx.fillRect(Math.floor(x), Math.floor(y), 1, Math.floor(h));
  };

  const drawGlow = (ctx, x, y, r, color) => {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };

  // ==========================================
  // 角色绘制：Agent K (Detail+)
  // ==========================================
  const drawSantaK = (ctx, x, y, pose, scale = 4, withGift = true) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const ox = -8;
    let bounce = 0;
    let walkLeg = 0;
    let armRun = 0;
    if (typeof pose === "number") {
      bounce = Math.abs(Math.sin(pose * 0.2));
      walkLeg = Math.sin(pose * 0.2) * 2;
    }
    if (pose === "run") {
      bounce = Math.abs(Math.sin(frameRef.current * 0.3)) * 2;
      walkLeg = Math.sin(frameRef.current * 0.3) * 3;
      armRun = Math.cos(frameRef.current * 0.3) * 3;
    }

    // 身体 (大衣)
    drawRect(ctx, ox + 4, 6 - bounce, 10, 12, C.SANTA_RED);
    drawRect(ctx, ox + 5, 6 - bounce, 2, 12, C.SANTA_RED_L); // 高光
    drawRect(ctx, ox + 4, 18 - bounce, 10, 2, C.SANTA_TRIM); // 下摆

    // 腰带 & 金扣
    drawRect(ctx, ox + 3, 14 - bounce, 12, 2, C.GLOVE_BOOT);
    drawRect(ctx, ox + 8, 14 - bounce, 2, 2, C.GOLD);
    drawRect(ctx, ox + 8, 14 - bounce, 1, 1, "#FFF"); // 金扣高光

    // 头部
    drawRect(ctx, ox + 5, 0 - bounce, 8, 8, C.SKIN);
    drawRect(ctx, ox + 5, 3 - bounce, 8, 2, C.SHADE); // 墨镜
    if (bounce < 0.5)
      drawRect(ctx, ox + 6, 3 - bounce, 2, 1, "rgba(255,255,255,0.7)"); // 墨镜反光

    drawRect(ctx, ox + 4, 5 - bounce, 10, 4, C.SANTA_TRIM); // 胡子
    drawRect(ctx, ox + 5, 7 - bounce, 8, 2, C.SANTA_TRIM_S); // 胡子阴影

    // 帽子
    drawRect(ctx, ox + 4, -2 - bounce, 10, 4, C.SANTA_RED);
    drawRect(ctx, ox + 3, 1 - bounce, 12, 2, C.SANTA_TRIM);
    drawRect(ctx, ox + 13, 0 - bounce, 3, 3, C.SANTA_TRIM);

    // 手臂 (增加手套细节)
    const armY = 8 - bounce;
    const drawGlove = (gx, gy) => {
      drawRect(ctx, gx, gy, 3, 3, C.GLOVE_BOOT);
      drawRect(ctx, gx + 1, gy, 1, 2, C.GLOVE_HIGHLIGHT); // 手套高光
    };

    if (withGift) {
      drawRect(ctx, ox + 1, armY, 3, 6, C.SANTA_RED); // 左臂
      drawGlove(ox + 1, armY + 8);
      // 礼物袋 (更立体)
      drawRect(ctx, ox + 10, armY + 2, 7, 9, C.SACK_GREEN);
      drawRect(ctx, ox + 11, armY + 3, 3, 5, C.SACK_HIGHLIGHT);
      drawRect(ctx, ox + 12, armY + 4, 3, 9, C.GOLD);
      drawGlove(ox + 10, armY + 9); // 右手托举
    } else if (pose === "run") {
      drawRect(ctx, ox + 1 - armRun, armY, 3, 6, C.SANTA_RED);
      drawRect(ctx, ox + 10 + armRun, armY, 3, 6, C.SANTA_RED);
    } else if (pose === "shock") {
      drawRect(ctx, ox - 2, armY - 2, 3, 6, C.SANTA_RED);
      drawRect(ctx, ox + 12, armY - 2, 3, 6, C.SANTA_RED);
    } else {
      // 握拳姿势
      drawRect(ctx, ox + 1, armY, 3, 6, C.SANTA_RED);
      drawGlove(ox + 1, armY + 8);
      drawRect(ctx, ox + 10, armY, 3, 6, C.SANTA_RED);
      drawGlove(ox + 10, armY + 8);
    }

    // 腿 (增加靴子细节)
    if (pose !== "drive") {
      const drawLeg = (lx, ly) => {
        drawRect(ctx, lx, ly, 4, 4, C.SANTA_RED); // 裤子
        drawRect(ctx, lx - 1, ly + 4, 5, 4, C.GLOVE_BOOT); // 靴子
        drawRect(ctx, lx, ly + 4, 1, 4, C.GLOVE_HIGHLIGHT); // 靴子反光
      };
      drawLeg(ox + 4 + walkLeg, 20);
      drawLeg(ox + 10 - walkLeg, 20);
    }
    ctx.restore();
  };

  // ==========================================
  // 角色绘制：Mecha Villain (Detail+)
  // ==========================================
  const drawMechaBadGuy = (
    ctx,
    x,
    y,
    f,
    scale = 5,
    pose = "stand",
    armExtend = 0
  ) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const ox = -12;
    const breathe = Math.sin(f * 0.08) * 1;

    // 躯干 (机械结构)
    drawRect(ctx, ox + 6, 6 + breathe, 12, 10, C.MECHA_DARK);
    drawRect(ctx, ox + 8, 8 + breathe, 8, 6, C.MECHA_MID);
    // 金属边缘
    ctx.fillStyle = C.MECHA_LIGHT;
    ctx.fillRect(ox + 6, 6 + breathe, 1, 10);

    // 头部
    drawRect(ctx, ox + 8, 0 + breathe, 8, 6, C.MECHA_DARK);
    drawRect(ctx, ox + 9, 2 + breathe, 2, 2, C.EYE_PURPLE);
    drawRect(ctx, ox + 13, 2 + breathe, 2, 2, C.EYE_PURPLE);
    if (pose !== "snatch_hold")
      drawGlow(ctx, ox + 12, 3 + breathe, 6, C.EYE_GLOW);

    // 右臂 (抢夺臂)
    const rightArmX = ox + 18 - armExtend;
    drawRect(ctx, rightArmX, 6 + breathe, 4 + armExtend, 6, C.MECHA_MID); // 上臂
    // 关节
    drawRect(ctx, ox + 18 - armExtend, 10 + breathe, 4, 2, "#000");
    drawRect(ctx, ox + 19 - armExtend, 12 + breathe, 4, 5, C.MECHA_DARK); // 前臂

    // 爪子 (更加尖锐)
    if (pose === "snatch_hold") {
      drawRect(ctx, ox + 16, 16 + breathe, 8, 4, C.MECHA_LIGHT);
    } else {
      drawRect(ctx, ox + 17 - armExtend, 17 + breathe, 2, 4, C.MECHA_LIGHT); // 拇指
      drawRect(ctx, ox + 21 - armExtend, 17 + breathe, 2, 4, C.MECHA_LIGHT); // 爪指
    }

    // 左臂与腿
    drawRect(ctx, ox + 2, 6 + breathe, 4, 6, C.MECHA_MID);
    drawRect(ctx, ox + 1, 12 + breathe, 4, 5, C.MECHA_DARK);
    // 腿部液压杆暗示
    drawRect(ctx, ox + 6, 16, 5, 8, C.MECHA_MID);
    drawRect(ctx, ox + 8, 16, 1, 8, C.MECHA_LIGHT);
    drawRect(ctx, ox + 4, 24, 8, 4, C.MECHA_DARK);
    drawRect(ctx, ox + 13, 16, 5, 8, C.MECHA_MID);
    drawRect(ctx, ox + 15, 16, 1, 8, C.MECHA_LIGHT);
    drawRect(ctx, ox + 12, 24, 8, 4, C.MECHA_DARK);
    ctx.restore();
  };

  // ==========================================
  // 高精度侧面车 (Detail+)
  // ==========================================
  const drawDetailedSideCar = (ctx, x, y, type = "sedan", scale = 4) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const pixel = (px, py, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(px), Math.floor(py), w, h);
    };

    if (type === "sedan") {
      // 坏人的车 (简单黑盒)
      pixel(-30, -10, 60, 14, C.CAR_BLACK);
      pixel(-20, -18, 40, 8, C.CAR_BLACK);
      pixel(-22, 0, 10, 10, C.CAR_TIRE);
      pixel(12, 0, 10, 10, C.CAR_TIRE);
      pixel(28, -6, 2, 4, "red");
    } else {
      // **Miata Side (高精度)**
      const cx = 0,
        cy = 0;
      const p = 1;
      pixel(cx - 32 * p, cy + 8 * p, 64 * p, 3 * p, "rgba(0,0,0,0.4)"); // 阴影

      // 轮子细节
      const drawWheel = (wx) => {
        pixel(wx - 6 * p, cy, 12 * p, 12 * p, C.CAR_TIRE);
        pixel(wx - 3 * p, cy + 3 * p, 6 * p, 6 * p, C.RIM_SILVER); // 银色轮毂
        pixel(wx - 1 * p, cy + 5 * p, 2 * p, 2 * p, "#222"); // 轴承
      };
      drawWheel(cx - 20 * p);
      drawWheel(cx + 20 * p);

      // 车身流线
      pixel(cx - 28 * p, cy - 2 * p, 56 * p, 4 * p, C.CAR_RED_SHADE); // 底盘
      pixel(cx - 34 * p, cy - 7 * p, 68 * p, 6 * p, C.CAR_RED); // 主体
      pixel(cx - 24 * p, cy - 9 * p, 16 * p, 2 * p, C.CAR_RED); // 前轮眉
      pixel(cx + 16 * p, cy - 9 * p, 16 * p, 2 * p, C.CAR_RED); // 后轮眉

      // 驾驶舱
      pixel(cx - 10 * p, cy - 14 * p, 2 * p, 7 * p, C.CAR_WINDSHIELD); // A柱
      pixel(cx - 8 * p, cy - 14 * p, 10 * p, 2 * p, C.CAR_WINDSHIELD); // 顶框
      pixel(cx - 8 * p, cy - 12 * p, 14 * p, 5 * p, "rgba(20,20,20,0.6)"); // 内部
      pixel(cx + 4 * p, cy - 10 * p, 6 * p, 4 * p, "#222"); // 座椅

      // 细节
      pixel(cx - 28 * p, cy - 4 * p, 2 * p, 2 * p, C.TAIL_ORANGE);
      pixel(cx + 30 * p, cy - 5 * p, 3 * p, 3 * p, C.TAIL_RED);
      pixel(cx - 2 * p, cy - 6 * p, 3 * p, 1 * p, C.RIM_SILVER); // 门把手
      pixel(cx - 12 * p, cy - 8 * p, 3 * p, 2 * p, C.CAR_RED); // 后视镜
    }
    ctx.restore();
  };

  // ==========================================
  // 高精度车尾 (Detail+)
  // ==========================================
  const drawDetailedMiataRear = (ctx, x, y, scale = 4) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const cx = 0;
    const cy = 0;
    const p = 1;
    const pixel = (px, py, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(px), Math.floor(py), w, h);
    };

    // 宽体轮胎
    const tireY = cy - 7 * p;
    const tireW = 9 * p;
    const tireH = 10 * p;
    pixel(cx - 32 * p, tireY, tireW, tireH, "#0d0d0d");
    pixel(cx - 32 * p, tireY + 2 * p, tireW, 2 * p, "#1a1a1a");
    pixel(cx + 23 * p, tireY, tireW, tireH, "#0d0d0d");
    pixel(cx + 23 * p, tireY + 2 * p, tireW, 2 * p, "#1a1a1a");

    // 底部排气
    pixel(cx - 26 * p, cy - 2 * p, 52 * p, 4 * p, "#111");
    pixel(cx + 12 * p, cy, 3 * p, 3 * p, "#999");
    pixel(cx + 12.5 * p, cy + 0.5 * p, 2 * p, 2 * p, "#111");

    // 保险杠与车牌
    const bumperY = cy - 9 * p;
    const bumperH = 8 * p;
    pixel(cx - 28 * p, bumperY, 56 * p, bumperH, C.CAR_RED);
    pixel(
      cx - 27 * p,
      bumperY + bumperH - 2 * p,
      54 * p,
      2 * p,
      "rgba(0,0,0,0.3)"
    );
    pixel(cx - 10 * p, bumperY + 2 * p, 20 * p, 5 * p, "rgba(0,0,0,0.4)");
    pixel(cx - 8 * p, bumperY + 3 * p, 16 * p, 3 * p, "#FFD700"); // 车牌
    pixel(cx - 24 * p, bumperY + 5 * p, 4 * p, 1.5 * p, "#cc0000"); // 反光板左
    pixel(cx + 20 * p, bumperY + 5 * p, 4 * p, 1.5 * p, "#cc0000"); // 反光板右

    // 车身与高光
    const bodyY = cy - 14 * p;
    pixel(cx - 29 * p, bodyY + 3 * p, 58 * p, 3 * p, C.CAR_RED);
    pixel(cx - 28 * p, bodyY, 56 * p, 4 * p, C.CAR_RED);
    pixel(cx - 26 * p, bodyY - 2 * p, 52 * p, 3 * p, C.CAR_RED);
    pixel(cx - 20 * p, bodyY - 1.5 * p, 8 * p, 1 * p, "rgba(255,255,255,0.3)"); // 左高光
    pixel(cx + 18 * p, bodyY - 1.5 * p, 4 * p, 1 * p, "rgba(255,255,255,0.3)"); // 右高光

    // 尾灯
    const drawDL = (lx) => {
      pixel(lx, bodyY + 1 * p, 10 * p, 4 * p, "#800000");
      pixel(lx + 0.5 * p, bodyY + 1.5 * p, 3 * p, 3 * p, C.TAIL_RED);
      pixel(lx + 4 * p, bodyY + 1.5 * p, 2.5 * p, 3 * p, C.TAIL_ORANGE);
      pixel(lx + 7 * p, bodyY + 1.5 * p, 2.5 * p, 3 * p, "#ffcccc");
      pixel(lx + 1 * p, bodyY + 1.5 * p, 1 * p, 1 * p, "rgba(255,255,255,0.8)");
    };
    drawDL(cx - 26 * p);
    drawDL(cx + 16 * p);

    // 驾驶舱
    const cockpitY = cy - 18 * p;
    pixel(cx - 22 * p, cockpitY, 44 * p, 5 * p, "#050505");
    ctx.fillStyle = C.WINDSHIELD_REAR;
    ctx.beginPath();
    ctx.moveTo(cx - 21 * p, cockpitY);
    ctx.lineTo(cx + 21 * p, cockpitY);
    ctx.lineTo(cx + 18 * p, cockpitY - 6 * p);
    ctx.lineTo(cx - 18 * p, cockpitY - 6 * p);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 1 * p;
    ctx.beginPath();
    ctx.moveTo(cx - 10 * p, cockpitY - 1 * p);
    ctx.lineTo(cx - 8 * p, cockpitY - 5 * p);
    ctx.moveTo(cx + 5 * p, cockpitY - 1 * p);
    ctx.lineTo(cx + 7 * p, cockpitY - 5 * p);
    ctx.stroke();
    pixel(cx - 24 * p, cockpitY - 1 * p, 4 * p, 2.5 * p, C.CAR_RED);
    pixel(cx + 20 * p, cockpitY - 1 * p, 4 * p, 2.5 * p, C.CAR_RED);
    ctx.restore();
  };

  // ==========================================
  // 换挡特写 (只挂1档)
  // ==========================================
  const drawGearShiftSequence = (ctx, localF) => {
    const scale = 8;
    ctx.save();
    ctx.translate(WIDTH / 2, HEIGHT / 2);
    ctx.scale(scale, scale);
    drawRect(ctx, -40, -30, 80, 60, "#222");
    drawRect(ctx, -25, -25, 50, 50, "#111");
    // 档位路径
    ctx.fillStyle = "#444";
    drawRect(ctx, -2, -20, 4, 40);
    drawRect(ctx, -20, -20, 40, 4);
    drawRect(ctx, -20, 16, 40, 4);

    // 档位文字
    ctx.fillStyle = C.GEAR_TEXT;
    ctx.font = "bold 6px monospace";
    ctx.textAlign = "center";
    ctx.fillText("1", -20, -25);
    ctx.fillText("3", 20, -25);
    ctx.fillText("2", -20, 28);
    ctx.fillText("4", 20, 28);

    // 档把动画
    let stickX = 0,
      stickY = 0;
    let gripState = "open";
    const tGrip = 40,
      tShift = 90;

    if (localF < tGrip) {
      stickX = 0;
      stickY = 0;
      gripState = "grip_light";
      if (localF === tGrip - 10) AudioEngine.sfxTyping();
    } else if (localF < tShift) {
      const p = (localF - tGrip) / (tShift - tGrip);
      stickX = -20 * p;
      stickY = -20 * p;
      gripState = "tight";
    } else {
      stickX = -20;
      stickY = -20;
      gripState = "tight_final";
      if (localF === tShift) AudioEngine.sfxPowerUp();
      ctx.translate((Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 1.5);
    }

    // 绘制档把
    drawRect(ctx, stickX - 2, stickY, 4, 20, "#777");
    drawRect(ctx, stickX - 7, stickY - 9, 14, 14, C.SANTA_RED);
    drawRim(ctx, stickX - 7, stickY - 9, 2, 5, C.SANTA_RED_L);

    // 绘制手 (高精度手套)
    const handX = stickX + 3;
    const handY = stickY - 4;
    drawRect(ctx, handX, handY, 16, 20, C.GLOVE_BOOT);
    drawRect(ctx, handX + 12, handY + 2, 4, 10, C.GLOVE_HIGHLIGHT); // 手指分界
    drawRect(ctx, handX + 16, handY + 4, 8, 12, C.SANTA_RED); // 袖口
    if (gripState.includes("tight")) {
      // 拇指紧扣
      drawRect(ctx, stickX - 5, handY + 2, 7, 16, C.GLOVE_BOOT);
      drawRect(ctx, stickX - 4, handY + 4, 2, 10, C.GLOVE_HIGHLIGHT);
    }

    ctx.restore();
  };

  // --- 环境绘制 ---
  const drawEnvironment = (ctx, f, scrollX = 0) => {
    ctx.fillStyle = C.NIGHT_SKY;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    // 霓虹建筑
    for (let i = 0; i < 7; i++) {
      const x = ((i * 150 - scrollX * 0.5) % (WIDTH + 150)) - 100;
      drawRect(ctx, x, 220, 100, 130, "#0a0a15");
      if (i % 2 === 0) drawGlow(ctx, x + 50, 240, 30, C.NEON_PINK);
      else drawGlow(ctx, x + 50, 270, 30, C.NEON_CYAN);
    }
    // 地面反光
    drawRect(ctx, 0, 320, WIDTH, 80, C.GROUND_DARK);
    ctx.fillStyle = "rgba(0, 255, 255, 0.1)";
    ctx.fillRect(0, 325, WIDTH, 4);
    particlesRef.current.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x = WIDTH;
      if (p.y > HEIGHT) p.y = 0;
      ctx.fillStyle = p.type === "snow" ? "#FFF" : C.RAIN_BLUE;
      drawRect(
        ctx,
        p.x,
        p.y,
        p.type === "snow" ? 2 : 1,
        p.type === "snow" ? 2 : p.length
      );
    });
  };

  // --- 终端风格字幕 ---
  const drawCinemaDialog = (ctx, name, text) => {
    const boxHeight = 100;
    const boxY = HEIGHT - 140;

    // 背景框：半透明黑 + 霓虹边框
    ctx.fillStyle = C.UI_BG;
    ctx.fillRect(40, boxY, WIDTH - 80, boxHeight);
    ctx.strokeStyle = C.UI_BORDER;
    ctx.lineWidth = 2;
    ctx.strokeRect(40, boxY, WIDTH - 80, boxHeight);

    // 名字标签
    ctx.fillStyle = C.TEXT_ACCENT;
    ctx.font = "bold 20px 'Courier New', monospace";
    ctx.fillText(`> ${name}`, 60, boxY + 35);

    // 内容文字 (打字机光标效果)
    ctx.fillStyle = C.TEXT_MAIN;
    ctx.font = "18px 'Courier New', monospace";
    ctx.fillText(text, 60, boxY + 70);

    // 光标闪烁
    if (Math.floor(Date.now() / 500) % 2 === 0) {
      const textWidth = ctx.measureText(text).width;
      ctx.fillRect(60 + textWidth + 5, boxY + 55, 10, 20);
    }
  };

  // === 主循环 ===
  const update = () => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    frameRef.current++;
    const f = frameRef.current;

    // 关键：像素化渲染
    ctx.imageSmoothingEnabled = false;

    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.save();

    if (f < END_S1) {
      // S1: 登场
      drawEnvironment(ctx, f);
      drawSantaK(ctx, -50 + (f / END_S1) * 200, 280, f);
      if (f === 1) AudioEngine.playBGM("intro_tense");
    } else if (f < END_S2) {
      // S2: 坏人落地
      drawEnvironment(ctx, f);
      drawSantaK(ctx, 150, 280, 0);
      const badY = Math.min(270, -100 + (f - END_S1) * 25);
      drawMechaBadGuy(ctx, 450, badY, f);
      if (f === END_S1 + 30) AudioEngine.sfxHit();
    } else if (f < END_S3) {
      // S3: 抢夺
      drawEnvironment(ctx, f);
      const localF = f - END_S2;
      const snatchFrame = 40;
      let armExtend = 0;
      let kPose = 0;
      let giftOwner = "K";
      if (localF < snatchFrame) {
        armExtend = localF * 1.5;
      } else {
        giftOwner = "BAD";
        kPose = "shock";
        armExtend = Math.max(0, 60 - (localF - snatchFrame) * 4);
      }
      drawSantaK(
        ctx,
        150 - (kPose === "shock" ? 10 : 0),
        280,
        kPose,
        4,
        giftOwner === "K"
      );
      drawMechaBadGuy(
        ctx,
        450,
        270,
        f,
        5,
        giftOwner === "BAD" ? "snatch_hold" : "stand",
        armExtend
      );
      if (giftOwner === "BAD")
        drawRect(ctx, 450 + 14 - armExtend * 4, 285, 14, 18, C.SACK_GREEN);
      if (localF === snatchFrame) AudioEngine.sfxHit();
      if (localF >= snatchFrame && localF < snatchFrame + 5)
        drawGlow(ctx, 300, 280, 30, C.SPARK_YELLOW);
    } else if (f < END_S4) {
      // S4: 对话
      drawEnvironment(ctx, f);
      drawSantaK(ctx, 140, 280, "fist", 4, false);
      drawMechaBadGuy(ctx, 450, 270, f, 5, "snatch_hold", 0);
      drawRect(ctx, 465, 285, 14, 18, C.SACK_GREEN);
      drawRect(ctx, 470, 288, 4, 14, C.GOLD);
      const localF = f - END_S3;
      if (localF < 120)
        drawCinemaDialog(
          ctx,
          "MECHA-GRINCH",
          "礼物回收完毕。YETI-OMEGA 会满意的。"
        );
      else drawCinemaDialog(ctx, "AGENT K", "那是啊颜的礼物！给我站住！");
    } else if (f < END_S5) {
      // S5: 逃跑
      drawEnvironment(ctx, f);
      const localF = f - END_S4;
      drawSantaK(ctx, 140, 280, "fist", 4, false);
      const carX = 450 + localF * 15;
      drawDetailedSideCar(ctx, carX, 280, "sedan");
      if (localF < 30) {
        drawMechaBadGuy(ctx, carX + 20, 270, f, 5, "snatch_hold");
        drawRect(ctx, carX + 35, 285, 14, 18, C.SACK_GREEN);
      }
      if (localF === 1) AudioEngine.stopBGM();
    } else if (f < END_S6) {
      // S6: K 上车
      drawEnvironment(ctx, f);
      const localF = f - END_S5;
      const myCarX = 150;
      drawDetailedSideCar(ctx, myCarX, 280, "supercar");
      if (localF < 100) {
        const runX = 140 + localF * 2;
        drawSantaK(ctx, runX, 280, "run", 4, false);
      } else if (localF < 130) {
        drawSantaK(ctx, myCarX + 20, 270, 0, 4, false);
      }
    } else if (f < END_S7) {
      // S7: 换挡 + 独白
      const localF = f - END_S6;
      drawGearShiftSequence(ctx, localF);
      if (localF > 90) {
        drawCinemaDialog(ctx, "AGENT K", "我一定要把礼物追回来！");
      }
    } else if (f < TOTAL_FRAMES) {
      // S8: 尾部视角
      const localF = f - END_S7;
      drawEnvironment(ctx, f, localF * 40);
      const carX = WIDTH / 2;
      const carY = 320;
      drawDetailedMiataRear(ctx, carX, carY, 5);
      drawGlow(ctx, carX + 60, carY + 20, 30, C.NITRO_BLUE);
      ctx.fillStyle = "rgba(255,255,255,0.3)";
      for (let i = 0; i < 8; i++)
        drawRect(
          ctx,
          WIDTH - ((localF * 60 + i * 180) % WIDTH),
          350 + i * 5,
          200,
          2
        );
    } else {
      cancelAnimationFrame(requestRef.current);
      onComplete();
      return;
    }

    ctx.restore();
    // 电影黑边
    drawRect(ctx, 0, 0, WIDTH, 30, "#000");
    drawRect(ctx, 0, HEIGHT - 30, WIDTH, 30, "#000");
    requestRef.current = requestAnimationFrame(update);
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(update);
    return () => cancelAnimationFrame(requestRef.current);
  }, []);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "#000",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 2000,
      }}
    >
      {/* 容器用于保持比例和全屏 */}
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          maxWidth: "200vh",
          maxHeight: "50vw",
          border: "4px solid #333",
          boxShadow: "0 0 100px rgba(0,229,255,0.3)",
        }}
      >
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          style={{
            width: "100%",
            height: "100%",
            imageRendering: "pixelated",
            background: "#0a0a10",
          }}
        />
      </div>
    </div>
  );
};

export default Level2IntroAnimation;
