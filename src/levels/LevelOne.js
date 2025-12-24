import React, { useState, useEffect, useRef, useCallback } from "react";
import { AudioEngine } from "../systems/AudioEngine";
import { loadAllAssets } from "../data/Assets";
import IntroAnimation from "../components/IntroAnimation";

// ==========================================
// 1. Level Configuration
// ==========================================
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 400;
const DISPLAY_SCALE = 3;

const PIXEL_SCALE = 2.5;
const PLAYER_SIZE = 16 * PIXEL_SCALE;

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
const TIME_LIMIT = 240; // 地图变大，时间延长

const DISAPPEAR_PLATFORM_LIFETIME = 480;
const DISAPPEAR_PLATFORM_SHAKE_TIME = 90;
const DISAPPEAR_SPAWN_RATE = 180;
const DISAPPEAR_PLATFORM_WIDTH = 70;

const BOSS_CYCLE_SILENCE = 300;
const BOSS_CYCLE_NORMAL = 400;
const BOSS_CYCLE_CHARGE = 120;

// ==========================================
// 2. Level Generator (Optimized Route)
// ==========================================
const generateComplexLevel = () => {
  const platforms = [];
  const enemies = [];
  const hazards = [];

  const addGround = (x, w, y = 350) =>
    platforms.push({ x, y, w, h: 50, type: "ground" });
  const addBlock = (x, y, w) =>
    platforms.push({ x, y, w, h: 20, type: "block" });
  const addCloud = (x, y, w) =>
    platforms.push({ x, y, w, h: 15, type: "cloud" });
  const addWater = (x, w) =>
    hazards.push({ x: x, y: 360, w, h: 40, type: "water" });

  const addEnemy = (type, x, y) => {
    enemies.push({
      type,
      x,
      y,
      w: 40,
      h: 40,
      active: true,
      originalX: x,
      originalY: y,
      dist: type === "walker" ? 120 : 0,
      speed: 0.5 + Math.random() * 0.8,
      dir: 1,
      frameTimer: 0,
      frameIndex: 0,
      offset: Math.random() * Math.PI,
      vy: 0,
      grounded: false,
    });
  };

  let cx = 0;

  // --- [区域 1] 热身区 ---
  addGround(cx, 800);
  addBlock(300, 250, 80);
  addBlock(500, 200, 80);
  addEnemy("walker", 400, 310);
  addEnemy("walker", 600, 310);
  addEnemy("bat", 550, 150);
  cx += 800;

  // --- [区域 2] 上下分层 (视觉引导优化) ---
  // 下层 (平坦但有水坑和重兵)
  addGround(cx, 250);
  addWater(cx + 250, 150);
  addGround(cx + 400, 300);
  addWater(cx + 700, 150);
  addGround(cx + 850, 350);

  addEnemy("walker", cx + 500, 310);
  addEnemy("jumper", cx + 600, 310);
  addEnemy("walker", cx + 900, 310);

  // 上层 (阶梯式，不用盲跳)
  addBlock(cx + 50, 280, 60);
  addCloud(cx + 150, 220, 80);
  addCloud(cx + 300, 180, 80);
  addCloud(cx + 500, 180, 80);
  addCloud(cx + 700, 220, 80);

  addEnemy("bat", cx + 350, 100);
  addEnemy("bat", cx + 600, 100);

  cx += 1200;

  // --- [区域 3] 机械废墟 (更密的跳跃点) ---
  addGround(cx, 1500, 600); // 底部深渊

  addBlock(cx + 50, 300, 100);
  addEnemy("walker", cx + 70, 260);

  addBlock(cx + 200, 250, 80);
  addEnemy("bat", cx + 240, 150);

  addBlock(cx + 350, 300, 80);

  addBlock(cx + 500, 350, 100);
  addEnemy("jumper", cx + 520, 310);

  addBlock(cx + 650, 280, 80);

  // 双层结构
  addBlock(cx + 850, 350, 150);
  addBlock(cx + 880, 200, 80);
  addEnemy("walker", cx + 880, 310);
  addEnemy("walker", cx + 950, 310);
  addEnemy("bat", cx + 900, 100);

  cx += 1100;

  // --- [区域 4] 最终防线 ---
  addGround(cx, 1000);
  addEnemy("walker", cx + 200, 310);
  addEnemy("jumper", cx + 400, 310);
  addEnemy("walker", cx + 600, 310);
  addEnemy("walker", cx + 800, 310);
  addEnemy("bat", cx + 300, 120);
  addEnemy("bat", cx + 700, 120);

  cx += 1000;

  // --- [区域 5] Boss 竞技场 ---
  addGround(cx, 1200);

  const bossData = {
    x: cx + 800,
    y: 100,
    w: 100,
    h: 100,
    maxHealth: 120,
    triggerX: cx + 100,
    arenaX: cx,
  };

  const goal = { x: cx + 1000, y: 300, w: 40, h: 40 };

  return { platforms, hazards, enemies, bossData, goal };
};

const LEVEL_DATA = generateComplexLevel();

// 爱心位置
const STATIC_HEARTS = [
  { x: 500, y: 150, active: true },
  { x: 1500, y: 120, active: true },
  { x: 2350, y: 200, active: true },
  { x: LEVEL_DATA.bossData.arenaX - 200, y: 250, active: true },
];

const BOSS_DIALOGUES = [
  {
    name: "极地机甲核心",
    avatarKey: "avatarBoss",
    text: "机体代号：YETI-PRIME。目标：歼灭。",
  },
  {
    name: "圣诞特工",
    avatarKey: "avatarAgent",
    text: "大铁块，准备好变成废铁了吗？",
  },
];

