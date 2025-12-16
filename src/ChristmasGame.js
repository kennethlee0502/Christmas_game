import React, { useState, useEffect, useRef, useCallback } from "react";

// ==========================================
// 1. 音频引擎 (稳定版)
// ==========================================
const AudioEngine = {
  ctx: null,
  bgmNodes: [],
  isMuted: false,
  init() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContext();
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
  },
  playTone(freq, type, duration, vol = 0.1) {
    if (!this.ctx || this.isMuted) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.01,
      this.ctx.currentTime + duration
    );
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  },
  sfxTyping() {
    this.playTone(800 + Math.random() * 200, "square", 0.05, 0.05);
  },
  sfxJump() {
    this.playTone(300, "square", 0.1, 0.1);
  },
  sfxDoubleJump() {
    this.playTone(450, "square", 0.1, 0.1);
    setTimeout(() => this.playTone(600, "square", 0.1, 0.1), 50);
  },
  sfxLand() {
    this.playTone(100, "sawtooth", 0.1, 0.15);
  },
  sfxShoot() {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = "square";
    o.frequency.setValueAtTime(800, this.ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.1);
    g.gain.setValueAtTime(0.05, this.ctx.currentTime);
    g.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.1);
    o.connect(g);
    g.connect(this.ctx.destination);
    o.start();
    o.stop(this.ctx.currentTime + 0.1);
  },
  sfxHit() {
    this.playTone(150, "sawtooth", 0.3, 0.2);
  },
  sfxPowerUp() {
    this.playTone(440, "sine", 0.1, 0.1);
    setTimeout(() => this.playTone(660, "sine", 0.1, 0.1), 100);
    setTimeout(() => this.playTone(880, "sine", 0.3, 0.1), 200);
  },
  sfxHeal() {
    this.playTone(523, "sine", 0.1, 0.1);
    setTimeout(() => this.playTone(659, "sine", 0.1, 0.1), 100);
    setTimeout(() => this.playTone(784, "sine", 0.3, 0.1), 200);
  },
  sfxBossShoot() {
    this.playTone(150, "triangle", 0.2, 0.05);
  },
  sfxUltimate() {
    this.playTone(200, "sawtooth", 0.5, 0.2);
    setTimeout(() => this.playTone(100, "square", 0.5, 0.2), 200);
  },
  sfxExplosion() {
    this.playTone(100, "sawtooth", 0.1, 0.1);
    setTimeout(() => this.playTone(50, "square", 0.1, 0.1), 50);
  },
  stopBGM() {
    this.bgmNodes.forEach((node) => {
      try {
        node.stop();
      } catch (e) {}
    });
    this.bgmNodes = [];
  },
  playMusicSequence(sequence, tempo = 0.2, loop = true) {
    this.stopBGM();
    if (!this.ctx || this.isMuted) return;
    const startTime = this.ctx.currentTime + 0.1;
    let time = startTime;
    const playNote = (freq, dur) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "square";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.05, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + dur - 0.05);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(time);
      osc.stop(time + dur);
      this.bgmNodes.push(osc);
    };
    sequence.forEach((note, i) => {
      if (note > 0) playNote(note, tempo);
      time += tempo;
    });
    if (loop) {
      this.bgmNodes.push({ stop: () => clearTimeout(this.loopTimer) });
      this.loopTimer = setTimeout(() => {
        this.playMusicSequence(sequence, tempo, true);
      }, sequence.length * tempo * 1000);
    }
  },
  playBGM(type) {
    if (type === "normal")
      this.playMusicSequence(
        [330, 330, 330, 0, 330, 330, 330, 0, 330, 392, 261, 293, 330, 0, 0, 0],
        0.18,
        true
      );
    else if (type === "boss")
      this.playMusicSequence(
        [110, 0, 110, 0, 123, 0, 110, 0, 103, 0, 98, 0, 87, 0, 98, 0],
        0.12,
        true
      );
  },
};

// ==========================================
// 2. 游戏配置
// ==========================================
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 400;
const PIXEL_SCALE = 2.5;
const PLAYER_SIZE = 16 * PIXEL_SCALE; // 40

const GRAVITY = 0.7;
const FALL_MULTIPLIER = 1.5;
const ACCEL = 0.4;
const FRICTION_GROUND = 0.7;
const FRICTION_AIR = 0.94;
const JUMP_FORCE = -12.5;
const DOUBLE_JUMP_FORCE = -11.0;
const JUMP_CUTOFF = 0.5;
const MAX_SPEED = 4.0;
const MAX_FALL_SPEED = 12;
const COYOTE_TIME = 8;
const JUMP_BUFFER = 6;

const SHOOT_COOLDOWN = 12;
const BOSS_BULLET_SPEED = 2.0;
const INVINCIBLE_DURATION = 180;
const TIME_LIMIT = 300;

const PLATFORMS = [
  { x: 0, y: 350, w: 1200, h: 50, type: "ground" },
  { x: 400, y: 250, w: 100, h: 20, type: "block" },
  { x: 700, y: 200, w: 100, h: 20, type: "block" },
  { x: 1300, y: 320, w: 100, h: 15, type: "cloud" },
  { x: 1500, y: 260, w: 100, h: 15, type: "cloud" },
  { x: 1700, y: 200, w: 100, h: 15, type: "cloud" },
  { x: 1900, y: 260, w: 100, h: 15, type: "cloud" },
  { x: 2100, y: 320, w: 100, h: 15, type: "cloud" },
  { x: 2400, y: 350, w: 800, h: 50, type: "ground" },
  { x: 2500, y: 260, w: 80, h: 15, type: "cloud" },
  { x: 3020, y: 260, w: 80, h: 15, type: "cloud" },
  { x: 2760, y: 190, w: 80, h: 15, type: "cloud" },
];

const HAZARDS = [{ x: 1200, y: 360, w: 1200, h: 40, type: "water" }];
const STATIC_HEARTS = [
  { x: 800, y: 150, active: true },
  { x: 2300, y: 300, active: true },
];

// 【修改】敌人体积变大 (32x32 或 40x40)
const ENEMY_SIZE_LARGE = 40;
const INITIAL_ENEMIES = [
  {
    type: "walker",
    x: 600,
    y: 320,
    w: ENEMY_SIZE_LARGE,
    h: ENEMY_SIZE_LARGE,
    originalX: 600,
    dist: 120,
    speed: 0.6,
    dir: 1,
    active: true,
    frameTimer: 0,
    frameIndex: 0,
  },
  {
    type: "bat",
    x: 1400,
    y: 150,
    w: ENEMY_SIZE_LARGE,
    h: ENEMY_SIZE_LARGE,
    originalX: 1400,
    originalY: 150,
    active: true,
    offset: 0,
    frameTimer: 0,
    frameIndex: 0,
  },
  {
    type: "bat",
    x: 1800,
    y: 200,
    w: ENEMY_SIZE_LARGE,
    h: ENEMY_SIZE_LARGE,
    originalX: 1800,
    originalY: 200,
    active: true,
    offset: Math.PI,
    frameTimer: 0,
    frameIndex: 0,
  },
  {
    type: "jumper",
    x: 2000,
    y: 250,
    w: 32,
    h: 32,
    originalY: 250,
    vy: 0,
    grounded: false,
    active: true,
  },
  {
    type: "walker",
    x: 2300,
    y: 320,
    w: ENEMY_SIZE_LARGE,
    h: ENEMY_SIZE_LARGE,
    originalX: 2300,
    dist: 50,
    speed: 0.8,
    dir: 1,
    active: true,
    frameTimer: 0,
    frameIndex: 0,
  },
];

