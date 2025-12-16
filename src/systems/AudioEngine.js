export const AudioEngine = {
  ctx: null,
  bgmNodes: [],
  isMuted: false,
  loopTimer: null,

  init() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContext();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch((e) => console.log("Audio resume failed:", e));
    }
  },

  playTone(freq, type, duration, vol = 0.1) {
    if (!this.ctx || this.isMuted) return;
    if (this.ctx.state === "suspended") this.ctx.resume();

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

  // --- 【修复关键】补全 UI 音效 ---
  sfxConfirm() {
    // 高音短促，表示确认
    this.playTone(600, "sine", 0.1, 0.1);
  },

  sfxCancel() {
    // 低音，表示返回或取消
    this.playTone(150, "square", 0.15, 0.1);
  },
  // -----------------------------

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

    if (this.loopTimer) {
      clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
  },

  playMusicSequence(sequence, tempo = 0.2, loop = true) {
    this.stopBGM();

    if (!this.ctx || this.isMuted) return;
    if (this.ctx.state === "suspended") this.ctx.resume();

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
      this.loopTimer = setTimeout(() => {
        this.playMusicSequence(sequence, tempo, true);
      }, sequence.length * tempo * 1000);
    }
  },

  playBGM(type) {
    if (type === "menu")
      this.playMusicSequence([330, 392, 330, 261, 330, 0], 0.2, true);
    else if (type === "normal")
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
    else if (type === "victory")
      this.playMusicSequence(
        [523, 0, 659, 0, 784, 0, 1046, 0, 784, 0, 1046, 0],
        0.15,
        false
      );
  },
};