// ==========================================
// 3. LevelOne 组件
// ==========================================
const LevelOne = ({ onComplete, onExit }) => {
  // 【修改】初始状态改为 animation_playing
  const [gameState, setGameState] = useState("animation_playing");
  const [isPaused, setIsPaused] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [isMuted, setIsMuted] = useState(AudioEngine.isMuted);

  const [dialogueList, setDialogueList] = useState([]);
  const [dialogueIndex, setDialogueIndex] = useState(0);
  const [typedText, setTypedText] = useState("");

  const canvasRef = useRef(null);
  const requestRef = useRef(null);
  const timeRef = useRef(TIME_LIMIT);
  const lastTimeRef = useRef(Date.now());

  const spritesRef = useRef({});
  const avatarUrlsRef = useRef({});
  const [spritesLoaded, setSpritesLoaded] = useState(false);

  const isEndingRef = useRef(false);
  const winTimerRef = useRef(0);
  const checkpointRef = useRef(false);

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
    crouching: false,
  });

  const shakeRef = useRef({ x: 0, y: 0, timer: 0, intensity: 0 });
  const particlesRef = useRef([]);
  const keysRef = useRef({
    left: false,
    right: false,
    up: false,
    down: false,
    shoot: false,
    upPressed: false,
  });

  // 【修改】相机只保留X轴，移除Y轴避免晕眩
  const cameraRef = useRef({ x: 0 });
  const bulletsRef = useRef([]);
  const bossBulletsRef = useRef([]);
  const starsRef = useRef([]);
  const heartsRef = useRef([]);
  const ultimateRef = useRef({ active: false, type: "none", timer: 0 });
  const enemiesRef = useRef([]);

  const bossRef = useRef({
    ...LEVEL_DATA.bossData,
    health: LEVEL_DATA.bossData.maxHealth,
    active: true,
    originalX: LEVEL_DATA.bossData.x,
    shootTimer: 0,
    cycleTimer: 0,
    hasTriggeredIntro: false,
    targetX: LEVEL_DATA.bossData.x,
    targetY: 100,
    moveTimer: 0,
    fightDuration: 0,
    facingRight: false,
    hitTimer: 0,
    isCharging: false,
    state: "alive",
    deathTimer: 0,
  });

  const disappearingPlatformsRef = useRef([]);
  const platformSpawnTimerRef = useRef(0);

  useEffect(() => {
    const { sprites, avatarUrls } = loadAllAssets();
    spritesRef.current = sprites;
    avatarUrlsRef.current = avatarUrls;
    setSpritesLoaded(true);
  }, []);

  const triggerShake = (intensity, duration) => {
    shakeRef.current = { x: 0, y: 0, intensity, timer: duration };
  };
  const createParticles = (x, y, color, count = 5, sizeBase = 4) => {
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 5,
        vy: (Math.random() - 0.5) * 5,
        life: 1,
        color,
        size: Math.random() * sizeBase + 2,
      });
    }
  };

  useEffect(() => {
    if (!spritesLoaded || gameState === "animation_playing" || isPaused) return;
    if (gameState === "playing") AudioEngine.playBGM("normal");
    if (gameState === "boss_intro") AudioEngine.stopBGM();
    if (gameState === "boss_fight") AudioEngine.playBGM("boss");
    if (gameState === "won") AudioEngine.playBGM("victory");
    if (gameState === "gameover" || gameState === "timeout")
      AudioEngine.stopBGM();
    return () => AudioEngine.stopBGM();
  }, [gameState, spritesLoaded, isPaused]);

  // 【新增】动画结束回调
  const handleAnimationComplete = useCallback(() => {
    startGame();
  }, []);

  const startGame = useCallback(() => {
    AudioEngine.init();
    const useCheckpoint = checkpointRef.current;
    setGameState(useCheckpoint ? "boss_fight" : "playing");
    AudioEngine.playBGM(useCheckpoint ? "boss" : "normal");
    setIsPaused(false);
    timeRef.current = TIME_LIMIT;
    lastTimeRef.current = Date.now();

    playerRef.current = {
      x: useCheckpoint ? LEVEL_DATA.bossData.arenaX + 100 : 50,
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
    cameraRef.current = { x: useCheckpoint ? LEVEL_DATA.bossData.arenaX : 0 };
    bulletsRef.current = [];
    bossBulletsRef.current = [];
    starsRef.current = [];
    particlesRef.current = [];
    heartsRef.current = JSON.parse(JSON.stringify(STATIC_HEARTS));
    enemiesRef.current = JSON.parse(JSON.stringify(LEVEL_DATA.enemies));
    bossRef.current = {
      ...LEVEL_DATA.bossData,
      health: LEVEL_DATA.bossData.maxHealth,
      active: true,
      hasTriggeredIntro: useCheckpoint,
      originalX: LEVEL_DATA.bossData.x,
      targetX: LEVEL_DATA.bossData.x,
      targetY: 100,
      moveTimer: 0,
      fightDuration: 0,
      shootTimer: 0,
      cycleTimer: 0,
      facingRight: false,
      hitTimer: 0,
      isCharging: false,
      state: "alive",
      deathTimer: 0,
    };
    isEndingRef.current = false;
    winTimerRef.current = 0;

    disappearingPlatformsRef.current = [];
    platformSpawnTimerRef.current = 0;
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
    ultimateRef.current = { active: true, type: "gift_storm", timer: 60 };
    if (bossRef.current.active && bossRef.current.state === "alive") {
      bossRef.current.health -= 15;
      bossRef.current.hitTimer = 10;
      triggerShake(10, 20);
      createParticles(
        bossRef.current.x + 50,
        bossRef.current.y + 50,
        "#ffff00",
        20,
        6
      );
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

  // 【修改】只处理 Boss 对话
  const handleNextDialogue = () => {
    AudioEngine.init();
    if (gameState !== "boss_intro") return;

    const currentData = dialogueList[dialogueIndex];
    if (!currentData) {
      if (gameState === "boss_intro") {
        setGameState("boss_fight");
        AudioEngine.playBGM("boss");
      }
      return;
    }
    const currentText = currentData.text;
    if (typedText.length < currentText.length) {
      setTypedText(currentText);
    } else {
      if (dialogueIndex < dialogueList.length - 1) {
        setDialogueIndex((prev) => prev + 1);
      } else {
        if (gameState === "boss_intro") {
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

  const togglePause = () => {
    if (gameState === "playing" || gameState === "boss_fight") {
      setIsPaused((prev) => !prev);
      setShowTutorial(false);
    }
  };
  const toggleMute = () => {
    AudioEngine.isMuted = !AudioEngine.isMuted;
    setIsMuted(AudioEngine.isMuted);
    if (AudioEngine.isMuted) AudioEngine.stopBGM();
    else {
      if (gameState === "playing") AudioEngine.playBGM("normal");
      if (gameState === "boss_fight") AudioEngine.playBGM("boss");
    }
  };

  useEffect(() => {
    if (gameState === "boss_intro") {
      const currentData = dialogueList[dialogueIndex];
      if (!currentData) return;
      const text = currentData.text;
      let charIndex = 0;
      setTypedText("");

      const interval = setInterval(() => {
        if (charIndex < text.length) {
          charIndex++;
          setTypedText(text.slice(0, charIndex));
          if (charIndex % 2 === 0) AudioEngine.sfxTyping();
        } else {
          clearInterval(interval);
        }
      }, 30);
      return () => clearInterval(interval);
    }
  }, [gameState, dialogueIndex, dialogueList]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === "Escape") {
        togglePause();
        return;
      }
      if (isPaused) return;
      if (gameState === "boss_intro" && e.code === "Space") {
        handleNextDialogue();
        return;
      }
      const k = keysRef.current;
      if (e.code === "ArrowLeft") k.left = true;
      if (e.code === "ArrowRight") k.right = true;
      if (e.code === "ArrowUp" || e.code === "Space") {
        if (!k.upPressed) playerRef.current.jumpBuffer = JUMP_BUFFER;
        k.up = true;
        k.upPressed = true;
      }
      if (e.code === "ArrowDown") k.down = true;
      if (e.key === "f") k.shoot = true;
    };
    const handleKeyUp = (e) => {
      const k = keysRef.current;
      if (e.code === "ArrowLeft") k.left = false;
      if (e.code === "ArrowRight") k.right = false;
      if (e.code === "ArrowUp" || e.code === "Space") {
        k.up = false;
        k.upPressed = false;
        if (playerRef.current.vy < 0) playerRef.current.vy *= JUMP_CUTOFF;
      }
      if (e.code === "ArrowDown") k.down = false;
      if (e.key === "f") k.shoot = false;
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [gameState, typedText, isPaused]);

  const checkCollision = (r1, r2) =>
    r1.x < r2.x + r2.w &&
    r1.x + r1.w > r2.x &&
    r1.y < r2.y + r2.h &&
    r1.y + r1.h > r2.y;

  // --- 精美背景 (无垂直视差，防止晕眩) ---
  const drawBackground = (ctx, camX) => {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    skyGrad.addColorStop(0, "#0B173B");
    skyGrad.addColorStop(1, "#2E4A7D");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // 远山
    ctx.fillStyle = "#1C2F5B";
    ctx.beginPath();
    ctx.moveTo(0, CANVAS_HEIGHT);
    for (let i = 0; i <= CANVAS_WIDTH; i += 50) {
      const h = Math.sin((i + camX * 0.2) * 0.01) * 80 + 150;
      ctx.lineTo(i, CANVAS_HEIGHT - h);
    }
    ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fill();

    // 近冰川
    ctx.fillStyle = "#4A6FA5";
    ctx.beginPath();
    ctx.moveTo(0, CANVAS_HEIGHT);
    for (let i = 0; i <= CANVAS_WIDTH; i += 30) {
      const h = Math.sin((i + camX * 0.5) * 0.02) * 60 + 80;
      ctx.lineTo(i, CANVAS_HEIGHT - h);
    }
    ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fill();

    const mistGrad = ctx.createLinearGradient(
      0,
      CANVAS_HEIGHT - 100,
      0,
      CANVAS_HEIGHT
    );
    mistGrad.addColorStop(0, "rgba(200, 230, 255, 0)");
    mistGrad.addColorStop(1, "rgba(200, 230, 255, 0.3)");
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, CANVAS_HEIGHT - 150, CANVAS_WIDTH, 150);
  };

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
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    if (!facingRight) ctx.scale(-1, 1);

    if (isHit) {
      ctx.filter = "brightness(250%) saturate(150%)";
    }

    if (imgKey === "walkerSheet") {
      const legOffset = Math.sin(Date.now() / 100) * 5;
      ctx.fillStyle = "#2F4F4F";
      ctx.fillRect(-10 + legOffset, 10, 8, 12);
      ctx.fillRect(2 - legOffset, 10, 8, 12);
      ctx.fillStyle = "#228B22";
      ctx.beginPath();
      ctx.roundRect(-16, -18, 32, 28, 6);
      ctx.fill();
      ctx.fillStyle = "#32CD32";
      ctx.fillRect(-12, -14, 10, 6);
      ctx.fillRect(4, -4, 8, 12);
      ctx.fillStyle = "#111";
      ctx.fillRect(0, -10, 14, 8);
      ctx.fillStyle = `rgba(255, 0, 0, ${
        Math.abs(Math.sin(Date.now() / 200)) + 0.6
      })`;
      ctx.fillRect(6, -8, 5, 3);
      ctx.fillStyle = "#444";
      ctx.fillRect(-8, 4, 24, 7);
      ctx.fillStyle = "#111";
      ctx.fillRect(16, 5, 4, 5);
    } else if (imgKey === "batSheet") {
      const hoverY = Math.sin(Date.now() / 150) * 3;
      ctx.translate(0, hoverY);
      ctx.fillStyle = "#555";
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#777";
      ctx.beginPath();
      ctx.ellipse(0, -2, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f00";
      const eyeX = Math.sin(Date.now() / 300) * 8;
      ctx.fillRect(eyeX - 3, -3, 6, 4);
      ctx.fillStyle = "rgba(100, 200, 255, 0.4)";
      const rotorAngle = (Date.now() / 50) % (Math.PI * 2);
      ctx.save();
      ctx.translate(-18, 0);
      ctx.rotate(rotorAngle);
      ctx.fillRect(-12, -2, 24, 4);
      ctx.restore();
      ctx.save();
      ctx.translate(18, 0);
      ctx.rotate(-rotorAngle);
      ctx.fillRect(-12, -2, 24, 4);
      ctx.restore();
    } else if (imgKey === "jumperSheet") {
      const breath = Math.abs(Math.sin(Date.now() / 400)) * 4;
      ctx.fillStyle = "#DAA520";
      ctx.fillRect(-15, -10 + breath, 30, 20 - breath);
      ctx.strokeStyle = "#8B4513";
      ctx.lineWidth = 2;
      ctx.strokeRect(-15, -10 + breath, 30, 20 - breath);
      ctx.fillStyle = "#888";
      ctx.fillRect(-22, 5, 8, 15 - breath);
      ctx.fillRect(-24, 18 - breath, 12, 4);
      ctx.fillRect(14, 5, 8, 15 - breath);
      ctx.fillRect(12, 18 - breath, 12, 4);
      ctx.fillStyle = Math.floor(Date.now() / 200) % 2 === 0 ? "#ff0" : "#f00";
      ctx.fillRect(-5, -14 + breath, 10, 4);
    } else if (imgKey === "bossSheet") {
      const jitter = isCharging ? (Math.random() - 0.5) * 4 : 0;
      const coreColor = isCharging ? "#ff0000" : "#00ffff";
      const armorColor = isCharging ? "#ddd" : "#fff";

      ctx.translate(jitter, jitter);

      ctx.fillStyle = "#333";
      ctx.fillRect(-w / 2 + 10, h / 2 - 15, w - 20, 15);

      ctx.fillStyle = "#555";
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(-30 + i * 20, h / 2 - 8, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = "#222";
      ctx.fillRect(-w / 2 + 20, -h / 2 + 30, w - 40, h - 60);
      ctx.shadowBlur = isCharging ? 30 : 15;
      ctx.shadowColor = coreColor;
      ctx.fillStyle = coreColor;
      const corePulse = isCharging ? Math.sin(Date.now() / 50) * 5 : 0;
      ctx.beginPath();
      ctx.arc(0, 0, 15 + corePulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = armorColor;
      const openAmount = isCharging ? 15 : 0;
      ctx.fillRect(-w / 2 + 5 - openAmount, -h / 2 + 25, 35, h - 50);
      ctx.fillRect(0 + openAmount, -h / 2 + 25, 35, h - 50);
      ctx.fillRect(-25, -h / 2 + 5 - openAmount / 2, 50, 30);

      ctx.fillStyle = armorColor;
      ctx.save();
      ctx.translate(-w / 2, 0);
      ctx.rotate(Math.sin(Date.now() / 500) * 0.1);
      ctx.fillRect(-20, -10, 30, 60);
      ctx.fillStyle = "#888";
      ctx.beginPath();
      ctx.moveTo(-10, 50);
      ctx.lineTo(-25, 70);
      ctx.lineTo(0, 70);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(w / 2, 0);
      ctx.rotate(-Math.sin(Date.now() / 500) * 0.1);
      ctx.fillRect(-10, -10, 30, 50);
      ctx.fillStyle = "#00ffff";
      ctx.fillRect(-5, 40, 20, 10);
      ctx.restore();

      if (isCharging) {
        ctx.shadowBlur = 20;
        ctx.shadowColor = "#f00";
        ctx.fillStyle = "#f00";
        const eyeJitterX = (Math.random() - 0.5) * 3;
        const eyeJitterY = (Math.random() - 0.5) * 3;
        ctx.beginPath();
        ctx.moveTo(-10 + eyeJitterX, -15 + eyeJitterY);
        ctx.lineTo(-30 + eyeJitterX, -30 + eyeJitterY);
        ctx.lineTo(-10 + eyeJitterX, -25 + eyeJitterY);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(10 + eyeJitterX, -15 + eyeJitterY);
        ctx.lineTo(30 + eyeJitterX, -30 + eyeJitterY);
        ctx.lineTo(10 + eyeJitterX, -25 + eyeJitterY);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else {
        ctx.fillStyle = "#00ffff";
        ctx.fillRect(-20, -15, 12, 6);
        ctx.fillRect(8, -15, 12, 6);
      }
    } else {
      const img = spritesRef.current[imgKey];
      if (img) {
        const srcW = img.width / (imgKey === "playerSheet" ? 8 : 1);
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
      }
    }

    ctx.restore();
  };

  const draw = () => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const cam = cameraRef.current;
    const cx = cam.x;
    const player = playerRef.current;
    const boss = bossRef.current;
    const shake = shakeRef.current;

    ctx.save();
    if (gameState === "boss_fight") {
      ctx.filter = "sepia(0.2) hue-rotate(-10deg)";
    }
    drawBackground(ctx, cx);
    ctx.restore();

    const sx = shake.timer > 0 ? (Math.random() - 0.5) * shake.intensity : 0;
    const sy = shake.timer > 0 ? (Math.random() - 0.5) * shake.intensity : 0;

    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 100; i++) {
      const px = ((i * 113 + cx * 0.5) % 4200) - cx * 0.2;
      const py = (i * 97) % CANVAS_HEIGHT;
      const screenX =
        px > 0 ? px % CANVAS_WIDTH : (px % CANVAS_WIDTH) + CANVAS_WIDTH;
      ctx.globalAlpha = 0.5;
      ctx.fillRect(screenX, py, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
      ctx.globalAlpha = 1.0;
    }

    ctx.save();
    // 【修改】只应用 Y 轴震动，不进行垂直跟随
    ctx.translate(-cx + sx, sy);

    LEVEL_DATA.platforms.forEach((p) => {
      ctx.fillStyle =
        p.type === "cloud"
          ? "#aaccff"
          : p.type === "ground"
          ? "#4a5d70"
          : "#708090";
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.fillRect(p.x, p.y, p.w, 4);
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.fillRect(p.x, p.y + p.h - 4, p.w, 4);

      if (p.type === "block") {
        ctx.fillStyle = "#333";
        ctx.fillRect(p.x + 5, p.y + 5, 4, 4);
        ctx.fillRect(p.x + p.w - 9, p.y + 5, 4, 4);
        ctx.fillRect(p.x + 5, p.y + p.h - 9, 4, 4);
        ctx.fillRect(p.x + p.w - 9, p.y + p.h - 9, 4, 4);
      }
    });

    disappearingPlatformsRef.current.forEach((p) => {
      let drawX = p.x;
      let drawY = p.y;
      let color = "#00FFFF";

      if (p.timer < DISAPPEAR_PLATFORM_SHAKE_TIME) {
        drawX += (Math.random() - 0.5) * 6;
        drawY += (Math.random() - 0.5) * 6;
        if (Math.floor(Date.now() / 50) % 2 === 0) {
          color = "#FF0000";
        }
      } else if (p.timer < DISAPPEAR_PLATFORM_LIFETIME * 0.5) {
        color = "#88AAFF";
      }

      ctx.fillStyle = color;
      ctx.fillRect(drawX, drawY, p.w, p.h);
      ctx.strokeStyle = "white";
      ctx.lineWidth = 2;
      ctx.strokeRect(drawX, drawY, p.w, p.h);
      ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
      ctx.fillRect(drawX, drawY + p.h, (p.timer / p.maxTimer) * p.w, 4);
    });

    ctx.fillStyle = "#0000CD";
    LEVEL_DATA.hazards.forEach((h) => {
      ctx.fillRect(h.x, h.y, h.w, h.h);
      ctx.fillStyle = "#4169E1";
      ctx.fillRect(h.x, h.y, h.w, 5);
      ctx.fillStyle = "#0000CD";
    });

    if (!boss.active && boss.state !== "dying") {
      ctx.font = '40px "Courier New"';
      ctx.shadowBlur = 20;
      ctx.shadowColor = "yellow";
      ctx.fillText("🎁", LEVEL_DATA.goal.x, LEVEL_DATA.goal.y + 35);
      ctx.shadowBlur = 0;
    } else {
      ctx.globalAlpha = 0.5;
      ctx.font = '40px "Courier New"';
      ctx.fillText("🔒", LEVEL_DATA.goal.x, LEVEL_DATA.goal.y + 35);
      ctx.globalAlpha = 1.0;
    }

    enemiesRef.current.forEach((e) => {
      if (!e.active) return;
      let imgKey = "";
      if (e.type === "walker") imgKey = "walkerSheet";
      else if (e.type === "bat") imgKey = "batSheet";
      else if (e.type === "jumper") imgKey = "jumperSheet";

      drawSprite(ctx, imgKey, e.x, e.y, e.w, e.h, e.dir > 0, e.frameIndex, 0);
    });

    if (boss.active) {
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
      if (boss.state !== "dying") {
        const barW = 100;
        ctx.fillStyle = "#333";
        ctx.fillRect(boss.x, boss.y - 35, barW, 12);
        ctx.fillStyle = "red";
        ctx.fillRect(
          boss.x,
          boss.y - 35,
          (boss.health / LEVEL_DATA.bossData.maxHealth) * barW,
          12
        );
        ctx.fillStyle = "white";
        ctx.font = "12px Arial";
        ctx.fillText("YETI-PRIME", boss.x + 15, boss.y - 40);
      }
    }

    starsRef.current.forEach((s) => {
      if (!s.active) return;
      drawSprite(ctx, "starSheet", s.x, s.y, 20, 20, true, 0, 0);
    });

    // 【新增】爱心绘制
    heartsRef.current.forEach((h) => {
      if (!h.active) return;
      if (gameState === "boss_fight") h.y += Math.sin(Date.now() / 200) * 0.5;

      const beat = Math.sin(Date.now() / 200) * 2;
      ctx.save();
      ctx.translate(h.x + 10, h.y + 10);
      ctx.fillStyle = "#FF1493";
      ctx.shadowColor = "#FF69B4";
      ctx.shadowBlur = 10;

      const size = 8 + beat * 0.5;
      ctx.beginPath();
      ctx.moveTo(0, size / 2);
      ctx.bezierCurveTo(0, -size / 2, -size, -size / 2, -size, 0);
      ctx.bezierCurveTo(-size, size, 0, size * 1.5, 0, size * 2);
      ctx.bezierCurveTo(0, size * 1.5, size, size, size, 0);
      ctx.bezierCurveTo(size, -size / 2, 0, -size / 2, 0, size / 2);
      ctx.fill();

      ctx.restore();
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
      frameX = 7;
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
      ctx.fillRect(LEVEL_DATA.bossData.arenaX - 5, 0, 10, CANVAS_HEIGHT);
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

  const update = useCallback(() => {
    if (
      !spritesLoaded ||
      (gameState !== "playing" &&
        gameState !== "boss_fight" &&
        gameState !== "won")
    ) {
      draw();
      requestRef.current = requestAnimationFrame(update);
      return;
    }

    if (isPaused) {
      draw();
      requestRef.current = requestAnimationFrame(update);
      return;
    }

    if (gameState === "won") {
      winTimerRef.current++;
      if (winTimerRef.current > 240) {
        if (isEndingRef.current) return;
        isEndingRef.current = true;
        if (onComplete) onComplete();
        return;
      }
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
      const minX = LEVEL_DATA.bossData.arenaX;
      const maxX = LEVEL_DATA.bossData.arenaX + CANVAS_WIDTH - player.w;
      if (player.x < minX) player.x = minX;
      if (player.x > maxX) player.x = maxX;
    }

    if (player.invincibleTimer > 0) player.invincibleTimer--;

    player.crouching = player.grounded && keys.down;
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

    const allPlatforms = [
      ...LEVEL_DATA.platforms,
      ...disappearingPlatformsRef.current,
    ];

    allPlatforms.forEach((plat) => {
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
          plat.type !== "magic_platform" &&
          player.vy < 0 &&
          player.y - player.vy >= plat.y + plat.h - 10
        ) {
          player.y = plat.y + plat.h;
          player.vy = 0;
        }
      }
    });

    if (player.y > 600) {
      handleTakeDamage();
      if (player.lives > 0) {
        player.x = cameraRef.current.x + 100;
        player.y = 100;
        player.vx = 0;
        player.vy = 0;
      }
    }

    // 检测爱心拾取
    heartsRef.current.forEach((h) => {
      if (!h.active) return;
      if (checkCollision(player, { x: h.x, y: h.y, w: 20, h: 20 })) {
        h.active = false;
        healPlayer();
      }
    });

    LEVEL_DATA.hazards.forEach((h) => {
      if (checkCollision(player, h)) handleTakeDamage();
    });

    if (player.shootTimer > 0) player.shootTimer--;
    if (keys.shoot && player.shootTimer <= 0) {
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
          createParticles(e.x + e.w / 2, e.y + e.h / 2, "#555", 8, 3);
          AudioEngine.sfxExplosion();
        }
      });
    });

    if (boss.active && boss.hasTriggeredIntro) {
      if (boss.state === "alive") {
        boss.fightDuration++;

        platformSpawnTimerRef.current++;
        if (platformSpawnTimerRef.current > DISAPPEAR_SPAWN_RATE) {
          platformSpawnTimerRef.current = 0;
          const minX = LEVEL_DATA.bossData.arenaX + 50;
          const maxX = LEVEL_DATA.bossData.arenaX + CANVAS_WIDTH - 150;
          const minY = 120;
          const maxY = 280;

          disappearingPlatformsRef.current.push({
            x: minX + Math.random() * (maxX - minX),
            y: minY + Math.random() * (maxY - minY),
            w: DISAPPEAR_PLATFORM_WIDTH,
            h: 15,
            timer: DISAPPEAR_PLATFORM_LIFETIME,
            maxTimer: DISAPPEAR_PLATFORM_LIFETIME,
            type: "magic_platform",
          });
        }

        if (boss.hitTimer > 0) boss.hitTimer--;
        if (boss.health <= 0) {
          boss.state = "dying";
          boss.deathTimer = 0;
          AudioEngine.stopBGM();
        }

        boss.cycleTimer++;
        const cycleTotal =
          BOSS_CYCLE_SILENCE + BOSS_CYCLE_NORMAL + BOSS_CYCLE_CHARGE;

        if (boss.cycleTimer < BOSS_CYCLE_SILENCE) {
          boss.isCharging = false;
        } else if (boss.cycleTimer < BOSS_CYCLE_SILENCE + BOSS_CYCLE_NORMAL) {
          boss.isCharging = false;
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
        } else if (boss.cycleTimer < cycleTotal) {
          boss.isCharging = true;
          triggerShake(2, 2);
        } else {
          AudioEngine.sfxUltimate();
          triggerShake(15, 30);
          const bulletCount = 16;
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
          boss.cycleTimer = 0;
        }

        if (!boss.isCharging) {
          boss.moveTimer++;
          if (boss.moveTimer > 100) {
            const minX = LEVEL_DATA.bossData.arenaX + 50;
            const maxX = LEVEL_DATA.bossData.arenaX + CANVAS_WIDTH - 150;
            boss.targetX = minX + Math.random() * (maxX - minX);
            boss.targetY = 50 + Math.random() * 200;
            boss.moveTimer = 0;
          }
          if (!isNaN(boss.targetX)) {
            boss.x += (boss.targetX - boss.x) * 0.008;
            boss.y += (boss.targetY - boss.y) * 0.008;
          }
        }

        boss.facingRight = player.x > boss.x;
        if (checkCollision(player, boss)) handleTakeDamage();

        if (
          boss.fightDuration > 150 &&
          Math.random() < 0.005 &&
          starsRef.current.length < 1
        ) {
          const starX = LEVEL_DATA.bossData.arenaX + 100 + Math.random() * 600;
          const starY = 100 + Math.random() * 200;
          starsRef.current.push({
            x: starX,
            y: starY,
            w: 20,
            h: 20,
            active: true,
          });
          createParticles(starX, starY, "#FFD700", 10);
        }
        if (
          boss.fightDuration > 100 &&
          Math.random() < 0.002 &&
          heartsRef.current.length < 3
        ) {
          const heartX = LEVEL_DATA.bossData.arenaX + 100 + Math.random() * 600;
          const heartY = 150 + Math.random() * 200;
          heartsRef.current.push({ x: heartX, y: heartY, active: true });
          createParticles(heartX, heartY, "#FF69B4", 10);
        }

        bulletsRef.current.forEach((b) => {
          if (
            b.active &&
            checkCollision({ x: b.x, y: b.y, w: 12, h: 12 }, boss)
          ) {
            boss.health--;
            b.active = false;
            boss.hitTimer = 5;
            createParticles(b.x, b.y, "#ff4400", 5, 6);
          }
        });
      } else if (boss.state === "dying") {
        boss.deathTimer++;
        if (boss.deathTimer % 4 === 0) {
          AudioEngine.sfxExplosion();
          triggerShake(20, 5);
          createParticles(
            boss.x + Math.random() * boss.w,
            boss.y + Math.random() * boss.h,
            Math.random() > 0.5 ? "#FFF" : "#FF4500",
            5,
            8
          );
        }
        if (boss.deathTimer > 150) {
          boss.state = "dead";
          boss.active = false;
          AudioEngine.playBGM("victory");
          setGameState("won");
        }
      }
    }

    starsRef.current.forEach((s) => {
      if (!s.active) return;
      s.y += Math.sin(Date.now() / 200) * 0.5;
      if (checkCollision(player, s)) {
        s.active = false;
        triggerUltimate();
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
      p.life -= 0.04;
    });
    particlesRef.current = particlesRef.current.filter((p) => p.life > 0);
    if (ultimateRef.current.active) {
      ultimateRef.current.timer--;
      if (ultimateRef.current.timer <= 0) ultimateRef.current.active = false;
    }

    disappearingPlatformsRef.current.forEach((p) => {
      p.timer--;
    });
    disappearingPlatformsRef.current = disappearingPlatformsRef.current.filter(
      (p) => p.timer > 0
    );

    if (gameState === "boss_fight")
      cameraRef.current.x +=
        (LEVEL_DATA.bossData.arenaX - cameraRef.current.x) * 0.1;
    else {
      let target = player.x - CANVAS_WIDTH * 0.3;
      target = Math.max(0, Math.min(target, LEVEL_DATA.bossData.arenaX));
      cameraRef.current.x += (target - cameraRef.current.x) * 0.1;
    }

    bulletsRef.current = bulletsRef.current.filter((b) => b.active);
    bossBulletsRef.current = bossBulletsRef.current.filter((b) => b.active);
    starsRef.current = starsRef.current.filter((s) => s.active);

    draw();
    requestRef.current = requestAnimationFrame(update);
  }, [gameState, startGame, spritesLoaded, onComplete, isPaused]);

  useEffect(() => {
    if (!spritesLoaded) return;
    if (["playing", "boss_fight", "won"].includes(gameState) || isPaused) {
      cancelAnimationFrame(requestRef.current);
      requestRef.current = requestAnimationFrame(update);
    }
    return () => cancelAnimationFrame(requestRef.current);
  }, [gameState, update, spritesLoaded, isPaused]);

  const showDialogue = gameState === "intro" || gameState === "boss_intro";
  const currentDialogue = dialogueList[dialogueIndex] || {
    name: "...",
    text: "Loading...",
    avatarKey: "avatarAgent",
  };

  if (!spritesLoaded) {
    return (
      <div style={styles.container}>
        <h1 style={{ color: "white" }}>LOADING...</h1>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.gameWrapper}>
        {/* 条件渲染：动画或游戏画布 */}
        {gameState === "animation_playing" ? (
          <IntroAnimation onComplete={handleAnimationComplete} />
        ) : (
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            style={styles.canvas}
          />
        )}

        {showDialogue && (
          <div style={styles.overlay} onClick={handleNextDialogue}>
            <div style={styles.dialogueBox}>
              <div style={styles.avatarBox}>
                {avatarUrlsRef.current[currentDialogue.avatarKey] && (
                  <img
                    src={avatarUrlsRef.current[currentDialogue.avatarKey]}
                    alt="avatar"
                    style={{
                      width: "100%",
                      height: "100%",
                      imageRendering: "pixelated",
                    }}
                  />
                )}
              </div>
              <div style={styles.textBox}>
                <div style={styles.nameTag}>{currentDialogue.name}</div>
                <div style={styles.text}>{typedText}</div>
                <div style={styles.hint}>点击继续 ▼</div>
              </div>
            </div>
          </div>
        )}
        {isPaused && (
          <div style={styles.overlayCenter}>
            <div style={styles.pauseMenu}>
              <h1 style={styles.pauseTitle}>PAUSED</h1>
              {!showTutorial ? (
                <>
                  <button style={styles.btnPause} onClick={togglePause}>
                    RESUME
                  </button>
                  <button style={styles.btnPause} onClick={toggleMute}>
                    SOUND: {isMuted ? "OFF" : "ON"}
                  </button>
                  <button
                    style={styles.btnPause}
                    onClick={() => setShowTutorial(true)}
                  >
                    TUTORIAL
                  </button>
                  <button style={styles.btnPause} onClick={onExit}>
                    QUIT
                  </button>
                </>
              ) : (
                <div style={styles.tutorialBox}>
                  <h3 style={{ marginBottom: "10px" }}>HOW TO PLAY</h3>
                  <p>← → : MOVE</p>
                  <p>SPACE : JUMP</p>
                  <p>↓ : CROUCH</p>
                  <p>F : SHOOT</p>
                  <button
                    style={{ ...styles.btnPause, marginTop: "20px" }}
                    onClick={() => setShowTutorial(false)}
                  >
                    BACK
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
        {gameState === "won" && (
          <div style={styles.overlayCenter}>
            <div style={styles.resultBoxWin}>
              <h1 style={styles.winTitle}>🎄 成功拿回礼物! 🎄</h1>
              <p>MISSION COMPLETE</p>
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
              {onExit && (
                <button style={styles.btnLose} onClick={onExit}>
                  退出关卡
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      {/* 只有在非动画状态下才显示操作说明 */}
      {gameState !== "animation_playing" && (
        <div style={styles.instructions}>
          ← → 移动 | Space 跳跃 | ↓ 蹲伏 | F 连射 | Esc 暂停
        </div>
      )}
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
    width: CANVAS_WIDTH * DISPLAY_SCALE,
    height: CANVAS_HEIGHT * DISPLAY_SCALE,
    border: "4px solid #333",
    boxShadow: "0 0 30px rgba(0,0,0,0.8)",
    imageRendering: "pixelated",
  },
  canvas: {
    backgroundColor: "#0f172a",
    display: "block",
    width: "100%",
    height: "100%",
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
    height: "180px",
    backgroundColor: "#000080",
    border: "4px double #fff",
    padding: "15px",
    boxSizing: "border-box",
    position: "relative",
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
  },
  avatarBox: {
    width: "120px",
    height: "120px",
    border: "2px solid white",
    marginRight: "20px",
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
    padding: "4px 10px",
    display: "inline-block",
    marginBottom: "10px",
    fontSize: "18px",
  },
  text: {
    fontSize: "24px",
    lineHeight: "1.4",
    color: "#fff",
    whiteSpace: "pre-wrap",
  },
  hint: {
    position: "absolute",
    bottom: "0px",
    right: "0px",
    fontSize: "16px",
    animation: "blink 1s infinite",
  },
  resultBoxWin: {
    backgroundColor: "#228B22",
    border: "4px solid #d4af37",
    padding: "50px",
    textAlign: "center",
    borderRadius: "0px",
    minWidth: "400px",
  },
  winTitle: {
    color: "#fff",
    textShadow: "2px 2px #000",
    fontSize: "40px",
    margin: "0 0 20px 0",
  },
  btnWin: {
    padding: "15px 30px",
    fontSize: "24px",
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
    padding: "50px",
    textAlign: "center",
    borderRadius: "0px",
    minWidth: "400px",
  },
  loseTitle: {
    color: "#fff",
    fontSize: "40px",
    margin: "0 0 10px 0",
    letterSpacing: "2px",
  },
  btnLose: {
    padding: "15px 30px",
    fontSize: "24px",
    cursor: "pointer",
    backgroundColor: "#888",
    border: "none",
    fontWeight: "bold",
    marginTop: "20px",
    color: "#fff",
    fontFamily: '"Courier New"',
    marginLeft: "15px",
  },
  instructions: {
    marginTop: "15px",
    color: "#aaa",
    fontSize: "18px",
    textAlign: "center",
  },
  pauseMenu: {
    backgroundColor: "#333",
    border: "4px solid #fff",
    padding: "40px",
    display: "flex",
    flexDirection: "column",
    gap: "20px",
    minWidth: "300px",
    textAlign: "center",
  },
  pauseTitle: {
    color: "#fff",
    fontSize: "40px",
    marginBottom: "15px",
    letterSpacing: "2px",
  },
  btnPause: {
    padding: "15px",
    fontSize: "24px",
    fontFamily: '"Courier New"',
    backgroundColor: "#555",
    color: "white",
    border: "2px solid #aaa",
    cursor: "pointer",
  },
  tutorialBox: {
    color: "#fff",
    fontSize: "24px",
    textAlign: "left",
    lineHeight: "1.8",
  },
};

const styleSheet = document.createElement("style");
styleSheet.type = "text/css";
styleSheet.innerText = `@keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } } @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }`;
document.head.appendChild(styleSheet);

export default LevelOne;
