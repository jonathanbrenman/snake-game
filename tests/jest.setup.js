// Ensure tests have a usable 2D canvas context even though jsdom doesn't implement it.
// Wrap the original getContext and return a minimal, safe 2D context if the original
// either doesn't exist or throws a "not implemented" error.
// Provide a minimal, safe 2D context for tests. We avoid calling jsdom's
// getContext implementation because jsdom intentionally throws a
// "Not implemented" error when the native canvas package isn't installed.
HTMLCanvasElement.prototype.getContext = function (type) {
  if (type !== '2d') return null;
  // Provide a minimal-but-broad 2D context implementation used by the renderer
  const noop = () => {};
  const createGradient = () => ({ addColorStop: noop });

  return {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineCap: 'butt',
    beginPath: noop,
    closePath: noop,
    rect: noop,
    roundRect: function (x, y, w, h, r) { this.rect(x, y, w, h); },
    fillRect: noop,
    clearRect: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    bezierCurveTo: noop,
    arc: noop,
    arcTo: noop,
    ellipse: function (x, y, rx, ry, rotation) { this.beginPath(); this.arc(x, y, Math.max(1, Math.min(rx, ry)), 0, Math.PI * 2); },
    fill: noop,
    stroke: noop,
    setTransform: noop,
    save: noop,
    restore: noop,
    translate: noop,
    scale: noop,
    rotate: noop,
    createLinearGradient: createGradient,
    createRadialGradient: createGradient,
    createPattern: () => null,
    drawImage: noop,
    getImageData: () => ({ data: [] }),
    putImageData: noop,
    measureText: () => ({ width: 0 }),
  };
};

