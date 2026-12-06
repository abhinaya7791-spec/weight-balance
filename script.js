"use strict";

/* =====================================
   WEIGHT BALANCE
   PHASE 09 - PLATFORM MECHANICS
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

const scale = {
  centerX: WIDTH / 2,
  centerY: HEIGHT - 202,
  beamLength: 390,
  beamAngle: 0,
  targetAngle: 0,
  platformWidth: 112,
  platformHeight: 13,
  ropeLength: 58,
  pivotRadius: 17
};

/* WEIGHT OBJECT DEFINITIONS */

const objectTypes = {
  light: { weight: 1, radius: 17, color: "#55d6be", label: "1" },
  medium: { weight: 2, radius: 21, color: "#68a8ff", label: "2" },
  heavy: { weight: 3, radius: 25, color: "#f6c85f", label: "3" },
  extraHeavy: { weight: 5, radius: 29, color: "#ff8291", label: "5" }
};

let weightObjects = [];
let nextObjectId = 1;

/* PLATFORM DEFINITIONS */

const platforms = {
  left: {
    id: "left",
    label: "LEFT PLATFORM",
    capacity: 5,
    objects: [],
    centerX: scale.centerX - scale.beamLength / 2,
    centerY: scale.centerY + scale.ropeLength + 14,
    width: scale.platformWidth,
    height: 13
  },

  right: {
    id: "right",
    label: "RIGHT PLATFORM",
    capacity: 5,
    objects: [],
    centerX: scale.centerX + scale.beamLength / 2,
    centerY: scale.centerY + scale.ropeLength + 14,
    width: scale.platformWidth,
    height: 13
  }
};

function createWeightObject(type, x, y) {
  const definition = objectTypes[type];

  if (!definition) {
    throw new Error("Unknown weight type: " + type);
  }

  return {
    id: nextObjectId++,
    type,
    weight: definition.weight,
    radius: definition.radius,
    color: definition.color,
    label: definition.label,
    x,
    y,
    vx: 0,
    vy: 0,
    selected: false,
    location: "tray",
    platformId: null
  };
}

function createInitialObjects() {
  weightObjects = [];
  nextObjectId = 1;

  const definitions = [
    ["light", 160],
    ["medium", 250],
    ["heavy", 340],
    ["extraHeavy", 455],
    ["light", 545],
    ["medium", 640],
    ["heavy", 745]
  ];

  for (const [type, x] of definitions) {
    weightObjects.push(createWeightObject(type, x, 420));
  }

  resetPlatforms();
}

function resetPlatforms() {
  for (const platform of Object.values(platforms)) {
    platform.objects = [];
  }
}

function getObjectById(id) {
  return weightObjects.find(object => object.id === id) || null;
}

function getTotalWeight() {
  return weightObjects.reduce(
    (total, object) => total + object.weight,
    0
  );
}

function getPlatformWeight(platformId) {
  const platform = platforms[platformId];
  if (!platform) return 0;

  return platform.objects.reduce((total, objectId) => {
    const object = getObjectById(objectId);
    return total + (object ? object.weight : 0);
  }, 0);
}

function getPlatformObjectCount(platformId) {
  const platform = platforms[platformId];
  return platform ? platform.objects.length : 0;
}

function removeFromCurrentPlatform(object) {
  if (!object.platformId) return;

  const previousPlatform = platforms[object.platformId];

  if (previousPlatform) {
    previousPlatform.objects =
      previousPlatform.objects.filter(id => id !== object.id);
  }

  object.platformId = null;
}

function placeObjectOnPlatform(objectId, platformId) {
  const object = getObjectById(objectId);
  const platform = platforms[platformId];

  if (!object || !platform) {
    return { success: false, message: "Invalid object or platform." };
  }

  if (object.location === "platform" &&
      object.platformId === platformId) {
    return { success: false, message: "Object is already here." };
  }

  const existingCount = platform.objects.length;

  if (existingCount >= platform.capacity) {
    return { success: false, message: "Platform is full." };
  }

  removeFromCurrentPlatform(object);

  platform.objects.push(object.id);

  object.location = "platform";
  object.platformId = platformId;
  object.selected = false;

  arrangePlatformObjects(platformId);

  return {
    success: true,
    message: "Object placed on " + platform.label
  };
}

function returnObjectToTray(objectId) {
  const object = getObjectById(objectId);
  if (!object) return false;

  removeFromCurrentPlatform(object);

  object.location = "tray";
  object.x = 120 + (weightObjects.indexOf(object) % 7) * 125;
  object.y = 420;
  object.selected = false;

  return true;
}

function arrangePlatformObjects(platformId) {
  const platform = platforms[platformId];
  if (!platform) return;

  const count = platform.objects.length;
  const gap = Math.min(30, platform.width / Math.max(count, 1));

  platform.objects.forEach((objectId, index) => {
    const object = getObjectById(objectId);
    if (!object) return;

    object.x = platform.centerX +
      (index - (count - 1) / 2) * gap;

    object.y = platform.centerY - object.radius - 2;
  });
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

  createInitialObjects();
  scale.targetAngle = 0;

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
    WIDTH / 2, 150, 20,
    WIDTH / 2, 150, 420
  );

  glow.addColorStop(0, "rgba(63,111,168,.22)");
  glow.addColorStop(1, "rgba(63,111,168,0)");

  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

