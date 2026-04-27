const canvas = document.getElementById('game');
const context = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const bestScoreElement = document.getElementById('best-score');
const statusElement = document.getElementById('status');
const restartButton = document.getElementById('restart');
const themeToggle = document.getElementById('theme-toggle');
const themeToggleText = themeToggle.querySelector('.toggle-text');
const directionButtons = document.querySelectorAll('[data-direction]');

const themeStorageKey = 'snake-theme';
const highScoreStorageKey = 'snakeHighScore';
const darkTheme = 'dark';
const lightTheme = 'light';

const cellSize = 20;
const tileCount = canvas.width / cellSize;
const tickMs = 120;
const directions = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};
const keyDirections = {
  ArrowUp: directions.up,
  KeyW: directions.up,
  ArrowDown: directions.down,
  KeyS: directions.down,
  ArrowLeft: directions.left,
  KeyA: directions.left,
  ArrowRight: directions.right,
  KeyD: directions.right,
};

let snake;
let food;
let direction;
let nextDirection;
let score;
let bestScore;
let gameLoop;
let gameOver;
let started;
let activeTheme;

function getSavedHighScore() {
  try {
    const savedHighScore = window.localStorage.getItem(highScoreStorageKey);

    if (!/^\d+$/.test(savedHighScore || '')) {
      return 0;
    }

    const parsedHighScore = Number.parseInt(savedHighScore, 10);
    return Number.isFinite(parsedHighScore) ? parsedHighScore : 0;
  } catch (error) {
    return 0;
  }
}

function saveHighScore(value) {
  try {
    window.localStorage.setItem(highScoreStorageKey, String(value));
  } catch (error) {
    // Ignore storage failures so the game remains playable in private or restricted contexts.
  }
}

function updateScoreDisplays() {
  scoreElement.textContent = score;
  bestScoreElement.textContent = bestScore;
}

function updateBestScore() {
  if (score <= bestScore) {
    return false;
  }

  bestScore = score;
  saveHighScore(bestScore);
  updateScoreDisplays();
  return true;
}

function getSavedTheme() {
  try {
    const savedTheme = window.localStorage.getItem(themeStorageKey);
    return savedTheme === lightTheme || savedTheme === darkTheme ? savedTheme : null;
  } catch (error) {
    return null;
  }
}

function saveTheme(theme) {
  try {
    window.localStorage.setItem(themeStorageKey, theme);
  } catch (error) {
    // Ignore storage failures so the game remains playable in private or restricted contexts.
  }
}

function getPreferredTheme() {
  const savedTheme = getSavedTheme();
  if (savedTheme) {
    return savedTheme;
  }

  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
    return lightTheme;
  }

  return darkTheme;
}

function getThemeColor(variableName) {
  return getComputedStyle(document.documentElement).getPropertyValue(variableName).trim();
}

function applyTheme(theme, persist = true) {
  activeTheme = theme === lightTheme ? lightTheme : darkTheme;
  document.documentElement.dataset.theme = activeTheme;
  themeToggle.setAttribute('aria-pressed', String(activeTheme === lightTheme));
  themeToggle.setAttribute(
    'aria-label',
    activeTheme === lightTheme ? 'Switch to dark mode' : 'Switch to light mode'
  );
  themeToggleText.textContent = activeTheme === lightTheme ? 'Light' : 'Dark';

  if (persist) {
    saveTheme(activeTheme);
  }

  if (snake && food) {
    draw();
  }
}

function toggleTheme() {
  applyTheme(activeTheme === lightTheme ? darkTheme : lightTheme);
}

