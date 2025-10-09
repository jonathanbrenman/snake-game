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

test('Game initializes and can start/pause', () => {
  const game = new Game();
  expect(game.isRunning).toBe(false);
  game.start();
  expect(game.isRunning).toBe(true);
  game.togglePause();
  expect(game.isPaused).toBe(true);
});