function drawStars() {
  ctx.save();

  for (const star of environment.stars) {
    const pulse = 0.35 +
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
  const gradient = ctx.createLinearGradient(0, floorY, 0, HEIGHT);

  gradient.addColorStop(0, "#263c5d");
  gradient.addColorStop(1, "#0b1426");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, floorY, WIDTH, HEIGHT - floorY);

  ctx.fillStyle = "#f6c85f";
  ctx.fillRect(0, floorY, WIDTH, 3);
}

function drawHangingPlatform(offsetX, platformId) {
  const ropeBottom = scale.ropeLength;
  const platform = platforms[platformId];

  ctx.strokeStyle = "#e8bd69";
  ctx.lineWidth = 4;

  ctx.beginPath();
  ctx.moveTo(offsetX - 43, 5);
  ctx.lineTo(offsetX - 43, ropeBottom);
  ctx.moveTo(offsetX + 43, 5);
  ctx.lineTo(offsetX + 43, ropeBottom);
  ctx.stroke();

  const gradient = ctx.createLinearGradient(
    offsetX, ropeBottom,
    offsetX, ropeBottom + 15
  );

  gradient.addColorStop(0, "#ffe5a0");
  gradient.addColorStop(1, "#a9752e");

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.roundRect(
    offsetX - platform.width / 2,
    ropeBottom,
    platform.width,
    platform.height,
    6
  );
  ctx.fill();
}

function drawMetalBeam() {
  const halfLength = scale.beamLength / 2;

  ctx.save();
  ctx.translate(scale.centerX, scale.centerY);
  ctx.rotate(scale.beamAngle);

  ctx.shadowColor = "rgba(0,0,0,.4)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;

  const gradient = ctx.createLinearGradient(0, -10, 0, 10);
  gradient.addColorStop(0, "#fff0b7");
  gradient.addColorStop(0.45, "#f6c85f");
  gradient.addColorStop(1, "#a9752e");

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.roundRect(-halfLength, -9, scale.beamLength, 18, 8);
  ctx.fill();

  ctx.shadowColor = "transparent";

  drawHangingPlatform(-halfLength, "left");
  drawHangingPlatform(halfLength, "right");

  ctx.restore();
}

function drawPivot() {
  const x = scale.centerX;
  const y = scale.centerY + 5;

  ctx.fillStyle = "#d69b43";
  ctx.beginPath();
  ctx.moveTo(x - 60, HEIGHT - 77);
  ctx.lineTo(x + 60, HEIGHT - 77);
  ctx.lineTo(x, y + 8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#f6c85f";
  ctx.beginPath();
  ctx.arc(x, y, scale.pivotRadius, 0, Math.PI * 2);
  ctx.fill();
}

function drawScale() {
  drawMetalBeam();
  drawPivot();
}

function drawWeightObject(object) {
  ctx.save();

  ctx.shadowColor = object.color;
  ctx.shadowBlur = object.selected ? 22 : 9;

  const gradient = ctx.createRadialGradient(
    object.x - object.radius * 0.35,
    object.y - object.radius * 0.4,
    2,
    object.x,
    object.y,
    object.radius
  );

  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.25, object.color);
  gradient.addColorStop(1, "#26344e");

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(object.x, object.y, object.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = object.selected ? "#ffffff" : "rgba(255,255,255,.45)";
  ctx.lineWidth = object.selected ? 3 : 1.5;
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 15px Segoe UI, Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(object.label, object.x, object.y);

  ctx.restore();
}

function drawObjectTray() {
  ctx.fillStyle = "rgba(8,15,32,.65)";
  ctx.beginPath();
  ctx.roundRect(65, 365, WIDTH - 130, 105, 14);
  ctx.fill();

  ctx.strokeStyle = "rgba(246,200,95,.2)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = "#ffe5a0";
  ctx.font = "bold 13px Segoe UI, Arial";
  ctx.textAlign = "left";
  ctx.fillText("AVAILABLE WEIGHTS", 85, 389);

  for (const object of weightObjects) {
    if (object.location === "tray") {
      drawWeightObject(object);
    }
  }
}

function drawPlatformLabels() {
  for (const platform of Object.values(platforms)) {
    ctx.textAlign = "center";
    ctx.font = "bold 11px Segoe UI, Arial";
    ctx.fillStyle = "#ffe5a0";

    ctx.fillText(
      platform.label,
      platform.centerX,
      platform.centerY + 42
    );

    ctx.font = "12px Segoe UI, Arial";
    ctx.fillStyle = "#dceaff";

    ctx.fillText(
      "Weight: " + getPlatformWeight(platform.id) +
      " / " + platform.capacity + " objects",
      platform.centerX,
      platform.centerY + 57
    );
  }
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
  drawSky();
  drawBackgroundGrid();
  drawStars();
  drawFloatingParticles();
  drawFloor();
  drawScale();
  drawObjectTray();
  drawPlatformLabels();
  drawStatus();
}

function updateGame(deltaTime) {
  updateEnvironment(deltaTime);

  const smoothing = Math.min(1, deltaTime * 5);
  scale.beamAngle +=
    (scale.targetAngle - scale.beamAngle) * smoothing;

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
createInitialObjects();
requestAnimationFrame(gameLoop);

window.WeightBalance = Object.freeze({
  getState: () => game.state,
  getObjects: () => weightObjects.map(object => ({ ...object })),
  getTotalWeight,
  getPlatformWeight,
  getPlatformObjectCount,
  placeObjectOnPlatform,
  returnObjectToTray,
  start: startGame,
  pause: pauseGame,
  resume: resumeGame,
  restart: restartGame
});

console.log("Phase 09: Platform mechanics initialized.");
