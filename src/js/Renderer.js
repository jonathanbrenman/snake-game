/**
 * Handles all game rendering
 */
export class Renderer {
  /**
     * @param {HTMLCanvasElement} canvas - The canvas element
     * @param {number} gridSize - Grid size
     */
  constructor (canvas, gridSize) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.gridSize = gridSize;
    this.cellSize = canvas.width / gridSize;
    // Read CSS variables and resolve them to real color values for the canvas
    const css = getComputedStyle(document.documentElement);
    this.colors = {
      grid: css.getPropertyValue('--color-grid').trim() || 'rgba(255,255,255,0.03)',
      snake: css.getPropertyValue('--color-snake').trim() || '#0b6623',
      snakeHead: css.getPropertyValue('--color-snake-head').trim() || '#0e7a2a',
      food: css.getPropertyValue('--color-food').trim() || '#ff9900',
      overlay: css.getPropertyValue('--color-overlay').trim() || 'rgba(2,6,10,0.8)',
      ui: css.getPropertyValue('--color-ui').trim() || '#e6f7ff'
    };
    // device pixel ratio for crisp rendering on mobile/retina
    this._dpr = window.devicePixelRatio || 1;
  }

  /**
     * Resize canvas to given CSS pixel size and update internal cell size.
     * Use devicePixelRatio to keep canvas crisp on high-DPI screens.
     */
  setSize = (width, height) => {
    const ratio = window.devicePixelRatio || 1;
    // set drawing buffer size (actual pixels)
    this.canvas.width = Math.floor(width * ratio);
    this.canvas.height = Math.floor(height * ratio);
    // set CSS size
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    // scale drawing context so 1 unit = 1 CSS pixel
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.cellSize = width / this.gridSize;
  };

  /**
     * Clears the canvas
     */
  clear = () => {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  };

  /**
     * Draws the background grid
     */
  drawGrid = () => {
    this.ctx.strokeStyle = this.colors.grid;
    this.ctx.lineWidth = 1;

    for (let i = 0; i <= this.gridSize; i++) {
      const pos = i * this.cellSize;

      // Vertical lines
      this.ctx.beginPath();
      this.ctx.moveTo(pos, 0);
      this.ctx.lineTo(pos, this.canvas.height);
      this.ctx.stroke();

      // Horizontal lines
      this.ctx.beginPath();
      this.ctx.moveTo(0, pos);
      this.ctx.lineTo(this.canvas.width, pos);
      this.ctx.stroke();
    }
  };

  /**
     * Draws the snake
     * @param {Array} segments - Snake segments
     */
  drawSnake = (segments) => {
    segments.forEach((segment, index) => {
      this.ctx.fillStyle = index === 0 ? this.colors.snakeHead : this.colors.snake;

      this.drawSegment(segment.x, segment.y);
    });
  };

  /**
     * Draws the food
     * @param {Object} food - Food position {x, y}
     */
  drawFood = (food) => {
    // Draw food as a filled circle centered in the cell
    const cx = food.x * this.cellSize + this.cellSize / 2;
    const cy = food.y * this.cellSize + this.cellSize / 2;
    const radius = Math.max(3, this.cellSize * 0.32);
    this.ctx.fillStyle = this.colors.food;
    this.ctx.beginPath();
    this.ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    this.ctx.fill();
  };

  /**
     * Draws a segment (used for snake and food)
     * @param {number} x - X position in grid
     * @param {number} y - Y position in grid
     */
  drawSegment = (x, y) => {
    const padding = 1; // Space between segments
    this.ctx.beginPath();
    this.ctx.roundRect(
      x * this.cellSize + padding,
      y * this.cellSize + padding,
      this.cellSize - padding * 2,
      this.cellSize - padding * 2,
      4
    );
    this.ctx.fill();
  };

  /**
     * Draws Game Over message
     * @param {number} score - Final score
     */
  drawGameOver = (score) => {
    this.ctx.fillStyle = this.colors.overlay;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    // The HTML overlay provides the Game Over message; avoid drawing text here
  };
}
