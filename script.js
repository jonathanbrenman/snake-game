// Snake - Dark Mode
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const speedEl = document.getElementById('speed');
const btnStart = document.getElementById('btn-start');
const btnPause = document.getElementById('btn-pause');
const btnRestart = document.getElementById('btn-restart');

const GRID_SIZE = 20; // number of cells per row/col
let CELL; // size of each cell in px

function updateCanvasSize() {
    const size = Math.min(400, window.innerWidth * 0.9);
    canvas.width = size;
    canvas.height = size;
    CELL = canvas.width / GRID_SIZE;
}

// Initialize and update canvas size on window resize
updateCanvasSize();
window.addEventListener('resize', updateCanvasSize);

let snake = [{x:9,y:9}];
let dir = {x:0,y:0};
let food = null;
let score = 0;
let speed = 8; // ticks per second
let tickInterval = null;
let running = false;
let paused = false;

function resetGame(){
  snake = [{x:9,y:9}];
  dir = {x:0,y:0};
  spawnFood();
  score = 0;
  speed = 8;
  updateHUD();
  paused = false;
  running = false;
  btnPause.textContent = 'Pause';
  clearInterval(tickInterval);
}

function spawnFood(){
  let pos;
  while(true){
    pos = {x: Math.floor(Math.random()*GRID_SIZE), y: Math.floor(Math.random()*GRID_SIZE)};
    if(!snake.some(s=>s.x===pos.x && s.y===pos.y)) break;
  }
  food = pos;
}

function updateHUD(){
  scoreEl.textContent = score;
  speedEl.textContent = speed;
}

function startGame(){
  if(running) return;
  running = true;
  paused = false;
  btnPause.textContent = 'Pause';
  dir = {x:1,y:0};
  clearInterval(tickInterval);
  tickInterval = setInterval(gameTick, 1000 / speed);
}

function pauseGame(){
  if(!running) return;
  paused = !paused;
  btnPause.textContent = paused ? 'Play' : 'Pause';
}

function restartGame(){
  resetGame();
  startGame();
}

function changeSpeed(delta){
  speed = Math.max(2, Math.min(20, speed + delta));
  clearInterval(tickInterval);
  if(running && !paused) tickInterval = setInterval(gameTick, 1000 / speed);
  updateHUD();
}

function gameTick(){
  if(paused) return;
  // move head
  const head = {x: snake[0].x + dir.x, y: snake[0].y + dir.y};

  // wrap around
  head.x = (head.x + GRID_SIZE) % GRID_SIZE;
  head.y = (head.y + GRID_SIZE) % GRID_SIZE;

  // check collision with self
  if(snake.some(seg => seg.x === head.x && seg.y === head.y)){
    // game over
    running = false;
    clearInterval(tickInterval);
    draw();
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, canvas.height/2 - 30, canvas.width, 60);
    ctx.fillStyle = '#ffcccc';
    ctx.textAlign = 'center';
    ctx.font = '20px sans-serif';
    ctx.fillText('GAME OVER - Scoring: ' + score, canvas.width/2, canvas.height/2+6);
    return;
  }

  snake.unshift(head);

  // eat food
  if(food && head.x===food.x && head.y===food.y){
    score += 1;
    if(score % 5 === 0) changeSpeed(1);
    spawnFood();
  } else {
    snake.pop();
  }

  draw();
}

function draw(){
  // clear
  ctx.clearRect(0,0,canvas.width,canvas.height);

  // background grid subtle
  ctx.fillStyle = '#071124';
  ctx.fillRect(0,0,canvas.width,canvas.height);

  // draw food
  if(food){
    ctx.fillStyle = '#ffb86b';
    roundRect(ctx, food.x*CELL+2, food.y*CELL+2, CELL-4, CELL-4, 6, true, false);
  }

  // draw snake
  for(let i=0;i<snake.length;i++){
    const s = snake[i];
    const t = i===0 ? '#22d3ee' : '#79e6f2';
    ctx.fillStyle = t;
    roundRect(ctx, s.x*CELL+1, s.y*CELL+1, CELL-2, CELL-2, 6, true, false);
  }

  // grid lines (very subtle)
  ctx.strokeStyle = 'rgba(255,255,255,0.02)';
  ctx.lineWidth = 1;
  for(let i=1;i<GRID_SIZE;i++){
    ctx.beginPath();
    ctx.moveTo(i*CELL,0);
    ctx.lineTo(i*CELL,canvas.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0,i*CELL);
    ctx.lineTo(canvas.width,i*CELL);
    ctx.stroke();
  }
}

