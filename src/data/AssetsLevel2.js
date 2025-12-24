// src/data/AssetsLevel2.js

// ==========================================
// 1. 基础配置
// ==========================================
export const C = {
  // --- 基础色 ---
  RED: "#D32F2F",
  RED_D: "#B71C1C",
  WHITE: "#FFFFFF",
  WHITE_D: "#E0E0E0",
  SKIN: "#FFCCBC",
  BLACK: "#111",
  HAIR: "#5D4037",
  GOLD: "#FFD700",
  GUN: "#757575",
  GUN_D: "#424242",

  // --- 车辆通用配色 ---
  CAR_BODY: "#D50000",
  CAR_SHINE: "rgba(255,255,255,0.15)",
  CAR_TIRE: "#1a1a1a",
  CAR_RIM: "#cccccc",
  TAIL_RED: "#ff0000",
  TAIL_ORANGE: "#ffab00",
  TAIL_WHITE: "#eeeeee",
  WINDSHIELD: "rgba(100, 180, 255, 0.3)",
  INTERIOR: "#263238",
  BUMPER: "#333", // 通用保险杠颜色

  // --- 环境 ---
  NIGHT_SKY_TOP: "#020205",
  NIGHT_SKY_BOT: "#100a1f",
  BUILDING_DARK: "#050508",
  BUILDING_LIGHT: "#101018",
  WINDOW_WARM: "#ffcc80",
  WINDOW_COOL: "#80d8ff",
  STREETLIGHT_POLE: "#111",
  STREETLIGHT_GLOW: "rgba(255, 170, 0, 0.4)",
  GUARDRAIL: "#444",
  GUARDRAIL_REFLECT: "#ff0000",
  NEON_PINK: "#ff0080",
  NEON_BLUE: "#0080ff",
  RUST_LIGHT: "#8D6E63",
  RUST_DARK: "#3E2723",
  WALL_CONCRETE: "#546E7A",
  WALL_DARK: "#263238",
  PIPE_BLUE: "#455A64",
  WINDOW_BLUE: "#29B6F6",
  SMOKE_LIGHT: "rgba(200, 200, 200, 0.4)",
  SMOKE_DARK: "rgba(50, 50, 50, 0.4)",
};

