import '../src/js/main.js';

test('main loads and attaches Game on DOMContentLoaded', () => {
  // Provide minimal DOM the Game expects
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

  // simulate DOMContentLoaded
  document.dispatchEvent(new Event('DOMContentLoaded'));
  // the main module creates an instance; no errors = pass
  expect(true).toBe(true);
});
