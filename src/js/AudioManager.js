// Lightweight AudioManager: looped chiptune-like background + controls
// Designed to be robust in environments where AudioContext isn't available.
export class AudioManager {
  constructor () {
    this._ctx = null;
    this._isPlaying = false;
    this._isMuted = false;
    this._masterGain = null;
    this._oscillators = []; // for scheduled pattern
    this._tempo = 120; // beats per minute - influences pattern speed
    this._stepInterval = null;
  }

  // Lazily create AudioContext and master gain
  _ensureContext () {
    if (this._ctx) return true;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      this._ctx = new Ctx();
      this._masterGain = this._ctx.createGain();
      this._masterGain.gain.value = 0.12; // default background level
      this._masterGain.connect(this._ctx.destination);
      return true;
    } catch (e) {
      // Audio not available in this environment
      this._ctx = null;
      return false;
    }
  }

  // Start the looping chiptune.
  start () {
    if (this._isMuted) return; // don't start when muted
    if (!this._ensureContext()) return;
    if (this._isPlaying) return;

    this._isPlaying = true;
    // Simple procedural 90s-style loop: bass pulse + lead arpeggio
    // We'll schedule a repeating interval that triggers short notes.
    const stepMs = (60 / this._tempo) * 250; // quarter-beat timing approx

    let step = 0;
    const ctx = this._ctx;

    const scheduleStep = () => {
      if (!this._isPlaying) return;
      // Bass on steps 0 and 8
      if (step % 8 === 0) {
        this._playPulse(110, 0.12, 0.18); // low bass
      } else if (step % 4 === 0) {
        this._playPulse(220, 0.06, 0.12); // sub-bass/higher
      }

      // Arpeggio pattern
      const notes = [440, 660, 880, 660];
      const note = notes[step % notes.length];
      this._playTone(note, 0.06, 0.14, 'square');

      step = (step + 1) % 16;
    };

    // Run immediately and then interval
    scheduleStep();
    this._stepInterval = setInterval(scheduleStep, stepMs);
  }

  // Stop the loop
  stop () {
    this._isPlaying = false;
    if (this._stepInterval) {
      clearInterval(this._stepInterval);
      this._stepInterval = null;
    }
    // stop any active oscillators
    if (this._oscillators && this._oscillators.length) {
      this._oscillators.forEach(o => {
        try { o.stop(); } catch (e) {}
      });
      this._oscillators = [];
    }
  }

  // Pause (alias to stop but keep context open)
  pause () {
    this.stop();
  }

  // Resume from paused state
  resume () {
    if (this._isMuted) return;
    this.start();
  }

  // Toggle mute state
  toggleMute () {
    this._isMuted = !this._isMuted;
    if (this._masterGain) {
      this._masterGain.gain.value = this._isMuted ? 0 : 0.12;
    }
    if (this._isMuted) this.stop();
    return this._isMuted;
  }

  // Internal: create a short percussive pulse (bass)
  _playPulse (freq = 110, gain = 0.1, duration = 0.18) {
    if (!this._ensureContext()) return;
    try {
      const ctx = this._ctx;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(freq, ctx.currentTime);
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      o.connect(g);
      g.connect(this._masterGain);
      o.start();
      // schedule stop
      o.stop(ctx.currentTime + duration + 0.02);
      // keep reference briefly
      this._oscillators.push(o);
      setTimeout(() => { this._oscillators = this._oscillators.filter(x => x !== o); }, (duration + 0.1) * 1000);
    } catch (e) {
      // ignore audio errors
    }
  }

  // Internal: play a short tone with a given waveform
  _playTone (freq = 440, gain = 0.06, duration = 0.12, type = 'square') {
    if (!this._ensureContext()) return;
    try {
      const ctx = this._ctx;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, ctx.currentTime);
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      o.connect(g);
      g.connect(this._masterGain);
      o.start();
      o.stop(ctx.currentTime + duration + 0.02);
      this._oscillators.push(o);
      setTimeout(() => { this._oscillators = this._oscillators.filter(x => x !== o); }, (duration + 0.1) * 1000);
    } catch (e) {
      // ignore
    }
  }
}
