const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');

const TILE_COUNT = 20;
const CANVAS_SIZE = 400;
const TILE_SIZE = CANVAS_SIZE / TILE_COUNT;
let speed = 8; // moves per second

let snake = [{x:10,y:10}];
let vx = 0, vy = 0;
let tail = 4;
let food = {x:5,y:5};
let score = 0;
let gameOver = false;

function placeFood(){
  food.x = Math.floor(Math.random()*TILE_COUNT);
  food.y = Math.floor(Math.random()*TILE_COUNT);
  // ensure food not on snake
  for(const s of snake){
    if(s.x===food.x && s.y===food.y){ placeFood(); return }
  }
}

function restart(){
  snake = [{x:10,y:10}]; vx = 0; vy = 0; tail = 4; score = 0; gameOver = false; placeFood(); updateScore();
}

function updateScore(){ scoreEl.textContent = 'Score: ' + score }

function update(){
  if(gameOver) return;
  // if the snake isn't moving yet, wait for player input instead of
  // moving — this prevents an immediate self-collision when restarting
  if(vx === 0 && vy === 0) return;

  const head = {x: snake[0].x + vx, y: snake[0].y + vy};
  // move
  snake.unshift(head);
  while(snake.length>tail+1) snake.pop();

  // wall collision
  if(head.x < 0 || head.x >= TILE_COUNT || head.y < 0 || head.y >= TILE_COUNT){
    gameOver = true; return;
  }
  // self collision
  for(let i=1;i<snake.length;i++){
    if(snake[i].x===head.x && snake[i].y===head.y){ gameOver = true; return }
  }
  // food
  if(head.x===food.x && head.y===food.y){ tail++; score+=10; updateScore(); placeFood(); }
}

function draw(){
  // clear
  ctx.fillStyle = '#000';
  ctx.fillRect(0,0,CANVAS_SIZE,CANVAS_SIZE);

  // draw food
  ctx.fillStyle = '#e24';
  ctx.fillRect(food.x * TILE_SIZE, food.y * TILE_SIZE, TILE_SIZE, TILE_SIZE);

  // draw snake
  ctx.fillStyle = '#6f6';
  for(const s of snake){
    ctx.fillRect(s.x * TILE_SIZE, s.y * TILE_SIZE, TILE_SIZE-1, TILE_SIZE-1);
  }

  if(gameOver){
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0,0,CANVAS_SIZE,CANVAS_SIZE);
    ctx.fillStyle = '#fff';
    ctx.font = '20px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Game Over — Press Space to restart', CANVAS_SIZE/2, CANVAS_SIZE/2);
  }
}

let lastTime = 0;
function loop(time){
  requestAnimationFrame(loop);
  if(!lastTime) lastTime = time;
  const secondsSinceLast = (time - lastTime)/1000;
  if(secondsSinceLast < 1 / speed) return;
  lastTime = time;
  update();
  draw();
}

window.addEventListener('keydown', e=>{
  if(e.code === 'ArrowUp' && vy===0){ vx=0; vy=-1 }
  if(e.code === 'ArrowDown' && vy===0){ vx=0; vy=1 }
  if(e.code === 'ArrowLeft' && vx===0){ vx=-1; vy=0 }
  if(e.code === 'ArrowRight' && vx===0){ vx=1; vy=0 }
  if(e.code === 'Space'){
    if(gameOver) restart();
    else { vx=0; vy=0; restart(); }
  }
});

// touch support: simple swipe detection
let touchStart = null;
window.addEventListener('touchstart', e=>{ touchStart = e.touches[0]; });
window.addEventListener('touchend', e=>{
  if(!touchStart) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - touchStart.clientX;
  const dy = t.clientY - touchStart.clientY;
  if(Math.abs(dx) > Math.abs(dy)){
    if(dx>20 && vx===0){ vx=1; vy=0 }
    if(dx<-20 && vx===0){ vx=-1; vy=0 }
  } else {
    if(dy>20 && vy===0){ vx=0; vy=1 }
    if(dy<-20 && vy===0){ vx=0; vy=-1 }
  }
  touchStart = null;
});

// initialize
placeFood(); updateScore(); requestAnimationFrame(loop);