import { Renderer } from '../src/js/Renderer.js';

// Create a fake canvas and context
function createCanvas(w = 200, h = 200) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  // provide roundRect polyfill if missing
  if (!ctx.roundRect) {
    ctx.roundRect = function (x, y, w, h, r) {
      this.beginPath();
      this.rect(x, y, w, h);
    };
  }
  return canvas;
}

test('Renderer sets size and draws without throwing', () => {
  const canvas = createCanvas(600, 600);
  document.body.appendChild(canvas);
  const r = new Renderer(canvas, 20);
  expect(r).toBeDefined();
  r.setSize(300, 300);
  r.clear();
  r.drawGrid();
  r.drawSnake([{ x: 1, y: 1 }, { x: 0, y: 1 }]);
  r.drawFood({ x: 2, y: 2 });
});
