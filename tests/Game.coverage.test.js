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

afterEach(() => {
  // Clean any globals set by tests
  delete global.AudioContext;
  delete global.window.AudioContext;
});

test('setupEventListeners is idempotent when already attached', () => {
  const game = new Game();
  // mark as attached to simulate second call
  game._listenersAttached = true;

  // Spy on DOM addEventListener to ensure nothing new is added
  const docSpy = jest.spyOn(document, 'addEventListener');
  const canvas = document.getElementById('game-canvas');
  const canvasSpy = jest.spyOn(canvas, 'addEventListener');
  const overlay = document.getElementById('gameOverlay');
  const overlaySpy = jest.spyOn(overlay, 'addEventListener');

  game.setupEventListeners();

  expect(docSpy).not.toHaveBeenCalled();
  expect(canvasSpy).not.toHaveBeenCalled();
  expect(overlaySpy).not.toHaveBeenCalled();

  docSpy.mockRestore();
  canvasSpy.mockRestore();
  overlaySpy.mockRestore();
});

test('overlay touch handlers: tap toggles start/pause and swipes change direction', () => {
  const game = new Game();
  // Tap when not running should start
  game.isRunning = false;
  game.onOverlayTouchStart({ touches: [{ clientX: 50, clientY: 50 }] });
  game.onOverlayTouchEnd({ changedTouches: [{ clientX: 52, clientY: 51 }] });
  expect(game.isRunning).toBe(true);

  // Now test swipe vertical down
  const spy = jest.spyOn(game.snake, 'setDirection');
  game.onOverlayTouchStart({ touches: [{ clientX: 20, clientY: 20 }] });
  game.onOverlayTouchEnd({ changedTouches: [{ clientX: 22, clientY: 70 }] });
  expect(spy).toHaveBeenCalledWith({ x: 0, y: 1 });

  // Swipe vertical up
  game.onOverlayTouchStart({ touches: [{ clientX: 20, clientY: 80 }] });
  game.onOverlayTouchEnd({ changedTouches: [{ clientX: 22, clientY: 10 }] });
  expect(spy).toHaveBeenCalledWith({ x: 0, y: -1 });
});

test('handleKeyPress handles all arrow keys', () => {
  const game = new Game();
  // spawn initial head position
  const head = game.snake.getHead();

  document.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowUp' }));
  game.snake.move();
  expect(game.snake.getHead().y).toBe(head.y - 1);

  document.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowLeft' }));
  const leftHead = game.snake.getHead();
  game.snake.move();
  expect(game.snake.getHead().x).toBe(leftHead.x - 1);

  document.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowDown' }));
  const downHead = game.snake.getHead();
  game.snake.move();
  expect(game.snake.getHead().y).toBe(downHead.y + 1);
});

test('gameLoop schedules next frame via setTimeout when no events occur', () => {
  jest.useFakeTimers();
  const game = new Game();
  game.isRunning = true;
  game.isPaused = false;
  // make move produce a harmless head inside bounds and not colliding or eating
  game.snake.move = jest.fn(() => ({ x: 2, y: 2 }));
  game.snake.hasCollidedWithSelf = jest.fn(() => false);
  game.food = { x: 10, y: 10 };

  const setSpy = jest.spyOn(global, 'setTimeout');
  game.gameLoop();
  expect(setSpy).toHaveBeenCalled();
  setSpy.mockRestore();
  jest.useRealTimers();
});

test('eat sound handles closed AudioContext by creating a new one', () => {
  const createdOsc = [];
  const fakeOsc = () => ({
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
    state: 'closed',
    createOscillator: () => { const o = fakeOsc(); createdOsc.push(o); return o; },
    createGain: () => fakeGain(),
    destination: {}
  };

  global.AudioContext = jest.fn(() => ctx);
  global.window.AudioContext = global.AudioContext;

  const game = new Game();
  // Simulate existing closed context
  game._audioContext = { state: 'closed' };
  // Ensure _eatSound will recreate context
  game._eatSound();
  expect(global.AudioContext).toHaveBeenCalled();
  // oscillator was created and started
  expect(createdOsc.length).toBeGreaterThanOrEqual(1);
  expect(createdOsc[0].start).toHaveBeenCalled();
});