const BOSS_DATA = {
  x: 3000,
  y: 100,
  w: 80,
  h: 80,
  maxHealth: 80,
  triggerX: 2550,
  arenaX: 2400,
};
const GOAL = { x: 3100, y: 300, w: 40, h: 40 };

const INTRO_DIALOGUES = [
  {
    name: "总部",
    avatarKey: "avatarRadio",
    text: "特工，v7.4 版本增加了战术蹲伏动作。",
  },
  {
    name: "圣诞特工",
    avatarKey: "avatarAgent",
    text: "按住【下】键就能躲避高出攻击了？",
  },
  {
    name: "总部",
    avatarKey: "avatarRadio",
    text: "没错，而且我能清晰看到你的眼睛了。",
  },
];

const BOSS_DIALOGUES = [
  {
    name: "邪恶雪人",
    avatarKey: "avatarBoss",
    text: "我要把你们全部冻成冰棍！",
  },
  {
    name: "圣诞特工",
    avatarKey: "avatarAgent",
    text: "当心它的蓄力攻击，那是大招的前兆！",
  },
];

const ChristmasGame = () => {
  const [gameState, setGameState] = useState("intro");
  const [dialogueList, setDialogueList] = useState(INTRO_DIALOGUES);
  const [dialogueIndex, setDialogueIndex] = useState(0);
  const [typedText, setTypedText] = useState("");

  const canvasRef = useRef(null);
  const requestRef = useRef(null);
  const timeRef = useRef(TIME_LIMIT);
  const lastTimeRef = useRef(Date.now());
  const spritesRef = useRef({});
  const [spritesLoaded, setSpritesLoaded] = useState(false);
  const avatarUrlsRef = useRef({});

  const playerRef = useRef({
    x: 50,
    y: 300,
    w: PLAYER_SIZE,
    h: PLAYER_SIZE,
    vx: 0,
    vy: 0,
    grounded: false,
    facingRight: true,
    lives: 6,
    maxLives: 6,
    invincibleTimer: 0,
    shootTimer: 0,
    coyoteTimer: 0,
    jumpBuffer: 0,
    jumpCount: 0,
    maxJumps: 2,
    animState: "idle",
    animTimer: 0,
    frameIndex: 0,
    crouching: false, // 【新增】蹲伏状态
  });

  const checkpointRef = useRef(false);
  const shakeRef = useRef({ x: 0, y: 0, timer: 0, intensity: 0 });
  const particlesRef = useRef([]);
  // 【新增】down 键位
  const keysRef = useRef({
    left: false,
    right: false,
    up: false,
    down: false,
    shoot: false,
    upPressed: false,
  });
  const cameraRef = useRef({ x: 0 });
  const bulletsRef = useRef([]);
  const bossBulletsRef = useRef([]);
  const starsRef = useRef([]);
  const heartsRef = useRef([]);
  const ultimateRef = useRef({ active: false, type: "none", timer: 0 });
  const enemiesRef = useRef([]);

  const bossRef = useRef({
    ...BOSS_DATA,
    health: BOSS_DATA.maxHealth,
    active: true,
    originalX: BOSS_DATA.x,
    shootTimer: 0,
    ultimateTimer: 0,
    hasTriggeredIntro: false,
    targetX: BOSS_DATA.x,
    targetY: 100,
    moveTimer: 0,
    fightDuration: 0,
    facingRight: false,
    hitTimer: 0,
    isCharging: false, // 【新增】Boss大招蓄力状态
  });

  // =========================================================
  // 程序化生成像素画 (v7.4)
  // =========================================================
  const generateSprite = (key, w, h, drawFn) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx, w, h);
    spritesRef.current[key] = c;
    if (key.startsWith("avatar")) {
      avatarUrlsRef.current[key] = c.toDataURL();
    }
  };

  useEffect(() => {
    // 1. Player Sheet (Santa) - 【新增】眼睛和蹲伏帧
    // Sheet layout: Idle(2), Run(4), Jump(1), Crouch(1) -> Total 8 frames
    generateSprite("playerSheet", 16 * 8, 16, (ctx) => {
      const drawSanta = (offsetX, legState, isJump, isCrouch) => {
        let bodyY = 6;
        let headY = 2;
        let hatY = 0;
        if (isCrouch) {
          bodyY += 3;
          headY += 3;
          hatY += 3;
        } // 蹲下时身体和头下移

        ctx.fillStyle = "#D32F2F";
        ctx.fillRect(offsetX + 4, bodyY, 8, 6); // Body
        ctx.fillStyle = "#FFCCBC";
        ctx.fillRect(offsetX + 5, headY, 6, 4); // Face
        // 【新增】眼睛
        ctx.fillStyle = "#1E88E5";
        ctx.fillRect(offsetX + 6, headY + 1, 1, 1);
        ctx.fillRect(offsetX + 9, headY + 1, 1, 1);

        ctx.fillStyle = "#D32F2F";
        ctx.fillRect(offsetX + 5, hatY, 6, 2); // Hat
        ctx.fillStyle = "#FFF";
        ctx.fillRect(offsetX + 11, hatY + 1, 2, 2);
        ctx.fillRect(offsetX + 5, headY + 3, 6, 2); // Pompom & Beard

        ctx.fillStyle = "#212121"; // Legs
        if (isCrouch) {
          ctx.fillRect(offsetX + 4, 13, 8, 3);
        } // 蹲伏腿部
        else if (isJump) {
          ctx.fillRect(offsetX + 4, 12, 3, 3);
          ctx.fillRect(offsetX + 9, 11, 3, 3);
        } else if (legState === 0) {
          ctx.fillRect(offsetX + 5, 12, 2, 4);
          ctx.fillRect(offsetX + 9, 12, 2, 4);
        } else if (legState === 1) {
          ctx.fillRect(offsetX + 4, 12, 2, 4);
          ctx.fillRect(offsetX + 9, 12, 2, 3);
        } else {
          ctx.fillRect(offsetX + 5, 12, 2, 3);
          ctx.fillRect(offsetX + 10, 12, 2, 4);
        }
      };
      drawSanta(0, 0, false, false);
      drawSanta(16, 0, false, false); // Idle
      drawSanta(32, 1, false, false);
      drawSanta(48, 2, false, false);
      drawSanta(64, 1, false, false);
      drawSanta(80, 2, false, false); // Run
      drawSanta(96, 0, true, false); // Jump
      drawSanta(112, 0, false, true); // 【新增】Crouch frame (index 7)
    });

    // 2. Walker Sheet (Elf) - 【修改】绘制更大尺寸 (基准24x24)
    generateSprite("walkerSheet", 48, 24, (ctx) => {
      const drawElf = (ox, step) => {
        ctx.fillStyle = "#388E3C";
        ctx.fillRect(ox + 6, 9, 12, 9); // Body
        ctx.fillStyle = "#C8E6C9";
        ctx.fillRect(ox + 8, 4, 8, 5); // Face
        ctx.fillStyle = "#1B5E20";
        ctx.beginPath();
        ctx.moveTo(ox + 6, 4);
        ctx.lineTo(ox + 18, 4);
        ctx.lineTo(ox + 12, -2);
        ctx.fill(); // Hat
        ctx.fillStyle = "#000";
        if (step) {
          ctx.fillRect(ox + 6, 18, 4, 6);
          ctx.fillRect(ox + 14, 18, 4, 4);
        } else {
          ctx.fillRect(ox + 8, 18, 4, 4);
          ctx.fillRect(ox + 12, 18, 4, 6);
        }
      };
      drawElf(0, false);
      drawElf(24, true);
    });

    // 3. Bat Sheet - 【修改】绘制更大尺寸 (基准24x24)
    generateSprite("batSheet", 48, 24, (ctx) => {
      const drawBat = (ox, flap) => {
        ctx.fillStyle = "#4A148C";
        ctx.fillRect(ox + 8, 8, 8, 8); // Body
        ctx.fillStyle = "#FFF";
        ctx.fillRect(ox + 10, 10, 2, 2);
        ctx.fillRect(ox + 14, 10, 2, 2); // Eyes
        ctx.fillStyle = "#000";
        if (flap) {
          ctx.fillRect(ox + 2, 6, 6, 4);
          ctx.fillRect(ox + 16, 6, 6, 4);
        } else {
          ctx.fillRect(ox + 2, 10, 6, 6);
          ctx.fillRect(ox + 16, 10, 6, 6);
        }
      };
      drawBat(0, false);
      drawBat(24, true);
    });

    // 4. Boss Sheet (Evil Snowman)
    generateSprite("bossSheet", 80, 80, (ctx) => {
      ctx.fillStyle = "#E3F2FD";
      ctx.beginPath();
      ctx.arc(40, 56, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(40, 28, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#D32F2F";
      ctx.fillRect(30, 22, 6, 6);
      ctx.fillRect(44, 22, 6, 6);
      ctx.fillStyle = "#212121";
      ctx.beginPath();
      ctx.moveTo(30, 40);
      ctx.lineTo(34, 36);
      ctx.lineTo(38, 40);
      ctx.lineTo(42, 36);
      ctx.lineTo(46, 40);
      ctx.lineTo(50, 36);
      ctx.lineTo(50, 42);
      ctx.lineTo(30, 42);
      ctx.fill();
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
      ctx.fillStyle = "#212121";
      ctx.fillRect(28, 2, 24, 16);
      ctx.fillRect(22, 16, 36, 4);
      ctx.fillStyle = "#D32F2F";
      ctx.fillRect(28, 12, 24, 4);
    });

    // 5. Bullet & Items
    generateSprite("bullet", 12, 12, (ctx) => {
      ctx.fillStyle = "#FFEB3B";
      ctx.fillRect(0, 0, 12, 12);
      ctx.fillStyle = "#FFF";
      ctx.fillRect(3, 3, 6, 6);
    });
    generateSprite("starSheet", 16, 16, (ctx) => {
      ctx.fillStyle = "#FFD700";
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(10, 6);
      ctx.lineTo(16, 6);
      ctx.lineTo(11, 10);
      ctx.lineTo(13, 16);
      ctx.lineTo(8, 12);
      ctx.lineTo(3, 16);
      ctx.lineTo(5, 10);
      ctx.lineTo(0, 6);
      ctx.lineTo(6, 6);
      ctx.fill();
    });
    generateSprite("heartSheet", 16, 16, (ctx) => {
      ctx.fillStyle = "#FF1744";
      ctx.fillRect(2, 4, 6, 6);
      ctx.fillRect(8, 4, 6, 6);
      ctx.fillRect(0, 2, 8, 2);
      ctx.fillRect(8, 2, 8, 2);
      ctx.fillRect(2, 10, 12, 2);
      ctx.fillRect(4, 12, 8, 2);
      ctx.fillRect(6, 14, 4, 2);
    });

    // 6. 【修改】超清对话头像 (64x64)
    generateSprite("avatarAgent", 64, 64, (ctx) => {
      ctx.fillStyle = "#D32F2F";
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = "#FFCCBC";
      ctx.fillRect(16, 16, 32, 32);
      ctx.fillStyle = "#FFF";
      ctx.fillRect(16, 40, 32, 16);
      ctx.fillStyle = "#D32F2F";
      ctx.fillRect(16, 8, 32, 12);
      ctx.fillStyle = "#1E88E5";
      ctx.fillRect(22, 24, 6, 6);
      ctx.fillRect(36, 24, 6, 6); // Eyes
    });
    generateSprite("avatarRadio", 64, 64, (ctx) => {
      ctx.fillStyle = "#1A237E";
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = "#9E9E9E";
      ctx.fillRect(8, 16, 48, 40);
      ctx.fillStyle = "#FFF";
      ctx.fillRect(16, 24, 32, 16);
      ctx.fillRect(4, 4, 8, 24);
    });
    generateSprite("avatarBoss", 64, 64, (ctx) => {
      ctx.fillStyle = "#E3F2FD";
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = "#D32F2F";
      ctx.fillRect(16, 24, 12, 12);
      ctx.fillRect(36, 24, 12, 12);
      ctx.fillStyle = "#212121";
      ctx.fillRect(16, 44, 32, 8);
    });

    setSpritesLoaded(true);
  }, []);

  const triggerShake = (intensity, duration) => {
    shakeRef.current = { x: 0, y: 0, intensity, timer: duration };
  };
  const createParticles = (x, y, color, count = 5) => {
    for (let i = 0; i < count; i++)
      particlesRef.current.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 5,
        vy: (Math.random() - 0.5) * 5,
        life: 1,
        color,
        size: Math.random() * 4 + 2,
      });
  };

  useEffect(() => {
    if (!spritesLoaded || gameState === "intro") return;
    if (gameState === "playing") AudioEngine.playBGM("normal");
    if (gameState === "boss_intro") AudioEngine.stopBGM();
    if (gameState === "boss_fight") AudioEngine.playBGM("boss");
    if (gameState === "won") AudioEngine.playBGM("won");
    if (gameState === "gameover" || gameState === "timeout")
      AudioEngine.stopBGM();
    return () => AudioEngine.stopBGM();
  }, [gameState, spritesLoaded]);

  const startGame = useCallback(() => {
    AudioEngine.init();
    const useCheckpoint = checkpointRef.current;
    setGameState(useCheckpoint ? "boss_fight" : "playing");
    AudioEngine.playBGM(useCheckpoint ? "boss" : "normal");
    timeRef.current = TIME_LIMIT;
    lastTimeRef.current = Date.now();

    playerRef.current = {
      x: useCheckpoint ? BOSS_DATA.arenaX + 100 : 50,
      y: useCheckpoint ? 200 : 300,
      w: PLAYER_SIZE,
      h: PLAYER_SIZE,
      vx: 0,
      vy: 0,
      grounded: false,
      facingRight: true,
      lives: 6,
      maxLives: 6,
      invincibleTimer: 0,
      shootTimer: 0,
      coyoteTimer: 0,
      jumpBuffer: 0,
      jumpCount: 0,
      maxJumps: 2,
      animState: "idle",
      animTimer: 0,
      frameIndex: 0,
      crouching: false,
    };

    cameraRef.current = { x: useCheckpoint ? BOSS_DATA.arenaX : 0 };
    bulletsRef.current = [];
    bossBulletsRef.current = [];
    starsRef.current = [];
    particlesRef.current = [];
    heartsRef.current = JSON.parse(JSON.stringify(STATIC_HEARTS));
    enemiesRef.current = JSON.parse(JSON.stringify(INITIAL_ENEMIES));

    bossRef.current = {
      ...BOSS_DATA,
      health: BOSS_DATA.maxHealth,
      active: true,
      hasTriggeredIntro: useCheckpoint,
      originalX: BOSS_DATA.x,
      targetX: BOSS_DATA.x,
      targetY: 100,
      moveTimer: 0,
      fightDuration: 0,
      shootTimer: 0,
      ultimateTimer: 0,
      facingRight: false,
      hitTimer: 0,
      isCharging: false,
    };
  }, []);

  const handleTakeDamage = () => {
    const player = playerRef.current;
    if (player.invincibleTimer > 0) return;
    player.lives--;
    AudioEngine.sfxHit();
    triggerShake(10, 10);
    createParticles(player.x, player.y, "#ff0000", 10);
    if (player.lives <= 0) setGameState("gameover");
    else {
      player.vy = -6;
      player.vx = player.facingRight ? -4 : 4;
      player.invincibleTimer = INVINCIBLE_DURATION;
    }
  };

  const triggerUltimate = () => {
    AudioEngine.sfxPowerUp();
    const types = ["laser", "gift_storm", "ice_blast"];
    const type = types[Math.floor(Math.random() * types.length)];
    ultimateRef.current = { active: true, type: type, timer: 60 };
    if (bossRef.current.active) {
      bossRef.current.health -= 15;
      bossRef.current.hitTimer = 10;
      triggerShake(10, 20);
      createParticles(
        bossRef.current.x + 50,
        bossRef.current.y + 50,
        "#ffff00",
        20
      );
      if (bossRef.current.health <= 0) {
        bossRef.current.active = false;
        createParticles(
          bossRef.current.x + 50,
          bossRef.current.y + 50,
          "#ff00ff",
          50
        );
        triggerShake(30, 60);
        AudioEngine.stopBGM();
      }
    }
  };

  const healPlayer = () => {
    const player = playerRef.current;
    if (player.lives < player.maxLives) {
      player.lives++;
      AudioEngine.sfxHeal();
      createParticles(player.x + 15, player.y + 15, "#ff69b4", 10);
    }
  };

  useEffect(() => {
    if (gameState === "intro" || gameState === "boss_intro") {
      const currentData = dialogueList[dialogueIndex];
      const text = currentData.text;
      let charIndex = 0;
      setTypedText("");
      const interval = setInterval(() => {
        if (charIndex < text.length) {
          setTypedText((prev) => prev + text[charIndex]);
          charIndex++;
          if (charIndex % 2 === 0) AudioEngine.sfxTyping();
        } else clearInterval(interval);
      }, 30);
      return () => clearInterval(interval);
    }
  }, [gameState, dialogueIndex, dialogueList]);

  const handleNextDialogue = () => {
    AudioEngine.init();
    if (gameState !== "intro" && gameState !== "boss_intro") return;
    const currentText = dialogueList[dialogueIndex].text;
    if (typedText.length < currentText.length) {
      setTypedText(currentText);
    } else {
      if (dialogueIndex < dialogueList.length - 1) {
        setDialogueIndex((prev) => prev + 1);
      } else {
        if (gameState === "intro") startGame();
        else if (gameState === "boss_intro") {
          setGameState("boss_fight");
          AudioEngine.playBGM("boss");
        }
      }
    }
  };

  const triggerBossIntro = () => {
    checkpointRef.current = true;
    AudioEngine.stopBGM();
    setGameState("boss_intro");
    setDialogueList(BOSS_DIALOGUES);
    setDialogueIndex(0);
    setTypedText("");
    bossRef.current.hasTriggeredIntro = true;
    playerRef.current.vx = 0;
    keysRef.current.left = false;
    keysRef.current.right = false;
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        (gameState === "intro" || gameState === "boss_intro") &&
        e.code === "Space"
      ) {
        handleNextDialogue();
        return;
      }
      const k = keysRef.current;
      if (e.code === "ArrowLeft" || e.key === "a") k.left = true;
      if (e.code === "ArrowRight" || e.key === "d") k.right = true;
      if (e.code === "ArrowUp" || e.code === "Space" || e.key === "w") {
        if (!k.upPressed) playerRef.current.jumpBuffer = JUMP_BUFFER;
        k.up = true;
        k.upPressed = true;
      }
      if (e.code === "ArrowDown" || e.key === "s") k.down = true; // 【新增】按下蹲
      if (e.key === "f" || e.key === "j") k.shoot = true;
    };
    const handleKeyUp = (e) => {
      const k = keysRef.current;
      if (e.code === "ArrowLeft" || e.key === "a") k.left = false;
      if (e.code === "ArrowRight" || e.key === "d") k.right = false;
      if (e.code === "ArrowUp" || e.code === "Space" || e.key === "w") {
        k.up = false;
        k.upPressed = false;
        if (playerRef.current.vy < 0) playerRef.current.vy *= JUMP_CUTOFF;
      }
      if (e.code === "ArrowDown" || e.key === "s") k.down = false; // 【新增】松开蹲
      if (e.key === "f" || e.key === "j") k.shoot = false;
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [gameState, typedText]);

  const checkCollision = (r1, r2) =>
    r1.x < r2.x + r2.w &&
    r1.x + r1.w > r2.x &&
    r1.y < r2.y + r2.h &&
    r1.y + r1.h > r2.y;

  // ==========================================
  // Update Loop
  // ==========================================
  const update = useCallback(() => {
    if (
      !spritesLoaded ||
      (gameState !== "playing" && gameState !== "boss_fight")
    ) {
      draw();
      requestRef.current = requestAnimationFrame(update);
      return;
    }

    if (Date.now() - lastTimeRef.current >= 1000) {
      timeRef.current--;
      lastTimeRef.current = Date.now();
    }
    if (timeRef.current <= 0) {
      setGameState("timeout");
      return;
    }

    const player = playerRef.current;
    const keys = keysRef.current;
    const boss = bossRef.current;
    const shake = shakeRef.current;

    if (shake.timer > 0) {
      shake.timer--;
      shake.x = (Math.random() - 0.5) * shake.intensity;
      shake.y = (Math.random() - 0.5) * shake.intensity;
    } else {
      shake.x = 0;
      shake.y = 0;
    }

    if (boss.active && !boss.hasTriggeredIntro && player.x >= boss.triggerX) {
      triggerBossIntro();
      requestRef.current = requestAnimationFrame(update);
      return;
    }

    if (gameState === "boss_fight") {
      const minX = BOSS_DATA.arenaX;
      const maxX = BOSS_DATA.arenaX + CANVAS_WIDTH - player.w;
      if (player.x < minX) player.x = minX;
      if (player.x > maxX) player.x = maxX;
    }

    if (player.invincibleTimer > 0) player.invincibleTimer--;

    // --- 【新增】蹲伏逻辑 ---
    player.crouching = player.grounded && keys.down;

    // --- 物理引擎 ---
    // 蹲伏时无法移动 (或者可以选择减速，这里选择无法移动以增加策略性)
    if (player.crouching) {
      player.vx *= FRICTION_GROUND;
    } else {
      if (keys.left) {
        player.vx -= ACCEL;
        player.facingRight = false;
      } else if (keys.right) {
        player.vx += ACCEL;
        player.facingRight = true;
      } else {
        player.vx *= player.grounded ? FRICTION_GROUND : FRICTION_AIR;
      }
    }

    if (player.vx > MAX_SPEED) player.vx = MAX_SPEED;
    if (player.vx < -MAX_SPEED) player.vx = -MAX_SPEED;
    if (Math.abs(player.vx) < 0.1) player.vx = 0;

    // 重力处理
    if (player.vy > 0) player.vy += GRAVITY * FALL_MULTIPLIER;
    else player.vy += GRAVITY;
    if (player.vy > MAX_FALL_SPEED) player.vy = MAX_FALL_SPEED;

    if (player.grounded) {
      player.coyoteTimer = COYOTE_TIME;
      player.jumpCount = 0;
    } else if (player.coyoteTimer > 0) {
      player.coyoteTimer--;
    }
    if (player.jumpBuffer > 0) player.jumpBuffer--;

    // === 跳跃逻辑 (蹲伏时不能跳) ===
    if (player.jumpBuffer > 0 && !player.crouching) {
      if (player.coyoteTimer > 0) {
        player.vy = JUMP_FORCE;
        player.coyoteTimer = 0;
        player.jumpBuffer = 0;
        player.grounded = false;
        player.jumpCount = 1;
        AudioEngine.sfxJump();
      } else if (player.jumpCount < player.maxJumps) {
        player.vy = DOUBLE_JUMP_FORCE;
        player.jumpBuffer = 0;
        player.jumpCount++;
        AudioEngine.sfxDoubleJump();
      }
    }

    player.x += player.vx;
    player.y += player.vy;

    const wasGrounded = player.grounded;
    player.grounded = false;

    PLATFORMS.forEach((plat) => {
      if (checkCollision(player, plat)) {
        if (player.vy > 0 && player.y + player.h - player.vy <= plat.y + 10) {
          player.y = plat.y - player.h;
          player.vy = 0;
          player.grounded = true;
          if (!wasGrounded) {
            AudioEngine.sfxLand();
            triggerShake(1, 2);
          }
        } else if (
          plat.type !== "cloud" &&
          player.vy < 0 &&
          player.y - player.vy >= plat.y + plat.h - 10
        ) {
          player.y = plat.y + plat.h;
          player.vy = 0;
        }
      }
    });

    if (player.y > CANVAS_HEIGHT + 50) {
      player.y = -50;
      handleTakeDamage();
      if (player.lives > 0) {
        player.x =
          gameState === "boss_fight"
            ? BOSS_DATA.arenaX + 100
            : cameraRef.current.x + 50;
        player.y = 100;
        player.vx = 0;
        player.vy = 0;
      }
    }

    HAZARDS.forEach((h) => {
      if (checkCollision(player, h)) handleTakeDamage();
    });

    if (player.shootTimer > 0) player.shootTimer--;
    if (keys.shoot && player.shootTimer <= 0) {
      // 【修改】射击位置：蹲下时射击点降低
      const shootY = player.crouching
        ? player.y + player.h - 15
        : player.y + player.h / 2 - 6;
      bulletsRef.current.push({
        x: player.x + player.w / 2 - 6,
        y: shootY,
        vx: player.facingRight ? 12 : -12,
        active: true,
      });
      AudioEngine.sfxShoot();
      triggerShake(2, 2);
      player.shootTimer = SHOOT_COOLDOWN;
    }

    bulletsRef.current.forEach((b) => {
      b.x += b.vx;
      if (
        b.x < cameraRef.current.x - 50 ||
        b.x > cameraRef.current.x + CANVAS_WIDTH + 50
      )
        b.active = false;
    });

    enemiesRef.current.forEach((e) => {
      if (!e.active) return;
      e.frameTimer++;
      if (e.type === "walker") {
        e.x += e.speed * e.dir;
        if (Math.abs(e.x - e.originalX) > e.dist) e.dir *= -1;
        if (e.frameTimer > 10) {
          e.frameIndex = (e.frameIndex + 1) % 2;
          e.frameTimer = 0;
        }
      } else if (e.type === "bat") {
        e.offset += 0.02;
        e.x = e.originalX + Math.sin(e.offset) * 100;
        e.y = e.originalY + Math.cos(e.offset * 2) * 30;
        if (e.frameTimer > 5) {
          e.frameIndex = (e.frameIndex + 1) % 2;
          e.frameTimer = 0;
        }
      } else if (e.type === "jumper") {
        e.vy = (e.vy || 0) + GRAVITY;
        e.y += e.vy;
        if (e.y >= e.originalY) {
          e.y = e.originalY;
          e.vy = -12;
        }
      }

      if (checkCollision(player, e)) handleTakeDamage();
      bulletsRef.current.forEach((b) => {
        if (b.active && checkCollision({ x: b.x, y: b.y, w: 12, h: 12 }, e)) {
          e.active = false;
          b.active = false;
          createParticles(e.x + e.w / 2, e.y + e.h / 2, "#555", 8);
          AudioEngine.sfxExplosion();
        }
      });
    });

    // === Boss 逻辑 (含前摇) ===
    if (boss.active && boss.hasTriggeredIntro) {
      boss.fightDuration++;
      if (boss.hitTimer > 0) boss.hitTimer--;

      // 【新增】大招前摇逻辑 (300-350帧期间蓄力)
      boss.isCharging = boss.fightDuration % 400 > 300;

      if (!boss.isCharging) {
        boss.moveTimer++;
        if (boss.moveTimer > 100) {
          const minX = BOSS_DATA.arenaX + 50;
          const maxX = BOSS_DATA.arenaX + CANVAS_WIDTH - 150;
          boss.targetX = minX + Math.random() * (maxX - minX);
          boss.targetY = 50 + Math.random() * 200;
          boss.moveTimer = 0;
        }
        if (!isNaN(boss.targetX)) {
          boss.x += (boss.targetX - boss.x) * 0.008;
          boss.y += (boss.targetY - boss.y) * 0.008;
        }
      } else {
        // 蓄力时震动
        triggerShake(2, 2);
      }

      boss.facingRight = player.x > boss.x;
      if (checkCollision(player, boss)) handleTakeDamage();

      if (
        boss.fightDuration > 150 &&
        Math.random() < 0.005 &&
        starsRef.current.length < 1
      ) {
        starsRef.current.push({
          x: BOSS_DATA.arenaX + 100 + Math.random() * 600,
          y: 100 + Math.random() * 200,
          w: 20,
          h: 20,
          active: true,
        });
      }
      if (
        boss.fightDuration > 100 &&
        Math.random() < 0.002 &&
        heartsRef.current.length < 3
      ) {
        heartsRef.current.push({
          x: BOSS_DATA.arenaX + 100 + Math.random() * 600,
          y: 150 + Math.random() * 200,
          active: true,
        });
      }

      if (!boss.isCharging) {
        boss.shootTimer++;
        if (boss.shootTimer > 90) {
          const dx = player.x - (boss.x + boss.w / 2);
          const dy = player.y - (boss.y + boss.h / 2);
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > 0) {
            bossBulletsRef.current.push({
              x: boss.x + boss.w / 2,
              y: boss.y + boss.h / 2,
              vx: (dx / dist) * BOSS_BULLET_SPEED,
              vy: (dy / dist) * BOSS_BULLET_SPEED,
              active: true,
              type: "normal",
            });
            AudioEngine.sfxBossShoot();
          }
          boss.shootTimer = 0;
        }
      }

      boss.ultimateTimer++;
      if (boss.ultimateTimer > 400) {
        // 延长周期以适应蓄力
        AudioEngine.sfxUltimate();
        triggerShake(15, 30);
        const bulletCount = 16; // 增加弹幕密度
        for (let i = 0; i < bulletCount; i++) {
          const angle = ((Math.PI * 2) / bulletCount) * i;
          bossBulletsRef.current.push({
            x: boss.x + boss.w / 2,
            y: boss.y + boss.h / 2,
            vx: Math.cos(angle) * (BOSS_BULLET_SPEED * 1.0),
            vy: Math.sin(angle) * (BOSS_BULLET_SPEED * 1.0),
            active: true,
            type: "ultimate",
          });
        }
        boss.ultimateTimer = 0;
      }

      bulletsRef.current.forEach((b) => {
        if (
          b.active &&
          checkCollision({ x: b.x, y: b.y, w: 12, h: 12 }, boss)
        ) {
          boss.health--;
          b.active = false;
          boss.hitTimer = 5;
          createParticles(b.x, b.y, "#ffa500", 3);
          if (boss.health <= 0) {
            boss.active = false;
            createParticles(boss.x + 50, boss.y + 50, "#ff0000", 50);
            triggerShake(30, 60);
            AudioEngine.stopBGM();
          }
        }
      });
    }

    starsRef.current.forEach((s) => {
      if (!s.active) return;
      s.y += Math.sin(Date.now() / 200) * 0.5;
      if (checkCollision(player, s)) {
        s.active = false;
        triggerUltimate();
      }
    });

    heartsRef.current.forEach((h) => {
      if (!h.active) return;
      if (gameState === "boss_fight") h.y += Math.sin(Date.now() / 200) * 0.5;
      if (checkCollision(player, { x: h.x, y: h.y, w: 20, h: 20 })) {
        h.active = false;
        healPlayer();
      }
    });

    bossBulletsRef.current.forEach((b) => {
      b.x += b.vx;
      b.y += b.vy;
      if (
        b.x < cameraRef.current.x - 100 ||
        b.x > cameraRef.current.x + CANVAS_WIDTH + 100 ||
        b.y < -100 ||
        b.y > CANVAS_HEIGHT + 100
      )
        b.active = false;

      // 【核心机制】蹲伏躲避判定：如果蹲下，只检测下半身
      let playerHitbox = player;
      if (player.crouching) {
        playerHitbox = {
          x: player.x,
          y: player.y + player.h / 2,
          w: player.w,
          h: player.h / 2,
        };
      }

      if (
        b.active &&
        checkCollision({ x: b.x - 8, y: b.y - 8, w: 16, h: 16 }, playerHitbox)
      ) {
        handleTakeDamage();
        b.active = false;
      }
    });

    particlesRef.current.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.05;
    });
    particlesRef.current = particlesRef.current.filter((p) => p.life > 0);

    if (ultimateRef.current.active) {
      ultimateRef.current.timer--;
      if (ultimateRef.current.timer <= 0) ultimateRef.current.active = false;
    }

    if (!boss.active && checkCollision(player, GOAL)) {
      setGameState("won");
      return;
    }

    if (gameState === "boss_fight")
      cameraRef.current.x += (BOSS_DATA.arenaX - cameraRef.current.x) * 0.1;
    else {
      let target = player.x - CANVAS_WIDTH * 0.3;
      target = Math.max(0, Math.min(target, 4000 - CANVAS_WIDTH));
      cameraRef.current.x += (target - cameraRef.current.x) * 0.1;
    }

    bulletsRef.current = bulletsRef.current.filter((b) => b.active);
    bossBulletsRef.current = bossBulletsRef.current.filter((b) => b.active);
    starsRef.current = starsRef.current.filter((s) => s.active);

    draw();
    requestRef.current = requestAnimationFrame(update);
  }, [gameState, startGame, spritesLoaded]);

  // ==========================================
  // 核心：像素绘图函数
  // ==========================================
  const drawSprite = (
    ctx,
    imgKey,
    x,
    y,
    w,
    h,
    facingRight,
    frameX = 0,
    frameY = 0,
    isHit = false,
    isCharging = false
  ) => {
    const img = spritesRef.current[imgKey];
    if (!img) return;
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    if (!facingRight) ctx.scale(-1, 1);

    if (isHit) {
      ctx.globalCompositeOperation = "luminosity";
      ctx.filter = "brightness(200%)";
    } else if (isCharging) {
      // 【新增】蓄力变色效果 (紫色)
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = "rgba(147, 112, 219, 0.5)";
      ctx.fillRect(-w / 2, -h / 2, w, h);
    }

    // 绘制时，如果源图尺寸不同，需要调整 source width/height
    const srcW =
      img.width /
      (imgKey === "playerSheet"
        ? 8
        : imgKey.includes("walker") || imgKey.includes("bat")
        ? 2
        : 1);
    const srcH = img.height;

    ctx.drawImage(
      img,
      frameX * srcW,
      frameY * srcH,
      srcW,
      srcH,
      -w / 2,
      -h / 2,
      w,
      h
    );
    ctx.restore();
  };

  // ==========================================
  // Draw Loop
  // ==========================================
  const draw = () => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const cam = cameraRef.current;
    const cx = cam.x;
    const player = playerRef.current;
    const boss = bossRef.current;
    const shake = shakeRef.current;

    let bgColor = "#0f172a";
    if (
      gameState === "boss_fight" ||
      (boss.active && cx > BOSS_DATA.triggerX - 400)
    )
      bgColor = "#2a0f0f";
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const sx = shake.timer > 0 ? (Math.random() - 0.5) * shake.intensity : 0;
    const sy = shake.timer > 0 ? (Math.random() - 0.5) * shake.intensity : 0;

    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 100; i++) {
      const px = ((i * 113 + cx * 0.5) % 4200) - cx * 0.2;
      const py = (i * 97) % (CANVAS_HEIGHT - 100);
      const screenX =
        px > 0 ? px % CANVAS_WIDTH : (px % CANVAS_WIDTH) + CANVAS_WIDTH;
      ctx.globalAlpha = 0.5;
      ctx.fillRect(screenX, py, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
      ctx.globalAlpha = 1.0;
    }

    ctx.save();
    ctx.translate(-cx + sx, sy);

    PLATFORMS.forEach((p) => {
      ctx.fillStyle =
        p.type === "cloud"
          ? "#aaccff"
          : p.type === "ground"
          ? "#334455"
          : "#664433";
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = "#00000033";
      ctx.fillRect(p.x, p.y + p.h - 4, p.w, 4);
    });

    ctx.fillStyle = "#0000CD";
    HAZARDS.forEach((h) => {
      ctx.fillRect(h.x, h.y, h.w, h.h);
      ctx.fillStyle = "#4169E1";
      ctx.fillRect(h.x, h.y, h.w, 5);
      ctx.fillStyle = "#0000CD";
    });
    if (!boss.active) {
      ctx.font = '40px "Courier New"';
      ctx.shadowBlur = 20;
      ctx.shadowColor = "yellow";
      ctx.fillText("🎁", GOAL.x, GOAL.y + 35);
      ctx.shadowBlur = 0;
    } else {
      ctx.globalAlpha = 0.5;
      ctx.font = '40px "Courier New"';
      ctx.fillText("🔒", GOAL.x, GOAL.y + 35);
      ctx.globalAlpha = 1.0;
    }

    enemiesRef.current.forEach((e) => {
      if (!e.active) return;
      if (e.type === "walker") {
        drawSprite(
          ctx,
          "walkerSheet",
          e.x,
          e.y,
          e.w,
          e.h,
          e.dir > 0,
          e.frameIndex,
          0
        );
      } else if (e.type === "bat") {
        drawSprite(ctx, "batSheet", e.x, e.y, e.w, e.h, true, e.frameIndex, 0);
      } else {
        ctx.font = '24px "Courier New"';
        ctx.fillText("⛄", e.x, e.y + 24);
      }
    });

    if (boss.active) {
      // 【修改】绘制 Boss 时传入蓄力状态
      drawSprite(
        ctx,
        "bossSheet",
        boss.x,
        boss.y,
        boss.w,
        boss.h,
        boss.facingRight,
        0,
        0,
        boss.hitTimer > 0,
        boss.isCharging
      );
      const barW = 100;
      ctx.fillStyle = "#333";
      ctx.fillRect(boss.x, boss.y - 25, barW, 12);
      ctx.fillStyle = "red";
      ctx.fillRect(
        boss.x,
        boss.y - 25,
        (boss.health / BOSS_DATA.maxHealth) * barW,
        12
      );
    }

    starsRef.current.forEach((s) => {
      if (!s.active) return;
      drawSprite(ctx, "starSheet", s.x, s.y, 20, 20, true, 0, 0);
    });
    heartsRef.current.forEach((h) => {
      if (!h.active) return;
      drawSprite(ctx, "heartSheet", h.x, h.y, 20, 20, true, 0, 0);
    });

    bulletsRef.current.forEach((b) => {
      drawSprite(ctx, "bullet", b.x, b.y, 12, 12, true);
    });
    bossBulletsRef.current.forEach((b) => {
      if (b.type === "ultimate") {
        ctx.fillStyle = "#FF00FF";
        ctx.fillRect(b.x - 6, b.y - 6, 12, 12);
      } else {
        ctx.fillStyle = "#FF4500";
        ctx.fillRect(b.x - 5, b.y - 5, 10, 10);
        ctx.fillStyle = "#FFFF00";
        ctx.fillRect(b.x - 2, b.y - 2, 4, 4);
      }
    });

    particlesRef.current.forEach((p) => {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.life;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    });
    ctx.globalAlpha = 1;

    // --- 绘制玩家 (含蹲伏动画) ---
    if (player.crouching) {
      player.animState = "crouch";
    } else if (!player.grounded) {
      player.animState = "jump";
    } else if (Math.abs(player.vx) > 0.1) {
      player.animState = "run";
    } else {
      player.animState = "idle";
    }

    player.animTimer++;
    let frameX = 0;
    if (player.animState === "idle") {
      if (player.animTimer > 15) {
        player.frameIndex = (player.frameIndex + 1) % 2;
        player.animTimer = 0;
      }
      frameX = player.frameIndex;
    } else if (player.animState === "run") {
      if (player.animTimer > 6) {
        player.frameIndex = (player.frameIndex + 1) % 4;
        player.animTimer = 0;
      }
      frameX = 2 + player.frameIndex;
    } else if (player.animState === "jump") {
      frameX = 6;
    } else if (player.animState === "crouch") {
      frameX = 7; // 蹲伏帧
    }

    if (player.invincibleTimer % 10 < 5) {
      drawSprite(
        ctx,
        "playerSheet",
        player.x,
        player.y,
        player.w,
        player.h,
        player.facingRight,
        frameX,
        0
      );
    }

    if (ultimateRef.current.active) {
      const type = ultimateRef.current.type;
      if (type === "laser") {
        ctx.fillStyle = `rgba(255, 215, 0, ${Math.random() * 0.8})`;
        ctx.fillRect(cx, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      } else if (type === "gift_storm") {
        ctx.font = '40px "Courier New"';
        for (let i = 0; i < 20; i++)
          ctx.fillText("🎁", cx + Math.random() * 800, Math.random() * 400);
      } else if (type === "ice_blast") {
        ctx.fillStyle = `rgba(0, 255, 255, 0.4)`;
        ctx.beginPath();
        ctx.arc(boss.x + 50, boss.y + 50, 200 * Math.random(), 0, 6.28);
        ctx.fill();
      }
    }

    if (gameState === "boss_fight") {
      ctx.fillStyle = "rgba(255, 0, 0, 0.3)";
      ctx.fillRect(BOSS_DATA.arenaX - 5, 0, 10, CANVAS_HEIGHT);
    }

    ctx.restore();

    ctx.fillStyle = "white";
    ctx.font = '24px "Courier New"';
    let hearts = "";
    for (let i = 0; i < playerRef.current.lives; i++) hearts += "❤️";
    ctx.fillText("HP: " + hearts, 20, 40);
    const m = Math.floor(timeRef.current / 60);
    const s = timeRef.current % 60;
    ctx.fillText(
      `TIME: ${m}:${s < 10 ? "0" + s : s}`,
      CANVAS_WIDTH / 2 - 60,
      40
    );
  };

  useEffect(() => {
    if (!spritesLoaded) return;
    if (["playing", "boss_fight"].includes(gameState)) {
      cancelAnimationFrame(requestRef.current);
      requestRef.current = requestAnimationFrame(update);
    }
    return () => cancelAnimationFrame(requestRef.current);
  }, [gameState, update, spritesLoaded]);

  const showDialogue = gameState === "intro" || gameState === "boss_intro";
  const currentDialogue = dialogueList[dialogueIndex];

  if (!spritesLoaded) {
    return (
      <div style={styles.container}>
        <h1 style={{ color: "white" }}>LOADING PIXELS...</h1>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.gameWrapper}>
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          style={styles.canvas}
        />

        {showDialogue && (
          <div style={styles.overlay} onClick={handleNextDialogue}>
            <div style={styles.dialogueBox}>
              <div style={styles.avatarBox}>
                <img
                  src={avatarUrlsRef.current[currentDialogue.avatarKey]}
                  alt="avatar"
                  style={{
                    width: "100%",
                    height: "100%",
                    imageRendering: "pixelated",
                  }}
                />
              </div>
              <div style={styles.textBox}>
                <div style={styles.nameTag}>{currentDialogue.name}</div>
                <div style={styles.text}>{typedText}</div>
                <div style={styles.hint}>点击继续 ▼</div>
              </div>
            </div>
          </div>
        )}

        {gameState === "won" && (
          <div style={styles.overlayCenter}>
            <div style={styles.resultBoxWin}>
              <h1 style={styles.winTitle}>🎄 MISSION COMPLETE! 🎄</h1>
              <p>像素世界安全了！</p>
              <button
                style={styles.btnWin}
                onClick={() => setGameState("intro")}
              >
                再玩一次
              </button>
            </div>
          </div>
        )}

        {(gameState === "gameover" || gameState === "timeout") && (
          <div style={styles.overlayCenter}>
            <div style={styles.resultBoxLose}>
              <h1 style={styles.loseTitle}>GAME OVER</h1>
              <p style={{ fontSize: "40px", margin: "20px 0" }}>☠️</p>
              <button style={styles.btnLose} onClick={startGame}>
                重新挑战
              </button>
            </div>
          </div>
        )}
      </div>
      <div style={styles.instructions}>
        ← → 移动 | Space 跳跃 (可二段跳) | 按住 ↓ 蹲伏 | 按住 F 连射
      </div>
    </div>
  );
};

