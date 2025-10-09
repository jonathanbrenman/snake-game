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
    // Draw a stylized small rat (body, head, ears, eye, tail, whiskers)
    // Scale all parts relative to cellSize so it looks consistent at different sizes
    const x = food.x * this.cellSize;
    const y = food.y * this.cellSize;
    const cs = this.cellSize;
    const cx = x + cs / 2;
    const cy = y + cs / 2;

    const bodyRadiusX = cs * 0.34;
    const bodyRadiusY = cs * 0.26;
    const headRadius = cs * 0.18;
    const earRadius = cs * 0.06;
    const eyeRadius = Math.max(1, cs * 0.03);
    const tailLength = cs * 0.5;

    // Primary fill color (use food color)
    this.ctx.fillStyle = this.colors.food;
    this.ctx.strokeStyle = this.colors.food;

    const ctx = this.ctx;

    // Some test environments (jsdom) provide a limited canvas context without
    // transform helpers like save/restore/scale/translate. Detect that and
    // fall back to a simpler drawing so tests don't throw.
    const hasTransforms = typeof ctx.save === 'function' && typeof ctx.scale === 'function' && typeof ctx.translate === 'function';

    if (hasTransforms) {
      // Save context state
      ctx.save();

      // BODY: draw an oval with a radial gradient for subtle volume
      // create gradient in untransformed space
      const bodyGrad = ctx.createRadialGradient(cx - cs * 0.08, cy - cs * 0.04, cs * 0.02, cx, cy, Math.max(2, bodyRadiusX));
      bodyGrad.addColorStop(0, this._shadeColor(this.colors.food, 18)); // highlight
      bodyGrad.addColorStop(0.6, this.colors.food);
      bodyGrad.addColorStop(1, this._shadeColor(this.colors.food, -24)); // shadow

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.translate(cx, cy);
      ctx.scale(1, bodyRadiusY / bodyRadiusX);
      ctx.arc(0, 0, bodyRadiusX, 0, Math.PI * 2);
      ctx.closePath();
      ctx.fill();

      // Restore to draw head and other features in normal coordinates
      ctx.restore();

      // HEAD: slightly to the right of center, with a soft radial gradient
      const headX = cx + cs * 0.22;
      const headY = cy - cs * 0.04;
      const headGrad = ctx.createRadialGradient(headX - headRadius * 0.3, headY - headRadius * 0.3, headRadius * 0.05, headX, headY, headRadius);
      headGrad.addColorStop(0, this._shadeColor(this.colors.food, 24));
      headGrad.addColorStop(1, this._shadeColor(this.colors.food, -10));
      ctx.beginPath();
      ctx.fillStyle = headGrad;
      ctx.arc(headX, headY, headRadius, 0, Math.PI * 2);
      ctx.fill();

      // EARS: outer and inner
      const earInner = this._shadeColor(this.colors.food, 30);
      ctx.beginPath();
      ctx.fillStyle = this._shadeColor(this.colors.food, -12);
      ctx.arc(headX - earRadius * 0.8, headY - headRadius * 0.6, earRadius, 0, Math.PI * 2);
      ctx.arc(headX + earRadius * 0.8, headY - headRadius * 0.6, earRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = earInner;
      ctx.arc(headX - earRadius * 0.8, headY - headRadius * 0.58, earRadius * 0.5, 0, Math.PI * 2);
      ctx.arc(headX + earRadius * 0.8, headY - headRadius * 0.58, earRadius * 0.5, 0, Math.PI * 2);
      ctx.fill();

      // EYE: small dark dot with a tiny highlight
      ctx.beginPath();
      ctx.fillStyle = '#000';
      ctx.arc(headX + headRadius * 0.15, headY - headRadius * 0.05, eyeRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.arc(headX + headRadius * 0.18, headY - headRadius * 0.08, Math.max(0.5, eyeRadius * 0.25), 0, Math.PI * 2);
      ctx.fill();

      // NOSE: small dark/pink dot at snout
      ctx.beginPath();
      ctx.fillStyle = this._shadeColor('#ff9999', -10); // subtle darker pink
      ctx.arc(headX + headRadius * 0.36, headY + headRadius * 0.02, Math.max(0.8, cs * 0.02), 0, Math.PI * 2);
      ctx.fill();

      // PAWS: two tiny front paws near the body bottom-right
      ctx.beginPath();
      ctx.fillStyle = this._shadeColor(this.colors.food, -8);
      const pawY = cy + bodyRadiusY * 0.35;
      ctx.arc(cx + cs * 0.08, pawY, cs * 0.045, 0, Math.PI * 2);
      ctx.arc(cx + cs * 0.02, pawY, cs * 0.04, 0, Math.PI * 2);
      ctx.fill();

      // TAIL: tapered line with slightly darker color and round cap
      ctx.beginPath();
      const tailGrad = ctx.createLinearGradient(cx - bodyRadiusX, cy, cx - bodyRadiusX - tailLength, cy - tailLength * 0.2);
      tailGrad.addColorStop(0, this._shadeColor(this.colors.food, -18));
      tailGrad.addColorStop(1, this._shadeColor(this.colors.food, -40));
      ctx.strokeStyle = tailGrad;
      ctx.lineWidth = Math.max(1, cs * 0.045);
      ctx.lineCap = 'round';
      const tailStartX = cx - bodyRadiusX * 0.6;
      const tailStartY = cy + bodyRadiusY * 0.3;
      ctx.moveTo(tailStartX, tailStartY);
      ctx.quadraticCurveTo(
        tailStartX - tailLength * 0.35,
        tailStartY + tailLength * 0.15,
        tailStartX - tailLength,
        tailStartY - tailLength * 0.15
      );
      ctx.stroke();

      // Whiskers: delicate lines from the snout
      ctx.beginPath();
      ctx.strokeStyle = this._shadeColor(this.colors.food, -48);
      ctx.lineWidth = Math.max(0.5, cs * 0.014);
      const whiskerY = headY;
      ctx.moveTo(headX + headRadius * 0.02, whiskerY - cs * 0.02);
      ctx.lineTo(headX - headRadius * 0.6, whiskerY - cs * 0.06);
      ctx.moveTo(headX + headRadius * 0.02, whiskerY + cs * 0.02);
      ctx.lineTo(headX - headRadius * 0.6, whiskerY + cs * 0.06);
      ctx.stroke();

      // reset some styles
      ctx.fillStyle = this.colors.food;
      ctx.lineWidth = 1;
      ctx.lineCap = 'butt';
    } else {
      // Fallback for simpler contexts: draw body and head as circles and a simple tail line
      // Body
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(2, cs * 0.28), 0, Math.PI * 2);
      ctx.fill();

      // Head (right)
      const headX = cx + cs * 0.18;
      const headY = cy - cs * 0.04;
      ctx.beginPath();
      ctx.arc(headX, headY, Math.max(1.5, headRadius * 0.85), 0, Math.PI * 2);
      ctx.fill();

      // Eye
      ctx.beginPath();
      ctx.fillStyle = '#000';
      ctx.arc(headX + headRadius * 0.12, headY - headRadius * 0.05, Math.max(1, eyeRadius * 0.8), 0, Math.PI * 2);
      ctx.fill();

      // Tail: simple line
      ctx.beginPath();
      ctx.strokeStyle = this._shadeColor(this.colors.food, -20);
      ctx.lineWidth = Math.max(1, cs * 0.04);
      ctx.moveTo(cx - cs * 0.18, cy + cs * 0.12);
      ctx.lineTo(cx - cs * 0.5, cy + cs * 0.02);
      ctx.stroke();

      // Reset fillStyle for callers
      ctx.fillStyle = this.colors.food;
    }

    // Drawing completed inside each branch. No additional operations required here.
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

  /**
   * Lightweight color shading helper.
   * Accepts "#rrggbb", "#rgb", or "rgb(r, g, b)" and returns "rgb(r,g,b)"
   * percent: negative to darken, positive to lighten (e.g. -20 or 10)
   */
  _shadeColor = (color, percent) => {
    try {
      let r, g, b;
      const pct = Number(percent) / 100;

      if (!color) return 'rgb(0,0,0)';

      const c = color.trim();

      if (c.startsWith('rgb')) {
        const m = c.match(/rgb\s*\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\)/i);
        if (m) {
          r = Number(m[1]); g = Number(m[2]); b = Number(m[3]);
        }
      } else if (c.startsWith('#')) {
        let hex = c.slice(1);
        if (hex.length === 3) {
          hex = hex.split('').map(ch => ch + ch).join('');
        }
        r = parseInt(hex.slice(0, 2), 16);
        g = parseInt(hex.slice(2, 4), 16);
        b = parseInt(hex.slice(4, 6), 16);
      } else if (c.startsWith('rgba')) {
        const m = c.match(/rgba\s*\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([0-9.]+)\s*\)/i);
        if (m) {
          r = Number(m[1]); g = Number(m[2]); b = Number(m[3]);
        }
      }

      if (typeof r !== 'number' || typeof g !== 'number' || typeof b !== 'number') {
        // fallback: try to parse numbers anywhere
        const nums = c.match(/(\d+),\s*(\d+),\s*(\d+)/);
        if (nums) {
          r = Number(nums[1]); g = Number(nums[2]); b = Number(nums[3]);
        } else {
          return color;
        }
      }

      const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
      const nr = clamp(r + r * pct);
      const ng = clamp(g + g * pct);
      const nb = clamp(b + b * pct);

      return `rgb(${nr},${ng},${nb})`;
    } catch (e) {
      return color;
    }
  };
}
