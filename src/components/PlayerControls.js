import React, { useEffect, useRef } from "react";
import { PointerLockControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useGameStore } from "../stores/useGameStore";

export default function PlayerControls() {
  const controlsRef = useRef();
  const { camera } = useThree();
  const setIsPaused = useGameStore((state) => state.setIsPaused);

  useEffect(() => {
    // 将控制器实例存入 Store，让 App.js 的 GameUI 可以调用 .lock()
    if (controlsRef.current) {
      useGameStore.setState({ controls: controlsRef.current });
    }
  }, []);

  return (
    <PointerLockControls
      ref={controlsRef}
      camera={camera}
      selector="#root" // 强制指定锁定目标，增加稳定性
      // 【关键】当物理锁定成功：告诉游戏“继续”
      onLock={() => {
        console.log("Controls: LOCKED -> Resuming Game");
        setIsPaused(false);
      }}
      // 【关键】当物理解锁（ESC）：告诉游戏“暂停”
      onUnlock={() => {
        console.log("Controls: UNLOCKED -> Pausing Game");
        setIsPaused(true);
      }}
    />
  );
}
