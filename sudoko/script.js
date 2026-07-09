const boardEl = document.getElementById("board");
const difficultyEl = document.getElementById("difficulty");
const timerEl = document.getElementById("timer");
const filledCountEl = document.getElementById("filledCount");
const messageEl = document.getElementById("message");
const newGameBtn = document.getElementById("newGameBtn");
const resetBtn = document.getElementById("resetBtn");
const checkBtn = document.getElementById("checkBtn");
const hintBtn = document.getElementById("hintBtn");
const solveBtn = document.getElementById("solveBtn");
const noteBtn = document.getElementById("noteBtn");

const DIFFICULTY_GIVENS = {
  easy: 44,
  medium: 36,
  hard: 30,
  expert: 26
};

let puzzle = Array(81).fill(0);
let solution = Array(81).fill(0);
let entries = Array(81).fill(0);
let notes = Array.from({ length: 81 }, () => new Set());
let selectedIndex = 0;
let noteMode = false;
let showErrors = false;
let hintIndex = -1;
let seconds = 0;
let timerId = null;

function shuffle(values) {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function rowOf(index) {
  return Math.floor(index / 9);
}

function colOf(index) {
  return index % 9;
}

function boxStart(index) {
  const row = Math.floor(rowOf(index) / 3) * 3;
  const col = Math.floor(colOf(index) / 3) * 3;
  return row * 9 + col;
}

function canPlace(grid, index, value) {
  const row = rowOf(index);
  const col = colOf(index);
  const box = boxStart(index);

  for (let i = 0; i < 9; i++) {
    if (grid[row * 9 + i] === value) return false;
    if (grid[i * 9 + col] === value) return false;
  }

  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (grid[box + r * 9 + c] === value) return false;
    }
  }

  return true;
}

function findBestEmpty(grid) {
  let bestIndex = -1;
  let bestCandidates = null;

  for (let i = 0; i < 81; i++) {
    if (grid[i] !== 0) continue;

    const candidates = [];
    for (let value = 1; value <= 9; value++) {
      if (canPlace(grid, i, value)) candidates.push(value);
    }

    if (candidates.length === 0) return { index: i, candidates };
    if (!bestCandidates || candidates.length < bestCandidates.length) {
      bestIndex = i;
      bestCandidates = candidates;
      if (candidates.length === 1) break;
    }
  }

  return { index: bestIndex, candidates: bestCandidates || [] };
}

function fillGrid(grid) {
  const index = grid.indexOf(0);
  if (index === -1) return true;

  for (const value of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) {
    if (!canPlace(grid, index, value)) continue;
    grid[index] = value;
    if (fillGrid(grid)) return true;
    grid[index] = 0;
  }

  return false;
}

function countSolutions(grid, limit = 2) {
  const search = grid.slice();
  let count = 0;

  function walk() {
    if (count >= limit) return;

    const { index, candidates } = findBestEmpty(search);
    if (index === -1) {
      count++;
      return;
    }

    for (const value of candidates) {
      search[index] = value;
      walk();
      search[index] = 0;
      if (count >= limit) return;
    }
  }

  walk();
  return count;
}

function generatePuzzle(difficulty) {
  const full = Array(81).fill(0);
  fillGrid(full);

  const targetGivens = DIFFICULTY_GIVENS[difficulty] || DIFFICULTY_GIVENS.medium;
  const puzzleGrid = full.slice();
  const positions = shuffle([...Array(81).keys()]);
  let givens = 81;

  for (const index of positions) {
    if (givens <= targetGivens) break;

    const previous = puzzleGrid[index];
    puzzleGrid[index] = 0;

    if (countSolutions(puzzleGrid, 2) !== 1) {
      puzzleGrid[index] = previous;
    } else {
      givens--;
    }
  }

  return { puzzleGrid, solutionGrid: full };
}

function isRelated(a, b) {
  return rowOf(a) === rowOf(b) || colOf(a) === colOf(b) || boxStart(a) === boxStart(b);
}

function renderBoard() {
  boardEl.innerHTML = "";

  for (let index = 0; index < 81; index++) {
    const cell = document.createElement("button");
    const value = entries[index];
    const fixed = puzzle[index] !== 0;
    const selectedValue = entries[selectedIndex];

    cell.type = "button";
    cell.className = "cell";
    cell.setAttribute("aria-label", `Row ${rowOf(index) + 1}, column ${colOf(index) + 1}`);
    cell.dataset.index = String(index);

    if (fixed) cell.classList.add("fixed");
    if (index === selectedIndex) cell.classList.add("selected");
    if (index !== selectedIndex && isRelated(index, selectedIndex)) cell.classList.add("related");
    if (value && selectedValue && value === selectedValue) cell.classList.add("same-number");
    if (showErrors && value && value !== solution[index]) cell.classList.add("error");
    if (index === hintIndex) cell.classList.add("hint");

    if (value) {
      cell.textContent = value;
    } else if (notes[index].size) {
      const grid = document.createElement("span");
      grid.className = "notes-grid";
      for (let n = 1; n <= 9; n++) {
        const note = document.createElement("span");
        note.textContent = notes[index].has(n) ? n : "";
        grid.appendChild(note);
      }
      cell.appendChild(grid);
    }

    cell.addEventListener("click", () => {
      selectedIndex = index;
      hintIndex = -1;
      renderBoard();
    });

    boardEl.appendChild(cell);
  }

  updateStats();
}

function updateStats() {
  const filled = entries.filter(Boolean).length;
  filledCountEl.textContent = `${filled}/81`;
}

function setMessage(text) {
  messageEl.textContent = text;
}