export const D = {
  rect: (ctx, x, y, w, h, color) => {
    if (color) ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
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
  glow: (ctx, x, y, r, color) => {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  },
};

// ==========================================
// 2. 绘图逻辑
// ==========================================

// --- 主角 Miata (保持不变) ---
const drawPixelMiataRear = (ctx) => {
  const cx = 64;
  const cy = 58;
  const p = 1;
  const pixel = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  };

  const tireY = cy - 14 * p;
  const tireW = 18 * p;
  const tireH = 20 * p;
  pixel(cx - 64 * p, tireY, tireW, tireH, C.CAR_TIRE);
  pixel(cx - 62 * p, tireY + 4 * p, tireW - 4 * p, 12 * p, "#000");
  pixel(cx + 46 * p, tireY, tireW, tireH, C.CAR_TIRE);
  pixel(cx + 48 * p, tireY + 4 * p, tireW - 4 * p, 12 * p, "#000");
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4 * p, 60 * p, 12 * p, 0, 0, Math.PI * 2);
  ctx.fill();
  pixel(cx - 52 * p, cy - 4 * p, 104 * p, 8 * p, "#080808");
  const exX = cx + 24 * p;
  const exY = cy;
  pixel(exX, exY, 8 * p, 8 * p, "#999");
  pixel(exX + 1 * p, exY + 1 * p, 6 * p, 6 * p, "#111");
  pixel(exX + 2 * p, exY + 2 * p, 2 * p, 2 * p, "#000");
  const bumperY = cy - 18 * p;
  const bumperH = 16 * p;
  pixel(cx - 56 * p, bumperY, 112 * p, bumperH, C.CAR_BODY);
  pixel(cx - 54 * p, bumperY + bumperH - 4 * p, 108 * p, 4 * p, "#8a0000");
  pixel(cx - 20 * p, bumperY + 4 * p, 40 * p, 10 * p, "rgba(0,0,0,0.3)");
  pixel(cx - 16 * p, bumperY + 6 * p, 32 * p, 6 * p, "#FFD700");
  pixel(cx - 48 * p, bumperY + 10 * p, 8 * p, 3 * p, "#b71c1c");
  pixel(cx + 40 * p, bumperY + 10 * p, 8 * p, 3 * p, "#b71c1c");
  const bodyY = cy - 28 * p;
  pixel(cx - 58 * p, bodyY + 6 * p, 116 * p, 6 * p, C.CAR_BODY);
  pixel(cx - 52 * p, bodyY, 104 * p, 8 * p, C.CAR_BODY);
  pixel(cx - 40 * p, bodyY - 1 * p, 80 * p, 1 * p, "rgba(0,0,0,0.2)");
  pixel(cx - 40 * p, bodyY - 2 * p, 16 * p, 2 * p, C.CAR_SHINE);
  pixel(cx + 30 * p, bodyY - 2 * p, 10 * p, 2 * p, C.CAR_SHINE);
  const drawTailLight = (x) => {
    pixel(x, bodyY + 2 * p, 20 * p, 8 * p, "#800000");
    pixel(x + 2 * p, bodyY + 3 * p, 6 * p, 6 * p, C.TAIL_RED);
    pixel(x + 3 * p, bodyY + 4 * p, 2 * p, 2 * p, "#ff8a80");
    pixel(x + 9 * p, bodyY + 3 * p, 5 * p, 5 * p, C.TAIL_ORANGE);
    pixel(x + 15 * p, bodyY + 3 * p, 4 * p, 4 * p, C.TAIL_WHITE);
  };
  drawTailLight(cx - 52 * p);
  drawTailLight(cx + 32 * p);
  const cockpitY = cy - 36 * p;
  pixel(cx - 44 * p, cockpitY, 88 * p, 10 * p, C.INTERIOR);
  pixel(cx - 30 * p, cockpitY - 6 * p, 16 * p, 8 * p, "#1a1a1a");
  pixel(cx + 14 * p, cockpitY - 6 * p, 16 * p, 8 * p, "#1a1a1a");
  pixel(cx - 36 * p, cockpitY - 2 * p, 4 * p, 12 * p, "#ccc");
  pixel(cx + 32 * p, cockpitY - 2 * p, 4 * p, 12 * p, "#ccc");
  pixel(cx - 36 * p, cockpitY - 2 * p, 72 * p, 3 * p, "#ccc");
  ctx.fillStyle = C.WINDSHIELD;
  ctx.beginPath();
  ctx.moveTo(cx - 42 * p, cockpitY);
  ctx.lineTo(cx + 42 * p, cockpitY);
  ctx.lineTo(cx + 36 * p, cockpitY - 12 * p);
  ctx.lineTo(cx - 36 * p, cockpitY - 12 * p);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 2 * p;
  ctx.beginPath();
  ctx.moveTo(cx - 20 * p, cockpitY - 2 * p);
  ctx.lineTo(cx - 16 * p, cockpitY - 10 * p);
  ctx.stroke();
  ctx.fillStyle = C.CAR_BODY;
  ctx.beginPath();
  ctx.moveTo(cx - 44 * p, cockpitY + 2 * p);
  ctx.lineTo(cx - 42 * p, cockpitY);
  ctx.lineTo(cx - 36 * p, cockpitY - 12 * p);
  ctx.lineTo(cx - 38 * p, cockpitY - 12 * p);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx + 44 * p, cockpitY + 2 * p);
  ctx.lineTo(cx + 42 * p, cockpitY);
  ctx.lineTo(cx + 36 * p, cockpitY - 12 * p);
  ctx.lineTo(cx + 38 * p, cockpitY - 12 * p);
  ctx.fill();
  pixel(cx - 48 * p, cockpitY - 2 * p, 8 * p, 5 * p, C.CAR_BODY);
  pixel(cx + 40 * p, cockpitY - 2 * p, 8 * p, 5 * p, C.CAR_BODY);
};