function resetGame() {
  bestScore = Math.max(bestScore || 0, getSavedHighScore());
  snake = [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  gameOver = false;
  started = false;
  updateScoreDisplays();
  statusElement.textContent = 'Press an arrow key or WASD to start.';
  placeFood();
  draw();
  stopLoop();
}

function startGame() {
  if (started || gameOver) {
    return;
  }

  started = true;
  statusElement.textContent = 'Eat the food. Avoid walls and yourself.';
  gameLoop = window.setInterval(tick, tickMs);
}

function stopLoop() {
  if (gameLoop) {
    window.clearInterval(gameLoop);
    gameLoop = null;
  }
}

function tick() {
  direction = nextDirection;
  const head = snake[0];
  const nextHead = { x: head.x + direction.x, y: head.y + direction.y };

  if (hitWall(nextHead) || hitSnake(nextHead)) {
    endGame();
    return;
  }

  snake.unshift(nextHead);

  if (nextHead.x === food.x && nextHead.y === food.y) {
    score += 1;
    updateScoreDisplays();
    updateBestScore();
    placeFood();
  } else {
    snake.pop();
  }

  draw();
}

function endGame() {
  gameOver = true;
  stopLoop();
  updateBestScore();
  statusElement.textContent = `Game over! Final score: ${score}. Press Restart to play again.`;
  draw();
}

function hitWall(position) {
  return position.x < 0 || position.x >= tileCount || position.y < 0 || position.y >= tileCount;
}

function hitSnake(position) {
  return snake.some(segment => segment.x === position.x && segment.y === position.y);
}

function placeFood() {
  do {
    food = {
      x: Math.floor(Math.random() * tileCount),
      y: Math.floor(Math.random() * tileCount),
    };
  } while (snake.some(segment => segment.x === food.x && segment.y === food.y));
}

function draw() {
  context.fillStyle = getThemeColor('--board-bg');
  context.fillRect(0, 0, canvas.width, canvas.height);

  drawGrid();
  drawFood();
  drawSnake();

  if (gameOver) {
    context.fillStyle = getThemeColor('--game-over-overlay');
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = getThemeColor('--game-over-text');
    context.font = '700 34px system-ui, sans-serif';
    context.textAlign = 'center';
    context.fillText('Game Over', canvas.width / 2, canvas.height / 2);
  }
}

function drawGrid() {
  context.strokeStyle = getThemeColor('--grid-line');
  context.lineWidth = 1;

  for (let position = 0; position <= canvas.width; position += cellSize) {
    context.beginPath();
    context.moveTo(position, 0);
    context.lineTo(position, canvas.height);
    context.stroke();

    context.beginPath();
    context.moveTo(0, position);
    context.lineTo(canvas.width, position);
    context.stroke();
  }
}

function drawSnake() {
  snake.forEach((segment, index) => {
    context.fillStyle = index === 0 ? getThemeColor('--snake-head') : getThemeColor('--snake-body');
    context.fillRect(segment.x * cellSize + 1, segment.y * cellSize + 1, cellSize - 2, cellSize - 2);
  });
}

function drawFood() {
  context.fillStyle = getThemeColor('--food');
  context.beginPath();
  context.arc(
    food.x * cellSize + cellSize / 2,
    food.y * cellSize + cellSize / 2,
    cellSize / 2 - 2,
    0,
    Math.PI * 2
  );
  context.fill();
}

function setDirection(newDirection) {
  const reversing = newDirection.x + direction.x === 0 && newDirection.y + direction.y === 0;

  if (!reversing) {
    nextDirection = newDirection;
  }

  startGame();
}

function handleKeyDown(event) {
  const newDirection = keyDirections[event.code];
  if (!newDirection) {
    return;
  }

  event.preventDefault();
  if (!gameOver) {
    setDirection(newDirection);
  }
}

function handleDirectionButton(event) {
  event.preventDefault();

  const directionName = event.currentTarget.dataset.direction;
  const newDirection = directions[directionName];

  if (newDirection && !gameOver) {
    setDirection(newDirection);
  }
}

document.addEventListener('keydown', handleKeyDown);
themeToggle.addEventListener('click', toggleTheme);
restartButton.addEventListener('click', resetGame);
directionButtons.forEach(button => {
  button.addEventListener('pointerdown', handleDirectionButton);
});

applyTheme(getPreferredTheme(), false);
resetGame();
