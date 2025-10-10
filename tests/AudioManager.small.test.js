import { AudioManager } from '../src/js/AudioManager.js';

class MockCtx {
  constructor() { this.currentTime = 0; this.destination = {}; }
  createGain() { return { gain: { value: 0.1, cancelScheduledValues: () => {}, setValueAtTime: () => {}, linearRampToValueAtTime: () => {} }, connect: () => {} }; }
  createOscillator() { return { type: 'sine', frequency: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: () => {}, start: () => {}, stop: () => {} }; }
}

beforeAll(() => {
  global.AudioContext = MockCtx;
  global.webkitAudioContext = MockCtx;
});

test('AudioManager getVolume and toggle without auto start', () => {
  const a = new AudioManager();
  expect(a.getVolume()).toBeGreaterThanOrEqual(0);
  const m = a.toggleMute(false);
  expect(typeof m).toBe('boolean');
});
