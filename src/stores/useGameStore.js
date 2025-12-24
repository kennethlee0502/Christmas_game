import { create } from "zustand";
import * as THREE from "three";

export const useGameStore = create((set, get) => ({
  // === 基础状态 ===
  hp: 100,
  maxHp: 100,
  ammo: 36,
  maxAmmo: 36,
  totalAmmo: 9999,
  gameState: "menu", // menu, playing, gameover, victory
  isPaused: false,

  // === 引用 (用于 Boss 瞄准) ===
  playerRef: null,

  // === 对象池 ===
  bullets: [],
  sparks: [],
  enemies: {}, // 格式: { "boss": { hp: 5000, maxHp: 5000 } }

  // === 核心 Action: 设置玩家引用 ===
  setPlayerRef: (ref) => set({ playerRef: ref }),

  // === 游戏流程控制 ===
  setGameState: (status) => set({ gameState: status }),
  setIsPaused: (isPaused) => set({ isPaused }),
  togglePause: () => set((state) => ({ isPaused: !state.isPaused })),

  // === 敌人管理 ===
  updateEnemy: (id, data) =>
    set((state) => ({
      enemies: {
        ...state.enemies,
        [id]: { ...(state.enemies[id] || {}), ...data },
      },
    })),

  damageEnemy: (id, amount) =>
    set((state) => {
      const enemy = state.enemies[id];
      if (!enemy) return {};
      const newHp = Math.max(0, enemy.hp - amount);
      return {
        enemies: { ...state.enemies, [id]: { ...enemy, hp: newHp } },
      };
    }),

  // === 玩家状态 ===
  takeDamage: (amount) =>
    set((state) => {
      const newHp = Math.max(0, state.hp - amount);
      return { hp: newHp };
    }),

  healPlayer: (amount) =>
    set((state) => ({
      hp: Math.min(state.hp + amount, state.maxHp),
    })),

  // === 弹药管理 (修复报错的关键) ===

  // 1. 减少弹药 (之前漏掉了这个)
  decreaseAmmo: () =>
    set((state) => ({
      ammo: Math.max(0, state.ammo - 1),
    })),

  // 2. 换弹
  reloadAmmo: () =>
    set((state) => {
      if (state.totalAmmo <= 0 || state.ammo >= state.maxAmmo) return {};
      const needed = state.maxAmmo - state.ammo;
      const actualReload = Math.min(needed, state.totalAmmo);
      return {
        ammo: state.ammo + actualReload,
        totalAmmo: state.totalAmmo - actualReload,
      };
    }),

  // === 子弹与特效 ===
  addBullet: (bullet) =>
    set((state) => ({ bullets: [...state.bullets, bullet] })),

  removeBullet: (id) =>
    set((state) => ({
      bullets: state.bullets.filter((b) => b.id !== id),
    })),

  addSparks: (position, count = 5) => {
    const newSparks = [];
    for (let i = 0; i < count; i++) {
      newSparks.push({
        id: Math.random(),
        position: [...position],
        velocity: [
          (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 10 + 5,
          (Math.random() - 0.5) * 10,
        ],
      });
    }
    set((state) => ({ sparks: [...state.sparks, ...newSparks] }));
  },

  removeOldSparks: () =>
    set((state) => ({
      sparks:
        state.sparks.length > 200 ? state.sparks.slice(-100) : state.sparks,
    })),
}));
