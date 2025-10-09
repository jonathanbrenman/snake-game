import { Game } from '../src/js/Game.js';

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
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

test('keyboard handlers change direction and toggle pause/start', () => {
  const game = new Game();
  // Simulate arrow keys
  document.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight' }));
  let head = game.snake.getHead();
  // move once to apply direction
  game.snake.move();
  expect(game.snake.getHead().x).toBe(head.x + 1);

  // Space toggles start when not running
  game.isRunning = false;
  document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
  expect(game.isRunning).toBe(true);

  // Enter toggles pause when running
  document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter' }));
  expect(game.isPaused).toBe(true);
});

test('spawnFood does not place on snake and hasEatenFood works', () => {
  const game = new Game();
  // Force snake to occupy center and spawn food repeatedly
  const segments = game.snake.getSegments();
  game.spawnFood();
  const f = game.food;
  const overlaps = segments.some(s => s.x === f.x && s.y === f.y);
  expect(overlaps).toBe(false);

  // Place food directly in front of snake head and test eat
  const head = game.snake.getHead();
  game.food = { x: head.x + 1, y: head.y };
  const newHead = game.snake.move();
  expect(game.hasEatenFood(newHead)).toBe(true);
});

test('increaseScore updates score and speed', () => {
  const game = new Game();
  game.score = 4;
  game.speed = 200;
  game.increaseScore();
  expect(game.score).toBe(5);
  // speed should have decreased by SPEED_INCREASE (10) but not below 50
  expect(game.speed).toBeLessThan(200);
});

test('gameOver marks not running and toggles DOM classes', () => {
  const game = new Game();
  game.isRunning = true;
  game.gameOver();
  expect(game.isRunning).toBe(false);
  const container = document.querySelector('.game-container');
  expect(container.classList.contains('game-over')).toBe(true);
  expect(game.gameOverlay.classList.contains('visible')).toBe(true);
});
