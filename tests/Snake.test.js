import { Snake } from '../src/js/Snake.js';

test('Snake moves and grows correctly', () => {
  const snake = new Snake(5, 5, 3);
  const headBefore = snake.getHead();
  expect(headBefore).toEqual({ x: 5, y: 5 });

  // move right by default
  const newHead = snake.move();
  expect(newHead).toEqual({ x: 6, y: 5 });
  expect(snake.getSegments().length).toBe(3);

  // grow
  snake.grow();
  expect(snake.getSegments().length).toBe(4);

  // set direction and move
  snake.setDirection({ x: 0, y: -1 });
  const head2 = snake.move();
  expect(head2.y).toBe(4);
});