// ==========================================
// **新增：高精度对手车辆 (Traffic Car)**
// ==========================================
const drawPixelTrafficCar = (ctx, color = "#0066CC") => {
  // 画布假定 128x64, 居中
  const cx = 64;
  const cy = 58;
  const p = 1;
  const pixel = (x, y, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  };

  // 1. 轮胎 (较窄)
  const tireY = cy - 12 * p;
  const tireW = 14 * p;
  const tireH = 18 * p;
  pixel(cx - 56 * p, tireY, tireW, tireH, C.CAR_TIRE);
  pixel(cx + 42 * p, tireY, tireW, tireH, C.CAR_TIRE);

  // 2. 阴影
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4 * p, 56 * p, 10 * p, 0, 0, Math.PI * 2);
  ctx.fill();

  // 3. 底部 & 排气管 (双出)
  pixel(cx - 50 * p, cy - 2 * p, 100 * p, 6 * p, "#111");
  pixel(cx - 40 * p, cy, 6 * p, 6 * p, "#999");
  pixel(cx - 39 * p, cy + 1 * p, 4 * p, 4 * p, "#000"); // 左排气
  pixel(cx + 34 * p, cy, 6 * p, 6 * p, "#999");
  pixel(cx + 35 * p, cy + 1 * p, 4 * p, 4 * p, "#000"); // 右排气

  // 4. 保险杠 (黑色防擦条风格)
  const bumperY = cy - 16 * p;
  pixel(cx - 52 * p, bumperY, 104 * p, 14 * p, color);
  pixel(cx - 54 * p, bumperY + 4 * p, 108 * p, 4 * p, C.BUMPER); // 黑色防擦条

  // 牌照
  pixel(cx - 14 * p, bumperY + 4 * p, 28 * p, 8 * p, "rgba(0,0,0,0.3)"); // 凹槽
  pixel(cx - 12 * p, bumperY + 5 * p, 24 * p, 6 * p, "#fff"); // 白牌

  // 5. 车身主体 (Boxy Sedan)
  const bodyY = cy - 26 * p;
  pixel(cx - 52 * p, bodyY, 104 * p, 12 * p, color);
  pixel(cx - 50 * p, bodyY - 14 * p, 100 * p, 14 * p, color); // 上半部分

  // 6. 尾灯 (长条形)
  const tailY = bodyY + 2 * p;
  // 左灯
  pixel(cx - 50 * p, tailY, 24 * p, 8 * p, "#500");
  pixel(cx - 48 * p, tailY + 2 * p, 10 * p, 4 * p, C.TAIL_ORANGE); // 转向
  pixel(cx - 38 * p, tailY + 2 * p, 10 * p, 4 * p, C.TAIL_RED); // 刹车
  // 右灯
  pixel(cx + 26 * p, tailY, 24 * p, 8 * p, "#500");
  pixel(cx + 28 * p, tailY + 2 * p, 10 * p, 4 * p, C.TAIL_RED);
  pixel(cx + 38 * p, tailY + 2 * p, 10 * p, 4 * p, C.TAIL_ORANGE);
  // 中间饰板
  pixel(cx - 26 * p, tailY, 52 * p, 8 * p, shadeColor(color, -20));

  // 7. 后风挡 (大面积)
  const glassY = bodyY - 12 * p;
  ctx.fillStyle = "#223"; // 深色玻璃
  ctx.beginPath();
  ctx.moveTo(cx - 44 * p, glassY + 10 * p);
  ctx.lineTo(cx + 44 * p, glassY + 10 * p);
  ctx.lineTo(cx + 36 * p, glassY - 10 * p); // 车顶收窄
  ctx.lineTo(cx - 36 * p, glassY - 10 * p);
  ctx.fill();

  // 玻璃反光
  ctx.strokeStyle = "rgba(255,255,255,0.2)";
  ctx.lineWidth = 2 * p;
  ctx.beginPath();
  ctx.moveTo(cx + 20 * p, glassY - 8 * p);
  ctx.lineTo(cx + 30 * p, glassY + 8 * p);
  ctx.stroke();

  // 8. 车顶
  pixel(cx - 38 * p, glassY - 12 * p, 76 * p, 3 * p, shadeColor(color, 20)); // 车顶高光
};

// 辅助：颜色变暗/变亮
const shadeColor = (color, percent) => {
  // 简易实现，如果 color 是 hex
  if (color[0] === "#") {
    let num = parseInt(color.slice(1), 16),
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
  }
  return color;
};