function roundRect(ctx,x,y,w,h,r,fill,stroke){
  if(typeof r==='number') r = {tl:r,tr:r,br:r,bl:r};
  ctx.beginPath();
  ctx.moveTo(x+r.tl,y);
  ctx.lineTo(x+w-r.tr,y);
  ctx.quadraticCurveTo(x+w,y,x+w,y+r.tr);
  ctx.lineTo(x+w,y+h-r.br);
  ctx.quadraticCurveTo(x+w,y+h,x+w-r.br,y+h);
  ctx.lineTo(x+r.bl,y+h);
  ctx.quadraticCurveTo(x,y+h,x,y+h-r.bl);
  ctx.lineTo(x,y+r.tl);
  ctx.quadraticCurveTo(x,y,x+r.tl,y);
  ctx.closePath();
  if(fill){ctx.fill();}
  if(stroke){ctx.stroke();}
}

// input handling
window.addEventListener('keydown', e=>{
  const key = e.key.toLowerCase();
  if(key === 'arrowup' || key === 'w') setDir(0,-1);
  if(key === 'arrowdown' || key === 's') setDir(0,1);
  if(key === 'arrowleft' || key === 'a') setDir(-1,0);
  if(key === 'arrowright' || key === 'd') setDir(1,0);
  if(key === ' '){ pauseGame(); }
});

function setDir(x,y){
  // prevent reversing
  if(dir.x === -x && dir.y === -y) return;
  dir = {x,y};
}

// buttons
btnStart.addEventListener('click', ()=> startGame());
btnPause.addEventListener('click', ()=> pauseGame());
btnRestart.addEventListener('click', ()=> restartGame());

// Touch controls
const touchUp = document.getElementById('touch-up');
const touchDown = document.getElementById('touch-down');
const touchLeft = document.getElementById('touch-left');
const touchRight = document.getElementById('touch-right');

function handleMobileButton(element, x, y) {
    // Touch start
    element.addEventListener('touchstart', (e) => {
        e.preventDefault();
        setDir(x, y);
    });

    // Mouse click (for testing on desktop)
    element.addEventListener('mousedown', (e) => {
        e.preventDefault();
        setDir(x, y);
    });
}

handleMobileButton(touchUp, 0, -1);
handleMobileButton(touchDown, 0, 1);
handleMobileButton(touchLeft, -1, 0);
handleMobileButton(touchRight, 1, 0);

// Prevent default touch behaviors
document.querySelectorAll('.mobile-controls button').forEach(button => {
    button.addEventListener('touchstart', e => e.preventDefault());
    button.addEventListener('touchend', e => e.preventDefault());
    button.addEventListener('touchmove', e => e.preventDefault());
});

// initialize
resetGame();
draw();

// auto-resize for high-DPI
function resizeCanvas(){
  const ratio = window.devicePixelRatio || 1;
  const size = Math.min(480, window.innerWidth - 80);
  canvas.style.width = size + 'px';
  canvas.style.height = size + 'px';
  canvas.width = size * ratio;
  canvas.height = size * ratio;
  // recalc CELL based on updated canvas
  // keep GRID_SIZE constant; compute new CELL
  window.CELL = canvas.width / GRID_SIZE;
  draw();
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// touch controls - simple swipe
let touchStart = null;
window.addEventListener('touchstart', e=>{
  const t = e.touches[0];
  touchStart = {x:t.clientX,y:t.clientY};
});
window.addEventListener('touchmove', e=>{
  if(!touchStart) return;
  const t = e.touches[0];
  const dx = t.clientX - touchStart.x;
  const dy = t.clientY - touchStart.y;
  if(Math.abs(dx) > 30 || Math.abs(dy) > 30){
    if(Math.abs(dx) > Math.abs(dy)){
      setDir(dx>0?1:-1,0);
    } else {
      setDir(0, dy>0?1:-1);
    }
    touchStart = null;
  }
});

// expose some helpers for debugging
window.SnakeGame = { startGame, pauseGame, restartGame, changeSpeed };
