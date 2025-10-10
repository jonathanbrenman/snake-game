import { AudioManager } from '../src/js/AudioManager.js';

// Provide a minimal AudioContext mock so AudioManager can create nodes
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
  // Expose AudioContext on the window for the module to find
  global.AudioContext = MockCtx;
  global.webkitAudioContext = MockCtx;
});

test('AudioManager basic start/stop and volume', () => {
  const a = new AudioManager();
  expect(a._ensureContext()).toBe(true);
  a.setVolume(0.5);
  expect(a.getVolume()).toBeGreaterThanOrEqual(0);
  a.start();
  expect(a._isPlaying).toBe(true);
  a.pause();
  expect(a._isPlaying).toBe(false);
  a.resume();
  a.stop();
  expect(a._isPlaying).toBe(false);
});
