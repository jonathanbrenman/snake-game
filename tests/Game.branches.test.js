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
});

test('gameLoop stops and gameOver on wall collision', () => {
  const game = new Game();
  game.isRunning = true;
  // Simulate move that goes out of bounds
  game.snake.move = jest.fn(() => ({ x: 20, y: 0 }));
  game.snake.hasCollidedWithSelf = jest.fn(() => false);

  game.gameLoop();

  expect(game.isRunning).toBe(false);
  expect(document.querySelector('.game-container').classList.contains('game-over')).toBe(true);
});

test('gameLoop detects self-collision and ends game', () => {
  const game = new Game();
  game.isRunning = true;
  game.snake.move = jest.fn(() => ({ x: 1, y: 1 }));
  game.snake.hasCollidedWithSelf = jest.fn(() => true);

  game.gameLoop();

  expect(game.isRunning).toBe(false);
});

test('gameLoop when eating food grows snake and updates score', () => {
  const game = new Game();
  game.isRunning = true;
  game.food = { x: 5, y: 5 };
  game.snake.move = jest.fn(() => ({ x: 5, y: 5 }));
  const growSpy = jest.spyOn(game.snake, 'grow');
  const incSpy = jest.spyOn(game, 'increaseScore');
  const spawnSpy = jest.spyOn(game, 'spawnFood');

  game.gameLoop();

  expect(growSpy).toHaveBeenCalled();
  expect(incSpy).toHaveBeenCalled();
  expect(spawnSpy).toHaveBeenCalled();
});

test('toggleGame starts when stopped and restarts when running', () => {
  const game = new Game();
  game.isRunning = false;
  game.toggleGame();
  expect(game.isRunning).toBe(true);

  // when running, toggleGame should re-initialize and keep running
  game.toggleGame();
  expect(game.isRunning).toBe(true);
});

test('handleResize calls renderer.setSize with expected size', () => {
  const game = new Game();
  const spy = jest.spyOn(game.renderer, 'setSize');
  // set window size
  global.innerWidth = 800;
  global.innerHeight = 600;
  game.handleResize();
  const expected = Math.floor(Math.min(800, 600) * 0.9);
  expect(spy).toHaveBeenCalledWith(expected, expected);
});
