import React, { useEffect, useRef } from "react";
import { audio } from "../systems/AudioEngine3";

// ==========================================
// 1. 扩展调色板
// ==========================================
const C = {
  // Agent K
  SANTA_RED: "#D32F2F",
  SANTA_RED_D: "#9A0007",
  SKIN: "#FFCCBC",
  SHADE: "#111",

  // High Detail Car
  CAR_BODY: "#D50000",
  CAR_BODY_D: "#8a0000",
  CAR_BODY_L: "#FF5252",
  CAR_WINDOW: "#212121",
  CAR_WINDOW_REF: "#555555",
  CAR_RIM: "#CCCCCC",
  CAR_RIM_D: "#777777",
  CAR_TIRE: "#080808",
  LIGHT_YELLOW: "#FFFF00",
  LIGHT_RED: "#FF0000",

  // High Detail Boss
  BOSS_ARMOR: "#222222",
  BOSS_ARMOR_D: "#0a0a0a",
  BOSS_ARMOR_L: "#555555",
  BOSS_EYE_GLOW: "#FF0000",
  BOSS_METAL: "#444444",

  // Environment
  BG_DARK: "#050508",
  FACTORY_METAL: "#1a1a20",
  FACTORY_LIGHT_ORANGE: "#FF6D00",
  LASER_CYAN: "#00FFFF",
  FIRE_CORE: "#FFF",
  FIRE_ORANGE: "#FF5722",

  // UI
  UI_BG: "rgba(0, 5, 10, 0.95)",
  UI_BORDER: "#FF0000",
  TEXT_MAIN: "#EEE",
  TEXT_ACCENT: "#FF0000",
};

const WIDTH = 800;
const HEIGHT = 400;
const FPS = 60;

const S1_DRIVE_LONG = 8 * FPS;
const S2_LASER_BUILDUP = 3 * FPS;
const S3_EXPLODE_SLOW = 5 * FPS;
const S4_AFTERMATH_REVEAL = 6 * FPS;
const S5_BOSS_CLOSEUP = 8 * FPS;

const END_S1 = S1_DRIVE_LONG;
const END_S2 = END_S1 + S2_LASER_BUILDUP;
const END_S3 = END_S2 + S3_EXPLODE_SLOW;
const END_S4 = END_S3 + S4_AFTERMATH_REVEAL;
const TOTAL_FRAMES = END_S4 + S5_BOSS_CLOSEUP;

