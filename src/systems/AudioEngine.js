// src/systems/AudioEngine.js

// 频率表
const N = {
  A2: 110.0,
  B2: 123.47,
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
  B5: 987.77,
  C6: 1046.5,
  D6: 1174.7,
  E6: 1318.5,
  x: 0,
};

// 乐谱
const SONGS = {
  menu: {
    tempo: 0.2,
    melody: [
      N.A4,
      N.A4,
      N.E4,
      N.E4,
      N.F4,
      N.E4,
      N.D4,
      N.C4,
      N.B3,
      N.C4,
      N.D4,
      N.E4,
      N.C4,
      N.B3,
      N.A3,
      N.x,
      N.A4,
      N.A4,
      N.E4,
      N.E4,
      N.F4,
      N.E4,
      N.D4,
      N.C4,
      N.B3,
      N.C4,
      N.D4,
      N.E4,
      N.C4,
      N.B3,
      N.A3,
      N.x,
    ],
    bass: [
      N.A2,
      N.x,
      N.A2,
      N.x,
      N.F2,
      N.x,
      N.E2,
      N.x,
      N.D2,
      N.x,
      N.D2,
      N.x,
      N.E2,
      N.x,
      N.E2,
      N.x,
      N.A2,
      N.x,
      N.A2,
      N.x,
      N.F2,
      N.x,
      N.E2,
      N.x,
      N.D2,
      N.x,
      N.E2,
      N.x,
      N.A2,
      N.E2,
      N.A2,
      N.x,
    ],
  },
  intro_party: {
    tempo: 0.12,
    melody: [
      N.E5,
      N.x,
      N.E5,
      N.x,
      N.E5,
      N.x,
      N.G5,
      N.x,
      N.C5,
      N.x,
      N.D5,
      N.x,
      N.E5,
      N.x,
      N.x,
      N.x,
      N.A5,
      N.x,
      N.A5,
      N.x,
      N.G5,
      N.x,
      N.G5,
      N.x,
      N.F5,
      N.x,
      N.D5,
      N.x,
      N.C5,
      N.x,
      N.x,
      N.x,
    ],
    bass: [
      N.C3,
      N.C3,
      N.E3,
      N.G3,
      N.A3,
      N.x,
      N.G3,
      N.x,
      N.C3,
      N.C3,
      N.E3,
      N.G3,
      N.F3,
      N.x,
      N.D3,
      N.x,
      N.F3,
      N.F3,
      N.A3,
      N.C4,
      N.E3,
      N.E3,
      N.G3,
      N.B3,
      N.D3,
      N.D3,
      N.F3,
      N.A3,
      N.C3,
      N.G2,
      N.C3,
      N.x,
    ],
  },
  intro_tense: {
    tempo: 0.25,
    melody: [
      N.A4,
      N.x,
      N.x,
      N.x,
      N.E4,
      N.x,
      N.x,
      N.x,
      N.F4,
      N.x,
      N.x,
      N.x,
      N.D4,
      N.x,
      N.x,
      N.x,
    ],
    bass: [
      N.A2,
      N.A2,
      N.A2,
      N.A2,
      N.F2,
      N.F2,
      N.F2,
      N.F2,
      N.D2,
      N.D2,
      N.D2,
      N.D2,
      N.E2,
      N.E2,
      N.E2,
      N.E2,
    ],
  },
  normal: {
    tempo: 0.18,
    melody: [
      N.E5,
      N.E5,
      N.E5,
      N.x,
      N.E5,
      N.E5,
      N.E5,
      N.x,
      N.E5,
      N.G5,
      N.C5,
      N.D5,
      N.E5,
      N.x,
      N.x,
      N.x,
      N.F5,
      N.F5,
      N.F5,
      N.F5,
      N.F5,
      N.E5,
      N.E5,
      N.E5,
      N.E5,
      N.D5,
      N.D5,
      N.E5,
      N.D5,
      N.x,
      N.G5,
      N.x,
    ],
    bass: [
      N.C3,
      N.x,
      N.G3,
      N.x,
      N.C3,
      N.x,
      N.G3,
      N.x,
      N.C3,
      N.x,
      N.G3,
      N.x,
      N.C3,
      N.x,
      N.E3,
      N.G3,
      N.F3,
      N.x,
      N.C3,
      N.x,
      N.C3,
      N.x,
      N.G3,
      N.x,
      N.G3,
      N.x,
      N.G3,
      N.x,
      N.G3,
      N.x,
      N.G3,
      N.x,
    ],
  },
  race: {
    tempo: 0.13,
    melody: [
      N.E4,
      N.E4,
      N.x,
      N.G4,
      N.E4,
      N.D4,
      N.C4,
      N.D4,
      N.E4,
      N.E4,
      N.G4,
      N.A4,
      N.G4,
      N.E4,
      N.D4,
      N.C4,
      N.A4,
      N.A4,
      N.C5,
      N.A4,
      N.G4,
      N.E4,
      N.D4,
      N.C4,
      N.D4,
      N.D4,
      N.E4,
      N.D4,
      N.C4,
      N.x,
      N.G3,
      N.x,
    ],
    bass: [
      N.C3,
      N.C3,
      N.C3,
      N.C3,
      N.F3,
      N.F3,
      N.F3,
      N.F3,
      N.G3,
      N.G3,
      N.G3,
      N.G3,
      N.C3,
      N.C3,
      N.G2,
      N.G2,
      N.A2,
      N.A2,
      N.A2,
      N.A2,
      N.F2,
      N.F2,
      N.F2,
      N.F2,
      N.G2,
      N.G2,
      N.G2,
      N.G2,
      N.C3,
      N.x,
      N.C3,
      N.x,
    ],
  },
  boss: {
    tempo: 0.14,
    melody: [
      N.G4,
      N.F4,
      N.G4,
      N.E4,
      N.G4,
      N.F4,
      N.G4,
      N.E4,
      N.G4,
      N.F4,
      N.G4,
      N.E4,
      N.B4,
      N.A4,
      N.B4,
      N.G4,
    ],
    bass: [
      N.E3,
      N.x,
      N.E3,
      N.x,
      N.E3,
      N.x,
      N.E3,
      N.x,
      N.C3,
      N.x,
      N.C3,
      N.x,
      N.B3,
      N.x,
      N.B3,
      N.x,
    ],
  },
  victory: {
    tempo: 0.15,
    melody: [
      N.C5,
      N.F5,
      N.F5,
      N.G5,
      N.F5,
      N.E5,
      N.D5,
      N.D5,
      N.D5,
      N.G5,
      N.G5,
      N.A5,
      N.G5,
      N.F5,
      N.E5,
      N.C5,
      N.C5,
      N.A5,
      N.A5,
      N.B5,
      N.A5,
      N.G5,
      N.F5,
      N.D5,
      N.C5,
      N.C5,
      N.D5,
      N.G5,
      N.E5,
      N.F5,
      N.x,
      N.x,
    ],
    bass: [
      N.F3,
      N.x,
      N.F3,
      N.x,
      N.G3,
      N.x,
      N.G3,
      N.x,
      N.G3,
      N.x,
      N.G3,
      N.x,
      N.C3,
      N.x,
      N.C3,
      N.x,
      N.A3,
      N.x,
      N.A3,
      N.x,
      N.D3,
      N.x,
      N.D3,
      N.x,
      N.C3,
      N.x,
      N.C3,
      N.x,
      N.C3,
      N.x,
      N.F3,
      N.x,
    ],
  },
};

