import * as THREE from "three";

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmNodes = [];
    this.isMuted = false;
    this.isInitialized = false;

    // 音乐状态
    this.isPlayingBGM = false;
    this.sequencerTimer = null;
    this.currentNote = 0;
  }

  // === 初始化 (必须在用户交互后调用) ===
  init() {
    if (this.isInitialized) return;

    const AudioContext = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContext();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.4; // 主音量
    this.masterGain.connect(this.ctx.destination);

    this.isInitialized = true;
    console.log("🔊 Audio Engine Initialized");
  }

  // 恢复音频上下文 (浏览器策略要求)
  resume() {
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  // === 核心：生成噪声缓冲 (用于爆炸、火焰) ===
  createNoiseBuffer() {
    if (!this.ctx) return null;
    const bufferSize = this.ctx.sampleRate * 2; // 2秒缓冲
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  // ==========================================================
  // 🎵 背景音乐 (BGM) - 激昂的工业电子风
  // ==========================================================
  playBossMusic() {
    if (!this.isInitialized || this.isPlayingBGM) return;
    this.resume();
    this.isPlayingBGM = true;

    // 简单的 16 步进音序器
    const tempo = 130; // BPM
    const noteDuration = 60 / tempo / 4;
    let step = 0;

    // Bassline Notes (Hz)
    const bassLine = [55, 55, 0, 55, 65, 0, 55, 0, 55, 55, 0, 55, 82, 0, 73, 0];
    // Lead Notes
    const leadLine = [0, 0, 220, 0, 0, 0, 220, 0, 0, 0, 261, 0, 0, 0, 196, 0];

    const playStep = () => {
      if (!this.isPlayingBGM) return;

      const time = this.ctx.currentTime;

      // 1. Bass (锯齿波，厚重)
      if (bassLine[step] > 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.value = bassLine[step];

        // 滤波器 (增加电子感)
        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(400, time);
        filter.frequency.exponentialRampToValueAtTime(100, time + 0.1);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        gain.gain.setValueAtTime(0.6, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 0.2);

        osc.start(time);
        osc.stop(time + 0.2);
      }

      // 2. Lead (方波，刺耳)
      if (leadLine[step] > 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "square";
        osc.frequency.value = leadLine[step];

        osc.connect(gain);
        gain.connect(this.masterGain);

        gain.gain.setValueAtTime(0.2, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 0.3);

        osc.start(time);
        osc.stop(time + 0.3);
      }

      // 3. Hi-hat (噪音)
      if (step % 2 === 0) {
        // 每两个步进
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.createNoiseBuffer();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        filter.type = "highpass";
        filter.frequency.value = 8000;

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        gain.gain.setValueAtTime(0.1, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 0.05);
        noise.start(time);
      }

      step = (step + 1) % 16;
      this.sequencerTimer = setTimeout(playStep, noteDuration * 1000);
    };

    playStep();
  }

  stopBGM() {
    this.isPlayingBGM = false;
    if (this.sequencerTimer) clearTimeout(this.sequencerTimer);
  }

  // ==========================================================
  // 🔊 音效 (SFX)
  // ==========================================================

  // 1. 玩家射击 (清脆的 Pew)
  playShoot() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(800, t);
    osc.frequency.exponentialRampToValueAtTime(100, t + 0.1);

    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  // 2. 换弹 (机械声)
  playReload() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // 咔
    const osc1 = this.ctx.createOscillator();
    const g1 = this.ctx.createGain();
    osc1.type = "square";
    osc1.frequency.setValueAtTime(150, t);
    g1.gain.setValueAtTime(0.2, t);
    g1.gain.exponentialRampToValueAtTime(0.01, t + 0.05);
    osc1.connect(g1);
    g1.connect(this.masterGain);
    osc1.start(t);
    osc1.stop(t + 0.05);

    // 嚓 (0.2秒后)
    setTimeout(() => {
      const osc2 = this.ctx.createOscillator();
      const g2 = this.ctx.createGain();
      osc2.type = "sawtooth";
      osc2.frequency.setValueAtTime(200, t + 0.2);
      osc2.frequency.linearRampToValueAtTime(300, t + 0.3);
      g2.gain.setValueAtTime(0.2, t + 0.2);
      g2.gain.linearRampToValueAtTime(0, t + 0.3);
      osc2.connect(g2);
      g2.connect(this.masterGain);
      osc2.start(t + 0.2);
      osc2.stop(t + 0.35);
    }, 200);
  }

  // 3. 爆炸 (低频噪音 + 冲击感)
  playExplosion(isMassive = false) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const duration = isMassive ? 1.5 : 0.5;

    // 噪音源
    const source = this.ctx.createBufferSource();
    source.buffer = this.createNoiseBuffer();

    // 滤波器 (让声音变闷，像爆炸)
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1000, t);
    filter.frequency.exponentialRampToValueAtTime(50, t + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(isMassive ? 1.5 : 0.8, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    source.start(t);
    source.stop(t + duration);
  }

  // 4. 激光 (高频颤音)
  playLaser() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(1500, t);
    osc.frequency.linearRampToValueAtTime(500, t + 0.5); // 下滑音

    gain.gain.setValueAtTime(0.2, t);
    gain.gain.linearRampToValueAtTime(0, t + 0.5);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.5);
  }

  // 5. 火箭发射 (咻~~)
  playRocketLaunch() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(200, t);
    osc.frequency.exponentialRampToValueAtTime(800, t + 0.5);

    // 混合一点噪音
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer();
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.5, t);
    noiseGain.gain.linearRampToValueAtTime(0, t + 0.5);

    osc.connect(gain);
    gain.connect(this.masterGain);
    noise.connect(noiseGain);
    noiseGain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.5);
    noise.start(t);
    noise.stop(t + 0.5);
  }

  // 6. 燃烧的声音 (Crackling Fire) - 随机触发
  playFireCrackle() {
    if (!this.ctx || Math.random() > 0.3) return; // 不是每次都播
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    // 短促的爆裂声
    osc.frequency.setValueAtTime(Math.random() * 500 + 100, t);
    gain.gain.setValueAtTime(0.1, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.05);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  // 7. Boss 沉重脚步 (Thump)
  playBossStep() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(80, t);
    osc.frequency.exponentialRampToValueAtTime(10, t + 0.2);

    gain.gain.setValueAtTime(0.8, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  // 8. 胜利音效 (Major Arpeggio)
  playVictory() {
    this.stopBGM();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C Major

    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = freq;

      const start = t + i * 0.1;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.3, start + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.01, start + 1.0);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 1.0);
    });
  }
}

export const audio = new AudioEngine();
