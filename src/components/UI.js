import React from "react";
import { useGameStore } from "../stores/useGameStore";

const getHpColor = (hp) => {
  if (hp > 50) return "#00ff00"; // 绿
  if (hp > 20) return "#ffaa00"; // 橘
  return "#ff0000"; // 红
};

export default function UI() {
  const hp = useGameStore((state) => state.hp);
  const ammo = useGameStore((state) => state.ammo);
  const totalAmmo = useGameStore((state) => state.totalAmmo);
  const boss = useGameStore((state) => state.enemies?.["boss"]);
  const gameState = useGameStore((state) => state.gameState);
  const bossPhase = useGameStore((state) => state.bossPhase);

  // 如果游戏结束（胜利或失败），为了不遮挡菜单，可以隐藏部分UI，或者保持显示
  // 这里我们选择一直显示，除非你想隐藏
  if (gameState === "menu") return null;

  const playerBarColor = getHpColor(hp);

  return (
    <div style={containerStyle}>
      {/* --- Boss 血条 --- */}
      {boss && boss.hp > 0 && (
        <div style={bossContainerStyle}>
          {/* ★★★ 修改这里：使用三元运算符判断名字 ★★★ */}
          <div style={bossNameStyle}>
            BOSS: {bossPhase === 2 ? "宇宙顽皮大魔王豆丁号" : "YETI-OMEGA"}
          </div>

          <div style={bossBarBgStyle}>
            <div
              style={{
                ...bossBarFillStyle,
                width: `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`,
                // (可选) 如果你想让第二阶段血条变色，可以加这一行：
                backgroundColor: bossPhase === 2 ? "#FF0000" : "orange",
              }}
            />
          </div>
        </div>
      )}
      {/* --- 玩家血条 --- */}
      <div style={statusContainerStyle}>
        <div style={textStyle}>HP</div>
        <div style={playerBarBgStyle}>
          <div
            style={{
              ...playerBarFillStyle,
              width: `${Math.max(0, hp)}%`,
              background: playerBarColor,
              boxShadow: `0 0 10px ${playerBarColor}`,
            }}
          />
        </div>
      </div>

      {/* 准星 */}
      <div style={crosshairStyle}>+</div>

      {/* 弹药 */}
      <div style={ammoContainerStyle}>
        <div style={{ fontSize: "3rem", fontWeight: "bold" }}>{ammo}</div>
        <div style={{ fontSize: "1.5rem", color: "#aaa" }}>/ {totalAmmo}</div>
      </div>
    </div>
  );
}

// === 样式 ===
const containerStyle = {
  position: "absolute",
  top: 0,
  left: 0,
  width: "100%",
  height: "100%",
  pointerEvents: "none",
  fontFamily: "monospace",
  userSelect: "none",
  zIndex: 100, // <--- 关键修复：确保UI在最上层
};

const bossContainerStyle = {
  position: "absolute",
  top: "20px",
  left: "50%",
  transform: "translateX(-50%)",
  width: "600px",
  display: "flex",
  flexDirection: "column",
  gap: "5px",
};
const bossNameStyle = {
  color: "red",
  fontSize: "24px",
  fontWeight: "bold",
  textAlign: "center",
  textShadow: "0 0 10px red",
};
const bossBarBgStyle = {
  width: "100%",
  height: "20px",
  background: "#220000",
  border: "2px solid #550000",
};
const bossBarFillStyle = {
  height: "100%",
  background: "red",
  transition: "width 0.2s ease-out",
};

const statusContainerStyle = {
  position: "absolute",
  bottom: "30px",
  left: "30px",
  width: "300px",
};
const textStyle = {
  color: "white",
  fontSize: "24px",
  fontWeight: "bold",
  textShadow: "2px 2px 0 #000",
  marginBottom: "5px",
};
const playerBarBgStyle = {
  width: "100%",
  height: "20px",
  background: "#333",
  border: "2px solid white",
};
const playerBarFillStyle = {
  height: "100%",
  transition: "width 0.3s ease, background-color 0.3s ease",
};
const crosshairStyle = {
  position: "absolute",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  color: "lime",
  fontSize: "30px",
};
const ammoContainerStyle = {
  position: "absolute",
  bottom: "30px",
  right: "30px",
  color: "cyan",
  textAlign: "right",
};
