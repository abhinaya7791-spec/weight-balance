"use strict";

/* =====================================
   WEIGHT BALANCE
   PHASE 05 - GAME STATE MANAGEMENT
===================================== */

const canvas = document.getElementById("gameCanvas");
if (!canvas) throw new Error("Game canvas not found.");

const ctx = canvas.getContext("2d");
if (!ctx) throw new Error("Canvas is not supported.");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

const GameState = Object.freeze({
  LOADING: "loading",
  MENU: "menu",
  PLAYING: "playing",
  PAUSED: "paused",
  WON: "won",
  LOST: "lost"
});

const game = {
  state: GameState.MENU,
  level: 1,
  score: 0,
  timeRemaining: 120,
  lastFrame: 0,
  elapsed: 0,
  initialized: false
};

function setGameState(nextState) {
  const validStates = Object.values(GameState);

  if (!validStates.includes(nextState)) {
    console.error("Invalid game state:", nextState);
    return false;
  }

  game.state = nextState;
  console.log("Game state:", nextState);
  return true;
}

function startGame() {
  game.score = 0;
  game.timeRemaining = 120;
  game.elapsed = 0;
  game.level = 1;

  setGameState(GameState.PLAYING);
}

function pauseGame() {
  if (game.state === GameState.PLAYING) {
    setGameState(GameState.PAUSED);
  }
}

function resumeGame() {
  if (game.state === GameState.PAUSED) {
    setGameState(GameState.PLAYING);
  }
}

function restartGame() {
  startGame();
}

function updateGame(deltaTime) {
  if (game.state !== GameState.PLAYING) return;

  game.elapsed += deltaTime;
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, "#172844");
  gradient.addColorStop(1, "#0b1426");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.save();
  ctx.globalAlpha = 0.12;
  ctx.strokeStyle = "#9db4d9";

  for (let x = 0; x < WIDTH; x += 50) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, HEIGHT);
    ctx.stroke();
  }

  for (let y = 0; y < HEIGHT; y += 50) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
    ctx.stroke();
  }

  ctx.restore();
}

function drawFloor() {
  const floorY = HEIGHT - 65;

  ctx.fillStyle = "#263c5d";
  ctx.fillRect(0, floorY, WIDTH, HEIGHT - floorY);

  ctx.fillStyle = "#f6c85f";
  ctx.fillRect(0, floorY, WIDTH, 3);
}

function drawPlatform(x, y, width, height) {
  const gradient = ctx.createLinearGradient(x, y, x, y + height);
  gradient.addColorStop(0, "#ffe5a0");
  gradient.addColorStop(1, "#a9752e");

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 8);
  ctx.fill();
}

function drawBalanceScale() {
  const centerX = WIDTH / 2;
  const baseY = HEIGHT - 77;

  ctx.fillStyle = "#d69b43";
  ctx.beginPath();
  ctx.moveTo(centerX - 75, baseY);
  ctx.lineTo(centerX + 75, baseY);
  ctx.lineTo(centerX, baseY - 24);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#f6c85f";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";

  ctx.beginPath();
  ctx.moveTo(centerX, baseY - 125);
  ctx.lineTo(centerX, baseY - 15);
  ctx.stroke();

  ctx.lineWidth = 8;
  ctx.strokeStyle = "#ffe5a0";

  ctx.beginPath();
  ctx.moveTo(centerX - 205, baseY - 125);
  ctx.lineTo(centerX + 205, baseY - 125);
  ctx.stroke();

  ctx.fillStyle = "#f6c85f";
  ctx.beginPath();
  ctx.arc(centerX, baseY - 125, 11, 0, Math.PI * 2);
  ctx.fill();

  drawPlatform(centerX - 255, baseY - 105, 100, 12);
  drawPlatform(centerX + 155, baseY - 105, 100, 12);
}

function drawStatus() {
  ctx.fillStyle = "#ffe5a0";
  ctx.font = "bold 25px Segoe UI, Arial";
  ctx.textAlign = "center";
  ctx.fillText("WEIGHT BALANCE", WIDTH / 2, 48);

  ctx.font = "15px Segoe UI, Arial";
  ctx.fillStyle = "#b8c6df";
  ctx.fillText(
    "LEVEL " + game.level + "   |   SCORE " + game.score,
    WIDTH / 2,
    78
  );

  ctx.font = "bold 18px Segoe UI, Arial";

  if (game.state === GameState.MENU) {
    ctx.fillStyle = "#ffffff";
    ctx.fillText("READY TO PLAY", WIDTH / 2, 135);
  } else if (game.state === GameState.PAUSED) {
    ctx.fillStyle = "#ffe5a0";
    ctx.fillText("GAME PAUSED", WIDTH / 2, 135);
  } else if (game.state === GameState.WON) {
    ctx.fillStyle = "#48d6a0";
    ctx.fillText("LEVEL COMPLETED!", WIDTH / 2, 135);
  } else if (game.state === GameState.LOST) {
    ctx.fillStyle = "#ff6b78";
    ctx.fillText("TIME OVER", WIDTH / 2, 135);
  }
}

function drawScene() {
  drawBackground();
  drawFloor();
  drawBalanceScale();
  drawStatus();
}

function gameLoop(timestamp) {
  const deltaTime = game.lastFrame
    ? Math.min((timestamp - game.lastFrame) / 1000, 0.05)
    : 0;

  game.lastFrame = timestamp;

  updateGame(deltaTime);

  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  drawScene();

  requestAnimationFrame(gameLoop);
}

game.initialized = true;
requestAnimationFrame(gameLoop);

window.WeightBalance = Object.freeze({
  getState: () => game.state,
  start: startGame,
  pause: pauseGame,
  resume: resumeGame,
  restart: restartGame
});

console.log("Phase 05: Game state manager initialized.");
