// src/data/Assets.js
import { C as C_L2, D as D_L2, LEVEL2_SPRITES } from "./AssetsLevel2";

// 重新导出 C 和 D 供外部使用
export const C = C_L2;
export const D = D_L2;

// ==========================================
// 通用/旧版素材定义 (COMMON_SPRITES)
// ==========================================
const COMMON_SPRITES = {
  // 原版特工 (Side view)
  playerSheet: {
    w: 16 * 8,
    h: 16,
    draw: (ctx) => {
      const drawSideAgent = (ox, pose) => {
        const isCrouch = pose === 5;
        const isJump = pose === 4;
        const bodyY = isCrouch ? 7 : 5;
        const headY = isCrouch ? 3 : 1;
        D.rect(ctx, ox + 5, bodyY, 6, 6, C.RED);
        D.rect(ctx, ox + 5, bodyY + 6, 6, 2, C.RED_D);
        D.rect(ctx, ox + 5, bodyY + 2, 6, 1, C.BLACK);
        D.rect(ctx, ox + 7, bodyY + 2, 2, 1, C.GOLD);
        D.rect(ctx, ox + 5, bodyY - 1, 6, 1, C.WHITE);
        D.rect(ctx, ox + 7, bodyY, 2, 6, C.WHITE);
        D.rect(ctx, ox + 5, headY, 6, 4, C.SKIN);
        D.rect(ctx, ox + 5, headY + 1, 6, 2, C.BLACK);
        D.rect(ctx, ox + 5, headY + 1, 1, 1, C.WHITE_D);
        D.rect(ctx, ox + 5, headY - 1, 6, 1, C.RED);
        D.rect(ctx, ox + 4, headY - 2, 8, 1, C.WHITE);
        D.rect(ctx, ox + 11, headY - 1, 2, 2, C.WHITE);
        if (isCrouch) {
          D.rect(ctx, ox + 4, bodyY + 1, 2, 3, C.RED);
          D.rect(ctx, ox + 10, bodyY + 2, 4, 2, C.GUN);
          D.rect(ctx, ox + 11, bodyY + 1, 3, 1, C.GUN_D);
        } else {
          D.rect(ctx, ox + 4, bodyY, 2, 4, C.RED);
          D.rect(ctx, ox + 11, bodyY + 1, 4, 2, C.GUN);
          D.rect(ctx, ox + 12, bodyY, 3, 1, C.GUN_D);
        }
        ctx.fillStyle = C.BLACK;
        if (isJump) {
          D.rect(ctx, ox + 5, bodyY + 7, 2, 3);
          D.rect(ctx, ox + 9, bodyY + 6, 2, 3);
        } else if (isCrouch) {
          D.rect(ctx, ox + 4, bodyY + 6, 8, 2);
        } else if (pose === 0) {
          D.rect(ctx, ox + 5, bodyY + 7, 2, 4);
          D.rect(ctx, ox + 9, bodyY + 7, 2, 4);
        } else if (pose === 1) {
          D.rect(ctx, ox + 5, bodyY + 7, 2, 3);
          D.rect(ctx, ox + 9, bodyY + 7, 2, 4);
        } else if (pose === 2) {
          D.rect(ctx, ox + 5, bodyY + 7, 2, 3);
          D.rect(ctx, ox + 9, bodyY + 6, 3, 3);
        } else if (pose === 3) {
          D.rect(ctx, ox + 5, bodyY + 6, 3, 3);
          D.rect(ctx, ox + 9, bodyY + 7, 2, 3);
        }
      };
      [0, 1, 2, 3, 2, 3, 4, 5].forEach((p, i) => drawSideAgent(i * 16, p));
    },
  },

  // Start Screen 头像
  avatarAgent: {
    w: 64,
    h: 64,
    draw: (ctx) => {
      const p = 2;
      const ox = 16;
      const oy = 8;
      D.rect(ctx, ox + 2 * p, oy + 12 * p, 12 * p, 10 * p, C.RED);
      D.rect(ctx, ox + 7 * p, oy + 12 * p, 2 * p, 10 * p, C.WHITE);
      D.rect(ctx, ox + 2 * p, oy + 17 * p, 12 * p, 2 * p, C.BLACK);
      D.rect(ctx, ox + 7 * p, oy + 17 * p, 2 * p, 2 * p, C.GOLD);
      D.rect(ctx, ox + 4 * p, oy + 4 * p, 8 * p, 8 * p, C.SKIN);
      D.rect(ctx, ox + 4 * p, oy + 6 * p, 8 * p, 3 * p, C.BLACK);
      D.rect(ctx, ox + 5 * p, oy + 6 * p, 2 * p, 1 * p, C.WHITE_D);
      D.rect(ctx, ox + 3 * p, oy + 2 * p, 10 * p, 2 * p, C.WHITE);
      D.rect(ctx, ox + 4 * p, oy + 0 * p, 6 * p, 2 * p, C.RED);
      D.rect(ctx, ox + 12 * p, oy + 1 * p, 3 * p, 3 * p, C.WHITE);
      D.rect(ctx, ox + 13 * p, oy + 15 * p, 6 * p, 4 * p, C.GUN);
      D.rect(ctx, ox + 15 * p, oy + 13 * p, 8 * p, 3 * p, C.GUN_D);
      D.rect(ctx, ox + 21 * p, oy + 14 * p, 2 * p, 2 * p, C.BLACK);
    },
  },

  bullet: {
    w: 12,
    h: 12,
    draw: (ctx) => {
      D.rect(ctx, 2, 4, 8, 4, C.GUN);
      D.rect(ctx, 8, 4, 2, 4, C.GOLD);
    },
  },
  starSheet: {
    w: 16,
    h: 16,
    draw: (ctx) => {
      D.rect(ctx, 4, 4, 8, 8, C.GOLD);
      D.rect(ctx, 2, 6, 12, 4, C.GOLD);
      D.rect(ctx, 6, 2, 4, 12, C.GOLD);
    },
  },
  avatarRadio: {
    w: 64,
    h: 64,
    draw: (ctx) => {
      const p = 2;
      const ox = 16;
      const oy = 16;
      D.rect(ctx, ox, oy, 16 * p, 10 * p, "#222");
      D.rect(ctx, ox + p, oy + p, 14 * p, 8 * p, "#003300");
      for (let i = 0; i < 10; i++)
        D.rect(
          ctx,
          ox + 2 * p + i * p * 1.2,
          oy + 5 * p - (Math.random() * 6 * p) / 2,
          p,
          Math.random() * 6 * p,
          "#00ff00"
        );
    },
  },
  avatarBoss: {
    w: 64,
    h: 64,
    draw: (ctx) => {
      const p = 2;
      const ox = 16;
      const oy = 10;
      D.rect(ctx, ox, oy, 16 * p, 16 * p, "#eee");
      D.rect(ctx, ox + 4 * p, oy + 6 * p, 3 * p, 3 * p, "#00ffff");
      D.rect(ctx, ox + 9 * p, oy + 6 * p, 3 * p, 3 * p, "#00ffff");
      D.rect(ctx, ox + 5 * p, oy + 11 * p, 6 * p, 2 * p, "#333");
    },
  },
};

// ==========================================
// 3. 加载函数 (合并所有素材)
// ==========================================
export const loadAllAssets = () => {
  const sprites = {};
  const avatarUrls = {};

  // 合并
  const allDefs = { ...COMMON_SPRITES, ...LEVEL2_SPRITES };

  Object.keys(allDefs).forEach((key) => {
    const def = allDefs[key];
    const c = document.createElement("canvas");
    c.width = def.w;
    c.height = def.h;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    if (def.draw) def.draw(ctx);
    sprites[key] = c;
    if (key.startsWith("avatar")) {
      avatarUrls[key] = c.toDataURL();
    }
  });
  return { sprites, avatarUrls };
};
