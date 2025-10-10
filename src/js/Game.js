import { Snake } from './Snake.js';
import { Renderer } from './Renderer.js';
import { AudioManager } from './AudioManager.js';

/**
 * Game constants
 */
const GRID_SIZE = 20;
const INITIAL_SPEED = 200; // ms between movements
const SPEED_INCREASE = 10; // ms reduction for every 5 points

/**
 * Main game class
 */
export class Game {
  constructor () {
    this.canvas = document.getElementById('game-canvas');
    this.renderer = new Renderer(this.canvas, GRID_SIZE);
    // Audio manager for background music (90s chiptune style)
    this.audio = new AudioManager();
    this.score = 0;
    this.speed = INITIAL_SPEED;
    this.isRunning = false;
    this.isPaused = false;
    this._listenersAttached = false;

    // Elementos UI
    this.scoreDisplay = document.getElementById('score');
    this.gameState = document.getElementById('gameState');
    this.gameOverlay = document.getElementById('gameOverlay');
    this.gameMessage = document.getElementById('gameMessage');
    // Sound toggle button (may not exist in tests)
    this.soundToggleBtn = document.getElementById('soundToggle');

    // Keep prestart overlay visible until first start
    this.container = document.querySelector('.game-container');
    // Audio: lightweight WebAudio 'eat' sound (initialize before calling initialize())
    this._audioContext = null;
    this._eatSound = null; // prepared function to play the eat sound
    this._gameOverSound = null; // prepared function to play game-over sound
    this.initialize();
    // set initial canvas size responsively
    this.handleResize();
    window.addEventListener('resize', this.handleResize);
    // Attach click handler for sound toggle if present
    if (this.soundToggleBtn) {
      this.soundToggleBtn.addEventListener('click', (ev) => {
        try {
          // When toggling via UI, avoid auto-starting music if game is paused
          const muted = this.audio.toggleMute(!this.isPaused);
          if (this.container) this.container.classList.toggle('muted', muted);
        } catch (e) { }
        // remove focus so the focus ring doesn't persist after click
        try { ev.currentTarget && ev.currentTarget.blur(); } catch (e) { }
      });
      // ensure button reflects current audio state
      try {
        const initiallyMuted = !!this.audio._isMuted;
        if (this.container) this.container.classList.toggle('muted', initiallyMuted);
      } catch (e) { }
    }
  }

  /**
     * Handle responsive canvas sizing
     */
  handleResize = () => {
    // Make canvas fit up to 90vmin square to remain responsive
    const size = Math.min(window.innerWidth, window.innerHeight) * 0.9;
    const intSize = Math.floor(size);
    this.renderer.setSize(intSize, intSize);
  };

  /**
     * Initializes the game
     */
  initialize = () => {
    // Initialize snake in the center
    const center = Math.floor(GRID_SIZE / 2);
    this.snake = new Snake(center, center);

    // Generate first food
    this.spawnFood();

    // Set up event listeners
    this.setupEventListeners();

    // Initial render
    this.render();
    // Prepare eat and game-over sound functions (lazy-create AudioContext on first user gesture)
    this.prepareEatSound();
    this.prepareGameOverSound();
  };

  /**
   * Prepares a small WebAudio 'eat' sound. The AudioContext is created lazily
   * because many browsers require a user gesture before allowing audio.
   */
  prepareEatSound = () => {
    try {
      const createPlayer = () => {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();

        const play = () => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'sine';
          // quick rising pitch for a small 'peep' effect
          o.frequency.setValueAtTime(500, ctx.currentTime);
          o.frequency.exponentialRampToValueAtTime(1100, ctx.currentTime + 0.08);
          g.gain.setValueAtTime(0.0001, ctx.currentTime);
          g.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.15);

          o.connect(g);
          g.connect(ctx.destination);
          o.start();
          o.stop(ctx.currentTime + 0.16);
        };

        return { ctx, play };
      };

