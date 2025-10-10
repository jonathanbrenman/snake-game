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

test('AudioManager full exercise for coverage', () => {
  const a = new AudioManager();
  // ensure context multiple times
  expect(a._ensureContext()).toBe(true);
  expect(a._ensureContext()).toBe(true);

  // set volume edge cases
  expect(a.setVolume(-1)).toBeGreaterThanOrEqual(0);
  expect(a.setVolume(2)).toBeGreaterThanOrEqual(0);

  // get volume
  expect(typeof a.getVolume()).toBe('number');

  // toggle mute twice to exercise both branches (allowStart true will call resume)
  const m1 = a.toggleMute(true);
  expect(typeof m1).toBe('boolean');
  const m2 = a.toggleMute(false);
  expect(typeof m2).toBe('boolean');

  // play helpers
  a._playTone(440, 0.05, 0.05, 'sine');
  a._playPulse(110, 0.1, 0.05);

  // scheduleTone direct call
  a._scheduleTone(440, 0.05, 0.05, 'sine', a._ctx.currentTime);

  // schedule steps across a range to hit bass and arp branches
  for (let i = 0; i < 16; i++) {
    a._scheduleStep(i, a._ctx.currentTime + i * 0.01);
  }

  // starting and stopping scheduler
  a.start();
  a.stop();

  // pause and resume safe calls
  a.pause();
  a.resume();
});
