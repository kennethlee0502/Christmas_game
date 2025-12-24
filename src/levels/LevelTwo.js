import React, { useEffect, useRef, useState, useCallback } from "react";
import { loadAllAssets, C } from "../data/Assets";
import Level2Intro from "../components/Level2IntroAnimation";
import Audio from "../systems/AudioEngine2";

// ... (基础配置 Const 不变，请保留) ...
const WIDTH = 1024;
const HEIGHT = 500;
const SEGMENT_LENGTH = 200;
const ROAD_WIDTH = 2200;
const DRAW_DISTANCE = 500;
const FOV = 100;
const CAMERA_HEIGHT = 1000;
const CAMERA_DEPTH = 1 / Math.tan(((FOV / 2) * Math.PI) / 180);

const MAX_SPEED = 28000;
const ACCEL = MAX_SPEED / 10;
const DECEL = -MAX_SPEED / 20;
const OFF_ROAD_LIMIT = MAX_SPEED / 4;

const TRACK_SEGMENTS = 12000;
const TIME_LIMIT = 120;
const GOAL_DISTANCE = SEGMENT_LENGTH * TRACK_SEGMENTS;

const TRAFFIC_COUNT = 20;
const CAR_WIDTH_WORLD = 500;
const LANE_LIMIT = 0.85;

const COLORS = {
  SKY_TOP: "#000008",
  SKY_BOTTOM: "#0a0514",
  GROUND: "#1a1a1a",
  LIGHT: { road: "#333", grass: "#080808", rumble: C.RED_D, lane: "#aaa" },
  DARK: { road: "#222", grass: "#050505", rumble: "#888", lane: "#555" },
  CARS: ["#D90000", "#00A300", "#0066CC", "#E6B800", "#800080", "#C0C0C0"],
  BOSS_CAR: "#000000",
};

const shadeColor = (color, percent) => {
  var num = parseInt(color.replace("#", ""), 16),
    amt = Math.round(2.55 * percent),
    R = (num >> 16) + amt,
    B = ((num >> 8) & 0x00ff) + amt,
    G = (num & 0x0000ff) + amt;
  return (
    "#" +
    (
      0x1000000 +
      (R < 255 ? (R < 1 ? 0 : R) : 255) * 0x10000 +
      (B < 255 ? (B < 1 ? 0 : B) : 255) * 0x100 +
      (G < 255 ? (G < 1 ? 0 : G) : 255)
    )
      .toString(16)
      .slice(1)
  );
};

