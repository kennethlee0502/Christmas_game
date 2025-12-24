import React, { useEffect, useRef, useState } from "react";

// ==========================================
// 1. 终极调色板
// ==========================================
const C = {
  BG_NIGHT_SKY: "#050510",
  BG_SNOW_GROUND: "#CFD8DC",
  BG_INDOOR_WALL: "#FFECB3",
  BG_INDOOR_FLOOR: "#5D4037",

  WOOD_DARK: "#3E2723",
  WOOD_LIGHT: "#5D4037",

  SANTA_RED: "#D32F2F",
  SANTA_RED_DARK: "#8a0000",
  SANTA_TRIM: "#EEEEEE",
  SKIN: "#FFCCBC",
  SKIN_DARK: "#E6A08D",
  HAIR: "#F5F5F5",

  GLASS_FRAME: "#000",
  GLASS_REFLECT: "#00E5FF",

  BELT: "#111",
  PANTS: "#263238",
  BOOTS: "#080808",
  BOOT_HIGHLIGHT: "#444",
  GLOVES: "#1a1a1a",
  GLOVE_HIGHLIGHT: "#333",

  SACK_GREEN: "#2E7D32",
  SACK_LIGHT: "#4CAF50",
  GOLD: "#FFD700",

  LIGHT_R: "#FF0000",
  LIGHT_G: "#00FF00",
  LIGHT_Y: "#FFFF00",

  TEXT_MAIN: "#FFF",
  TEXT_ACCENT: "#00E5FF",
  UI_BG: "rgba(0, 0, 0, 0.8)",
  UI_BORDER: "#00E5FF",
};

const WIDTH = 800;
const HEIGHT = 400;
const FPS = 60;

// === 时间轴 ===
const S0_PICKUP_CLOSEUP = 5 * FPS;
const S1_WALK_OUTSIDE = 8 * FPS;
const S2_ENTER_DOOR = 4 * FPS;
const S3_INDOOR_COZY = 7 * FPS;
// 保持 20秒，给长对话留足时间
const S4_PHOTO_FLIP = 25 * FPS;

const TOTAL_FRAMES =
  S0_PICKUP_CLOSEUP +
  S1_WALK_OUTSIDE +
  S2_ENTER_DOOR +
  S3_INDOOR_COZY +
  S4_PHOTO_FLIP;

// ★★★ 关键常量：翻转开始的时间点 ★★★
// 前面4句话每句大概 3.5秒，所以在 850帧 (约14秒) 左右开始翻转
const FLIP_START_FRAME = 1050;

