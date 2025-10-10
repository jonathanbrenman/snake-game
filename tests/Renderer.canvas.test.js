import { Renderer } from '../src/js/Renderer.js';

// Provide a mock canvas element for tests
function createCanvas(size = 200) {
  const canvas = {
    width: size,
    height: size,
    style: {},
    getContext: function () {
      return HTMLCanvasElement.prototype.getContext('2d');
    }
  };
  return canvas;
}

test('Renderer basic drawing calls', () => {
  const canvas = createCanvas(200);
  const r = new Renderer(canvas, 20);
  r.setSize(200, 200);
  // Force background and rat images to be treated as loaded, but keep Image objects minimal
  r._backgroundLoaded = true;
  r._ratLoaded = true;
  // Ensure calls don't throw
  r.clear();
  r.drawBackground();
  r.drawGrid();
  r.drawSnake([{ x: 1, y: 1 }, { x: 2, y: 1 }]);
  r.drawFood({ x: 3, y: 3 });
  r.drawSegment(4, 4);
  r.drawGameOver(10);
});
