import { AudioManager } from '../src/js/AudioManager.js';

beforeAll(() => {
  // Ensure no AudioContext is present to exercise failure branches
  delete global.AudioContext;
  delete global.webkitAudioContext;
});

test('AudioManager with no AudioContext should not throw and should handle calls gracefully', () => {
  const a = new AudioManager();
  // setVolume should set desired volume and return it even without a context
  const vol = a.setVolume(0.3);
  expect(typeof vol).toBe('number');
  expect(a.getVolume()).toBeGreaterThanOrEqual(0);

  // toggleMute should flip the muted flag and not throw
  const muted = a.toggleMute(false);
  expect(typeof muted).toBe('boolean');

  // calling start/pause/resume/stop/_playTone/_playPulse/_scheduleTone should be safe
  expect(() => a.start()).not.toThrow();
  expect(() => a.pause()).not.toThrow();
  expect(() => a.resume()).not.toThrow();
  expect(() => a.stop()).not.toThrow();
  expect(() => a._playTone()).not.toThrow();
  expect(() => a._playPulse()).not.toThrow();
  expect(() => a._scheduleTone(440, 0.05, 0.1, 'sine', 0)).not.toThrow();
});