function formatTime(value) {
  const minutes = String(Math.floor(value / 60)).padStart(2, "0");
  const secs = String(value % 60).padStart(2, "0");
  return `${minutes}:${secs}`;
}

function startTimer() {
  clearInterval(timerId);
  seconds = 0;
  timerEl.textContent = "00:00";
  timerId = setInterval(() => {
    seconds++;
    timerEl.textContent = formatTime(seconds);
  }, 1000);
}

function stopTimer() {
  clearInterval(timerId);
  timerId = null;
}

function clearPeerNotes(index, value) {
  for (let i = 0; i < 81; i++) {
    if (isRelated(i, index)) notes[i].delete(value);
  }
}

function setCellValue(value) {
  if (puzzle[selectedIndex] !== 0) return;

  hintIndex = -1;
  showErrors = false;

  if (noteMode && value !== 0) {
    if (entries[selectedIndex] === 0) {
      if (notes[selectedIndex].has(value)) {
        notes[selectedIndex].delete(value);
      } else {
        notes[selectedIndex].add(value);
      }
    }
  } else {
    entries[selectedIndex] = value;
    notes[selectedIndex].clear();
    if (value !== 0) clearPeerNotes(selectedIndex, value);
  }

  renderBoard();
  checkCompletion();
}

function checkCompletion() {
  if (entries.every((value, index) => value === solution[index])) {
    stopTimer();
    showErrors = false;
    setMessage(`Solved in ${formatTime(seconds)}.`);
    renderBoard();
  }
}

function moveSelection(deltaRow, deltaCol) {
  const row = Math.min(8, Math.max(0, rowOf(selectedIndex) + deltaRow));
  const col = Math.min(8, Math.max(0, colOf(selectedIndex) + deltaCol));
  selectedIndex = row * 9 + col;
  hintIndex = -1;
  renderBoard();
}

function resetPuzzle() {
  entries = puzzle.slice();
  notes = Array.from({ length: 81 }, () => new Set());
  selectedIndex = puzzle.findIndex((value) => value === 0);
  if (selectedIndex === -1) selectedIndex = 0;
  showErrors = false;
  hintIndex = -1;
  noteMode = false;
  noteBtn.setAttribute("aria-pressed", "false");
  setMessage("Puzzle reset.");
  startTimer();
  renderBoard();
}

function revealHint() {
  const emptyIndexes = entries
    .map((value, index) => ({ value, index }))
    .filter((item) => item.value !== solution[item.index]);

  if (!emptyIndexes.length) {
    checkCompletion();
    return;
  }

  const { index } = emptyIndexes[Math.floor(Math.random() * emptyIndexes.length)];
  entries[index] = solution[index];
  notes[index].clear();
  selectedIndex = index;
  hintIndex = index;
  showErrors = false;
  setMessage("Hint placed.");
  renderBoard();
  checkCompletion();
}

function checkBoard() {
  showErrors = true;

  const wrong = entries.filter((value, index) => value && value !== solution[index]).length;
  const empty = entries.filter((value) => value === 0).length;

  if (wrong) {
    setMessage(`${wrong} cell${wrong === 1 ? "" : "s"} need another look.`);
  } else if (empty) {
    setMessage("No mistakes found so far.");
  } else {
    checkCompletion();
    return;
  }

  renderBoard();
}

function solveBoard() {
  entries = solution.slice();
  notes = Array.from({ length: 81 }, () => new Set());
  showErrors = false;
  hintIndex = -1;
  stopTimer();
  setMessage("Solution revealed.");
  renderBoard();
}

function setGenerating(isGenerating) {
  document.body.classList.toggle("generating", isGenerating);
  newGameBtn.disabled = isGenerating;
  resetBtn.disabled = isGenerating;
  checkBtn.disabled = isGenerating;
  hintBtn.disabled = isGenerating;
  solveBtn.disabled = isGenerating;
}

function newGame() {
  setGenerating(true);
  setMessage("Generating a fresh puzzle...");

  setTimeout(() => {
    const generated = generatePuzzle(difficultyEl.value);
    puzzle = generated.puzzleGrid;
    solution = generated.solutionGrid;
    entries = puzzle.slice();
    notes = Array.from({ length: 81 }, () => new Set());
    selectedIndex = puzzle.findIndex((value) => value === 0);
    if (selectedIndex === -1) selectedIndex = 0;
    showErrors = false;
    hintIndex = -1;
    noteMode = false;
    noteBtn.setAttribute("aria-pressed", "false");
    setGenerating(false);
    setMessage(`${difficultyEl.options[difficultyEl.selectedIndex].text} puzzle ready.`);
    startTimer();
    renderBoard();
  }, 40);
}

newGameBtn.addEventListener("click", newGame);
resetBtn.addEventListener("click", resetPuzzle);
checkBtn.addEventListener("click", checkBoard);
hintBtn.addEventListener("click", revealHint);
solveBtn.addEventListener("click", solveBoard);

noteBtn.addEventListener("click", () => {
  noteMode = !noteMode;
  noteBtn.setAttribute("aria-pressed", String(noteMode));
  setMessage(noteMode ? "Notes on." : "Notes off.");
});

document.querySelectorAll("[data-number]").forEach((button) => {
  button.addEventListener("click", () => {
    setCellValue(Number(button.dataset.number));
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key >= "1" && event.key <= "9") {
    setCellValue(Number(event.key));
  } else if (event.key === "Backspace" || event.key === "Delete" || event.key === "0") {
    setCellValue(0);
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    moveSelection(-1, 0);
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    moveSelection(1, 0);
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    moveSelection(0, -1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    moveSelection(0, 1);
  } else if (event.key.toLowerCase() === "n") {
    noteBtn.click();
  }
});

newGame();