const styles = {
  container: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "100vh",
    backgroundColor: "#111",
    fontFamily: '"Courier New", Courier, monospace',
    color: "white",
  },
  gameWrapper: {
    position: "relative",
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    border: "4px solid #333",
    boxShadow: "0 0 30px rgba(0,0,0,0.8)",
    imageRendering: "pixelated",
  },
  canvas: {
    backgroundColor: "#0f172a",
    display: "block",
    imageRendering: "pixelated",
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    backgroundColor: "rgba(0,0,0,0.3)",
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "center",
    paddingBottom: "20px",
    zIndex: 20,
    cursor: "pointer",
  },
  overlayCenter: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    backgroundColor: "rgba(0,0,0,0.8)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    animation: "fadeIn 0.5s",
    zIndex: 20,
  },
  dialogueBox: {
    width: "94%",
    height: "140px",
    backgroundColor: "#000080",
    border: "4px double #fff",
    padding: "10px",
    boxSizing: "border-box",
    position: "relative",
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
  },
  avatarBox: {
    width: "100px",
    height: "100px",
    border: "2px solid white",
    marginRight: "15px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#000",
    imageRendering: "pixelated",
  },
  textBox: { flex: 1, position: "relative", height: "100%" },
  nameTag: {
    backgroundColor: "#fff",
    color: "#000080",
    fontWeight: "bold",
    padding: "2px 8px",
    display: "inline-block",
    marginBottom: "8px",
  },
  text: {
    fontSize: "18px",
    lineHeight: "1.4",
    color: "#fff",
    whiteSpace: "pre-wrap",
  },
  hint: {
    position: "absolute",
    bottom: "0px",
    right: "0px",
    fontSize: "12px",
    animation: "blink 1s infinite",
  },
  resultBoxWin: {
    backgroundColor: "#228B22",
    border: "4px solid #d4af37",
    padding: "40px",
    textAlign: "center",
    borderRadius: "0px",
    minWidth: "300px",
  },
  winTitle: {
    color: "#fff",
    textShadow: "2px 2px #000",
    fontSize: "32px",
    margin: "0 0 20px 0",
  },
  btnWin: {
    padding: "10px 20px",
    fontSize: "18px",
    cursor: "pointer",
    backgroundColor: "#d4af37",
    border: "none",
    fontWeight: "bold",
    marginTop: "20px",
    color: "#000",
    fontFamily: '"Courier New"',
  },
  resultBoxLose: {
    backgroundColor: "#8B0000",
    border: "4px solid #888",
    padding: "40px",
    textAlign: "center",
    borderRadius: "0px",
    minWidth: "300px",
  },
  loseTitle: {
    color: "#fff",
    fontSize: "32px",
    margin: "0 0 10px 0",
    letterSpacing: "2px",
  },
  btnLose: {
    padding: "10px 20px",
    fontSize: "18px",
    cursor: "pointer",
    backgroundColor: "#888",
    border: "none",
    fontWeight: "bold",
    marginTop: "20px",
    color: "#fff",
    fontFamily: '"Courier New"',
  },
  instructions: {
    marginTop: "15px",
    color: "#aaa",
    fontSize: "14px",
    textAlign: "center",
  },
};

const styleSheet = document.createElement("style");
styleSheet.type = "text/css";
styleSheet.innerText = `@keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } } @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }`;
document.head.appendChild(styleSheet);

export default ChristmasGame;
