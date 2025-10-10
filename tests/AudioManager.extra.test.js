import { AudioManager } from '../src/js/AudioManager.js';

class MockGain {
  constructor() { this.gain = { value: 1, cancelScheduledValues: () => {}, setValueAtTime: () => {}, linearRampToValueAtTime: () => {} }; }
  connect() {}
}
class MockOscillator {
  constructor() { this.type = 'sine'; this.frequency = { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }; }
  connect() {}
  start() {}
  stop() {}
}
class MockCtx {
  constructor() {
    this.currentTime = 0;
    this.destination = {};
  }
  createGain() { return new MockGain(); }
  createOscillator() { return new MockOscillator(); }
}

beforeAll(() => {
  global.AudioContext = MockCtx;
  global.webkitAudioContext = MockCtx;
});

test('AudioManager scheduling and helpers', () => {
  const a = new AudioManager();
  expect(a._ensureContext()).toBe(true);
  // call internal scheduling helpers (best-effort)
  a._playPulse(110, 0.1, 0.05);
  a._playTone(440, 0.05, 0.06, 'square');
  a._scheduleTone(440, 0.05, 0.06, 'sine', a._ctx.currentTime);
  a._scheduleStep(0, a._ctx.currentTime);
  // start and stop the scheduler loop
  a.start();
  expect(a._isPlaying).toBe(true);
  a.stop();
  expect(a._isPlaying).toBe(false);
});