export const AudioEngine = {
  ctx: null,
  isMuted: false,
  loopTimer: null,
  activeNodes: [],

  init() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContext();
    }
    if (this.ctx.state === "suspended") {
      const resumeHandler = () => {
        this.ctx.resume();
        window.removeEventListener("keydown", resumeHandler);
        window.removeEventListener("click", resumeHandler);
      };
      window.addEventListener("keydown", resumeHandler);
      window.addEventListener("click", resumeHandler);
    }
  },

  playTone(freq, type, duration, vol = 0.1, ramp = "exp") {
    if (!this.ctx || this.isMuted) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    if (ramp === "exp")
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        this.ctx.currentTime + duration
      );
    else gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
    this._trackNode(osc);
  },

  playNoise(duration, vol = 0.2) {
    if (!this.ctx || this.isMuted) return;
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1000;
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.01,
      this.ctx.currentTime + duration
    );
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start();
    this._trackNode(noise);
  },

  playBell(freq, duration = 0.5) {
    if (!this.ctx || this.isMuted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t);
    const overtone = this.ctx.createOscillator();
    overtone.type = "sine";
    overtone.frequency.setValueAtTime(freq * 2.5, t);
    const oscGain = this.ctx.createGain();
    const overGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.1, t);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    overGain.gain.setValueAtTime(0.05, t);
    overGain.gain.exponentialRampToValueAtTime(0.001, t + duration * 0.5);
    osc.connect(oscGain);
    overtone.connect(overGain);
    oscGain.connect(this.ctx.destination);
    overGain.connect(this.ctx.destination);
    osc.start();
    overtone.start();
    osc.stop(t + duration);
    overtone.stop(t + duration);
  },

  // SFX
  sfxConfirm() {
    this.playTone(880, "sine", 0.1, 0.1);
  },
  sfxCancel() {
    this.playTone(220, "square", 0.15, 0.1);
  },
  sfxTyping() {
    if (Math.random() > 0.5) this.playTone(1200, "square", 0.03, 0.05);
  },
  sfxJump() {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(300, this.ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.1);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.1);
  },
  sfxDoubleJump() {
    this.sfxJump();
    setTimeout(() => this.sfxJump(), 80);
  },
  sfxLand() {
    this.playNoise(0.05, 0.1);
  },
  sfxShoot() {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1500, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(
      200,
      this.ctx.currentTime + 0.15
    );
    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.15);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.15);
  },
  sfxHit() {
    this.playNoise(0.2, 0.2);
    this.playTone(100, "sawtooth", 0.3, 0.2);
  },
  sfxHeal() {
    const t = 0.08;
    this.playTone(N.C5, "sine", 0.3, 0.1);
    setTimeout(() => this.playTone(N.E5, "sine", 0.3, 0.1), t * 1000);
    setTimeout(() => this.playTone(N.G5, "sine", 0.3, 0.1), t * 2 * 1000);
    setTimeout(() => this.playBell(N.C6, 0.6), t * 3 * 1000);
  },
  sfxPowerUp() {
    this.playTone(N.A4, "square", 0.1, 0.1);
    setTimeout(() => this.playTone(N.B4, "square", 0.1, 0.1), 100);
    setTimeout(() => this.playTone(N.C5, "square", 0.1, 0.1), 200);
    setTimeout(() => this.playNoise(0.5, 0.1), 300);
  },
  sfxBossShoot() {
    this.playTone(100, "triangle", 0.3, 0.1, "linear");
  },
  sfxUltimate() {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(200, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(800, this.ctx.currentTime + 1.0);
    gain.gain.value = 0.15;
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 1.0);
  },
  sfxExplosion() {
    this.playNoise(0.4, 0.3);
  },

  sfxEngine(speedRatio) {
    if (!this.ctx || this.isMuted) return;
    if (Math.random() > 0.9) this.playNoise(0.1, 0.05 + speedRatio * 0.1);
  },
  sfxSkid() {
    this.playNoise(0.2, 0.3);
  },

  stopBGM() {
    if (this.loopTimer) {
      clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
    this.activeNodes.forEach((node) => {
      try {
        node.stop();
        node.disconnect();
      } catch (e) {}
    });
    this.activeNodes = [];
  },
  _trackNode(node) {
    this.activeNodes.push(node);
    if (this.activeNodes.length > 50) this.activeNodes.shift();
  },
  playBGM(type) {
    this.stopBGM();
    if (!this.ctx || this.isMuted) return;
    if (this.ctx.state === "suspended") this.ctx.resume();

    const song = SONGS[type];
    if (!song) return;

    let beat = 0;
    const totalBeats = song.melody.length;
    const playBeat = () => {
      if (this.isMuted) return;
      const t = this.ctx.currentTime;
      const melNote = song.melody[beat];
      if (melNote > 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(melNote, t);
        gain.gain.setValueAtTime(0.03, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + song.tempo);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + song.tempo);
        this._trackNode(osc);
      }
      if (song.bass && song.bass[beat] > 0) {
        const oscB = this.ctx.createOscillator();
        const gainB = this.ctx.createGain();
        oscB.type = "triangle";
        oscB.frequency.setValueAtTime(song.bass[beat], t);
        gainB.gain.setValueAtTime(0.05, t);
        gainB.gain.linearRampToValueAtTime(0, t + song.tempo);
        oscB.connect(gainB);
        gainB.connect(this.ctx.destination);
        oscB.start(t);
        oscB.stop(t + song.tempo);
        this._trackNode(oscB);
      }
      if (
        type !== "boss" &&
        type !== "intro_tense" &&
        type !== "race" &&
        beat % 4 === 0
      ) {
        this.playBell(N.C6 + (Math.random() > 0.5 ? N.E6 : 0), 0.3);
      }
      beat = (beat + 1) % totalBeats;
      this.loopTimer = setTimeout(playBeat, song.tempo * 1000);
    };
    playBeat();
  },
};