// --- 工厂、城市、路灯等保持之前的高清版 ---
const drawFactoryDetailed = (ctx) => {
  const h = 800;
  ctx.fillStyle = C.WALL_DARK;
  D.rect(ctx, 100, h - 400, 60, 400, C.WALL_DARK);
  D.rect(ctx, 1000, h - 350, 50, 350, C.WALL_DARK);
  D.rect(ctx, 300, h - 500, 40, 500, "#1a2327");
  D.rect(ctx, 200, h - 450, 800, 450, C.WALL_CONCRETE);
  ctx.fillStyle = "rgba(0,0,0,0.1)";
  for (let i = 200; i < 1000; i += 20) ctx.fillRect(i, h - 450, 2, 450);
  for (let i = 0; i < 450; i += 40)
    if (Math.random() > 0.4)
      D.rect(ctx, 200, h - 450 + i, 800, 8, C.RUST_LIGHT);
  const drawBigWindow = (x, y, ww, hh) => {
    D.rect(ctx, x - 5, y - 5, ww + 10, hh + 10, C.RUST_DARK);
    D.rect(ctx, x, y, ww, hh, "#0d1b2a");
    ctx.fillStyle = C.WALL_DARK;
    for (let i = x; i < x + ww; i += 30) ctx.fillRect(i, y, 4, hh);
    for (let j = y; j < y + hh; j += 30) ctx.fillRect(x, j, ww, 4);
    ctx.fillStyle = "rgba(129, 212, 250, 0.15)";
    ctx.beginPath();
    ctx.moveTo(x, y + hh);
    ctx.lineTo(x + ww, y);
    ctx.lineTo(x + ww, y + 40);
    ctx.lineTo(x + 40, y + hh);
    ctx.fill();
  };
  drawBigWindow(450, h - 350, 300, 200);
  drawBigWindow(250, h - 200, 150, 150);
  drawBigWindow(800, h - 200, 150, 150);
  const drawPipe = (x, y, w, h, color, vertical = true) => {
    const grad = ctx.createLinearGradient(
      vertical ? x : x,
      vertical ? y : y,
      vertical ? x + w : x,
      vertical ? y : y + h
    );
    grad.addColorStop(0, "#263238");
    grad.addColorStop(0.5, color);
    grad.addColorStop(1, "#101619");
    ctx.fillStyle = grad;
    D.rect(ctx, x, y, w, h);
    ctx.fillStyle = "#222";
    if (vertical) {
      for (let py = y; py < y + h; py += 50) D.rect(ctx, x - 2, py, w + 4, 10);
    } else {
      for (let px = x; px < x + w; px += 50) D.rect(ctx, px, y - 2, 10, h + 4);
    }
  };
  drawPipe(150, h - 300, 40, 300, C.PIPE_BLUE, true);
  drawPipe(130, h - 300, 80, 40, C.RUST_DARK, false);
  drawPipe(950, h - 400, 40, 400, C.PIPE_BLUE, true);
  drawPipe(850, h - 250, 140, 30, C.PIPE_BLUE, false);
  const drawGear = (x, y, r) => {
    ctx.fillStyle = "#3e2723";
    D.circle(ctx, x, y, r, "#3e2723");
    ctx.fillStyle = "#1a1a1a";
    D.circle(ctx, x, y, r * 0.3, "#1a1a1a");
    ctx.fillStyle = "#4e342e";
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((i * Math.PI) / 4);
      ctx.fillRect(-10, -r - 5, 20, 15);
      ctx.restore();
    }
  };
  drawGear(300, h - 350, 45);
  drawGear(380, h - 320, 35);
  const w = 1200;
  const gateX = w / 2 - 180;
  const gateY = h - 180;
  D.rect(ctx, gateX, gateY, 360, 180, "#050505");
  ctx.fillStyle = "#333";
  D.rect(ctx, gateX - 20, gateY - 20, 400, 20);
  D.rect(ctx, gateX - 20, gateY, 20, 180);
  D.rect(ctx, gateX + 360, gateY, 20, 180);
  ctx.fillStyle = "#ffab00";
  for (let i = 0; i < 400; i += 40)
    D.rect(ctx, gateX - 20 + i, gateY - 20, 20, 20);
  ctx.fillStyle = "#00e5ff";
  ctx.font = "bold 32px Courier New";
  ctx.textAlign = "center";
  ctx.shadowColor = "#00e5ff";
  ctx.shadowBlur = 10;
  ctx.fillText("SECTOR 7", w / 2, gateY - 50);
  ctx.shadowBlur = 0;
};