      // store a wrapper that will create context lazily on first play
      this._eatSound = () => {
        try {
          if (!this._audioContext || this._audioContext.state === 'closed') {
            const player = createPlayer();
            this._audioContext = player.ctx;
            // replace _eatSound with direct play to avoid recreating ctx
            this._eatSound = player.play;
            // play immediately
            player.play();
          } else {
            this._eatSound = () => {
              // create a tiny node chain on the existing context for each play
              const ctx = this._audioContext;
              const o = ctx.createOscillator();
              const g = ctx.createGain();
              o.type = 'sine';
              o.frequency.setValueAtTime(500, ctx.currentTime);
              o.frequency.exponentialRampToValueAtTime(1100, ctx.currentTime + 0.08);
              g.gain.setValueAtTime(0.0001, ctx.currentTime);
              g.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.01);
              g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.15);
              o.connect(g);
              g.connect(ctx.destination);
              o.start();
              o.stop(ctx.currentTime + 0.16);
            };
            this._eatSound();
          }
        } catch (e) {
          // Fail silently if audio cannot be created (e.g., in test env)
        }
      };
    } catch (e) {
      // If AudioContext isn't available, leave _eatSound null
      this._eatSound = null;
    }
  };

  /**
   * Prepare a short game-over sound. Uses the same AudioContext when possible.
   * The effect is a short descending buzzer that lasts ~400ms.
   */
  prepareGameOverSound = () => {
    try {
      const createPlayer = (ctx) => {
        const play = () => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'sawtooth';
          const now = ctx.currentTime;
          o.frequency.setValueAtTime(600, now);
          o.frequency.exponentialRampToValueAtTime(120, now + 0.35);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);

          o.connect(g);
          g.connect(ctx.destination);
          o.start(now);
          o.stop(now + 0.42);
        };

        return { play };
      };

      this._gameOverSound = () => {
        try {
          if (!this._audioContext || this._audioContext.state === 'closed') {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            this._audioContext = ctx;
            const player = createPlayer(ctx);
            this._gameOverSound = player.play;
            player.play();
          } else {
            const player = createPlayer(this._audioContext);
            player.play();
          }
        } catch (e) {
          // Fail silently in non-audio environments
        }
      };
    } catch (e) {
      this._gameOverSound = null;
    }
  };

  /**
     * Sets up event listeners
     */
  setupEventListeners = () => {
    // Keyboard controls (attach only once to avoid duplicate handlers)
    if (this._listenersAttached) return;
    document.addEventListener('keydown', this.handleKeyPress);
    // Touch controls: swipe to change direction. Use named handlers so tests
    // can invoke them directly.
    this._touchStart = null;
    this.canvas.addEventListener('touchstart', this.onCanvasTouchStart, { passive: true });
    this.canvas.addEventListener('touchend', this.onCanvasTouchEnd, { passive: true });
    // Also listen on the overlay: when overlay is visible it sits above the canvas
    // and will receive touches. We want taps on the overlay to start/restart or pause
    // and swipes to control the snake as well.
    this._overlayTouchStart = null;
    this.gameOverlay.addEventListener('touchstart', this.onOverlayTouchStart, { passive: true });
    this.gameOverlay.addEventListener('touchend', this.onOverlayTouchEnd, { passive: true });
    this._listenersAttached = true;
  };

  // Touch handlers extracted for testability
  onCanvasTouchStart = (e) => {
    const t = e.touches[0];
    this._touchStart = { x: t.clientX, y: t.clientY };
  };

  onCanvasTouchEnd = (e) => {
    if (!this._touchStart) return;
    const t = (e.changedTouches && e.changedTouches[0]) || null;
    if (!t) return;
    const dx = t.clientX - this._touchStart.x;
    const dy = t.clientY - this._touchStart.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const swipeThreshold = 24; // px to consider a swipe
    const tapThreshold = 10; // small movement counts as a tap

    // If movement is small, treat as tap: start or toggle pause
    if (absX < tapThreshold && absY < tapThreshold) {
      if (!this.isRunning) {
        this.initialize();
        this.start();
      } else {
        this.togglePause();
      }
      this._touchStart = null;
      return;
    }

    // Otherwise, interpret as swipe if it exceeds swipeThreshold
    if (Math.max(absX, absY) >= swipeThreshold) {
      if (absX > absY) {
        // horizontal swipe
        if (dx > 0) this.snake.setDirection({ x: 1, y: 0 });
        else this.snake.setDirection({ x: -1, y: 0 });
      } else {
        // vertical swipe
        if (dy > 0) this.snake.setDirection({ x: 0, y: 1 });
        else this.snake.setDirection({ x: 0, y: -1 });
      }
    }

    this._touchStart = null;
  };

  onOverlayTouchStart = (e) => {
    const t = e.touches[0];
    this._overlayTouchStart = { x: t.clientX, y: t.clientY };
  };

  onOverlayTouchEnd = (e) => {
    if (!this._overlayTouchStart) return;
    const t = (e.changedTouches && e.changedTouches[0]) || null;
    if (!t) return;
    const dx = t.clientX - this._overlayTouchStart.x;
    const dy = t.clientY - this._overlayTouchStart.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const swipeThreshold = 24; // px to consider a swipe
    const tapThreshold = 10; // small movement counts as a tap

    if (absX < tapThreshold && absY < tapThreshold) {
      if (!this.isRunning) {
        this.initialize();
        this.start();
      } else {
        this.togglePause();
      }
      this._overlayTouchStart = null;
      return;
    }

    if (Math.max(absX, absY) >= swipeThreshold) {
      if (absX > absY) {
        if (dx > 0) this.snake.setDirection({ x: 1, y: 0 });
        else this.snake.setDirection({ x: -1, y: 0 });
      } else {
        if (dy > 0) this.snake.setDirection({ x: 0, y: 1 });
        else this.snake.setDirection({ x: 0, y: -1 });
      }
    }

    this._overlayTouchStart = null;
  };

  /**
     * Handles key presses
     */
  handleKeyPress = (event) => {
    switch (event.code) {
      case 'ArrowUp':
        this.snake.setDirection({ x: 0, y: -1 });
        break;
      case 'ArrowDown':
        this.snake.setDirection({ x: 0, y: 1 });
        break;
      case 'ArrowLeft':
        this.snake.setDirection({ x: -1, y: 0 });
        break;
      case 'ArrowRight':
        this.snake.setDirection({ x: 1, y: 0 });
        break;
      case 'Space':
        if (!this.isRunning) {
          // Restart after game over
          this.initialize();
          this.start();
        } else {
          // Space toggles pause when running
          this.togglePause();
        }
        break;
      case 'Enter':
        if (!this.isRunning) {
          // Restart after game over
          this.initialize();
          this.start();
        } else {
          // Toggle pause when running
          this.togglePause();
        }
        break;
      case 'KeyM':
        // Toggle mute/play music (best-effort)
        try {
          const muted = this.audio.toggleMute(!this.isPaused);
          if (this.container) this.container.classList.toggle('muted', muted);
        } catch (e) { }
        break;
    }
  };

  /**
     * Generates a new position for food
     */
  spawnFood = () => {
    const segments = this.snake.getSegments();
    let newFood;

    do {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
    } while (segments.some(segment =>
      segment.x === newFood.x && segment.y === newFood.y
    ));

    this.food = newFood;
  };

  /**
     * Starts or restarts the game
     */
  start = () => {
    this.score = 0;
    this.speed = INITIAL_SPEED;
    this.isRunning = true;
    this.isPaused = false;
    // Remove prestart state (show canvas and HUD)
    if (this.container && this.container.classList.contains('prestart')) {
      this.container.classList.remove('prestart');
    }
    // Clear any game-over state
    if (this.container && this.container.classList.contains('game-over')) {
      this.container.classList.remove('game-over');
    }
    this.updateUI();
    // Start background music when the game starts (best-effort).
    // Only resume audio if the game is not paused. Some callers may start
    // the game while leaving it paused (touch handlers), so respect isPaused.
    try {
      if (!this.isPaused && this.audio && typeof this.audio.resume === 'function') {
        this.audio.resume();
      }
    } catch (e) {
      // ignore audio errors
    }
    this.gameLoop();
  };

  /**
     * Toggles between starting and restarting the game
     */
  toggleGame = () => {
    if (!this.isRunning) {
      this.start();
    } else {
      this.initialize();
      this.start();
    }
  };

  /**
     * Toggles game pause
     */
  togglePause = () => {
    if (!this.isRunning) return;

    this.isPaused = !this.isPaused;
    this.updateUI();

    if (!this.isPaused) {
      this.gameLoop();
    }
    try {
      if (this.isPaused) {
        this.audio.pause && this.audio.pause();
      } else {
        // Only resume audio when toggling out of pause (i.e., game is active)
        if (this.audio && typeof this.audio.resume === 'function') this.audio.resume();
      }
    } catch (e) { }
  };

  /**
     * Main game loop
     */
  gameLoop = () => {
    if (!this.isRunning || this.isPaused) return;

    // Move the snake
    const newHead = this.snake.move();

    // Check wall collisions
    if (this.hasHitWall(newHead) || this.snake.hasCollidedWithSelf()) {
      this.gameOver();
      return;
    }

    // Check if food was eaten
    if (this.hasEatenFood(newHead)) {
      this.snake.grow();
      this.increaseScore();
      // Play eat sound if available. Wrap in try/catch for test environments.
      try {
        if (typeof this._eatSound === 'function') this._eatSound();
      } catch (e) {
        // ignore audio errors
      }
      this.spawnFood();
    }

    // Render current state
    this.render();

    // Schedule next frame
    setTimeout(this.gameLoop, this.speed);
  };

  /**
     * Checks if snake has hit a wall
     */
  hasHitWall = (position) => {
    return position.x < 0 || position.x >= GRID_SIZE ||
      position.y < 0 || position.y >= GRID_SIZE;
  };

  /**
     * Checks if snake has eaten food
     */
  hasEatenFood = (head) => {
    return head.x === this.food.x && head.y === this.food.y;
  };

  /**
     * Increases score and updates speed
     */
  increaseScore = () => {
    this.score += 1;

    // Increase speed every 5 points
    if (this.score % 5 === 0) {
      this.speed = Math.max(50, this.speed - SPEED_INCREASE);
    }

    this.updateUI();
  };

  /**
     * Handles game over
     */
  gameOver = () => {
    this.isRunning = false;
    // Play game-over sound (best-effort)
    try {
      if (typeof this._gameOverSound === 'function') this._gameOverSound();
    } catch (e) {
      // ignore audio errors
    }
    // Stop background music if playing
    try { this.audio.stop(); } catch (e) { }
    this.renderer.drawGameOver(this.score);
    // Mark container as game-over so UI can adapt (hide HUD, etc.)
    if (this.container) {
      this.container.classList.add('game-over');
    }
    this.updateUI();
  };

  /**
     * Updates the UI
     */
  updateUI = () => {
    this.scoreDisplay.textContent = this.score;
    this.gameState.textContent = this.isPaused ? 'PAUSED' : '';
    this.gameOverlay.classList.toggle('visible', !this.isRunning);
    this.gameMessage.textContent = !this.isRunning ? `Game Over! Score: ${this.score}` : '';
  };

  /**
     * Renders current game state
     */
  render = () => {
    this.renderer.clear();
    this.renderer.drawGrid();
    this.renderer.drawSnake(this.snake.getSegments());
    this.renderer.drawFood(this.food);
  };
}
