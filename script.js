"use strict";

/* =====================================
   WEIGHT BALANCE
   PHASE 06 - BACKGROUND ENVIRONMENT
===================================== */

const canvas = document.getElementById("gameCanvas");
if (!canvas) throw new Error("Game canvas not found.");

const ctx = canvas.getContext("2d");
if (!ctx) throw new Error("Canvas is not supported.");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

const GameState = Object.freeze({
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
  elapsed: 0
};

const environment = {
  time: 0,
  stars: [],
  particles: []
};

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function createEnvironment() {
  environment.stars = Array.from({ length: 65 }, () => ({
    x: randomBetween(0, WIDTH),
    y: randomBetween(0, HEIGHT - 80),
    radius: randomBetween(0.8, 2.2),
    speed: randomBetween(0.4, 1.4),
    phase: randomBetween(0, Math.PI * 2)
  }));

  environment.particles = Array.from({ length: 18 }, () => ({
    x: randomBetween(0, WIDTH),
    y: randomBetween(0, HEIGHT),
    radius: randomBetween(1, 3),
    speed: randomBetween(8, 20),
    alpha: randomBetween(0.1, 0.35)
  }));
}

function setGameState(nextState) {
  if (!Object.values(GameState).includes(nextState)) return false;
  game.state = nextState;
  return true;
}

function startGame() {
  game.score = 0;
  game.level = 1;
  game.timeRemaining = 120;
  game.elapsed = 0;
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

function updateEnvironment(deltaTime) {
  environment.time += deltaTime;

  for (const particle of environment.particles) {
    particle.y -= particle.speed * deltaTime;

    if (particle.y < -5) {
      particle.y = HEIGHT;
      particle.x = randomBetween(0, WIDTH);
    }
  }
}

function drawSky() {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);

  gradient.addColorStop(0, "#142746");
  gradient.addColorStop(0.55, "#101d35");
  gradient.addColorStop(1, "#080f20");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const glow = ctx.createRadialGradient(
    WIDTH / 2,
    150,
    20,
    WIDTH / 2,
    150,
    420
  );

  glow.addColorStop(0, "rgba(63,111,168,.22)");
  glow.addColorStop(1, "rgba(63,111,168,0)");

  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

function drawStars() {
  ctx.save();

  for (const star of environment.stars) {
    const pulse =
      0.35 +
      Math.sin(environment.time * star.speed + star.phase) * 0.3;

    ctx.globalAlpha = Math.max(0.1, pulse);
    ctx.fillStyle = "#dceaff";

    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawFloatingParticles() {
  ctx.save();

  for (const particle of environment.particles) {
    ctx.globalAlpha = particle.alpha;
    ctx.fillStyle = "#f6c85f";

    ctx.beginPath();
    ctx.arc(
      particle.x,
      particle.y,
      particle.radius,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  ctx.restore();
}

function drawBackgroundGrid() {
  ctx.save();

  ctx.strokeStyle = "rgba(150,180,220,.055)";
  ctx.lineWidth = 1;

  for (let x = 0; x <= WIDTH; x += 50) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, HEIGHT);
    ctx.stroke();
  }

  for (let y = 0; y <= HEIGHT; y += 50) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
    ctx.stroke();
  }

  ctx.restore();
}

function drawFloor() {
  const floorY = HEIGHT - 65;

  const gradient = ctx.createLinearGradient(
    0,
    floorY,
    0,
    HEIGHT
  );

  gradient.addColorStop(0, "#263c5d");
  gradient.addColorStop(1, "#0b1426");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, floorY, WIDTH, HEIGHT - floorY);

  ctx.fillStyle = "#f6c85f";
  ctx.fillRect(0, floorY, WIDTH, 3);

  ctx.save();
  ctx.globalAlpha = 0.12;
  ctx.strokeStyle = "#c9d9f2";

  for (let x = 20; x < WIDTH; x += 70) {
    ctx.beginPath();
    ctx.moveTo(x, floorY + 15);
    ctx.lineTo(x + 30, HEIGHT);
    ctx.stroke();
  }

  ctx.restore();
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

  ctx.save();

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

  ctx.strokeStyle = "#ffe5a0";
  ctx.lineWidth = 8;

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

  ctx.restore();
}

function drawStatus() {
  ctx.textAlign = "center";

  ctx.fillStyle = "#ffe5a0";
  ctx.font = "bold 25px Segoe UI, Arial";
  ctx.fillText("WEIGHT BALANCE", WIDTH / 2, 48);

  ctx.fillStyle = "#b8c6df";
  ctx.font = "15px Segoe UI, Arial";
  ctx.fillText(
    "LEVEL " + game.level + "  |  SCORE " + game.score,
    WIDTH / 2,
    78
  );

  if (game.state === GameState.MENU) {
    ctx.fillStyle = "#ffffff";
    ctx.fillText("READY TO PLAY", WIDTH / 2, 135);
  }

  if (game.state === GameState.PAUSED) {
    ctx.fillStyle = "#ffe5a0";
    ctx.fillText("GAME PAUSED", WIDTH / 2, 135);
  }

  if (game.state === GameState.WON) {
    ctx.fillStyle = "#48d6a0";
    ctx.fillText("LEVEL COMPLETED!", WIDTH / 2, 135);
  }

  if (game.state === GameState.LOST) {
    ctx.fillStyle = "#ff6b78";
    ctx.fillText("TIME OVER", WIDTH / 2, 135);
  }
}

function drawScene() {
  drawSky();
  drawBackgroundGrid();
  drawStars();
  drawFloatingParticles();
  drawFloor();
  drawBalanceScale();
  drawStatus();
}

function updateGame(deltaTime) {
  updateEnvironment(deltaTime);

  if (game.state === GameState.PLAYING) {
    game.elapsed += deltaTime;
  }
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

createEnvironment();
requestAnimationFrame(gameLoop);

window.WeightBalance = Object.freeze({
  getState: () => game.state,
  start: startGame,
  pause: pauseGame,
  resume: resumeGame,
  restart: restartGame
});

console.log("Phase 06: Animated environment initialized.");