const drawCitySkyline = (ctx) => {
  const w = 2048;
  const h = 600;
  const gradBg = ctx.createLinearGradient(0, 0, 0, h);
  gradBg.addColorStop(0, C.NIGHT_SKY_TOP);
  gradBg.addColorStop(1, C.NIGHT_SKY_BOT);
  ctx.fillStyle = gradBg;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#020205";
  for (let i = 0; i < w; i += Math.random() * 80 + 50)
    D.rect(
      ctx,
      i,
      h - (Math.random() * 150 + 80),
      Math.random() * 100 + 60,
      200
    );
  for (let i = 0; i < w; i += Math.random() * 120 + 100) {
    const bw = Math.random() * 120 + 80;
    const bh = Math.random() * 350 + 250;
    const by = h - bh;
    const buildGrad = ctx.createLinearGradient(0, by, 0, h);
    buildGrad.addColorStop(0, C.BUILDING_DARK);
    buildGrad.addColorStop(1, C.BUILDING_LIGHT);
    ctx.fillStyle = buildGrad;
    D.rect(ctx, i, by, bw, bh);
    const floorHeight = 18;
    const roomWidth = 14;
    const floors = Math.floor((bh - 20) / floorHeight);
    const rooms = Math.floor((bw - 10) / roomWidth);
    for (let f = 1; f < floors; f++) {
      for (let r = 0; r < rooms; r++) {
        if (Math.random() > 0.4) {
          ctx.fillStyle = Math.random() > 0.7 ? C.WINDOW_WARM : C.WINDOW_COOL;
          if (Math.random() > 0.9) ctx.fillStyle = "#fff";
          D.rect(
            ctx,
            i + 5 + r * roomWidth + 2,
            by + 10 + f * floorHeight + 2,
            roomWidth - 6,
            floorHeight - 8
          );
        }
      }
    }
    if (Math.random() > 0.6) {
      const isBlink = Math.floor(Date.now() / 500) % 2 === 0;
      if (isBlink) {
        D.glow(ctx, i + bw / 2, by - 2, 6, "rgba(255,0,0,0.8)");
        D.circle(ctx, i + bw / 2, by - 2, 3, "#ff0000");
      }
    }
  }
};

const drawStreetlight = (ctx) => {
  ctx.fillStyle = C.STREETLIGHT_POLE;
  D.rect(ctx, 40, 0, 10, 220);
  D.rect(ctx, 0, 0, 50, 8);
  D.path(
    ctx,
    [
      { x: 0, y: 0 },
      { x: 20, y: 0 },
      { x: 15, y: 10 },
      { x: 5, y: 10 },
    ],
    "#444"
  );
  D.glow(ctx, 10, 12, 25, C.STREETLIGHT_GLOW);
  ctx.fillStyle = "#fff";
  D.circle(ctx, 10, 8, 4, "#fff");
};

const drawNeonSign = (ctx) => {
  const w = 200;
  const h = 100;
  D.rect(ctx, 0, 0, w, h, "rgba(0,0,0,0.8)");
  D.rect(ctx, 5, 5, w - 10, h - 10, "#000");
  ctx.strokeStyle = C.NEON_PINK;
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, w, h);
  ctx.fillStyle = C.NEON_BLUE;
  ctx.font = "bold 40px Arial";
  ctx.textAlign = "center";
  ctx.shadowColor = C.NEON_BLUE;
  ctx.shadowBlur = 10;
  ctx.fillText("SPEED", w / 2, h / 2 + 15);
  ctx.shadowBlur = 0;
};

const drawGuardrail = (ctx) => {
  const w = 100;
  const h = 30;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#444");
  grad.addColorStop(0.5, "#777");
  grad.addColorStop(1, "#444");
  ctx.fillStyle = grad;
  D.rect(ctx, 0, 0, w, h);
  D.rect(ctx, 20, h, 10, 20, "#333");
  D.rect(ctx, 70, h, 10, 20, "#333");
  ctx.fillStyle = C.GUARDRAIL_REFLECT;
  D.rect(ctx, 45, 5, 10, 20);
  D.glow(ctx, 50, 15, 5, "rgba(255,0,0,0.5)");
};

