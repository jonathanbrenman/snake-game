import { Game } from './Game.js';

// Initialize the game when DOM is fully loaded
document.addEventListener('DOMContentLoaded', () => {
  const app = new Game();
  return app;
});
