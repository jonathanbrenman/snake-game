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
      hudBg: css.getPropertyValue('--hud-bg').trim() || null,
      ui: css.getPropertyValue('--color-ui').trim() || '#e6f7ff'
    };
    // device pixel ratio for crisp rendering on mobile/retina
    this._dpr = window.devicePixelRatio || 1;

    // Load background image (assets/background.jpg) for the playing surface.
    this._backgroundImage = new Image();
    this._backgroundImage.src = 'assets/background.jpg';
    this._backgroundLoaded = false;
    this._backgroundImage.onload = () => { this._backgroundLoaded = true; };

    // Load rat image to use as food sprite when available
    this._ratImage = new Image();
    this._ratImage.src = 'assets/rat.png';
    this._ratLoaded = false;
    this._ratImage.onload = () => { this._ratLoaded = true; };

    // Optionally draw a central HUD panel above the background overlay to increase contrast
    this._useHudPanel = true;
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
    // Fill with background surface when available, otherwise clear to transparent
    if (this._backgroundLoaded) {
      this.drawBackground();
    } else {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  };

  /**
   * Draws the background image to fill the canvas while preserving aspect ratio.
   * If the image isn't loaded yet, this is a no-op.
   */
  drawBackground = () => {
    const cvsW = this.canvas.width / (window.devicePixelRatio || 1);
    const cvsH = this.canvas.height / (window.devicePixelRatio || 1);

    // Draw background image if available, otherwise fill with a neutral UI color
    if (this._backgroundLoaded) {
      try {
        this.ctx.drawImage(this._backgroundImage, 0, 0, cvsW, cvsH);
      } catch (e) {
        // drawImage can throw on invalid image; fallback to fill
        this.ctx.fillStyle = this.colors.ui || '#f5f7fa';
        this.ctx.fillRect(0, 0, cvsW, cvsH);
      }
    } else {
      this.ctx.fillStyle = this.colors.ui || '#f5f7fa';
      this.ctx.fillRect(0, 0, cvsW, cvsH);
    }

    // Draw an overlay to increase contrast for snake and food
    // Prefer `--hud-bg` (this.colors.hudBg); fall back to this.colors.overlay
    const overlayAlpha = 0.35;
    const preferred = this.colors.hudBg || this.colors.overlay;
    const overlayColor = this._colorToRgba(preferred, overlayAlpha) || this._colorToRgba(this.colors.overlay, overlayAlpha) || `rgba(2,6,10,${overlayAlpha})`;
    this.ctx.fillStyle = overlayColor;
    this.ctx.fillRect(0, 0, cvsW, cvsH);

    // Optionally draw a full-bleed HUD panel (rounded rect) matching the canvas area
    if (this._useHudPanel) {
      const panelX = 0;
      const panelY = 0;
      const panelW = cvsW;
      const panelH = cvsH;

      // Try to respect CSS border-radius on #game-canvas (20px in stylesheet)
      const cssRadius = 20; // mirrors border-radius: 20px in CSS
      const r = Math.max(4, Math.round(cssRadius));

      const panelColor = this._colorToRgba(this.colors.hudBg || this.colors.overlay, 0.75) || 'rgba(2,6,10,0.75)';

      this.ctx.beginPath();
      this.ctx.moveTo(panelX + r, panelY);
      this.ctx.arcTo(panelX + panelW, panelY, panelX + panelW, panelY + panelH, r);
      this.ctx.arcTo(panelX + panelW, panelY + panelH, panelX, panelY + panelH, r);
      this.ctx.arcTo(panelX, panelY + panelH, panelX, panelY, r);
      this.ctx.arcTo(panelX, panelY, panelX + panelW, panelY, r);
      this.ctx.closePath();
      this.ctx.fillStyle = panelColor;
      this.ctx.fill();
    }
  };

  /**
   * Parse a color string (#rgb, #rrggbb, rgb(...), rgba(...)) and return an rgba(...) string with given alpha.
   * Returns null on failure.
   */
  _colorToRgba = (color, alpha) => {
    if (!color) return null;
    const c = color.trim();
    try {
      if (c.startsWith('rgba')) {
        const m = c.match(/rgba\s*\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([0-9.]+)\s*\)/i);
        if (m) return `rgba(${m[1]},${m[2]},${m[3]},${alpha})`;
      }
      if (c.startsWith('rgb')) {
        const m = c.match(/rgb\s*\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\)/i);
        if (m) return `rgba(${m[1]},${m[2]},${m[3]},${alpha})`;
      }
      if (c.startsWith('#')) {
        let hex = c.slice(1);
        if (hex.length === 3) hex = hex.split('').map(h => h + h).join('');
        if (hex.length === 6) {
          const r = parseInt(hex.slice(0, 2), 16);
          const g = parseInt(hex.slice(2, 4), 16);
          const b = parseInt(hex.slice(4, 6), 16);
          return `rgba(${r},${g},${b},${alpha})`;
        }
      }
    } catch (e) {
      return null;
    }
    return null;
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

      // Determine orientation angle for this segment so the ellipse rotates along the body
      let angle = 0;
      const prev = index > 0 ? segments[index - 1] : null; // closer to head
      const next = index < segments.length - 1 ? segments[index + 1] : null; // closer to tail

      if (index === 0 && next) {
        // head: direction from next -> head
        const vx = segment.x - next.x;
        const vy = segment.y - next.y;
        angle = Math.atan2(vy, vx);
      } else if (prev && next) {
        // middle segment: compute vector from next -> prev which approximates local tangent
        let vx = prev.x - next.x;
        let vy = prev.y - next.y;

        // If prev and next are the same (shouldn't happen) fallback to prev->this
        if (vx === 0 && vy === 0) {
          vx = prev.x - segment.x;
          vy = prev.y - segment.y;
        }

        // Normalize to avoid scale affecting atan2 (not strictly necessary but clearer)
        const mag = Math.hypot(vx, vy) || 1;
        vx /= mag; vy /= mag;
        angle = Math.atan2(vy, vx);
      } else if (prev && !next) {
        // tail: direction from this segment -> prev
        const vx = prev.x - segment.x;
        const vy = prev.y - segment.y;
        angle = Math.atan2(vy, vx);
      }

      if (index === 0) {
        this.drawHead(segment.x, segment.y, angle);
      } else {
        this.drawSegment(segment.x, segment.y, angle);
      }
    });
  };

  /**
   * Draw the snake head as an oval centered in the cell.
   * Uses ctx.ellipse when available, otherwise falls back to a save/scale/arc approach
   * so environments like some test runners don't throw.
   * @param {number} x - grid x
   * @param {number} y - grid y
   */
  drawHead = (x, y, angle = 0) => {
    const cs = this.cellSize;
    const cx = x * cs + cs / 2;
    const cy = y * cs + cs / 2;

    // radii for a pleasing oval head
    const rx = Math.max(2, cs * 0.44);
    const ry = Math.max(2, cs * 0.34);

    // Draw rotated ellipse: prefer ctx.ellipse rotation param
    if (typeof this.ctx.ellipse === 'function') {
      this.ctx.beginPath();
      this.ctx.ellipse(cx, cy, rx, ry, angle, 0, Math.PI * 2);
      this.ctx.fill();
    } else if (typeof this.ctx.save === 'function' && typeof this.ctx.scale === 'function' && typeof this.ctx.rotate === 'function') {
      // fallback: translate -> rotate -> scale -> draw circle
      this.ctx.save();
      this.ctx.translate(cx, cy);
      this.ctx.rotate(angle);
      this.ctx.scale(1, ry / rx);
      this.ctx.beginPath();
      this.ctx.arc(0, 0, rx, 0, Math.PI * 2);
      this.ctx.restore();
      this.ctx.fill();
    } else if (typeof this.ctx.save === 'function' && typeof this.ctx.scale === 'function') {
      // fallback without rotate: scale only (will not orient correctly but won't throw)
      this.ctx.save();
      this.ctx.translate(cx, cy);
      this.ctx.scale(1, ry / rx);
      this.ctx.beginPath();
      this.ctx.arc(0, 0, rx, 0, Math.PI * 2);
      this.ctx.restore();
      this.ctx.fill();
    } else {
      // very limited contexts: draw a circle approximate
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, Math.max(1, Math.min(rx, ry)), 0, Math.PI * 2);
      this.ctx.fill();
    }

    // Draw a bifurcated (Y-shaped) red tongue that projects from the front of the head
    // The tongue points in the `angle` direction and has a small flicker animation.
    try {
      const tNow = Date.now();
      const flick = 0.85 + 0.15 * Math.abs(Math.sin(tNow / 120)); // 0.85..1.0
      // Make tongue subtler: smaller base offset and shorter overall length
      const tongueBaseOffset = rx * 0.6; // start closer to head center
      const tongueLength = Math.max(4, cs * 0.32) * flick; // shorter tongue
      const tipSpread = Math.PI / 14; // slightly narrower spread (~13deg)
      const baseX = cx + Math.cos(angle) * tongueBaseOffset;
      const baseY = cy + Math.sin(angle) * tongueBaseOffset;

      // Build a filled, tapered forked tongue using bezier curves for organic shape
      const leftTipX = baseX + Math.cos(angle + tipSpread) * tongueLength;
      const leftTipY = baseY + Math.sin(angle + tipSpread) * tongueLength;
      const rightTipX = baseX + Math.cos(angle - tipSpread) * tongueLength;
      const rightTipY = baseY + Math.sin(angle - tipSpread) * tongueLength;

      // Slight curvature control points to make the tongue look lively
      const curveBack = tongueLength * 0.28;
      const leftCtrlX = baseX + Math.cos(angle + tipSpread / 2) * (tongueLength - curveBack);
      const leftCtrlY = baseY + Math.sin(angle + tipSpread / 2) * (tongueLength - curveBack);
      const rightCtrlX = baseX + Math.cos(angle - tipSpread / 2) * (tongueLength - curveBack);
      const rightCtrlY = baseY + Math.sin(angle - tipSpread / 2) * (tongueLength - curveBack);

      // Create a gradient along the tongue for depth
      const g = this.ctx.createLinearGradient(baseX, baseY, baseX + Math.cos(angle) * tongueLength, baseY + Math.sin(angle) * tongueLength);
      g.addColorStop(0, '#ff5a5a');
      g.addColorStop(0.5, '#e53935');
      g.addColorStop(1, '#b71c1c');

      this.ctx.save && this.ctx.save();
      try {
        this.ctx.fillStyle = g;
        this.ctx.beginPath();
        // Start at base, move to left control, to left tip, then fork to right tip and back
        this.ctx.moveTo(baseX, baseY);
        // left edge curve
        this.ctx.quadraticCurveTo(leftCtrlX, leftCtrlY, leftTipX, leftTipY);
        // inner fork: small notch between prongs
        const notchX = baseX + Math.cos(angle) * (tongueLength * 0.9);
        const notchY = baseY + Math.sin(angle) * (tongueLength * 0.9);
        // right edge curve back
        this.ctx.quadraticCurveTo(rightCtrlX, rightCtrlY, rightTipX, rightTipY);
        // back towards base with a tapered inner curve
        this.ctx.quadraticCurveTo(baseX + Math.cos(angle) * (tongueLength * 0.4), baseY + Math.sin(angle) * (tongueLength * 0.4), baseX, baseY);
        this.ctx.closePath();
        this.ctx.fill();

        // Thin darker stroke to outline tongue
        this.ctx.lineWidth = Math.max(0.6, cs * 0.03);
        this.ctx.strokeStyle = 'rgba(120,10,10,0.6)';
        this.ctx.stroke();

        // Add a subtle lighter highlight along center
        this.ctx.beginPath();
        this.ctx.strokeStyle = 'rgba(255,120,120,0.45)';
        this.ctx.lineWidth = Math.max(0.6, cs * 0.02);
        this.ctx.moveTo(baseX + Math.cos(angle) * (tongueLength * 0.12), baseY + Math.sin(angle) * (tongueLength * 0.12));
        this.ctx.quadraticCurveTo(leftCtrlX, leftCtrlY, notchX, notchY);
        this.ctx.stroke();

        // tiny split detail at tips (smaller forked ends)
        this.ctx.beginPath();
        this.ctx.strokeStyle = 'rgba(200,50,50,0.9)';
        this.ctx.lineWidth = Math.max(0.4, cs * 0.015);
        this.ctx.moveTo(leftTipX, leftTipY);
        this.ctx.lineTo(leftTipX - Math.cos(angle) * (cs * 0.04), leftTipY - Math.sin(angle) * (cs * 0.04));
        this.ctx.moveTo(rightTipX, rightTipY);
        this.ctx.lineTo(rightTipX - Math.cos(angle) * (cs * 0.04), rightTipY - Math.sin(angle) * (cs * 0.04));
        this.ctx.stroke();
      } finally {
        this.ctx.restore && this.ctx.restore();
      }
    } catch (e) {
      // Drawing tongue is best-effort; ignore if canvas API restricted
    }

    // Improved eyes: white sclera, pupils that follow heading, small highlight and shadow
    try {
      const ctx = this.ctx;
      const eyeOffsetForward = rx * 0.28; // how far forward from center
      const eyeOffsetLateral = ry * 0.42; // lateral offset for left/right eyes
      const eyeRadius = Math.max(1, cs * 0.06);
      const scleraRadius = eyeRadius * 1.6;

      // Eyes are slightly offset from the head center in the facing direction
      const eyeCenterX = cx + Math.cos(angle) * eyeOffsetForward;
      const eyeCenterY = cy + Math.sin(angle) * eyeOffsetForward;

      // Left and right eyes are perpendicular to the facing direction
      const perpAngle = angle + Math.PI / 2;
      const leftEyeX = eyeCenterX + Math.cos(perpAngle) * eyeOffsetLateral * -0.5;
      const leftEyeY = eyeCenterY + Math.sin(perpAngle) * eyeOffsetLateral * -0.5;
      const rightEyeX = eyeCenterX + Math.cos(perpAngle) * eyeOffsetLateral * 0.5;
      const rightEyeY = eyeCenterY + Math.sin(perpAngle) * eyeOffsetLateral * 0.5;

      // SCLERA (white) with a subtle stroke for depth
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.arc(leftEyeX, leftEyeY, scleraRadius, 0, Math.PI * 2);
      ctx.arc(rightEyeX, rightEyeY, scleraRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = Math.max(0.4, cs * 0.008);
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.stroke();

      // Pupils: follow facing direction but constrained inside sclera
      const pupilMaxOffset = scleraRadius * 0.35;
      const pupilRadius = Math.max(1, eyeRadius * 0.9);
      const leftPupilX = leftEyeX + Math.cos(angle) * pupilMaxOffset;
      const leftPupilY = leftEyeY + Math.sin(angle) * pupilMaxOffset;
      const rightPupilX = rightEyeX + Math.cos(angle) * pupilMaxOffset;
      const rightPupilY = rightEyeY + Math.sin(angle) * pupilMaxOffset;

      ctx.beginPath();
      ctx.fillStyle = '#000';
      ctx.arc(leftPupilX, leftPupilY, pupilRadius, 0, Math.PI * 2);
      ctx.arc(rightPupilX, rightPupilY, pupilRadius, 0, Math.PI * 2);
      ctx.fill();

      // Small specular highlight on pupils to make them pop
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      const h = Math.max(0.4, pupilRadius * 0.35);
      ctx.arc(leftPupilX - h, leftPupilY - h, Math.max(0.4, pupilRadius * 0.35), 0, Math.PI * 2);
      ctx.arc(rightPupilX - h, rightPupilY - h, Math.max(0.4, pupilRadius * 0.35), 0, Math.PI * 2);
      ctx.fill();

      // Gentle shadow under eyes for subtle depth
      ctx.beginPath();
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      if (typeof ctx.ellipse === 'function') {
        ctx.ellipse(leftEyeX, leftEyeY + scleraRadius * 0.55, scleraRadius * 0.9, scleraRadius * 0.35, 0, 0, Math.PI * 2);
        ctx.ellipse(rightEyeX, rightEyeY + scleraRadius * 0.55, scleraRadius * 0.9, scleraRadius * 0.35, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(leftEyeX, leftEyeY + scleraRadius * 0.55, scleraRadius * 0.6, 0, Math.PI * 2);
        ctx.arc(rightEyeX, rightEyeY + scleraRadius * 0.55, scleraRadius * 0.6, 0, Math.PI * 2);
      }
      ctx.fill();
    } catch (e) {
      // Ignore if canvas is constrained
    }
  };

  /**
     * Draws the food
     * @param {Object} food - Food position {x, y}
     */
  drawFood = (food) => {
    // If a rat image is available, draw it centered and scaled in the cell
    if (this._ratLoaded) {
      // Make the rat sprite larger to improve visibility on the board
      const imgW = this.cellSize * 1.25;
      const imgH = this.cellSize * 1.25;
      const x = food.x * this.cellSize + (this.cellSize - imgW) / 2;
      const y = food.y * this.cellSize + (this.cellSize - imgH) / 2;
      try {
        this.ctx.drawImage(this._ratImage, x, y, imgW, imgH);
        return;
      } catch (e) {
        // failed to draw image, fall back to stylized drawing below
      }
    }

    // Draw a stylized small rat (body, head, ears, eye, tail, whiskers)
    // Scale all parts relative to cellSize so it looks consistent at different sizes
    const x = food.x * this.cellSize;
    const y = food.y * this.cellSize;
    const cs = this.cellSize;
    const cx = x + cs / 2;
    const cy = y + cs / 2;

    // Make fallback stylized rat larger as well to match the sprite scale
    const bodyRadiusX = cs * 0.46;
    const bodyRadiusY = cs * 0.36;
    const headRadius = cs * 0.26;
    const earRadius = cs * 0.08;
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
  drawSegment = (x, y, angle = 0) => {
    const cs = this.cellSize;
    const padding = 1; // Space between segments
    const cx = x * cs + cs / 2;
    const cy = y * cs + cs / 2;

    // radii that fit inside the cell (respect padding)
    const rx = Math.max(1, (cs - padding * 2) * 0.5);
    const ry = Math.max(1, rx * 0.78);

    // Draw rotated ellipse: use ctx.ellipse rotation when possible
    if (typeof this.ctx.ellipse === 'function') {
      this.ctx.beginPath();
      this.ctx.ellipse(cx, cy, rx, ry, angle, 0, Math.PI * 2);
      this.ctx.fill();
    } else if (typeof this.ctx.save === 'function' && typeof this.ctx.scale === 'function' && typeof this.ctx.rotate === 'function') {
      this.ctx.save();
      this.ctx.translate(cx, cy);
      this.ctx.rotate(angle);
      this.ctx.scale(1, ry / rx);
      this.ctx.beginPath();
      this.ctx.arc(0, 0, rx, 0, Math.PI * 2);
      this.ctx.restore();
      this.ctx.fill();
    } else if (typeof this.ctx.save === 'function' && typeof this.ctx.scale === 'function') {
      // scale-only fallback
      this.ctx.save();
      this.ctx.translate(cx, cy);
      this.ctx.scale(1, ry / rx);
      this.ctx.beginPath();
      this.ctx.arc(0, 0, rx, 0, Math.PI * 2);
      this.ctx.restore();
      this.ctx.fill();
    } else {
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, Math.max(1, Math.min(rx, ry)), 0, Math.PI * 2);
      this.ctx.fill();
    }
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
