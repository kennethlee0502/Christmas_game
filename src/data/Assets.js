// src/data/Assets.js
import { CONFIG } from "./Config";

// ==========================================
// 1. 颜色调色板
// ==========================================
const C = {
  RED: "#D32F2F",
  WHITE: "#FFFFFF",
  SKIN: "#FFCCBC",
  BLACK: "#212121",
  HAIR: "#5D4037",
  BLUE: "#1E88E5",
  GREEN: "#388E3C",
  GREEN_L: "#C8E6C9",
  GREEN_D: "#1B5E20",
  PURPLE: "#4A148C",
  YELLOW: "#FFEB3B",
  GOLD: "#FFD700",
  GRAY_L: "#E3F2FD",
  GRAY_D: "#757575",
  SHADOW: "#3E2723",
  // 新增城市配色
  BUILDING_DARK: "#1a237e",
  BUILDING_LIGHT: "#283593",
  WINDOW: "#fff176",
  LAMP_POST: "#37474f",
  LAMP_LIGHT: "rgba(255, 235, 59, 0.6)",
};

// ==========================================
// 2. 绘图工具
// ==========================================
const D = {
  rect: (ctx, x, y, w, h, color) => {
    if (color) ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  },
  circle: (ctx, x, y, r, color) => {
    if (color) ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  },
  path: (ctx, points, color) => {
    if (color) ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++)
      ctx.lineTo(points[i].x, points[i].y);
    ctx.fill();
  },
};

