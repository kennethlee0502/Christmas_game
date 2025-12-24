/*
 * MIDNIGHT RUN - AUDIO ENGINE V4 (Deep V8 & Speed Lines)
 * Changes: Low-Pass Filtered Engine, Smoother Waveforms
 */

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;

    // BGM System
    this.bgmTimerID = null;
    this.isPlaying = false;
    this.currentNoteIndex = 0;
    this.bgmNextNoteTime = 0;
    this.isHighTension = false;

    // Engine System
    this.engineNodes = [];
    this.isEngineRunning = false;

    // Global Volume
    this.volume = 0.5;
  }

  init() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContext();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;

      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  // ... (BGM 部分保持不变，为了节省篇幅省略，请保留原本的 BGM 代码) ...
  // ... 请保留 startBGM, setHighTensionMode, stopBGM, scheduler, advanceNote, playPatternStep ...
  // ... 以及 playSynthBass, playLeadSynth, playKick, playSnare, playHiHat ...

  // 如果你整个复制文件，请确保把 BGM 部分也拷进来。
  // 为方便，我把关键的 BGM 必须函数名留在这里占位，你合并时不要删掉它们：
  startBGM() {
    if (this.isPlaying || !this.ctx) return;
    this.isPlaying = true;
    this.isHighTension = false;
    this.init();
    this.currentNoteIndex = 0;
    this.bgmNextNoteTime = this.ctx.currentTime;
    this.scheduler();
  }

  setHighTensionMode(enable) {
    this.isHighTension = enable;
  }

  stopBGM() {
    this.isPlaying = false;
    clearTimeout(this.bgmTimerID);
  }

  scheduler() {
    while (this.bgmNextNoteTime < this.ctx.currentTime + 0.1) {
      this.playPatternStep(this.currentNoteIndex);
      this.advanceNote();
    }
    if (this.isPlaying)
      this.bgmTimerID = setTimeout(() => this.scheduler(), 25);
  }

  advanceNote() {
    const tempo = this.isHighTension ? 190 : 155;
    const secondsPerBeat = 60.0 / tempo;
    this.bgmNextNoteTime += 0.25 * secondsPerBeat;
    this.currentNoteIndex++;
    if (this.currentNoteIndex >= 256) this.currentNoteIndex = 0;
  }

  playPatternStep(index) {
    // ... (完全保留之前的 BGM 逻辑) ...
    // 为确保完整性，这里简写，请务必保留你 V3 版本里的 playPatternStep 逻辑
    const time = this.bgmNextNoteTime;
    let bassFreq = 0;
    const step = index % 16;
    let root = 73.42;
    if (index >= 64 && index < 128) root = 87.31;
    if (index >= 128 && index < 192) root = 65.41;
    if (index >= 192) root = 73.42;
    if (
      step === 0 ||
      step === 3 ||
      step === 6 ||
      step === 8 ||
      step === 11 ||
      step === 14
    )
      bassFreq = root;
    if (step === 2 || step === 10) bassFreq = root * 2;
    if (bassFreq > 0) this.playSynthBass(bassFreq, time);
    if (index % 4 === 0) this.playKick(time);
    if (index % 8 === 4) this.playSnare(time);
    if (index % 2 === 0) this.playHiHat(time);
    let leadNote = 0;
    const melStep = index % 32;
    if (index < 128) {
      if (melStep === 0) leadNote = root * 4;
      if (melStep === 6) leadNote = root * 6;
      if (melStep === 12) leadNote = root * 8;
      if (melStep === 18) leadNote = root * 6;
      if (melStep === 24) leadNote = root * 4;
    } else {
      if (index % 4 === 0)
        leadNote = root * 4 * (Math.random() > 0.5 ? 1.5 : 1);
      if (index % 4 === 2) leadNote = root * 8;
    }
    if (leadNote > 0) this.playLeadSynth(leadNote, time);
  }

  // --- Helper Instruments (Keep these) ---
  playSynthBass(freq, time) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    osc.type = "sawtooth";
    osc.frequency.value = freq;
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(600, time);
    filter.Q.value = 2;
    filter.frequency.exponentialRampToValueAtTime(100, time + 0.2);
    gain.gain.setValueAtTime(0.4, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.2);
  }

  playLeadSynth(freq, time) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(freq, time);
    osc.frequency.linearRampToValueAtTime(freq + 5, time + 0.1);
    gain.gain.setValueAtTime(0.1, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.3);
  }

  playKick(time) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.5);
    gain.gain.setValueAtTime(0.8, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.5);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.5);
  }

  playSnare(time) {
    const bufferSize = this.ctx.sampleRate * 0.1;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 1000;
    gain.gain.setValueAtTime(0.4, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(time);
  }

  playHiHat(time) {
    const bufferSize = this.ctx.sampleRate * 0.05;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 5000;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.15, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(time);
  }

  // ==========================================
  // PART 2: ENGINE (Deep & Muffled Version)
  // ==========================================
  startEngine() {
    if (this.isEngineRunning || !this.ctx) return;
    this.isEngineRunning = true;
    this.engineNodes = [];

    // 使用 3 个振荡器：
    // 1. Triangle (Sub Bass): 提供厚度，不刺耳
    // 2. Triangle (Body): 主体声音
    // 3. Sawtooth (Texture): 提供一点点机械感，但会被过滤
    const configs = [
      { type: "triangle", detune: 0.5, freqMult: 0.5 }, // Sub
      { type: "triangle", detune: 1.0, freqMult: 1.0 }, // Body
      { type: "sawtooth", detune: 1.01, freqMult: 1.0 }, // Texture
    ];

    configs.forEach((cfg) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter(); // 【关键】低通滤波器

      osc.type = cfg.type;
      osc.frequency.value = 60 * cfg.freqMult; // 基础频率更低 (60Hz)

      // 【关键】Lowpass Filter: 削弱高频，去刺耳
      filter.type = "lowpass";
      filter.frequency.value = 300; // 默认只让 300Hz 以下通过，声音闷闷的

      gain.gain.value = 0.05; // 初始音量

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start();

      this.engineNodes.push({ osc, gain, filter, baseMult: cfg.freqMult });
    });
  }

  updateEngine(speedRatio) {
    if (!this.isEngineRunning) return;

    // Pitch Logic: 频率爬升幅度减小
    // 之前是 70 -> 400Hz (太尖了)
    // 现在是 60 -> 180Hz (保持低沉)
    const baseFreq = 60 + speedRatio * 120;

    // Filter Logic: 随着速度加快，稍微打开一点点滤波器，增加一点点亮度，但不要太多
    const filterFreq = 300 + speedRatio * 400; // Max 700Hz

    this.engineNodes.forEach((node) => {
      const now = this.ctx.currentTime;
      node.osc.frequency.setTargetAtTime(baseFreq * node.baseMult, now, 0.1);
      node.filter.frequency.setTargetAtTime(filterFreq, now, 0.1);

      // 音量随速度微涨
      const vol = 0.05 + speedRatio * 0.08;
      node.gain.gain.setTargetAtTime(vol, now, 0.1);
    });
  }

  stopEngine() {
    this.engineNodes.forEach((node) => {
      node.gain.gain.exponentialRampToValueAtTime(
        0.001,
        this.ctx.currentTime + 0.5
      );
      node.osc.stop(this.ctx.currentTime + 0.5);
    });
    this.engineNodes = [];
    this.isEngineRunning = false;
  }

  // ==========================================
  // PART 3: SFX (保留之前的逻辑)
  // ==========================================

  playStartSound() {
    // 修复之前的 null 错误
    if (!this.ctx) this.init();
    if (!this.ctx) return;
    this.playTone(80, "triangle", 0.8, 0, 0.6); // 用 Triangle 更柔和
    this.playSnare(this.ctx.currentTime);
  }

  playCollision() {
    if (!this.ctx) return;
    this.playTone(50, "square", 0.4, 0, 0.8);
    // Noise Burst
    const bufferSize = this.ctx.sampleRate * 0.5;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.8, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.4);
    noise.connect(gain);
    gain.connect(this.masterGain);
    noise.start();
  }

  playOvertake() {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 0.4;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(600, this.ctx.currentTime);
    filter.frequency.linearRampToValueAtTime(3000, this.ctx.currentTime + 0.2);
    filter.frequency.linearRampToValueAtTime(600, this.ctx.currentTime + 0.4);
    filter.Q.value = 5;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(1.2, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.4);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start();
  }

  playFailureTheme() {
    if (!this.ctx) this.init();
    const now = this.ctx.currentTime;
    const notes = [146.83, 123.47, 110.0, 98.0];
    notes.forEach((freq, i) => {
      this.playTone(freq, "triangle", 1.0, i * 0.5, 0.4);
    });
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = 36.71;
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.linearRampToValueAtTime(0, now + 4.0);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 4.0);
  }

  playVictory() {
    this.playTone(523.25, "square", 0.2, 0, 0.5);
    this.playTone(659.25, "square", 0.2, 0.15, 0.5);
    this.playTone(783.99, "square", 0.2, 0.3, 0.5);
    this.playTone(1046.5, "square", 1.0, 0.45, 0.5);
  }

  playClick() {
    this.playTone(1200, "square", 0.05, 0, 0.2);
  }

  playTone(freq, type, duration, delay = 0, volume = 0.5) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime + delay);
    gain.gain.setValueAtTime(0, this.ctx.currentTime + delay);
    gain.gain.linearRampToValueAtTime(
      volume,
      this.ctx.currentTime + delay + 0.05
    );
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      this.ctx.currentTime + delay + duration
    );
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(this.ctx.currentTime + delay);
    osc.stop(this.ctx.currentTime + delay + duration);
  }
}

const audioEngine = new AudioEngine();
export default audioEngine;