const Ending = ({ onComplete }) => {
  const canvasRef = useRef(null);
  const frameRef = useRef(0);
  const requestRef = useRef(null);
  const synthRef = useRef(null);

  const weaponImg = useRef(null);
  const [isFinished, setIsFinished] = useState(false);
  const snowRef = useRef([]);
  // ★★★ 新增：闪光特效粒子 ★★★
  const sparklesRef = useRef([]);

  const audioCtxRef = useRef(null);
  const isMusicPlaying = useRef(false);

  useEffect(() => {
    const img = new Image();
    img.src = "/gift.jpg";
    img.onload = () => {
      weaponImg.current = img;
    };

    // 初始化雪花
    for (let i = 0; i < 150; i++) {
      snowRef.current.push({
        x: Math.random() * WIDTH,
        y: Math.random() * HEIGHT,
        vx: Math.random() - 0.5,
        vy: 1 + Math.random() * 2,
        size: Math.random() * 2 + 1,
      });
    }

    // --- Audio Init ---
    const initAudio = () => {
      if (audioCtxRef.current) return synthRef.current;
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;

      const playTone = (freq, time, duration) => {
        if (ctx.state === "suspended") ctx.resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, time);
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.15, time + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, time + duration + 1.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(time);
        osc.stop(time + duration + 2);
      };

      const playTypingBeep = () => {
        if (ctx.state === "suspended") ctx.resume();
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(800 + Math.random() * 400, t);
        gain.gain.setValueAtTime(0.05, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.05);
      };

      const playFootstep = () => {
        if (ctx.state === "suspended") ctx.resume();
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(120, t);
        gain.gain.setValueAtTime(0.15, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.1);
      };

      // 播放闪亮音效 (Magic Chime)
      const playSparkleSound = () => {
        if (ctx.state === "suspended") ctx.resume();
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        // 快速琶音滑奏
        osc.frequency.setValueAtTime(1000, t);
        osc.frequency.linearRampToValueAtTime(3000, t + 0.5);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.5);
      };

      const scheduleMusic = () => {
        if (!isMusicPlaying.current || !ctx) return;
        const now = ctx.currentTime;
        const notes = [
          { f: 261.63, t: 0 },
          { f: 329.63, t: 0.5 },
          { f: 392.0, t: 1.0 },
          { f: 493.88, t: 1.5 },
          { f: 392.0, t: 2.0 },
          { f: 329.63, t: 2.5 },
          { f: 174.61, t: 3.0 },
          { f: 440.0, t: 3.5 },
          { f: 523.25, t: 4.0 },
          { f: 659.25, t: 4.5 },
          { f: 523.25, t: 5.0 },
          { f: 440.0, t: 5.5 },
        ];
        notes.forEach((n) => playTone(n.f, now + n.t, 0.5));
        setTimeout(scheduleMusic, 6000);
      };

      if (!isMusicPlaying.current) {
        isMusicPlaying.current = true;
        scheduleMusic();
      }
      return { playTypingBeep, playFootstep, playSparkleSound };
    };

    const synth = initAudio();
    synthRef.current = synth;
    requestRef.current = requestAnimationFrame(update);

    return () => {
      cancelAnimationFrame(requestRef.current);
      isMusicPlaying.current = false;
      if (audioCtxRef.current) {
        try {
          audioCtxRef.current.close();
        } catch (e) {}
        audioCtxRef.current = null;
      }
    };
  }, []);

  // --- Draw Helpers ---
  const rect = (ctx, x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  };
  const glow = (ctx, x, y, r, color) => {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const drawFilmBars = (ctx) => {
    rect(ctx, 0, 0, WIDTH, 30, "#000");
    rect(ctx, 0, HEIGHT - 30, WIDTH, 30, "#000");
  };

  // --- 场景绘制 ---
  const drawDecoratedHouse = (ctx, houseX, f) => {
    rect(ctx, houseX, 120, 240, 200, C.WOOD_DARK);
    rect(ctx, houseX - 20, 100, 280, 25, "#FFF");
    const doorX = houseX + 90;
    rect(ctx, doorX - 5, 195, 70, 125, "#221");
    rect(ctx, doorX + 75, 210, 30, 12, C.GOLD);
    ctx.fillStyle = "#000";
    ctx.font = "bold 10px monospace";
    ctx.fillText("176", doorX + 80, 220);
    const wx = doorX + 30;
    const wy = 180;
    rect(ctx, wx - 15, wy - 15, 30, 30, "#1B5E20");
    rect(ctx, wx - 5, wy + 10, 10, 10, C.SANTA_RED);
    rect(ctx, houseX + 30, 200, 40, 40, "#FFECB3");
    rect(ctx, houseX + 170, 200, 40, 40, "#FFECB3");
    ctx.strokeStyle = C.WOOD_LIGHT;
    ctx.lineWidth = 2;
    ctx.strokeRect(houseX + 30, 200, 40, 40);
    ctx.strokeRect(houseX + 170, 200, 40, 40);
    for (let i = 0; i < 12; i++) {
      const lx = houseX + i * 20 + 10;
      const ly = 125 + Math.sin(i) * 5;
      const cols = [C.LIGHT_R, C.LIGHT_G, C.LIGHT_Y];
      const col = cols[(i + Math.floor(f / 10)) % 3];
      rect(ctx, lx, ly, 6, 6, col);
      glow(ctx, lx + 3, ly + 3, 10, col);
    }
    const treeX = houseX - 50;
    rect(ctx, treeX + 15, 280, 10, 40, C.WOOD_DARK);
    for (let i = 0; i < 3; i++) {
      const w = 60 - i * 15;
      rect(ctx, treeX + 20 - w / 2, 280 - i * 30, w, 30, "#1B5E20");
      if (f % 30 < 15)
        rect(ctx, treeX + 20 - w / 2 + 5, 280 - i * 30 + 5, 4, 4, C.LIGHT_R);
    }
  };

  const drawDoorPanel = (ctx, x, y, width, height) => {
    rect(ctx, x, y, width, height, C.WOOD_LIGHT);
    if (width > 10) rect(ctx, x + 5, y + height / 2, 8, 4, C.GOLD);
    if (width > 25) {
      const centerX = x + width / 2;
      rect(ctx, centerX - 15, y + 25, 30, 12, C.GOLD);
      ctx.fillStyle = "#000";
      ctx.font = "bold 10px monospace";
      if (width > 35) ctx.fillText("176", centerX - 10, y + 35);
      const wy = y + 60;
      rect(ctx, centerX - 15, wy - 15, 30, 30, "#1B5E20");
      rect(ctx, centerX - 5, wy + 10, 10, 10, C.SANTA_RED);
    }
  };

  const drawPickupCloseup = (ctx, f, duration) => {
    rect(ctx, 0, 0, WIDTH, HEIGHT, "#111");
    const t = Math.min(1, f / duration);
    const sackY = 320 - Math.sin((t * Math.PI) / 2) * 80;
    const sackX = WIDTH / 2;
    ctx.save();
    ctx.translate(sackX, sackY);
    ctx.scale(1.2, 1.2);
    rect(ctx, -40, 0, 80, 80, C.SACK_GREEN);
    rect(ctx, -35, 5, 10, 70, C.SACK_LIGHT);
    rect(ctx, -30, -10, 60, 20, C.SACK_GREEN);
    rect(ctx, -25, -5, 50, 10, C.GOLD);
    rect(ctx, -35, -30, 70, 25, C.SACK_GREEN);
    ctx.restore();
    const handY = sackY - 30;
    ctx.save();
    ctx.translate(sackX, handY);
    ctx.scale(1.2, 1.2);
    const grip = t < 0.2 ? 0 : t > 0.8 ? 15 : (15 * (t - 0.2)) / 0.6;
    rect(ctx, -25, -45, 50, 60, C.GLOVES);
    rect(ctx, -15, -40, 30, 5, C.GLOVE_HIGHLIGHT);
    rect(ctx, -15, -30, 30, 5, C.GLOVE_HIGHLIGHT);
    rect(ctx, -45 + grip, 5, 25, 45, C.GLOVES);
    rect(ctx, 20 - grip, 5, 25, 45, C.GLOVES);
    rect(ctx, -35, -65, 70, 20, C.SANTA_RED);
    rect(ctx, -35, -75, 70, 10, C.SANTA_TRIM);
    ctx.restore();
  };

  const drawIndoorDecor = (ctx, f) => {
    rect(ctx, 100, 220, 100, 100, "#3E2723");
    rect(ctx, 120, 260, 60, 60, "#111");
    if (f % 10 < 5) rect(ctx, 130, 280, 40, 30, "#FF5722");
    rect(ctx, 110, 220, 15, 30, C.SANTA_RED);
    rect(ctx, 250, 280, 80, 40, "#5D4037");
    rect(ctx, 260, 320, 10, 20, "#3E2723");
    rect(ctx, 310, 320, 10, 20, "#3E2723");
    const tx = 600;
    const ty = 320;
    rect(ctx, tx - 10, ty, 20, 40, "#3E2723");
    for (let i = 0; i < 4; i++) {
      const w = 120 - i * 25;
      rect(ctx, tx - w / 2, ty - 40 - i * 40, w, 50, "#1B5E20");
      if (f % 60 < 30) rect(ctx, tx - w / 3, ty - 30 - i * 40, 8, 8, C.LIGHT_R);
      else rect(ctx, tx + w / 4, ty - 50 - i * 40, 8, 8, C.LIGHT_Y);
    }
    rect(ctx, tx - 10, ty - 180, 20, 20, C.GOLD);
  };

  const drawHighResAgentK = (ctx, x, y, scale, pose, f) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const ox = -6;
    const drawHead = (hx, hy) => {
      rect(ctx, hx, hy, 8, 8, C.SKIN);
      rect(ctx, hx + 6, hy + 2, 2, 4, C.SKIN_DARK);
      rect(ctx, hx + 1, hy + 2, 7, 2, C.GLASS_FRAME);
      rect(ctx, hx + 2, hy + 2, 2, 1, C.GLASS_REFLECT);
      rect(ctx, hx - 1, hy - 3, 10, 3, C.SANTA_RED);
      rect(ctx, hx - 2, hy - 1, 12, 2, C.SANTA_TRIM);
      rect(ctx, hx - 2, hy - 6, 6, 4, C.SANTA_RED);
      rect(ctx, hx - 4, hy - 5, 3, 3, C.SANTA_TRIM);
      rect(ctx, hx + 1, hy + 5, 6, 3, C.HAIR);
    };
    if (pose === "carry") {
      const bob = Math.sin(f * 0.2) * 1;
      rect(ctx, ox, 18 + bob, 4, 6, C.PANTS);
      rect(ctx, ox, 24 + bob, 4, 4, C.BOOTS);
      rect(ctx, ox + 1, 24 + bob, 1, 4, C.BOOT_HIGHLIGHT);
      rect(ctx, ox + 8, 18 - bob, 4, 6, C.PANTS);
      rect(ctx, ox + 8, 24 - bob, 4, 4, C.BOOTS);
      rect(ctx, ox + 9, 24 - bob, 1, 4, C.BOOT_HIGHLIGHT);
      rect(ctx, ox, 6 + bob, 12, 12, C.SANTA_RED);
      rect(ctx, ox, 6 + bob, 2, 12, C.SANTA_RED_DARK);
      rect(ctx, ox + 5, 6 + bob, 2, 12, C.SANTA_TRIM);
      rect(ctx, ox, 14 + bob, 12, 2, C.BELT);
      rect(ctx, ox + 4, 13 + bob, 4, 3, C.GOLD);
      drawHead(ox + 2, 0 + bob);
      rect(ctx, ox - 6, 8 + bob, 8, 10, C.SACK_GREEN);
      rect(ctx, ox - 4, 8 + bob, 2, 10, C.SACK_LIGHT);
      rect(ctx, ox + 10, 8 + bob, 4, 6, C.SANTA_RED);
      rect(ctx, ox + 10, 14 + bob, 4, 4, C.GLOVES);
    } else if (pose === "place") {
      rect(ctx, ox - 2, 20, 4, 6, C.PANTS);
      rect(ctx, ox + 10, 20, 4, 6, C.PANTS);
      rect(ctx, ox, 10, 12, 10, C.SANTA_RED);
      rect(ctx, ox + 5, 10, 2, 10, C.SANTA_TRIM);
      drawHead(ox + 4, 4);
      rect(ctx, ox + 14, 22, 10, 10, C.SACK_GREEN);
      rect(ctx, ox + 16, 20, 6, 2, C.GOLD);
      rect(ctx, ox + 8, 12, 6, 4, C.SANTA_RED);
      rect(ctx, ox + 14, 14, 4, 4, C.GLOVES);
    } else if (pose === "hold") {
      rect(ctx, ox, 18, 4, 6, C.PANTS);
      rect(ctx, ox, 24, 4, 4, C.BOOTS);
      rect(ctx, ox + 8, 18, 4, 6, C.PANTS);
      rect(ctx, ox + 8, 24, 4, 4, C.BOOTS);
      rect(ctx, ox, 6, 12, 12, C.SANTA_RED);
      rect(ctx, ox + 5, 6, 2, 12, C.SANTA_TRIM);
      rect(ctx, ox, 14, 12, 2, C.BELT);
      rect(ctx, ox + 4, 13, 4, 3, C.GOLD);
      drawHead(ox + 2, 0);
      // 举起手，但还没拿东西 (东西通过 scale 控制显示)
      rect(ctx, ox + 8, 8, 6, 4, C.SANTA_RED);
      rect(ctx, ox + 14, 8, 4, 4, C.GLOVES);
    }
    ctx.restore();
  };

  const drawDialog = (ctx, text, enableSound = true) => {
    const boxY = HEIGHT - 120;
    rect(ctx, 40, boxY, WIDTH - 80, 80, C.UI_BG);
    ctx.strokeStyle = C.UI_BORDER;
    ctx.lineWidth = 3;
    ctx.strokeRect(40, boxY, WIDTH - 80, 80);
    ctx.fillStyle = C.TEXT_ACCENT;
    ctx.font = "bold 20px monospace";
    ctx.fillText("> AGENT K", 60, boxY + 30);
    ctx.fillStyle = C.TEXT_MAIN;
    ctx.font = "18px monospace";
    ctx.fillText(text, 60, boxY + 60);

    if (enableSound && Math.random() > 0.8 && synthRef.current) {
      synthRef.current.playTypingBeep();
    }
  };

  // --- ★★★ 绘制闪光特效 ★★★ ---
  const drawSparkles = (ctx) => {
    const sparkles = sparklesRef.current;

    // 生成新粒子 (在屏幕中央附近，照片位置)
    if (Math.random() > 0.5) {
      sparkles.push({
        x: WIDTH / 2 + (Math.random() - 0.5) * 150,
        y: HEIGHT / 2 - 50 + (Math.random() - 0.5) * 150,
        size: Math.random() * 5 + 2,
        life: 1.0,
        color: Math.random() > 0.5 ? C.GOLD : "#FFF",
      });
    }

    // 更新和绘制
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const s = sparkles[i];
      s.life -= 0.02;
      s.size *= 0.95; // 慢慢变小

      if (s.life <= 0) {
        sparkles.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = s.life;
      ctx.fillStyle = s.color;
      // 画十字星
      ctx.fillRect(s.x - s.size, s.y, s.size * 2, 1);
      ctx.fillRect(s.x, s.y - s.size, 1, s.size * 2);
      ctx.globalAlpha = 1.0;
    }
  };

  // === Update Loop ===
  const update = () => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;

    if (!isFinished) frameRef.current++;
    const f = frameRef.current;

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    const END_S0 = S0_PICKUP_CLOSEUP;
    const END_S1 = END_S0 + S1_WALK_OUTSIDE;
    const END_S2 = END_S1 + S2_ENTER_DOOR;
    const END_S3 = END_S2 + S3_INDOOR_COZY;
    const END_S4 = END_S3 + S4_PHOTO_FLIP;

    const synth = synthRef.current;

    if (f < END_S0) {
      drawPickupCloseup(ctx, f, S0_PICKUP_CLOSEUP);
      if (f > 60) drawDialog(ctx, "终于...拿回来了。", true);
      drawFilmBars(ctx);
    } else if (f < END_S1) {
      const localF = f - END_S0;
      rect(ctx, 0, 0, WIDTH, HEIGHT * 0.6, C.BG_NIGHT_SKY);
      ctx.fillStyle = "#FFF9C4";
      ctx.beginPath();
      ctx.arc(100, 80, 15, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 10; i++) rect(ctx, i * 100, 200, 60, 200, "#1a1a20");
      rect(ctx, 0, 240, WIDTH, 160, C.BG_SNOW_GROUND);
      const houseX = 600 - localF * 1.0;
      drawDecoratedHouse(ctx, houseX, f);
      drawDoorPanel(ctx, houseX + 90, 195, 60, 125);
      snowRef.current.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y > HEIGHT) p.y = 0;
        if (p.x < 0) p.x = WIDTH;
        rect(ctx, p.x, p.y, p.size, p.size, "#FFF");
      });
      if (f % 25 === 0 && synth) synth.playFootstep();
      drawHighResAgentK(ctx, 200 + localF * 0.5, 300, 5, "carry", f);
      if (localF > 100)
        drawDialog(ctx, "那个地方看起来很安全，还有节日气氛。", true);
      drawFilmBars(ctx);
    } else if (f < END_S2) {
      const localF = f - END_S1;
      rect(ctx, 0, 0, WIDTH, HEIGHT, C.BG_NIGHT_SKY);
      rect(ctx, 0, 240, WIDTH, 160, C.BG_SNOW_GROUND);
      const houseX = 200;
      drawDecoratedHouse(ctx, houseX, f);
      const doorX = houseX + 90;
      let openW = 0;
      if (localF < 120) openW = (localF / 120) * 60;
      else openW = 60;
      if (openW > 0) {
        rect(ctx, doorX, 195, openW, 125, C.BG_INDOOR_WALL);
        glow(
          ctx,
          doorX + openW / 2,
          260,
          openW * 3,
          "rgba(255, 236, 179, 0.8)"
        );
      }
      drawDoorPanel(ctx, doorX + openW, 195, 60 - openW, 125);
      const kX = doorX + 30 - Math.max(0, localF - 60) * 1.5;
      if (kX > doorX) {
        drawHighResAgentK(ctx, kX, 310, 5, "carry", f);
        if (f % 25 === 0 && synth) synth.playFootstep();
      }
      drawFilmBars(ctx);
    } else if (f < END_S3) {
      const localF = f - END_S2;
      rect(ctx, 0, 0, WIDTH, HEIGHT, C.BG_INDOOR_WALL);
      rect(ctx, 0, 320, WIDTH, 80, C.BG_INDOOR_FLOOR);
      drawIndoorDecor(ctx, f);
      let kX = 100 + localF;
      let pose = "carry";
      if (localF > 240) {
        kX = 530;
        pose = "place";
      }
      if (pose === "carry" && f % 25 === 0 && synth) synth.playFootstep();
      drawHighResAgentK(ctx, kX, 320, 5, pose, f);
      if (localF > 100) drawDialog(ctx, "这里很暖和，就放在树下吧。", true);
      drawFilmBars(ctx);
    } else if (f < TOTAL_FRAMES) {
      const localF = f - END_S3;
      drawFinalScene(ctx, localF, f);
      drawFilmBars(ctx);
    } else {
      // Final
      drawFinalScene(ctx, END_S4 - END_S3, TOTAL_FRAMES);
      drawFilmBars(ctx);
      if (!isFinished) setIsFinished(true);
    }

    if (!isFinished) {
      requestRef.current = requestAnimationFrame(update);
    }
  };

  const drawFinalScene = (ctx, localF, globalF) => {
    rect(ctx, 0, 0, WIDTH, HEIGHT, C.BG_INDOOR_WALL);
    rect(ctx, 0, 320, WIDTH, 80, C.BG_INDOOR_FLOOR);
    drawIndoorDecor(ctx, globalF);

    drawHighResAgentK(ctx, 400, 320, 5, "hold", globalF);

    // ★★★ 核心修改：仅在 FLIP_START_FRAME 之后才绘制照片和特效 ★★★
    if (localF > FLIP_START_FRAME) {
      ctx.save();
      ctx.translate(WIDTH / 2, HEIGHT / 2 - 60);

      // 计算翻转动画 (从 FLIP_START_FRAME 开始)
      const flipTime = localF - FLIP_START_FRAME;
      const flipDuration = 120;

      let scaleX = 0;
      if (flipTime < flipDuration) {
        scaleX = Math.sin(((flipTime / flipDuration) * Math.PI) / 2);
        // 翻转开始时播放一次音效
        if (flipTime === 1 && synthRef.current)
          synthRef.current.playSparkleSound();
      } else {
        scaleX = 1;
      }

      ctx.scale(scaleX * 2, 2);

      if (weaponImg.current) {
        const w = 100; // 图片基础宽度
        const h = 100; // 图片基础高度
        const pad = 6; // 顶部和两侧的窄边框厚度
        const bottomPad = 35; // ★★★ 关键：底部宽留白厚度 ★★★

        // (可选) 添加一个简单的阴影，增加立体感
        if (scaleX > 0.8) {
          ctx.fillStyle = "rgba(0,0,0,0.3)";
          // 阴影稍微向右下偏移 (x+4, y+4)
          ctx.fillRect(
            -w / 2 - pad + 4,
            -h / 2 - pad + 4,
            w + pad * 2,
            h + pad + bottomPad
          );
        }

        // =================================================
        // ★★★ 修改点 2：绘制拍立得白框 ★★★
        // =================================================
        ctx.fillStyle = "#FFF";
        // 计算白框的坐标和总尺寸
        // x: 图片左边界再往左移 pad
        // y: 图片上边界再往上移 pad
        // totalWidth: 图片宽 + 左pad + 右pad
        // totalHeight: 图片高 + 上pad + 底部宽pad
        ctx.fillRect(
          -w / 2 - pad,
          -h / 2 - pad,
          w + pad * 2,
          h + pad + bottomPad
        );

        // 绘制图片本体 (位置不变，居中)
        if (scaleX > 0.05)
          ctx.drawImage(weaponImg.current, -w / 2, -h / 2, w, h);
      }
      ctx.restore();

      // 绘制闪光特效
      drawSparkles(ctx);
    }

    // --- 多段台词逻辑 (使用 FLIP_START_FRAME 来定位最后一句) ---
    // 1. "2025年..." (frame 150 ~ 350)
    if (localF > 150 && localF <= 350) {
      const t = localF - 150;
      drawDialog(ctx, "2025年我们都过得很不容易...", t < 100);
    }
    // 2. "但我们..." (frame 350 ~ 550)
    else if (localF > 350 && localF <= 550) {
      const t = localF - 350;
      drawDialog(ctx, "但我们还是挺过来了。", t < 100);
    }
    // 3. "2026年..." (frame 550 ~ 750)
    else if (localF > 550 && localF <= 750) {
      const t = localF - 550;
      drawDialog(ctx, "2026年只会越来越好。", t < 100);
    }
    // 4. "谢谢你..." (frame 750 ~ FLIP_START_FRAME)
    else if (localF > 750 && localF <= FLIP_START_FRAME) {
      const t = localF - 750;
      drawDialog(ctx, "谢谢你一直陪伴我。", t < 100);
    }
    // 5. "Merry Christmas..." (frame FLIP_START_FRAME+)
    else if (localF > FLIP_START_FRAME) {
      const t = localF - FLIP_START_FRAME;
      drawDialog(ctx, "Merry Christmas，亲爱的啊颜。", t < 120);
    }
  };

  const handleClick = () => {
    if (isFinished) onComplete();
  };

  return (
    <div
      onClick={handleClick}
      style={{
        position: "absolute",
        inset: 0,
        background: "#000",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 3000,
        cursor: isFinished ? "pointer" : "default",
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          maxWidth: "160vh",
          maxHeight: "80vh",
          border: "4px solid #333",
          boxShadow: "0 0 100px rgba(255,215,0,0.3)",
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
        {isFinished && (
          <div
            style={{
              position: "absolute",
              bottom: "40px",
              width: "100%",
              textAlign: "center",
              color: "#FFF",
              fontFamily: "monospace",
              fontSize: "24px",
              animation: "blink 1.5s infinite",
              textShadow: "0 2px 4px black",
            }}
          >
            ▼ CLICK TO CONTINUE ▼
          </div>
        )}
        <style>{`@keyframes blink { 50% { opacity: 0.3; } }`}</style>
      </div>
    </div>
  );
};

export default Ending;
