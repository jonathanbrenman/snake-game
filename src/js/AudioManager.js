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
    // Scheduler internals
    this._schedulerId = null;
    this._scheduleLookahead = 0.1; // seconds to schedule ahead
    this._scheduleIntervalMs = 25; // ms timer for scheduler
    this._nextNoteTime = 0; // next note time in ctx.currentTime
    this._currentStep = 0;
    // Simple patterns
    this._bassPattern = [110, 0, 110, 0, 82, 0, 82, 0];
    this._arpPattern = [440, 660, 880, 660];
  }

  // Lazily create AudioContext and master gain
  _ensureContext () {
    if (this._ctx) return true;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      this._ctx = new Ctx();
      this._masterGain = this._ctx.createGain();
      // Bump default background level for higher audible volume; keep conservative headroom
      this._masterGain.gain.value = 0.22; // default background level (was 0.12)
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
    // initialize scheduler
    const ctx = this._ctx;
    this._nextNoteTime = ctx.currentTime + 0.05;
    this._currentStep = 0;

    // Scheduler loop: schedules notes ahead of time using AudioContext time
    this._schedulerId = setInterval(() => {
      try {
        const now = this._ctx.currentTime;
        while (this._nextNoteTime < now + this._scheduleLookahead) {
          this._scheduleStep(this._currentStep, this._nextNoteTime);
          // advance step according to tempo (16th notes base)
          const secondsPerBeat = 60.0 / this._tempo;
          const stepDuration = secondsPerBeat / 4; // 16th note
          this._nextNoteTime += stepDuration;
          this._currentStep = (this._currentStep + 1) % 16;
        }
      } catch (e) {
        // scheduler error - stop scheduling to avoid spamming
      }
    }, this._scheduleIntervalMs);
  }

  // Stop the loop
  stop () {
    this._isPlaying = false;
    if (this._schedulerId) {
      clearInterval(this._schedulerId);
      this._schedulerId = null;
    }
    // stop any active oscillators
    if (this._oscillators && this._oscillators.length) {
      this._oscillators.forEach(o => {
        try { o.stop(0); } catch (e) { }
      });
      this._oscillators = [];
    }
  }

  // Pause (alias to stop but keep context open)
  pause () {
    // keep context open but stop scheduling and active sounds
    if (!this._isPlaying) return;
    this._isPlaying = false;
    if (this._schedulerId) {
      clearInterval(this._schedulerId);
      this._schedulerId = null;
    }
    // gently ramp down master gain
    try {
      if (this._masterGain && this._ctx) {
        const t = this._ctx.currentTime;
        this._masterGain.gain.cancelScheduledValues(t);
        this._masterGain.gain.setValueAtTime(this._masterGain.gain.value, t);
        this._masterGain.gain.linearRampToValueAtTime(0.0001, t + 0.05);
      }
    } catch (e) { }
  }

  // Resume from paused state
  resume () {
    if (this._isMuted) return;
    // ramp master gain back up and restart scheduler
    try {
      if (!this._ensureContext()) return;
      const t = this._ctx.currentTime;
      if (this._masterGain) {
        this._masterGain.gain.cancelScheduledValues(t);
        this._masterGain.gain.setValueAtTime(this._masterGain.gain.value || 0.0001, t);
        this._masterGain.gain.linearRampToValueAtTime(0.12, t + 0.06);
      }
    } catch (e) { }
    this.start();
  }

  // Toggle mute state. If allowStart is false, unmuting will not auto-resume playback.
  // allowStart: boolean (default true) - whether to resume/start audio when unmuting
  toggleMute (allowStart = true) {
    this._isMuted = !this._isMuted;
    try {
      if (this._masterGain && this._ctx) {
        const t = this._ctx.currentTime;
        this._masterGain.gain.cancelScheduledValues(t);
        const target = this._isMuted ? 0.0001 : (this._desiredVolume || 0.22);
        this._masterGain.gain.setValueAtTime(this._masterGain.gain.value || (this._isMuted ? (this._desiredVolume || 0.22) : 0.0001), t);
        this._masterGain.gain.linearRampToValueAtTime(target, t + 0.08);
      }
    } catch (e) { }
    if (this._isMuted) {
      this.stop();
    } else {
      // Only resume/start audio if caller allows it (e.g., game is not paused)
      if (allowStart) this.resume();
    }
    return this._isMuted;
  }

  // Public API: set master volume in range [0..1]. Applies a smooth ramp.
  setVolume (v) {
    try {
      const vol = Math.max(0, Math.min(1, Number(v) || 0));
      this._desiredVolume = vol * 0.9; // leave some headroom under full scale
      if (!this._ensureContext()) return this._desiredVolume;
      const t = this._ctx.currentTime;
      if (!this._masterGain) return this._desiredVolume;
      this._masterGain.gain.cancelScheduledValues(t);
      // if currently muted, don't immediately ramp audible volume
      if (this._isMuted) {
        // just remember desired volume
        return this._desiredVolume;
      }
      // ramp smoothly to new level over 80ms
      const current = this._masterGain.gain.value || 0.0001;
      this._masterGain.gain.setValueAtTime(current, t);
      this._masterGain.gain.linearRampToValueAtTime(this._desiredVolume, t + 0.08);
      return this._desiredVolume;
    } catch (e) { return null; }
  }

  getVolume () {
    return (this._desiredVolume == null) ? 0.22 : this._desiredVolume;
  }

  // Internal: create a short percussive pulse (bass)
  _playPulse (freq = 110, gain = 0.1, duration = 0.18) {
    // legacy helper left for compatibility - schedule immediate pulse
    if (!this._ensureContext()) return;
    try {
      const now = this._ctx.currentTime;
      this._scheduleTone(freq, gain, duration, 'sawtooth', now);
    } catch (e) { }
  }

  // Internal: play a short tone with a given waveform
  _playTone (freq = 440, gain = 0.06, duration = 0.12, type = 'square') {
    // legacy helper - schedule immediate tone
    if (!this._ensureContext()) return;
    try {
      const now = this._ctx.currentTime;
      this._scheduleTone(freq, gain, duration, type, now);
    } catch (e) { }
  }

  // Internal: schedule a tone at a specific AudioContext time
  _scheduleTone (freq, peakGain, duration, type = 'square', when) {
    if (!this._ensureContext()) return;
    try {
      const ctx = this._ctx;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, when);
      // envelope
      const attack = Math.min(0.02, duration * 0.2);
      const release = Math.min(0.04, duration * 0.4);
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peakGain), when + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, when + duration + release);
      o.connect(g);
      g.connect(this._masterGain);
      o.start(when);
      o.stop(when + duration + release + 0.02);
      this._oscillators.push(o);
      // cleanup after stop
      setTimeout(() => { this._oscillators = this._oscillators.filter(x => x !== o); }, (duration + release + 0.1) * 1000);
    } catch (e) { }
  }

  // schedule a single step (called by scheduler)
  _scheduleStep (stepIndex, when) {
    // bass on 16-step grid
    const bassNote = this._bassPattern[stepIndex % this._bassPattern.length];
    if (bassNote && bassNote > 0) {
      this._scheduleTone(bassNote, 0.14, 0.14, 'sine', when);
    }
    // arpeggio on every other step
    if (stepIndex % 2 === 0) {
      const arpNote = this._arpPattern[(stepIndex / 2) % this._arpPattern.length];
      if (arpNote) this._scheduleTone(arpNote, 0.06, 0.12, 'square', when + 0.01);
    }
  }
}
