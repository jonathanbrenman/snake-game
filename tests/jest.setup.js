// Ensure tests have a usable 2D canvas context even though jsdom doesn't implement it.
// Wrap the original getContext and return a minimal, safe 2D context if the original
// either doesn't exist or throws a "not implemented" error.
// Provide a minimal, safe 2D context for tests. We avoid calling jsdom's
// getContext implementation because jsdom intentionally throws a
// "Not implemented" error when the native canvas package isn't installed.
HTMLCanvasElement.prototype.getContext = function (type) {
  if (type !== '2d') return null;
  return {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    beginPath: () => {},
    rect: () => {},
    fillRect: () => {},
    clearRect: () => {},
    moveTo: () => {},
    lineTo: () => {},
    stroke: () => {},
    arc: () => {},
    fill: () => {},
    setTransform: () => {},
    getImageData: () => ({ data: [] }),
    putImageData: () => {},
    measureText: () => ({ width: 0 }),
    roundRect: function (x, y, w, h, r) { this.rect(x, y, w, h); }
  };
};