const Level3IntroAnimation = ({ onComplete }) => {
  const canvasRef = useRef(null);
  const frameRef = useRef(0);
  const requestRef = useRef(null);
  const particlesRef = useRef([]);

  // --- 绘图助手 ---
  // 【修复】统一命名为 drawRect
  const drawRect = (ctx, x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  };

  const drawGlow = (ctx, x, y, r, color, intensity = 1) => {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    // 简单的颜色解析，防止复杂 hex 出错，这里假设标准格式
    let rCol = 255,
      gCol = 255,
      bCol = 255;
    if (color.startsWith("#") && color.length === 7) {
      rCol = parseInt(color.slice(1, 3), 16);
      gCol = parseInt(color.slice(3, 5), 16);
      bCol = parseInt(color.slice(5, 7), 16);
    }
    grad.addColorStop(0, `rgba(${rCol},${gCol},${bCol},${intensity})`);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };

  // ==========================================
  // 高精度跑车绘制
  // ==========================================
  const drawHighDetailCar = (
    ctx,
    x,
    y,
    scale = 4,
    isWrecked = false,
    headlightsOn = false
  ) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    if (isWrecked) {
      ctx.rotate(0.15);
      ctx.fillStyle = "rgba(0,0,0,0.7)";
    }

    const cx = 0,
      cy = 0;

    if (!isWrecked) drawRect(ctx, cx - 34, cy + 9, 68, 3, "rgba(0,0,0,0.5)");

    const drawDetailedWheel = (wx) => {
      drawRect(ctx, wx - 7, cy - 1, 14, 14, C.CAR_TIRE);
      drawRect(ctx, wx - 5, cy + 1, 10, 10, C.CAR_RIM_D);
      drawRect(ctx, wx - 4, cy + 3, 8, 2, C.CAR_RIM);
      drawRect(ctx, wx - 4, cy + 7, 8, 2, C.CAR_RIM);
      drawRect(ctx, wx - 1, cy + 2, 2, 8, C.CAR_RIM);
      drawRect(ctx, wx - 2, cy + 5, 4, 2, "#FFF");
    };
    drawDetailedWheel(cx - 22);
    drawDetailedWheel(cx + 22);

    drawRect(ctx, cx - 32, cy + 4, 64, 6, C.CAR_BODY_D);
    drawRect(ctx, cx - 30, cy + 6, 60, 2, "#000");

    const bodyColor = isWrecked ? C.CAR_BODY_D : C.CAR_BODY;
    drawRect(ctx, cx - 36, cy - 4, 72, 8, bodyColor);
    drawRect(ctx, cx - 34, cy - 6, 30, 2, C.CAR_BODY_L);
    drawRect(ctx, cx - 32, cy - 5, 20, 1, "#FFF");
    drawRect(ctx, cx - 25, cy - 5, 6, 1, C.CAR_BODY_D);
    drawRect(ctx, cx - 15, cy - 5, 6, 1, C.CAR_BODY_D);

    drawRect(ctx, cx - 12, cy - 12, 2, 8, bodyColor);
    drawRect(ctx, cx + 18, cy - 11, 4, 7, bodyColor);
    drawRect(ctx, cx - 10, cy - 13, 28, 2, bodyColor);
    drawRect(ctx, cx - 10, cy - 11, 28, 7, C.CAR_WINDOW);
    drawRect(ctx, cx - 8, cy - 9, 24, 2, C.CAR_WINDOW_REF);
    drawRect(ctx, cx - 6, cy - 7, 10, 1, C.CAR_WINDOW_REF);

    drawRect(ctx, cx - 12, cy - 4, 1, 8, C.CAR_BODY_D);
    drawRect(ctx, cx + 16, cy - 4, 1, 8, C.CAR_BODY_D);
    drawRect(ctx, cx + 2, cy - 2, 4, 1, C.CAR_BODY_D);
    drawRect(ctx, cx - 14, cy - 9, 3, 2, bodyColor);
    drawRect(ctx, cx + 12, cy + 1, 4, 3, "#000");

    if (headlightsOn && !isWrecked) {
      drawRect(ctx, cx - 33, cy - 7, 5, 3, C.CAR_BODY);
      drawRect(ctx, cx - 32, cy - 6, 3, 2, C.LIGHT_YELLOW);
    } else {
      drawRect(ctx, cx - 33, cy - 5, 5, 1, C.CAR_BODY_D);
    }
    drawRect(ctx, cx - 35, cy, 2, 3, "#FF9800");
    drawRect(ctx, cx + 34, cy - 4, 2, 8, C.LIGHT_RED);
    drawRect(ctx, cx + 30, cy - 2, 4, 4, C.LIGHT_RED);

    drawRect(ctx, cx + 28, cy - 11, 10, 1, bodyColor);
    drawRect(ctx, cx + 30, cy - 10, 2, 5, bodyColor);
    drawRect(ctx, cx + 36, cy - 10, 2, 5, bodyColor);

    if (!isWrecked) {
      drawRect(ctx, cx - 5, cy - 10, 4, 4, C.SKIN);
      drawRect(ctx, cx - 5, cy - 9, 4, 1, C.SHADE);
      drawRect(ctx, cx - 6, cy - 12, 6, 2, C.SANTA_RED);
    }

    if (isWrecked) {
      drawRect(ctx, cx - 20, cy - 15, 2, 2, "#333");
      drawRect(ctx, cx + 10, cy - 10, 3, 3, "#222");
    }

    ctx.restore();
  };

  // ==========================================
  // 高精度 Boss 面部特写
  // ==========================================
  const drawHighDetailBossFace = (ctx, x, y, scale, angryLevel = 0) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const cx = 0,
      cy = 0;

    drawRect(ctx, cx - 14, cy - 16, 28, 32, C.BOSS_ARMOR_D);
    drawRect(ctx, cx - 12, cy - 16, 24, 6, C.BOSS_ARMOR);
    drawRect(ctx, cx - 10, cy - 15, 20, 2, C.BOSS_ARMOR_L);

    drawRect(ctx, cx - 16, cy - 8, 4, 20, C.BOSS_ARMOR);
    drawRect(ctx, cx + 12, cy - 8, 4, 20, C.BOSS_ARMOR);

    const browOffset = angryLevel * 2;
    drawRect(ctx, cx - 12, cy - 6 + browOffset, 10, 4, C.BOSS_ARMOR);
    drawRect(ctx, cx + 2, cy - 6 + browOffset, 10, 4, C.BOSS_ARMOR);
    drawRect(ctx, cx - 12, cy - 5 + browOffset, 24, 1, C.BOSS_ARMOR_D);

    const eyeY = cy - 2 + browOffset;
    drawRect(ctx, cx - 10, eyeY, 8, 2, "#000");
    drawRect(ctx, cx + 2, eyeY, 8, 2, "#000");

    drawRect(ctx, cx - 8, eyeY, 4, 1, C.BOSS_EYE_GLOW);
    drawRect(ctx, cx + 4, eyeY, 4, 1, C.BOSS_EYE_GLOW);

    drawRect(ctx, cx - 4, cy, 8, 6, C.BOSS_ARMOR);

    const mouthY = cy + 6;
    drawRect(ctx, cx - 10, mouthY, 20, 8, C.BOSS_METAL);
    for (let i = -8; i < 10; i += 4) {
      drawRect(ctx, cx + i, mouthY + 1, 2, 6, "#000");
    }
    drawRect(ctx, cx - 12, mouthY + 8, 24, 4, C.BOSS_ARMOR);
    drawRect(ctx, cx - 10, mouthY + 9, 20, 2, C.BOSS_ARMOR_L);

    ctx.restore();
  };

  // 场景绘制
  const drawFactoryBG = (ctx, f, speed) => {
    ctx.fillStyle = C.BG_DARK;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const scrollX_Far = (f * speed * 0.5) % 400;
    for (let i = -1; i < 3; i++) {
      drawRect(ctx, i * 400 - scrollX_Far, 150, 100, HEIGHT - 150, "#0a0a0e");
    }

    const scrollX = (f * speed) % 300;
    for (let i = -1; i < 5; i++) {
      const x = i * 300 - scrollX;
      drawRect(ctx, x, 0, 50, HEIGHT, C.FACTORY_METAL);
      drawRect(ctx, x + 5, 0, 5, HEIGHT, "#2a2a30");
      drawRect(ctx, x + 40, 0, 5, HEIGHT, "#2a2a30");

      drawRect(ctx, x + 15, 100, 30, 15, "#333");
      drawGlow(
        ctx,
        x + 30,
        115,
        60,
        C.FACTORY_LIGHT_ORANGE,
        0.4 + Math.sin(f * 0.1) * 0.1
      );
      drawRect(ctx, x + 20, 105, 20, 8, "#FFF");
    }
    drawRect(ctx, 0, 320, WIDTH, 80, "#111");
    const roadScroll = (f * speed * 1.5) % 80;
    for (let i = -1; i < 12; i++) {
      drawRect(ctx, i * 80 - roadScroll, 340, 40, 2, "#333");
      drawRect(ctx, i * 80 - roadScroll + 20, 380, 40, 2, "#333");
    }
  };

  // 简单 K 站立姿态
  const drawSantaKStand = (ctx, x, y, scale) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const ox = -6;
    drawRect(ctx, ox + 2, 18, 4, 10, C.SANTA_RED_D);
    drawRect(ctx, ox + 8, 18, 4, 10, C.SANTA_RED_D);
    drawRect(ctx, ox, 6, 14, 12, C.SANTA_RED);
    drawRect(ctx, ox - 2, 8, 4, 8, C.SANTA_RED);
    drawRect(ctx, ox + 12, 8, 4, 8, C.SANTA_RED);
    drawRect(ctx, ox + 3, 0, 8, 8, C.SKIN);
    drawRect(ctx, ox + 3, 3, 8, 2, C.SHADE);
    drawRect(ctx, ox + 2, -2, 10, 4, C.SANTA_RED);
    ctx.restore();
  };

  // 简单 Boss 远景
  const drawBossStandFar = (ctx, x, y, scale) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const ox = -10;
    drawRect(ctx, ox + 4, 24, 6, 16, C.BOSS_ARMOR_D);
    drawRect(ctx, ox + 12, 24, 6, 16, C.BOSS_ARMOR_D);
    drawRect(ctx, ox, 8, 22, 18, C.BOSS_ARMOR);
    drawRect(ctx, ox - 4, 10, 6, 14, C.BOSS_ARMOR);
    drawRect(ctx, ox + 20, 10, 6, 14, C.BOSS_ARMOR);
    drawRect(ctx, ox + 6, -2, 10, 12, C.BOSS_ARMOR_D);
    drawRect(ctx, ox + 7, 2, 3, 2, C.BOSS_EYE_GLOW);
    drawRect(ctx, ox + 12, 2, 3, 2, C.BOSS_EYE_GLOW);
    ctx.restore();
  };

  // 字幕绘制
  const drawCinemaDialog = (ctx, name, text, f) => {
    const boxHeight = 110;
    const boxY = HEIGHT - 150;
    const borderPulse = Math.sin(f * 0.1) * 50;
    const borderColor = `rgb(${200 + borderPulse}, 0, 0)`;

    ctx.fillStyle = C.UI_BG;
    ctx.fillRect(40, boxY, WIDTH - 80, boxHeight);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 4;
    ctx.strokeRect(40, boxY, WIDTH - 80, boxHeight);
    ctx.fillStyle = C.TEXT_ACCENT;
    ctx.font = "bold 22px 'Courier New', monospace";
    ctx.fillText(`> [ID: ${name}]`, 60, boxY + 35);
    ctx.fillStyle = C.TEXT_MAIN;
    ctx.font = "18px 'Courier New', monospace";
    ctx.fillText(text, 60, boxY + 75);
    if (Math.floor(Date.now() / 500) % 2 === 0) {
      const textWidth = ctx.measureText(text).width;
      ctx.fillRect(60 + textWidth + 5, boxY + 60, 12, 20);
    }
  };

  // === 主循环 ===
  const update = () => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    frameRef.current++;
    const f = frameRef.current;

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    // --- 场景逻辑 ---

    if (f < END_S1) {
      // S1: 飙车
      drawFactoryBG(ctx, f, 25);
      const bump = Math.sin(f * 0.2) * 1.5 + Math.cos(f * 0.9) * 0.5;
      drawHighDetailCar(ctx, WIDTH / 2 - 120, 300 + bump, 5, false, true);

      ctx.fillStyle = "rgba(255,255,255,0.2)";
      for (let i = 0; i < 8; i++)
        drawRect(
          ctx,
          (f * 80 + i * 150) % WIDTH,
          50 + i * 40,
          150 + Math.random() * 50,
          2,
          "#FFF"
        );
      drawGlow(ctx, WIDTH / 2 - 250, 310, 150, C.LIGHT_YELLOW, 0.2);

      if (f === 1) {
        try {
          audio.playBossMusic();
        } catch (e) {}
      }
    } else if (f < END_S2) {
      // S2: 激光
      const localF = f - END_S1;
      drawFactoryBG(ctx, f, 15);
      drawHighDetailCar(ctx, WIDTH / 2 - 120, 300, 5, false, true);

      const laserSource = { x: WIDTH + 50, y: -50 };
      const target = { x: WIDTH / 2 - 80, y: 310 };

      if (localF < FPS * 1.5) {
        const charge = localF / (FPS * 1.5);
        drawGlow(
          ctx,
          laserSource.x - 100,
          laserSource.y + 100,
          charge * 200,
          C.LASER_CYAN,
          charge
        );
        if (localF % 20 < 10)
          drawGlow(ctx, target.x, target.y, 30, C.LASER_CYAN, 0.5);
      } else {
        ctx.strokeStyle = C.LASER_CYAN;
        ctx.lineWidth = 16;
        ctx.beginPath();
        ctx.moveTo(laserSource.x, laserSource.y);
        ctx.lineTo(target.x, target.y);
        ctx.stroke();
        ctx.strokeStyle = "#FFF";
        ctx.lineWidth = 6;
        ctx.stroke();
        drawGlow(ctx, target.x, target.y, 80, C.LASER_CYAN, 1);
        drawGlow(ctx, target.x, target.y, 40, "#FFF", 1);
        if (localF === FPS * 1.5 + 1) {
          try {
            audio.playLaser();
          } catch (e) {}
        }
      }
    } else if (f < END_S3) {
      // S3: 爆炸
      const localF = f - END_S2;
      ctx.save();
      const shake = (Math.random() - 0.5) * 30 * (1 - localF / S3_EXPLODE_SLOW);
      ctx.translate(shake, shake);
      drawRect(
        ctx,
        0,
        0,
        WIDTH,
        HEIGHT,
        localF % 4 < 2 ? "#330000" : "#110000"
      );

      const explodeX = WIDTH / 2 - 100;
      const explodeY = 300;

      if (localF === 1) {
        for (let i = 0; i < 200; i++) {
          particlesRef.current.push({
            x: explodeX,
            y: explodeY,
            vx: (Math.random() - 0.5) * 25,
            vy: (Math.random() - 1.2) * 25,
            life: 1.0 + Math.random(),
            color:
              Math.random() > 0.3
                ? C.FIRE_ORANGE
                : Math.random() > 0.5
                ? C.FIRE_CORE
                : "#333",
            size: Math.random() * 8 + 4,
            grav: 0.5,
          });
        }
        try {
          audio.playExplosion(true);
        } catch (e) {}
      }

      particlesRef.current.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.grav;
        p.life -= 0.01;
        if (p.life > 0) {
          drawRect(ctx, p.x, p.y, p.size * p.life, p.size * p.life, p.color);
        }
      });

      drawGlow(
        ctx,
        explodeX,
        explodeY,
        300 * (1 - localF / S3_EXPLODE_SLOW),
        C.FIRE_ORANGE,
        0.8
      );

      const rotateProgress = localF / S3_EXPLODE_SLOW;
      ctx.translate(explodeX, explodeY);
      ctx.rotate(rotateProgress * Math.PI * 4);
      drawHighDetailCar(ctx, 0, 0, 5, true, false);
      ctx.restore();
    } else if (f < END_S4) {
      // S4: 残骸 & K站起
      drawFactoryBG(ctx, 0, 0);
      const carX = WIDTH / 2;
      const carY = 330;
      drawHighDetailCar(ctx, carX, carY, 5, true, false);
      if (f % 5 === 0) {
        particlesRef.current.push({
          x: carX + (Math.random() - 0.5) * 60,
          y: carY - 20,
          vx: (Math.random() - 0.5) * 2,
          vy: -3,
          life: 1.0,
          color: "#555",
          size: 6,
          grav: -0.1,
        });
      }
      particlesRef.current.forEach((p) => {
        if (p.color !== "#555") return;
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.01;
        if (p.life > 0) {
          ctx.globalAlpha = p.life * 0.5;
          drawRect(
            ctx,
            p.x,
            p.y,
            p.size + (1 - p.life) * 10,
            p.size + (1 - p.life) * 10,
            p.color
          );
          ctx.globalAlpha = 1;
        }
      });

      drawSantaKStand(ctx, carX - 120, 340, 4);

      const localF = f - END_S3;
      const bossAlpha = Math.min(1, localF / (FPS * 2));
      ctx.save();
      ctx.globalAlpha = bossAlpha;
      drawBossStandFar(ctx, WIDTH - 150, 300, 8);
      if (bossAlpha > 0.8)
        drawGlow(ctx, WIDTH - 140, 290, 20, C.BOSS_EYE_GLOW, 0.8);
      ctx.restore();
    } else if (f < TOTAL_FRAMES) {
      // S5: Boss 特写
      const localF = f - END_S4;
      const zoom = 1 + (localF / S5_BOSS_CLOSEUP) * 0.5;
      ctx.save();
      ctx.translate(WIDTH / 2, HEIGHT / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-WIDTH / 2, -HEIGHT / 2);
      drawRect(ctx, 0, 0, WIDTH, HEIGHT, "#111");

      const bossX = WIDTH / 2;
      const bossY = HEIGHT / 2 - 50;
      const angryLevel = Math.min(1, localF / (FPS * 2));
      drawHighDetailBossFace(ctx, bossX, bossY, 12, angryLevel);

      const eyeGlowPulse = 0.8 + Math.sin(f * 0.2) * 0.2;
      drawGlow(ctx, bossX - 40, bossY - 20, 60, C.BOSS_EYE_GLOW, eyeGlowPulse);
      drawGlow(ctx, bossX + 40, bossY - 20, 60, C.BOSS_EYE_GLOW, eyeGlowPulse);
      ctx.restore();

      if (localF > FPS * 1) {
        drawCinemaDialog(
          ctx,
          "OMEGA[BOSS]",
          "想要回礼物？...先跨过我的尸体。",
          f
        );
      }
    } else {
      cancelAnimationFrame(requestRef.current);
      onComplete();
      return;
    }

    drawRect(ctx, 0, 0, WIDTH, 50, "#000");
    drawRect(ctx, 0, HEIGHT - 50, WIDTH, 50, "#000");
    requestRef.current = requestAnimationFrame(update);
  };

  useEffect(() => {
    const startAudio = () => {
      try {
        audio.init();
      } catch (e) {}
    };
    startAudio();
    window.addEventListener("click", startAudio, { once: true });
    requestRef.current = requestAnimationFrame(update);
    return () => {
      cancelAnimationFrame(requestRef.current);
      window.removeEventListener("click", startAudio);
    };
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
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          maxWidth: "200vh",
          maxHeight: "50vw",
          border: "4px solid #222",
          boxShadow: "0 0 80px rgba(255, 0, 0, 0.4)",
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
            background: "#000",
          }}
        />
        <div
          onClick={onComplete}
          style={{
            position: "absolute",
            top: "20px",
            right: "20px",
            color: "#777",
            fontFamily: "monospace",
            cursor: "pointer",
            border: "1px solid #444",
            padding: "8px 12px",
            background: "rgba(0,0,0,0.7)",
            fontSize: "14px",
            letterSpacing: "1px",
          }}
        >
          SKIP SEQUENCE &gt;&gt;
        </div>
      </div>
    </div>
  );
};

export default Level3IntroAnimation;
