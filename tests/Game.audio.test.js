import { Game } from '../src/js/Game.js';

// Minimal DOM required by Game
beforeEach(() => {
  document.body.innerHTML = `
    <main class="game-container prestart">
      <div class="game-ui">
        <div class="score-display">Score: <span id="score">0</span></div>
        <div class="controls">
          <div class="game-state" id="gameState"></div>
        </div>
      </div>
      <canvas id="game-canvas" width="200" height="200"></canvas>
      <div class="game-overlay" id="gameOverlay">
        <div class="game-message" id="gameMessage"></div>
      </div>
    </main>
  `;
});

test('eat sound creates and reuses AudioContext and plays oscillator', () => {
  const createdOsc = [];
  const createdGains = [];
  const fakeOsc = () => ({
    type: '',
    frequency: { setValueAtTime: jest.fn(), exponentialRampToValueAtTime: jest.fn() },
    connect: jest.fn(),
    start: jest.fn(),
    stop: jest.fn()
  });
  const fakeGain = () => ({
    gain: { setValueAtTime: jest.fn(), exponentialRampToValueAtTime: jest.fn() },
    connect: jest.fn()
  });

  const ctx = {
    currentTime: 0,
    createOscillator: () => { const o = fakeOsc(); createdOsc.push(o); return o; },
    createGain: () => { const g = fakeGain(); createdGains.push(g); return g; },
    destination: {}
  };

  global.AudioContext = jest.fn(() => ctx);
  global.window.AudioContext = global.AudioContext;

  const game = new Game();

  expect(typeof game._eatSound).toBe('function');

  // First play should create the AudioContext and start oscillator
  game._eatSound();
  expect(global.AudioContext).toHaveBeenCalled();
  expect(createdOsc.length).toBeGreaterThanOrEqual(1);
  expect(createdOsc[0].start).toHaveBeenCalled();

  // Second play should reuse the existing context and create another oscillator
  game._eatSound();
  expect(createdOsc.length).toBeGreaterThanOrEqual(2);
  expect(createdOsc[1].start).toHaveBeenCalled();
});

test('gameOver sound plays using AudioContext', () => {
  const createdOsc = [];
  const fakeOsc = () => ({
    type: '',
    frequency: { setValueAtTime: jest.fn(), exponentialRampToValueAtTime: jest.fn() },
    connect: jest.fn(),
    start: jest.fn(),
    stop: jest.fn()
  });
  const fakeGain = () => ({
    gain: { setValueAtTime: jest.fn(), exponentialRampToValueAtTime: jest.fn() },
    connect: jest.fn()
  });

  const ctx = {
    currentTime: 0,
    createOscillator: () => { const o = fakeOsc(); createdOsc.push(o); return o; },
    createGain: () => fakeGain(),
    destination: {}
  };

  global.AudioContext = jest.fn(() => ctx);
  global.window.AudioContext = global.AudioContext;

  const game = new Game();
  // gameOver sound is prepared in initialize(); call it explicitly
  expect(typeof game._gameOverSound).toBe('function');
  game._gameOverSound();
  expect(createdOsc.length).toBeGreaterThanOrEqual(1);
  expect(createdOsc[0].start).toHaveBeenCalled();
});

test('touch handlers interpret taps and swipes correctly', () => {
  const game = new Game();

  // Test tap: small movement -> start when not running
  game.isRunning = false;
  game.onCanvasTouchStart({ touches: [{ clientX: 100, clientY: 100 }] });
  game.onCanvasTouchEnd({ changedTouches: [{ clientX: 103, clientY: 101 }] });
  expect(game.isRunning).toBe(true);

  // Test swipe: large horizontal movement should change direction
  const spy = jest.spyOn(game.snake, 'setDirection');
  game.onCanvasTouchStart({ touches: [{ clientX: 10, clientY: 10 }] });
  game.onCanvasTouchEnd({ changedTouches: [{ clientX: 60, clientY: 12 }] });
  expect(spy).toHaveBeenCalledWith({ x: 1, y: 0 });
});

test('prepareEatSound gracefully degrades when AudioContext unavailable', () => {
  // Ensure no AudioContext in environment
  delete global.AudioContext;
  delete global.window.AudioContext;
  const game = new Game();
  // prepareEatSound should have set _eatSound to null or a safe value
  // calling should not throw
  try {
    if (typeof game._eatSound === 'function') game._eatSound();
  } catch (e) {
    throw new Error('Calling _eatSound should not throw when AudioContext missing');
  }
});
