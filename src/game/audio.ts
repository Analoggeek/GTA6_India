// ===== core/audio =====
export class GameAudio {
  context: AudioContext | null = null; master: GainNode | null = null; enabled = true; volume = .35;
  siren: OscillatorNode | null = null; sirenGain: GainNode | null = null;
  unlock() {
    if (!this.enabled) return;
    try {
      if (!this.context) { const Constructor = window.AudioContext || window.webkitAudioContext; this.context = new Constructor(); this.master = this.context.createGain(); this.master.gain.value = this.volume; this.master.connect(this.context.destination); }
      if (this.context.state === 'suspended') void this.context.resume().catch(() => {});
    } catch { this.context = null; }
  }
  beep(frequency: number, duration: number, shape: OscillatorType = 'sine', strength = .2) {
    if (!this.enabled) return;
    try {
      this.unlock(); if (!this.context || !this.master) return;
      const t = this.context.currentTime, osc = this.context.createOscillator(), gain = this.context.createGain();
      osc.type = shape; osc.frequency.setValueAtTime(frequency, t); gain.gain.setValueAtTime(strength, t); gain.gain.exponentialRampToValueAtTime(.001, t + duration);
      osc.connect(gain); gain.connect(this.master); osc.start(t); osc.stop(t + duration);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    } catch { /* Audio stays silent when it is blocked. */ }
  }
  horn() { this.beep(420, .3, 'sawtooth', .12); this.beep(335, .3, 'sine', .15); }
  shot(rifle = false) { this.beep(rifle ? 105 : 145, .13, 'sawtooth', .34); this.beep(760, .035, 'square', .07); }
  hit() { this.beep(78, .14, 'triangle', .22); }
  reload() { this.beep(320, .08, 'square', .04); }
  updateSiren(time: number, active: boolean) {
    try {
      if (!this.context || !this.master || !this.enabled) active = false;
      if (active && !this.siren && this.context && this.master) {
        this.siren = this.context.createOscillator(); this.siren.type = 'triangle'; this.sirenGain = this.context.createGain(); this.sirenGain.gain.value = .07;
        this.siren.connect(this.sirenGain); this.sirenGain.connect(this.master); this.siren.start();
      }
      if (this.siren && this.context && this.sirenGain) { this.siren.frequency.setTargetAtTime(750 + Math.sin(time * 4) * 150, this.context.currentTime, .04); this.sirenGain.gain.setTargetAtTime(active ? .07 : 0, this.context.currentTime, .12); }
    } catch { /* Siren is optional. */ }
  }
  setVolume(value: number) { this.volume = value; if (this.master && this.context) this.master.gain.setTargetAtTime(this.enabled ? value : 0, this.context.currentTime, .1); }
  setEnabled(enabled: boolean) { this.enabled = enabled; this.setVolume(this.volume); if (enabled) this.unlock(); }
  dispose() { try { this.siren?.stop(); void this.context?.close().catch(() => {}); } catch { /* Already closed. */ } }
}