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

test('Renderer helper and multiple food draws', () => {
  const canvas = createCanvas(400, 400);
  document.body.appendChild(canvas);
  const r = new Renderer(canvas, 20);

  // exercise color helper with several formats
  const a = r._shadeColor('#abc', -10);
  const b = r._shadeColor('#aabbcc', 15);
  const c = r._shadeColor('rgb(10,20,30)', 20);
  const d = r._shadeColor('rgba(30,40,50,0.5)', -5);
  const e = r._shadeColor('not-a-color', 10);

  expect(typeof a).toBe('string');
  expect(typeof b).toBe('string');
  expect(typeof c).toBe('string');
  expect(typeof d).toBe('string');
  expect(typeof e).toBe('string');

  // draw food at several positions and sizes to hit more drawing code paths
  r.setSize(200, 200);
  r.drawFood({ x: 0, y: 0 });
  r.drawFood({ x: 5, y: 6 });
  r.setSize(320, 320);
  r.drawFood({ x: 10, y: 10 });

  // also test game over drawing path
  r.drawGameOver(42);
});
