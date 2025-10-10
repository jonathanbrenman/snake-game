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

jest.useFakeTimers();

test('AudioManager mute, volume, scheduler behavior', () => {
  const a = new AudioManager();
  expect(a._ensureContext()).toBe(true);
  // mute toggling
  const wasMuted = a.toggleMute();
  expect(typeof wasMuted).toBe('boolean');
  // set volume while muted should not throw
  a.setVolume(0.7);
  // unmute and allow start
  a.toggleMute(true);
  // start scheduler and advance timers to allow internal scheduling
  a.start();
  expect(a._isPlaying).toBe(true);
  // run timers forward to let scheduler run a couple of intervals
  jest.advanceTimersByTime(200);
  a.stop();
  expect(a._isPlaying).toBe(false);
});