const LevelTwo = ({ onWin, onBack }) => {
  const canvasRef = useRef(null);
  const assetsRef = useRef(null);

  const [uiState, setUiState] = useState({
    gameState: "INTRO",
    timeRemaining: TIME_LIMIT,
    speedKmh: 0,
    rank: TRAFFIC_COUNT + 1,
    loaded: false,
    retryCount: 0,
    finalRush: false,
  });

  const state = useRef({
    gameState: "INTRO",
    position: 0,
    distanceCovered: 0,
    playerX: 0,
    speed: 0,
    timeRemaining: TIME_LIMIT,
    segments: [],
    cars: [],
    trackLength: 0,
    shake: 0,
    skyOffset: 0,
    visualTilt: 0,
    flash: 0,
    musicTensionActive: false,
    plane: {
      active: false,
      flown: false,
      x: 0,
      y: 0,
      relativeZ: 0,
      speed: 100000,
    },
    boss: {
      active: false,
      z: 0,
      totalZ: 0,
      offset: 0,
      speed: 0,
      defeated: false,
    },
    keys: {
      ArrowUp: false,
      ArrowDown: false,
      ArrowLeft: false,
      ArrowRight: false,
    },
  });

  useEffect(() => {
    const { sprites } = loadAllAssets();
    assetsRef.current = sprites;
    setUiState((prev) => ({ ...prev, loaded: true }));

    return () => {
      Audio.stopBGM();
      Audio.stopEngine();
    };
  }, []);

  const resetCars = useCallback(() => {
    const s = state.current;
    s.cars = [];
    const startZone = 500 * SEGMENT_LENGTH;
    const endZone = s.trackLength * 0.3;
    const spread = endZone - startZone;
    const gap = spread / TRAFFIC_COUNT;

    for (let i = 0; i < TRAFFIC_COUNT; i++) {
      const offset = Math.random() * 1.6 - 0.8;
      const difficultyFactor = i / TRAFFIC_COUNT;
      const baseSpeed = 10000 + difficultyFactor * 5000;
      const initialTotalZ = startZone + i * gap + Math.random() * 500;

      s.cars.push({
        z: initialTotalZ % s.trackLength,
        totalZ: initialTotalZ,
        offset: offset,
        speed: baseSpeed + Math.random() * 1000,
        color: COLORS.CARS[Math.floor(Math.random() * COLORS.CARS.length)],
        type: Math.random() > 0.6 ? 1 : 0,
        passed: false,
      });
    }
  }, []);

  useEffect(() => {
    const s = state.current;
    s.segments = [];
    const specialSections = [
      [100, 300, 2],
      [500, 800, -2],
      [1200, 1500, 4],
      [2000, 2400, -1.5],
      [3000, 3600, 2.5],
      [4200, 4800, -3],
      [5000, 5500, 2],
      [6000, 6500, -2],
      [7500, 8000, 3],
      [9000, 9500, -1.5],
    ];

    for (let i = 0; i < TRACK_SEGMENTS; i++) {
      let curve = Math.sin(i / 200) * 0.6;
      for (let section of specialSections) {
        if (i > section[0] && i < section[1]) {
          curve = section[2];
          break;
        }
      }
      if (i > TRACK_SEGMENTS - 500) curve = 0;
      let color = Math.floor(i / 3) % 2 ? COLORS.DARK : COLORS.LIGHT;
      if (i > TRACK_SEGMENTS - 20) {
        color = { road: "#fff", grass: "#000", rumble: "#000", lane: "#000" };
        if (Math.floor(i / 2) % 2) color.road = "#000";
      }
      const sprites = [];
      if (i % 10 === 0) {
        sprites.push({ name: "streetlight", offset: -2.0, scale: 1.0 });
        sprites.push({ name: "streetlight", offset: 2.0, scale: 1.0 });
      }
      if (i % 150 === 0) {
        const side = Math.random() > 0.5 ? -2.5 : 2.5;
        sprites.push({ name: "neonSign", offset: side, scale: 1.0 });
      }
      if (Math.abs(curve) > 1.5 && i % 5 === 0) {
        const side = curve > 0 ? -1.5 : 1.5;
        sprites.push({ name: "guardrail", offset: side, scale: 1.0 });
      }
      s.segments.push({
        index: i,
        p1: { world: { z: i * SEGMENT_LENGTH }, camera: {}, screen: {} },
        p2: { world: { z: (i + 1) * SEGMENT_LENGTH }, camera: {}, screen: {} },
        curve: curve,
        color: color,
        sprites: sprites,
      });
    }
    s.trackLength = s.segments.length * SEGMENT_LENGTH;
    resetCars();
  }, [resetCars]);

  const onIntroComplete = useCallback(() => {
    state.current.gameState = "START";
    setUiState((p) => ({ ...p, gameState: "START" }));
    Audio.init();
    Audio.startBGM();
  }, []);

  const startGame = useCallback(() => {
    state.current.gameState = "PLAYING";
    setUiState((p) => ({ ...p, gameState: "PLAYING" }));
    canvasRef.current?.focus();
    Audio.playStartSound();
    Audio.startEngine();
    Audio.playClick();
  }, []);

  const resetGame = useCallback(() => {
    const s = state.current;
    s.gameState = "START";
    s.position = 0;
    s.distanceCovered = 0;
    s.playerX = 0;
    s.speed = 0;
    s.timeRemaining = TIME_LIMIT;
    s.shake = 0;
    s.skyOffset = 0;
    s.visualTilt = 0;
    s.flash = 0;
    s.musicTensionActive = false;
    s.plane = {
      active: false,
      flown: false,
      x: 0,
      y: 0,
      relativeZ: 0,
      speed: 100000,
    };
    s.boss = {
      active: false,
      z: 0,
      totalZ: 0,
      offset: 0,
      speed: 0,
      defeated: false,
    };

    resetCars();

    setUiState((p) => ({
      ...p,
      gameState: "START",
      timeRemaining: TIME_LIMIT,
      speedKmh: 0,
      rank: TRAFFIC_COUNT + 1,
      retryCount: p.retryCount + 1,
      finalRush: false,
    }));

    Audio.stopEngine();
    Audio.playClick();
    Audio.startBGM();
  }, [resetCars]);

  const handleWin = useCallback(() => {
    Audio.stopEngine();
    Audio.stopBGM();
    Audio.playVictory();

    if (onWin) onWin();
    if (onBack) onBack();
  }, [onWin, onBack]);

  useEffect(() => {
    const handleKey = (e, isDown) => {
      if (state.current.keys.hasOwnProperty(e.code))
        state.current.keys[e.code] = isDown;
    };
    window.addEventListener("keydown", (e) => handleKey(e, true));
    window.addEventListener("keyup", (e) => handleKey(e, false));
    return () => {
      window.removeEventListener("keydown", (e) => handleKey(e, true));
      window.removeEventListener("keyup", (e) => handleKey(e, false));
    };
  }, []);

  useEffect(() => {
    let requestID;
    let lastTime = performance.now();
    const loop = (time) => {
      const dt = Math.min(1, (time - lastTime) / 1000);
      lastTime = time;
      if (state.current.gameState === "PLAYING") {
        update(dt);
        render();
      } else if (state.current.gameState !== "INTRO") {
        render();
      }
      requestID = requestAnimationFrame(loop);
    };
    requestID = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(requestID);
  }, [uiState.loaded]);

  const update = (dt) => {
    const s = state.current;

    if (s.flash > 0) {
      s.flash -= dt * 5;
      if (s.flash < 0) s.flash = 0;
    }

    if (s.gameState === "PLAYING") {
      const speedRatio = s.speed / MAX_SPEED;
      Audio.updateEngine(speedRatio);

      if (!s.musicTensionActive && s.distanceCovered > GOAL_DISTANCE * 0.8) {
        s.musicTensionActive = true;
        Audio.setHighTensionMode(true);
      }
    }

    if (s.shake > 0) s.shake -= dt * 60;
    s.timeRemaining -= dt;
    if (s.timeRemaining <= 0) {
      s.gameState = "LOST";
      setUiState((p) => ({ ...p, gameState: "LOST" }));
      Audio.stopEngine();
      Audio.stopBGM();
      Audio.playFailureTheme();
    }
    if (s.keys.ArrowUp) s.speed += ACCEL * dt;
    else if (s.keys.ArrowDown) s.speed += -MAX_SPEED * dt;
    else s.speed += DECEL * dt;
    if (s.playerX < -1 || s.playerX > 1) {
      if (s.speed > OFF_ROAD_LIMIT) s.speed -= ACCEL * dt * 3;
      if (s.speed > 1000) s.shake = 5;
    }
    if (s.speed > 0) {
      const k = s.speed / MAX_SPEED;
      if (s.keys.ArrowLeft) s.playerX -= (1.3 + k) * dt;
      if (s.keys.ArrowRight) s.playerX += (1.3 + k) * dt;
    }
    s.playerX = Math.max(-2, Math.min(2, s.playerX));
    s.speed = Math.max(0, Math.min(s.speed, MAX_SPEED));
    s.position += s.speed * dt;
    s.distanceCovered += s.speed * dt;
    while (s.position >= s.trackLength) s.position -= s.trackLength;
    while (s.position < 0) s.position += s.trackLength;

    const playerSegIdx = Math.floor(s.position / SEGMENT_LENGTH);
    const currentCurve = s.segments[playerSegIdx]?.curve || 0;
    if (s.speed > 0)
      s.skyOffset -= currentCurve * (s.speed / MAX_SPEED) * dt * 0.05;

    const targetTilt = currentCurve * (s.speed / MAX_SPEED) * 0.08;
    s.visualTilt += (targetTilt - s.visualTilt) * dt * 2.0;

    if (!s.plane.flown && s.distanceCovered > GOAL_DISTANCE * 0.5) {
      s.plane.active = true;
      s.plane.flown = true;
      s.plane.relativeZ = -25000;
      s.plane.y = CAMERA_HEIGHT + 5000;
      s.plane.x = -2000;
    }
    if (s.plane.active) {
      const relativeSpeed = s.plane.speed - s.speed;
      s.plane.relativeZ += relativeSpeed * dt;
      s.plane.y += 100 * dt;
      if (s.plane.relativeZ > DRAW_DISTANCE * SEGMENT_LENGTH + 10000)
        s.plane.active = false;
    }

    const isFinalRush = s.distanceCovered > GOAL_DISTANCE * 0.9;

    if (!s.boss.active && s.distanceCovered > GOAL_DISTANCE * 0.8) {
      s.boss.active = true;
      s.boss.offset = 0;
      s.boss.totalZ = s.distanceCovered + 25000;
      s.boss.speed = MAX_SPEED * 0.9;
      s.boss.z = s.boss.totalZ % s.trackLength;
    }
    if (s.boss.active) {
      s.boss.z += s.boss.speed * dt;
      s.boss.totalZ += s.boss.speed * dt;
      if (s.boss.z >= s.trackLength) s.boss.z -= s.trackLength;
      if (s.boss.totalZ > s.distanceCovered) {
        const diffX = s.playerX - s.boss.offset;
        if (Math.abs(diffX) > 0.1) s.boss.offset += Math.sign(diffX) * dt * 0.8;
      }
      if (s.distanceCovered > s.boss.totalZ) s.boss.defeated = true;
    }

    let carsOvertaken = 0;
    for (let i = 0; i < s.cars.length; i++) {
      const car = s.cars[i];
      let carSpeed = car.speed;
      if (isFinalRush) carSpeed *= 1.1;

      // Defensive AI
      const distanceToPlayer = car.totalZ - s.distanceCovered;
      if (distanceToPlayer > 0 && distanceToPlayer < 4000) {
        const steerSpeed = 0.5 * dt;
        if (s.playerX > car.offset + 0.2) car.offset += steerSpeed;
        else if (s.playerX < car.offset - 0.2) car.offset -= steerSpeed;
      }
      if (car.offset > LANE_LIMIT) car.offset = LANE_LIMIT;
      if (car.offset < -LANE_LIMIT) car.offset = -LANE_LIMIT;

      car.z += carSpeed * dt;
      car.totalZ += carSpeed * dt;
      if (car.z >= s.trackLength) car.z -= s.trackLength;
      if (s.distanceCovered > car.totalZ) carsOvertaken++;

      if (!car.passed && s.distanceCovered > car.totalZ) {
        car.passed = true;
        if (s.speed > carSpeed) {
          Audio.playOvertake();
          s.flash = 1.0;
        }
      }
      if (car.passed && s.distanceCovered < car.totalZ) {
        car.passed = false;
      }

      const carSegIdx = Math.floor(car.z / SEGMENT_LENGTH);
      if (playerSegIdx === carSegIdx) {
        const carW = (CAR_WIDTH_WORLD / ROAD_WIDTH) * 0.9;
        if (s.playerX > car.offset - carW && s.playerX < car.offset + carW) {
          if (s.speed > carSpeed) {
            s.speed = carSpeed * 0.5;
            s.shake = 30;
            if (s.playerX > car.offset) s.playerX += 0.5;
            else s.playerX -= 0.5;
            Audio.playCollision();
          }
        }
      }
    }

    let realRank = TRAFFIC_COUNT + 1 - carsOvertaken;
    if (s.boss.active && !s.boss.defeated) realRank += 1;
    if (!s.boss.active) realRank += 1;

    if (s.distanceCovered >= GOAL_DISTANCE) {
      if (realRank === 1) {
        s.gameState = "WON";
        setUiState((p) => ({ ...p, gameState: "WON", rank: realRank }));
      } else {
        s.gameState = "FINISHED";
        setUiState((p) => ({ ...p, gameState: "FINISHED", rank: realRank }));
        Audio.stopEngine();
        Audio.stopBGM();
        Audio.playFailureTheme();
      }
    } else {
      setUiState((p) => ({
        ...p,
        speedKmh: Math.floor((s.speed / 100) * 1.6),
        timeRemaining: s.timeRemaining,
        rank: realRank,
        finalRush: isFinalRush,
      }));
    }
  };

  const render = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    ctx.imageSmoothingEnabled = false;

    const s = state.current;
    const sx = s.shake > 0 ? (Math.random() - 0.5) * s.shake : 0;
    const sy = s.shake > 0 ? (Math.random() - 0.5) * s.shake : 0;
    ctx.save();
    ctx.translate(sx, sy);

    if (s.speed > 1000) {
      ctx.translate(WIDTH / 2, HEIGHT / 2);
      ctx.rotate(s.visualTilt);
      ctx.translate(-WIDTH / 2, -HEIGHT / 2);
    }

    const BIG_W = WIDTH * 4;
    const BIG_H = HEIGHT * 4;
    ctx.clearRect(-BIG_W / 2, -BIG_H / 2, BIG_W, BIG_H);

    const grad = ctx.createLinearGradient(0, -BIG_H / 2, 0, HEIGHT / 2);
    grad.addColorStop(0, COLORS.SKY_TOP);
    grad.addColorStop(1, COLORS.SKY_BOTTOM);
    ctx.fillStyle = grad;
    ctx.fillRect(-BIG_W / 2, -BIG_H / 2, BIG_W, BIG_H);

    if (assetsRef.current && assetsRef.current.citySkyline) {
      const bg = assetsRef.current.citySkyline;
      let offset = s.skyOffset % 1;
      if (offset > 0) offset -= 1;
      const destY = HEIGHT / 2 - 300;
      const renderW = WIDTH * 2;
      ctx.drawImage(bg, (offset - 1) * renderW, destY, renderW, 400);
      ctx.drawImage(bg, offset * renderW, destY, renderW, 400);
      ctx.drawImage(bg, (offset + 1) * renderW, destY, renderW, 400);
    }

    ctx.fillStyle = COLORS.GROUND;
    ctx.fillRect(-BIG_W / 2, HEIGHT / 2, BIG_W, BIG_H);

    if (s.plane.active && assetsRef.current && assetsRef.current.airliner) {
      const planeWorldZ = s.position + s.plane.relativeZ;
      const planePoint = {
        world: { x: s.plane.x, y: s.plane.y, z: planeWorldZ },
        camera: {},
        screen: {},
      };
      project(planePoint, 0, CAMERA_HEIGHT, s.position);
      if (planePoint.camera.z > CAMERA_DEPTH) {
        const img = assetsRef.current.airliner;
        const scale = planePoint.screen.scale;
        const destW = img.width * scale * 8;
        const destH = img.height * scale * 8;
        ctx.save();
        ctx.globalAlpha = Math.min(1, scale * 3);
        ctx.drawImage(
          img,
          planePoint.screen.x - destW / 2,
          planePoint.screen.y - destH / 2,
          destW,
          destH
        );
        ctx.restore();
      }
    }

    const carBuckets = {};
    s.cars.forEach((car) => {
      const idx = Math.floor(car.z / SEGMENT_LENGTH);
      if (!carBuckets[idx]) carBuckets[idx] = [];
      carBuckets[idx].push(car);
    });

    if (s.boss.active) {
      const bIdx = Math.floor(s.boss.z / SEGMENT_LENGTH);
      if (!carBuckets[bIdx]) carBuckets[bIdx] = [];
      carBuckets[bIdx].push({ ...s.boss, color: COLORS.BOSS_CAR, type: 1 });
    }

    const startPos = s.position;
    const startSegIdx = Math.floor(startPos / SEGMENT_LENGTH);
    let x = 0;
    let dx = 0;
    for (let n = 0; n < DRAW_DISTANCE; n++) {
      const segIdx = (startSegIdx + n) % TRACK_SEGMENTS;
      const segment = s.segments[segIdx];
      const looped = segment.index < startSegIdx;
      const camZ = startPos - (looped ? s.trackLength : 0);
      project(segment.p1, s.playerX * ROAD_WIDTH - x, CAMERA_HEIGHT, camZ);
      project(segment.p2, s.playerX * ROAD_WIDTH - x - dx, CAMERA_HEIGHT, camZ);
      x += dx;
      dx += segment.curve;
    }
    for (let n = DRAW_DISTANCE - 1; n >= 0; n--) {
      const segIdx = (startSegIdx + n) % TRACK_SEGMENTS;
      const segment = s.segments[segIdx];
      if (segment.p1.camera.z <= CAMERA_DEPTH) continue;

      let renderColor = segment.color;
      if (uiState.finalRush && Math.floor(n / 5) % 2 === 0) {
        if (Date.now() % 200 < 100) {
          renderColor = { ...segment.color, road: "#444", rumble: "#F00" };
        }
      }

      renderSegment(
        ctx,
        WIDTH,
        segment.p1.screen,
        segment.p2.screen,
        renderColor
      );

      if (assetsRef.current && segment.sprites) {
        for (let sprite of segment.sprites) {
          const img = assetsRef.current[sprite.name];
          if (img) {
            const spriteScale = segment.p1.screen.scale;
            const spriteX =
              segment.p1.screen.x + segment.p1.screen.w * sprite.offset;
            const spriteY = segment.p1.screen.y;
            let worldW = 400;
            if (sprite.name === "neonSign") worldW = 1500;
            if (sprite.name === "guardrail") worldW = 300;
            const destW = Math.round(
              ((worldW * spriteScale * WIDTH) / 2) * sprite.scale
            );
            const destH = Math.round(destW * (img.height / img.width));
            const destX = Math.round(spriteX - destW / 2);
            const destYpos = Math.round(spriteY - destH);
            const isLeftSide = sprite.offset < 0;
            let shouldFlip = isLeftSide && sprite.name === "streetlight";
            if (destW > 5 && destW < WIDTH * 3) {
              ctx.save();
              if (shouldFlip) {
                ctx.translate(destX + destW / 2, destYpos);
                ctx.scale(-1, 1);
                ctx.drawImage(img, -destW / 2, 0, destW, destH);
              } else {
                ctx.drawImage(img, destX, destYpos, destW, destH);
              }
              ctx.restore();
            }
          }
        }
      }
      if (segment.index === TRACK_SEGMENTS - 1) {
        if (assetsRef.current && assetsRef.current.factoryHuge) {
          const factory = assetsRef.current.factoryHuge;
          const scale = segment.p1.screen.scale;
          const w = (6000 * scale * WIDTH) / 2;
          const h = w * (factory.height / factory.width);
          ctx.drawImage(
            factory,
            segment.p1.screen.x - w / 2,
            segment.p1.screen.y - h,
            w,
            h
          );
        }
      }
      if (carBuckets[segIdx]) {
        carBuckets[segIdx].forEach((car) => {
          const spriteScale = segment.p1.screen.scale;
          const spriteX =
            segment.p1.screen.x + segment.p1.screen.w * car.offset;
          drawBoxyCar(ctx, spriteX, segment.p1.screen.y, spriteScale, car);
        });
      }
    }
    if (assetsRef.current && assetsRef.current.playerCar) {
      const playerSprite = assetsRef.current.playerCar;
      const bounce = s.shake > 0 ? Math.random() * 4 : 0;
      const scale = 2.5;
      const drawW = playerSprite.width * scale;
      const drawH = playerSprite.height * scale;
      ctx.drawImage(
        playerSprite,
        WIDTH / 2 - drawW / 2,
        HEIGHT - drawH - 20 + bounce,
        drawW,
        drawH
      );
    }
    const distToGoal = GOAL_DISTANCE - s.distanceCovered;
    if (distToGoal < 4000) {
      let alpha = 1 - (distToGoal - 500) / 3500;
      if (alpha < 0) alpha = 0;
      if (alpha > 1) alpha = 1;
      if (alpha > 0) {
        ctx.fillStyle = `rgba(0,0,0,${alpha})`;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      }
    }

    // ------------------------------------------
    // 1. 超车闪白特效
    // ------------------------------------------
    if (s.flash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${s.flash * 0.4})`;
      ctx.fillRect(-WIDTH * 2, -HEIGHT * 2, WIDTH * 4, HEIGHT * 4);
    }

    // ------------------------------------------
    // 2. 极速状态：动漫速度线 (Anime Speed Lines)
    // ------------------------------------------
    if (s.speed > MAX_SPEED * 0.95) {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      // 以屏幕中心为辐射点
      const cx = WIDTH / 2;
      const cy = HEIGHT / 2;

      // 随机画 20 条放射线
      for (let i = 0; i < 20; i++) {
        // 随机角度
        const angle = Math.random() * Math.PI * 2;
        // 距离中心的一定距离开始画 (留出中间看车)
        const innerRadius = 200 + Math.random() * 100;
        // 延伸到屏幕边缘
        const outerRadius = 800 + Math.random() * 200;

        const x1 = cx + Math.cos(angle) * innerRadius;
        const y1 = cy + Math.sin(angle) * innerRadius;
        const x2 = cx + Math.cos(angle) * outerRadius;
        const y2 = cy + Math.sin(angle) * outerRadius;

        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  };

  const project = (p, cX, cY, cZ) => {
    p.camera.x = (p.world.x || 0) - cX;
    p.camera.y = (p.world.y || 0) - cY;
    p.camera.z = (p.world.z || 0) - cZ;
    if (p.camera.z === 0) p.camera.z = 1;
    p.screen.scale = CAMERA_DEPTH / p.camera.z;
    p.screen.x = WIDTH / 2 + (p.screen.scale * p.camera.x * WIDTH) / 2;
    p.screen.y = HEIGHT / 2 - (p.screen.scale * p.camera.y * HEIGHT) / 2;
    p.screen.w = (p.screen.scale * ROAD_WIDTH * WIDTH) / 2;
  };

  const renderSegment = (ctx, w, p1, p2, c) => {
    ctx.fillStyle = c.grass;
    ctx.fillRect(
      -w,
      Math.floor(p2.y),
      w * 3,
      Math.ceil(p1.y) - Math.floor(p2.y) + 1
    );

    const x1 = p1.x,
      w1 = p1.w;
    const x2 = p2.x,
      w2 = p2.w;
    const y1 = Math.ceil(p1.y);
    const y2 = Math.floor(p2.y) - 1;
    const segmentHeight = y1 - y2;

    ctx.fillStyle = c.road;
    ctx.beginPath();
    ctx.moveTo(x1 - w1, y1);
    ctx.lineTo(x2 - w2, y2);
    ctx.lineTo(x2 + w2, y2);
    ctx.lineTo(x1 + w1, y1);
    ctx.fill();

    if (segmentHeight > 2) {
      const r1 = w1 / 1.2;
      const r2 = w2 / 1.2;
      const l1 = w1 * 0.025;
      const l2 = w2 * 0.025;

      const drawPoly = (color, px1, px2, px3, px4) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(px1, y1);
        ctx.lineTo(px2, y2);
        ctx.lineTo(px3, y2);
        ctx.lineTo(px4, y1);
        ctx.fill();
      };

      drawPoly(c.rumble, x1 - w1, x2 - w2, x2 - r2, x1 - r1);
      drawPoly(c.rumble, x1 + r1, x2 + r2, x2 + w2, x1 + w1);

      if (c.lane) {
        drawPoly(c.lane, x1 - l1, x2 - l2, x2 + l2, x1 + l1);
      }
    }
  };

  const drawBoxyCar = (ctx, x, y, scale, car) => {
    let w = (CAR_WIDTH_WORLD * scale * WIDTH) / 2;
    let h = w * 0.7;
    if (car.type === 1) {
      w *= 1.1;
      h *= 1.4;
    }
    const halfW = w / 2;
    const left = x - halfW;
    const right = x + halfW;
    const bottom = y - 1;
    const backFaceH = h * 0.6;
    const topFaceH = h * 0.4;
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(left + 2, bottom - 2, w - 4, 4);
    ctx.fillStyle = "#111";
    ctx.fillRect(left, bottom - h * 0.3, w * 0.2, h * 0.3);
    ctx.fillRect(right - w * 0.2, bottom - h * 0.3, w * 0.2, h * 0.3);
    ctx.fillStyle = shadeColor(car.color, -40);
    ctx.fillRect(left, bottom - backFaceH - h * 0.15, w, backFaceH);
    const topY = bottom - backFaceH - h * 0.15;
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.moveTo(left, topY);
    ctx.lineTo(right, topY);
    ctx.lineTo(x + w * 0.4, topY - topFaceH);
    ctx.lineTo(x - w * 0.4, topY - topFaceH);
    ctx.fill();
    if (w > 10) {
      ctx.fillStyle = "#333";
      ctx.fillRect(
        x - w * 0.35,
        bottom - backFaceH - h * 0.1,
        w * 0.7,
        backFaceH * 0.4
      );
      ctx.fillStyle = "#f00";
      ctx.fillRect(
        left + w * 0.1,
        bottom - backFaceH * 0.4 - h * 0.15,
        w * 0.2,
        backFaceH * 0.25
      );
      ctx.fillRect(
        right - w * 0.3,
        bottom - backFaceH * 0.4 - h * 0.15,
        w * 0.2,
        backFaceH * 0.25
      );
    }
  };

  const renderUI = () => {
    const { gameState, timeRemaining, speedKmh, rank, retryCount, finalRush } =
      uiState;

    if (gameState === "INTRO") {
      return <Level2Intro onComplete={onIntroComplete} />;
    }

    if (gameState === "START")
      return (
        <div style={styles.overlay}>
          <div style={styles.startBox}>
            <h1 style={styles.cyberTitle}>MIDNIGHT RUN</h1>
            <div style={styles.missionInfo}>
              <p
                style={{
                  color: "#00E5FF",
                  fontWeight: "bold",
                  fontSize: "20px",
                  margin: "0 0 10px 0",
                }}
              >
                任务：跑第一，追回礼物！
              </p>
              <div
                style={{
                  color: "#ccc",
                  fontSize: "16px",
                  lineHeight: "1.8",
                  textAlign: "left",
                }}
              >
                <p style={{ margin: 0 }}>
                  🎮 <strong>操作指南：</strong>
                </p>
                <p style={{ margin: 0 }}>[⬆] 按住加速 &nbsp;&nbsp; [⬇] 刹车</p>
                <p style={{ margin: 0 }}>[⬅] 转弯 [⮕]</p>
              </div>
            </div>
            <button style={styles.cyberBtn} onClick={startGame}>
              START ENGINE
            </button>
            {retryCount > 0 && (
              <p style={{ color: "#666", fontSize: 12, marginTop: 10 }}>
                INTRO SKIPPED
              </p>
            )}
          </div>
        </div>
      );

    if (gameState === "PLAYING")
      return (
        <div style={styles.hud}>
          <div style={styles.hudItem}>TIME: {timeRemaining.toFixed(1)}</div>
          <div style={{ ...styles.hudItem, color: "#0ff" }}>
            SPEED: {speedKmh} km/h
          </div>
          <div
            style={{
              ...styles.hudItem,
              color: finalRush ? "#F00" : rank === 1 ? "gold" : "white",
              border: finalRush
                ? "1px solid red"
                : "1px solid rgba(255,255,255,0.2)",
            }}
          >
            RANK: {rank}
          </div>
          {finalRush && <div></div>}
        </div>
      );

    if (gameState === "WON")
      return (
        <div style={styles.overlay}>
          <div style={styles.startBox}>
            <h1
              style={{
                ...styles.cyberTitle,
                color: "#FFD700",
                textShadow: "0 0 20px orange",
              }}
            >
              MISSION ACCOMPLISHED
            </h1>
            <div style={styles.missionInfo}>
              <p>进入了一个废弃工厂？</p>
            </div>
            <button style={styles.cyberBtn} onClick={handleWin}>
              Continue
            </button>
          </div>
        </div>
      );

    if (gameState === "FINISHED")
      return (
        <div style={styles.overlay}>
          <h1 style={{ color: "#fff", fontSize: "60px", margin: 0 }}>
            MISSION FAILED
          </h1>
          <p style={{ fontSize: "24px", color: "#ddd" }}>Target Escaped.</p>
          <button style={styles.cyberBtn} onClick={resetGame}>
            RETRY
          </button>
        </div>
      );

    if (gameState === "LOST")
      return (
        <div style={styles.overlay}>
          <h1 style={{ color: "#f00", fontSize: "60px", margin: 0 }}>
            TIME CRITICAL
          </h1>
          <button style={styles.cyberBtn} onClick={resetGame}>
            RETRY MISSION
          </button>
        </div>
      );
  };

  return (
    <div style={styles.container}>
      <div style={styles.gameFrame}>
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          style={{
            width: "100%",
            height: "100%",
            outline: "none",
            display: "block",
            imageRendering: "pixelated",
          }}
          onClick={() => canvasRef.current?.focus()}
          tabIndex="1"
        />
        {renderUI()}
      </div>
    </div>
  );
};

const styles = {
  container: {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100vw",
    height: "100vh",
    background: "#000",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 9999,
    overflow: "hidden",
  },

  gameFrame: {
    position: "relative",
    width: "100%",
    height: "100%",
    maxWidth: "177.78vh",
    maxHeight: "56.25vw",
    boxShadow: "0 0 50px rgba(0,0,0,0.8)",
    background: "#000",
  },

  overlay: {
    position: "absolute",
    inset: 0,
    background: "rgba(0,0,0,0.85)",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    color: "#fff",
    zIndex: 10,
  },

  startBox: {
    background: "rgba(10,10,20,0.95)",
    padding: "40px 60px",
    border: "2px solid #00E5FF",
    boxShadow: "0 0 30px rgba(0,229,255,0.3)",
    textAlign: "center",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    transform: "scale(1.2)",
  },

  cyberTitle: {
    fontSize: "60px",
    color: "#fff",
    textShadow: "4px 4px 0px #00E5FF",
    margin: "0 0 20px 0",
    fontStyle: "italic",
    fontFamily: "'Arial Black', sans-serif",
  },

  missionInfo: {
    borderTop: "1px solid #333",
    borderBottom: "1px solid #333",
    padding: "15px 0",
    margin: "0 0 30px 0",
    color: "#aaa",
    fontSize: "16px",
    letterSpacing: "1px",
    fontFamily: "monospace",
  },

  cyberBtn: {
    padding: "15px 50px",
    fontSize: "24px",
    background: "#00E5FF",
    color: "#000",
    border: "none",
    cursor: "pointer",
    fontWeight: "900",
    clipPath: "polygon(10% 0, 100% 0, 100% 90%, 90% 100%, 0 100%, 0 10%)",
    transition: "transform 0.1s",
    fontFamily: "'Arial Black', sans-serif",
  },

  hud: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    padding: "30px",
    display: "flex",
    justifyContent: "space-between",
    color: "#fff",
    fontSize: "24px",
    textShadow: "2px 2px 0 #000",
    boxSizing: "border-box",
    zIndex: 5,
    pointerEvents: "none",
    fontFamily: "monospace",
    fontWeight: "bold",
  },

  hudItem: {
    background: "rgba(0,0,0,0.6)",
    padding: "10px 20px",
    borderRadius: "4px",
    border: "1px solid rgba(255,255,255,0.2)",
  },
};

export default LevelTwo;
