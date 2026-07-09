const boardEl = document.getElementById('board');
const cells = Array.from(document.querySelectorAll('.cell'));
const currentEl = document.getElementById('current');
const messageEl = document.getElementById('message');
const restartBtn = document.getElementById('restart');

let board = Array(9).fill(null);
let current = 'X';
let running = true;

const wins = [
  [0,1,2],[3,4,5],[6,7,8],
  [0,3,6],[1,4,7],[2,5,8],
  [0,4,8],[2,4,6]
];

function render(){
  cells.forEach((c,i)=>{
    c.textContent = board[i] || '';
    c.classList.toggle('used', !!board[i]);
    c.classList.remove('highlight');
  });
  currentEl.textContent = current;
}

function checkWinner(){
  for(const combo of wins){
    const [a,b,c] = combo;
    if(board[a] && board[a] === board[b] && board[a] === board[c]){
      return {winner: board[a], combo};
    }
  }
  if(board.every(Boolean)) return {winner: null};
  return null;
}

function handleClick(e){
  const idx = Number(e.currentTarget.dataset.index);
  if(!running || board[idx]) return;
  board[idx] = current;
  const res = checkWinner();
  if(res){
    running = false;
    if(res.winner){
      messageEl.textContent = `${res.winner} wins!`;
      res.combo.forEach(i=>cells[i].classList.add('highlight'));
    } else {
      messageEl.textContent = `Draw!`;
    }
  } else {
    current = current === 'X' ? 'O' : 'X';
    messageEl.textContent = '';
  }
  render();
}

cells.forEach(c=>c.addEventListener('click', handleClick));
restartBtn.addEventListener('click', ()=>{
  board.fill(null);
  current = 'X';
  running = true;
  messageEl.textContent = '';
  cells.forEach(c=>c.classList.remove('highlight'));
  render();
});

render();