// ==========================================
// 3. 精灵图定义
// ==========================================
export const SPRITE_DEFINITIONS = {
  // ... (玩家、敌人、Boss、特效保持不变，为了节省篇幅省略，请保留原有的 playerSheet, walkerSheet 等所有代码) ...
  // 请务必保留 playerSheet, walkerSheet, batSheet, bossSheet, bullet, starSheet 的代码！

  // 这里只列出【修改】和【新增】的部分：

  // 1. 玩家 (保持带墨镜版本)
  playerSheet: {
    w: 16 * 8,
    h: 16,
    draw: (ctx) => {
      const drawSanta = (ox, leg, jump, crouch) => {
        let by = crouch ? 9 : 6,
          hy = crouch ? 5 : 2,
          hay = crouch ? 3 : 0;
        D.rect(ctx, ox + 4, by, 8, 6, C.RED);
        D.rect(ctx, ox + 5, hy, 6, 4, C.SKIN);
        D.rect(ctx, ox + 5, hy + 1, 6, 2, C.BLACK); // 墨镜
        D.rect(ctx, ox + 5, hay, 6, 2, C.RED);
        D.rect(ctx, ox + 11, hay + 1, 2, 2, C.WHITE);
        D.rect(ctx, ox + 5, hy + 3, 6, 2, C.WHITE);
        ctx.fillStyle = C.BLACK;
        if (crouch) D.rect(ctx, ox + 4, 13, 8, 3);
        else if (jump) {
          D.rect(ctx, ox + 4, 12, 3, 3);
          D.rect(ctx, ox + 9, 11, 3, 3);
        } else if (leg === 0) {
          D.rect(ctx, ox + 5, 12, 2, 4);
          D.rect(ctx, ox + 9, 12, 2, 4);
        } else if (leg === 1) {
          D.rect(ctx, ox + 4, 12, 2, 4);
          D.rect(ctx, ox + 9, 12, 2, 3);
        } else {
          D.rect(ctx, ox + 5, 12, 2, 3);
          D.rect(ctx, ox + 10, 12, 2, 4);
        }
      };
      const frames = [
        [0, 0, 0],
        [0, 0, 0],
        [1, 0, 0],
        [2, 0, 0],
        [1, 0, 0],
        [2, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ];
      frames.forEach((f, i) => drawSanta(i * 16, f[0], f[1], f[2]));
    },
  },

  // ... (Walker, Bat, Boss, Bullet, Star 保持不变，请不要删除) ...
  walkerSheet: {
    w: 48,
    h: 24,
    draw: (ctx) => {
      const drawOne = (ox, step) => {
        D.rect(ctx, ox + 6, 9, 12, 9, C.GREEN);
        D.rect(ctx, ox + 8, 4, 8, 5, C.GREEN_L);
        D.path(
          ctx,
          [
            { x: ox + 6, y: 4 },
            { x: ox + 18, y: 4 },
            { x: ox + 12, y: -2 },
          ],
          C.GREEN_D
        );
        ctx.fillStyle = C.BLACK;
        if (step) {
          D.rect(ctx, ox + 6, 18, 4, 6);
          D.rect(ctx, ox + 14, 18, 4, 4);
        } else {
          D.rect(ctx, ox + 8, 18, 4, 4);
          D.rect(ctx, ox + 12, 18, 4, 6);
        }
      };
      drawOne(0, false);
      drawOne(24, true);
    },
  },
  batSheet: {
    w: 48,
    h: 24,
    draw: (ctx) => {
      const drawOne = (ox, flap) => {
        D.rect(ctx, ox + 8, 8, 8, 8, C.PURPLE);
        D.rect(ctx, ox + 10, 10, 2, 2, C.WHITE);
        D.rect(ctx, ox + 14, 10, 2, 2, C.WHITE);
        ctx.fillStyle = C.BLACK;
        if (flap) {
          D.rect(ctx, ox + 2, 6, 6, 4);
          D.rect(ctx, ox + 16, 6, 6, 4);
        } else {
          D.rect(ctx, ox + 2, 10, 6, 6);
          D.rect(ctx, ox + 16, 10, 6, 6);
        }
      };
      drawOne(0, false);
      drawOne(24, true);
    },
  },
  bossSheet: {
    w: 80,
    h: 80,
    draw: (ctx) => {
      D.circle(ctx, 40, 56, 22, C.GRAY_L);
      D.circle(ctx, 40, 28, 18, C.GRAY_L);
      D.rect(ctx, 30, 22, 6, 6, C.RED);
      D.rect(ctx, 44, 22, 6, 6, C.RED);
      D.path(
        ctx,
        [
          { x: 30, y: 40 },
          { x: 34, y: 36 },
          { x: 38, y: 40 },
          { x: 42, y: 36 },
          { x: 46, y: 40 },
          { x: 50, y: 36 },
          { x: 50, y: 42 },
          { x: 30, y: 42 },
        ],
        C.BLACK
      );
      ctx.strokeStyle = "#795548";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(24, 35);
      ctx.lineTo(0, 20);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(56, 35);
      ctx.lineTo(80, 20);
      ctx.stroke();
      D.rect(ctx, 28, 2, 24, 16, C.BLACK);
      D.rect(ctx, 22, 16, 36, 4, C.BLACK);
      D.rect(ctx, 28, 12, 24, 4, C.RED);
    },
  },
  bullet: {
    w: 12,
    h: 12,
    draw: (ctx) => {
      D.rect(ctx, 0, 0, 12, 12, C.YELLOW);
      D.rect(ctx, 3, 3, 6, 6, C.WHITE);
    },
  },
  starSheet: {
    w: 16,
    h: 16,
    draw: (ctx) => {
      D.path(
        ctx,
        [
          { x: 8, y: 0 },
          { x: 10, y: 6 },
          { x: 16, y: 6 },
          { x: 11, y: 10 },
          { x: 13, y: 16 },
          { x: 8, y: 12 },
          { x: 3, y: 16 },
          { x: 5, y: 10 },
          { x: 0, y: 6 },
          { x: 6, y: 6 },
        ],
        C.GOLD
      );
    },
  },
  // 像素爱心
  heartSheet: {
    w: 16,
    h: 16,
    draw: (ctx) => {
      ctx.fillStyle = C.RED;
      ctx.fillRect(2, 4, 2, 2);
      ctx.fillRect(4, 2, 2, 2);
      ctx.fillRect(6, 4, 2, 2);
      ctx.fillRect(8, 4, 2, 2);
      ctx.fillRect(10, 2, 2, 2);
      ctx.fillRect(12, 4, 2, 2);
      ctx.fillRect(2, 6, 12, 2);
      ctx.fillRect(4, 8, 8, 2);
      ctx.fillRect(6, 10, 4, 2);
      ctx.fillRect(7, 12, 2, 2);
    },
  },
  // 【新增】路灯 (Streetlight)
  streetlight: {
    w: 20,
    h: 80,
    draw: (ctx) => {
      D.rect(ctx, 8, 10, 4, 70, C.LAMP_POST); // 灯柱
      D.rect(ctx, 4, 10, 12, 2, C.LAMP_POST); // 横杆
      // 灯罩和光晕
      ctx.shadowColor = C.YELLOW;
      ctx.shadowBlur = 10;
      D.circle(ctx, 10, 10, 6, C.LAMP_LIGHT);
      ctx.shadowBlur = 0;
    },
  },

  // 头像保持不变
  avatarAgent: {
    w: 64,
    h: 64,
    draw: (ctx) => {
      const p = 1;
      const ox = 20;
      const oy = 4;
      D.rect(ctx, ox + 4 * p, oy + 2 * p, 14 * p, 6 * p, C.RED);
      D.rect(ctx, ox + 2 * p, oy + 6 * p, 4 * p, 4 * p, C.RED);
      D.rect(ctx, ox + 0 * p, oy + 8 * p, 4 * p, 4 * p, C.WHITE);
      D.rect(ctx, ox + 4 * p, oy + 8 * p, 16 * p, 4 * p, C.WHITE);
      D.rect(ctx, ox + 6 * p, oy + 12 * p, 12 * p, 4 * p, C.HAIR);
      D.rect(ctx, ox + 6 * p, oy + 14 * p, 12 * p, 8 * p, C.SKIN);
      D.rect(ctx, ox + 6 * p, oy + 16 * p, 12 * p, 4 * p, C.BLACK);
      D.rect(ctx, ox + 0 * p, oy + 12 * p, 4 * p, 12 * p, C.PHONE);
      D.rect(ctx, ox + 1 * p, oy + 13 * p, 2 * p, 8 * p, C.SCREEN);
      D.rect(ctx, ox + 2 * p, oy + 18 * p, 4 * p, 6 * p, C.SKIN);
      D.rect(ctx, ox + 6 * p, oy + 22 * p, 14 * p, 16 * p, C.RED);
      D.rect(ctx, ox + 11 * p, oy + 22 * p, 4 * p, 6 * p, C.SHADOW);
      D.rect(ctx, ox + 10 * p, oy + 22 * p, 1 * p, 6 * p, C.WHITE);
      D.rect(ctx, ox + 15 * p, oy + 22 * p, 1 * p, 6 * p, C.WHITE);
      D.rect(ctx, ox + 6 * p, oy + 36 * p, 14 * p, 2 * p, C.WHITE);
      D.rect(ctx, ox + 6 * p, oy + 30 * p, 14 * p, 4 * p, C.BLACK);
      D.rect(ctx, ox + 20 * p, oy + 22 * p, 4 * p, 10 * p, C.RED);
      D.rect(ctx, ox + 20 * p, oy + 32 * p, 4 * p, 2 * p, C.WHITE);
      D.rect(ctx, ox + 20 * p, oy + 34 * p, 4 * p, 4 * p, C.SKIN);
      D.rect(ctx, ox + 7 * p, oy + 38 * p, 5 * p, 8 * p, C.RED);
      D.rect(ctx, ox + 14 * p, oy + 38 * p, 5 * p, 8 * p, C.RED);
      D.rect(ctx, ox + 6 * p, oy + 46 * p, 6 * p, 4 * p, C.BLACK);
      D.rect(ctx, ox + 14 * p, oy + 46 * p, 6 * p, 4 * p, C.BLACK);
    },
  },
  avatarRadio: {
    w: 64,
    h: 64,
    draw: (ctx) => {
      D.rect(ctx, 0, 0, 64, 64, "#1A237E");
      D.rect(ctx, 8, 16, 48, 40, C.GRAY_D);
      D.rect(ctx, 16, 24, 32, 16, C.WHITE);
      D.rect(ctx, 4, 4, 8, 24, C.WHITE);
    },
  },
  avatarBoss: {
    w: 64,
    h: 64,
    draw: (ctx) => {
      D.rect(ctx, 0, 0, 64, 64, C.GRAY_L);
      D.rect(ctx, 16, 24, 12, 12, C.RED);
      D.rect(ctx, 36, 24, 12, 12, C.RED);
      D.rect(ctx, 16, 44, 32, 8, C.BLACK);
    },
  },
};

export const loadAllAssets = () => {
  const sprites = {};
  const avatarUrls = {};
  Object.keys(SPRITE_DEFINITIONS).forEach((key) => {
    const def = SPRITE_DEFINITIONS[key];
    const c = document.createElement("canvas");
    c.width = def.w;
    c.height = def.h;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    def.draw(ctx);
    sprites[key] = c;
    if (key.startsWith("avatar")) {
      avatarUrls[key] = c.toDataURL();
    }
  });
  return { sprites, avatarUrls };
};