const drawAirliner = (ctx) => {
  const baseScale = 4;
  ctx.fillStyle = "#050505";
  ctx.beginPath();
  ctx.ellipse(0, 0, 180 * baseScale, 25 * baseScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-40 * baseScale, 5 * baseScale);
  ctx.lineTo(-160 * baseScale, 30 * baseScale);
  ctx.lineTo(-150 * baseScale, 50 * baseScale);
  ctx.lineTo(-20 * baseScale, 20 * baseScale);
  ctx.moveTo(40 * baseScale, 5 * baseScale);
  ctx.lineTo(160 * baseScale, 30 * baseScale);
  ctx.lineTo(150 * baseScale, 50 * baseScale);
  ctx.lineTo(20 * baseScale, 20 * baseScale);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(140 * baseScale, -5 * baseScale);
  ctx.lineTo(170 * baseScale, -60 * baseScale);
  ctx.lineTo(180 * baseScale, -60 * baseScale);
  ctx.lineTo(175 * baseScale, -5 * baseScale);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(150 * baseScale, 5 * baseScale);
  ctx.lineTo(170 * baseScale, 20 * baseScale);
  ctx.lineTo(180 * baseScale, 20 * baseScale);
  ctx.lineTo(160 * baseScale, 5 * baseScale);
  ctx.fill();
  const drawEngineGlow = (x, y) => {
    D.glow(ctx, x, y, 15 * baseScale, "rgba(255, 100, 0, 0.6)");
    ctx.fillStyle = "#222";
    D.circle(ctx, x, y, 5 * baseScale, "#222");
  };
  drawEngineGlow(-80 * baseScale, 25 * baseScale);
  drawEngineGlow(-50 * baseScale, 20 * baseScale);
  drawEngineGlow(50 * baseScale, 20 * baseScale);
  drawEngineGlow(80 * baseScale, 25 * baseScale);
  ctx.fillStyle = "#fffae6";
  for (let i = -120; i < 120; i += 8) {
    if (Math.random() > 0.1) {
      D.rect(ctx, i * baseScale, -2 * baseScale, 4 * baseScale, 3 * baseScale);
    }
  }
  D.glow(
    ctx,
    -155 * baseScale,
    40 * baseScale,
    20 * baseScale,
    "rgba(255,0,0,0.8)"
  );
  D.circle(ctx, -155 * baseScale, 40 * baseScale, 4 * baseScale, "#ff0000");
  D.glow(
    ctx,
    155 * baseScale,
    40 * baseScale,
    20 * baseScale,
    "rgba(0,255,0,0.8)"
  );
  D.circle(ctx, 155 * baseScale, 40 * baseScale, 4 * baseScale, "#00ff00");
  if (Math.floor(Date.now() / 500) % 2 === 0) {
    D.glow(ctx, 0, 10 * baseScale, 40 * baseScale, "rgba(255,255,255,1)");
    D.circle(ctx, 0, 10 * baseScale, 8 * baseScale, "#fff");
    D.glow(
      ctx,
      175 * baseScale,
      -60 * baseScale,
      30 * baseScale,
      "rgba(255,255,255,1)"
    );
  }
};

// ==========================================
// 3. 导出 Level 2 资源定义
// ==========================================
export const LEVEL2_SPRITES = {
  playerCar: { w: 128, h: 64, draw: drawPixelMiataRear },
  // 新增：高精度对手车
  trafficCar: { w: 128, h: 64, draw: drawPixelTrafficCar },

  factoryHuge: { w: 1200, h: 800, draw: drawFactoryDetailed },
  dustParticle: {
    w: 32,
    h: 32,
    draw: (ctx) => {
      D.circle(ctx, 16, 16, 10, C.SMOKE_LIGHT);
      D.circle(ctx, 12, 18, 6, C.SMOKE_DARK);
    },
  },
  citySkyline: { w: 2048, h: 600, draw: drawCitySkyline },
  streetlight: { w: 60, h: 220, draw: drawStreetlight },
  neonSign: { w: 200, h: 100, draw: drawNeonSign },
  guardrail: { w: 100, h: 50, draw: drawGuardrail },
  airliner: { w: 400, h: 100, draw: drawAirliner },
};
