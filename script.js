const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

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

const scale = {
  centerX: WIDTH / 2,
  centerY: HEIGHT - 202,
  beamLength: 390,
  beamAngle: 0,
  targetAngle: 0,
  maxAngle: 0.16,
  platformWidth: 112,
  platformHeight: 13,
  ropeLength: 58,
  pivotRadius: 17
};

const environment = {
  time: 0,
  stars: Array.from({ length: 65 }, () => ({
    x: Math.random() * WIDTH,
    y: Math.random() * HEIGHT,
    size: Math.random() * 1.8 + 0.4,
    speed: Math.random() * 8 + 3
  })),
  particles: []
};

const objectTypes = {
  light: { weight: 1, radius: 17, color: "#55d6be", label: "1" },
  medium: { weight: 2, radius: 21, color: "#68a8ff", label: "2" },
  heavy: { weight: 3, radius: 25, color: "#f6c85f", label: "3" },
  extraHeavy: { weight: 5, radius: 29, color: "#ff8291", label: "5" }
};

let weightObjects = [];
let nextObjectId = 1;
let selectedObject = null;
let pointer = { x: 0, y: 0, down: false };
let dragOffset = { x: 0, y: 0 };

const platforms = [
  {
    id: "left",
    label: "LEFT",
    capacity: 5,
    objectIds: [],
    centerX: scale.centerX - scale.beamLength / 2,
    centerY: scale.centerY + scale.ropeLength + 14,
    width: scale.platformWidth,
    height: scale.platformHeight
  },
  {
    id: "right",
    label: "RIGHT",
    capacity: 5,
    objectIds: [],
    centerX: scale.centerX + scale.beamLength / 2,
    centerY: scale.centerY + scale.ropeLength + 14,
    width: scale.platformWidth,
    height: scale.platformHeight
  }
];

const weightSystem = {
  leftWeight: 0,
  rightWeight: 0,
  totalWeight: 0,
  difference: 0,
  balancePercentage: 0,
  isBalanced: false
};

const balanceSettings = {
  tolerance: 0,
  requiredStableTime: 1.5,
  stableTime: 0,
  isBalanced: false,
  hasBalanced: false,
  indicator: "UNBALANCED"
};

const collisionSettings = {
  enabled: true,
  activePairs: new Set()
};

/* OBJECT CREATION */

function createWeightObject(type, x, y) {
  const config = objectTypes[type];
  if (!config) return null;

  const object = {
    id: nextObjectId++,
    type,
    weight: config.weight,
    radius: config.radius,
    color: config.color,
    label: config.label,
    x,
    y,
    targetX: x,
    targetY: y,
    location: "tray",
    platformId: null,
    animationSpeed: 11,
    bounce: 0,
    dragging: false
  };

  weightObjects.push(object);
  return object;
}

function createInitialObjects() {
  weightObjects = [];
  nextObjectId = 1;

  const types = [
    "light", "medium", "heavy", "light",
    "extraHeavy", "medium", "heavy"
  ];

  types.forEach((type, index) => {
    createWeightObject(type, 160 + index * 110, HEIGHT - 65);
  });
}

function getObjectById(id) {
  return weightObjects.find(object => object.id === id);
}

function getTotalWeight() {
  return weightObjects.reduce((total, object) => total + object.weight, 0);
}

/* PLATFORM SYSTEM */

function resetPlatforms() {
  platforms.forEach(platform => {
    platform.objectIds = [];
  });

  weightObjects.forEach((object, index) => {
    object.location = "tray";
    object.platformId = null;
    object.targetX = 160 + index * 110;
    object.targetY = HEIGHT - 65;
  });
}

function getPlatformWeight(platformId) {
  const platform = platforms.find(item => item.id === platformId);
  if (!platform) return 0;

  return platform.objectIds.reduce((total, id) => {
    const object = getObjectById(id);
    return total + (object ? object.weight : 0);
  }, 0);
}

function getPlatformObjectCount(platformId) {
  const platform = platforms.find(item => item.id === platformId);
  return platform ? platform.objectIds.length : 0;
}

function removeFromCurrentPlatform(object) {
  if (!object.platformId) return;

  const previous = platforms.find(item => item.id === object.platformId);
  if (previous) {
    previous.objectIds = previous.objectIds.filter(id => id !== object.id);
  }
}

function getPlatformScreenPosition(platform) {
  const side = platform.id === "left" ? -1 : 1;
  const angle = scale.beamAngle;

  return {
    x: scale.centerX + side * (scale.beamLength / 2) * Math.cos(angle),
    y: scale.centerY + side * (scale.beamLength / 2) * Math.sin(angle)
      + scale.ropeLength + 14
  };
}

/* PHASE 14: MOVEMENT ANIMATION */

function animateObjectTo(object, x, y) {
  if (!object || object.dragging) return;

  object.targetX = x;
  object.targetY = y;
  object.bounce = 1;
}

function arrangePlatformObjects(platform) {
  const position = getPlatformScreenPosition(platform);
  const ids = platform.objectIds;

  ids.forEach((id, index) => {
    const object = getObjectById(id);
    if (!object) return;

    const spacing = object.radius * 1.8;
    const totalWidth = ids.reduce((sum, objectId) => {
      const item = getObjectById(objectId);
      return sum + (item ? item.radius * 1.8 : 0);
    }, 0);

    let offset = -totalWidth / 2 + object.radius * 0.9;

    for (let i = 0; i < index; i++) {
      const previous = getObjectById(ids[i]);
      if (previous) offset += previous.radius * 1.8;
    }

    animateObjectTo(
      object,
      position.x + offset,
      position.y - object.radius - 9
    );
  });
}

function arrangeAllPlatforms() {
  platforms.forEach(arrangePlatformObjects);
}

function placeObjectOnPlatform(objectId, platformId) {
  const object = getObjectById(objectId);
  const platform = platforms.find(item => item.id === platformId);

  if (!object || !platform) {
    return { success: false, message: "Invalid object or platform" };
  }

  if (platform.objectIds.includes(object.id)) {
    return { success: false, message: "Object already placed" };
  }

  if (platform.objectIds.length >= platform.capacity) {
    return { success: false, message: "Platform is full" };
  }

  removeFromCurrentPlatform(object);

  platform.objectIds.push(object.id);
  object.location = "platform";
  object.platformId = platform.id;
  object.dragging = false;

  arrangePlatformObjects(platform);
  return { success: true, message: "Object placed" };
}

function returnObjectToTray(objectId) {
  const object = getObjectById(objectId);
  if (!object) return false;

  removeFromCurrentPlatform(object);

  object.location = "tray";
  object.platformId = null;
  object.dragging = false;

  const trayObjects = weightObjects.filter(item =>
    item.location === "tray" && item.id !== object.id
  );

  const index = trayObjects.length;
  animateObjectTo(object, 160 + index * 110, HEIGHT - 65);

  return true;
}

/* WEIGHT CALCULATION */

function calculateAllWeights() {
  weightSystem.leftWeight = getPlatformWeight("left");
  weightSystem.rightWeight = getPlatformWeight("right");
  weightSystem.totalWeight =
    weightSystem.leftWeight + weightSystem.rightWeight;

  weightSystem.difference = Math.abs(
    weightSystem.leftWeight - weightSystem.rightWeight
  );

  const maximum = Math.max(
    weightSystem.leftWeight,
    weightSystem.rightWeight,
    1
  );

  weightSystem.balancePercentage =
    Math.max(0, 100 - (weightSystem.difference / maximum) * 100);

  weightSystem.isBalanced =
    weightSystem.difference <= balanceSettings.tolerance &&
    weightSystem.leftWeight > 0 &&
    weightSystem.rightWeight > 0;

  return weightSystem;
}

function detectBalance() {
  calculateAllWeights();

  return {
    left: weightSystem.leftWeight,
    right: weightSystem.rightWeight,
    difference: weightSystem.difference,
    percentage: weightSystem.balancePercentage,
    balanced: weightSystem.isBalanced
  };
}

function updateBalanceDetection(deltaTime) {
  const result = detectBalance();

  balanceSettings.isBalanced = result.balanced;
  balanceSettings.indicator = result.balanced ? "BALANCED" : "UNBALANCED";

  if (game.state !== GameState.PLAYING) return;

  if (result.balanced) {
    balanceSettings.stableTime += deltaTime;

    if (balanceSettings.stableTime >= balanceSettings.requiredStableTime) {
      balanceSettings.hasBalanced = true;
    }
  } else {
    balanceSettings.stableTime = 0;
  }
}

/* COLLISION DETECTION */

function resolveObjectCollisions() {
  collisionSettings.activePairs.clear();

  const visible = weightObjects.filter(object =>
    object.location === "platform" && !object.dragging
  );

  for (let i = 0; i < visible.length; i++) {
    for (let j = i + 1; j < visible.length; j++) {
      const a = visible[i];
      const b = visible[j];

      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (distance < a.radius + b.radius - 3) {
        collisionSettings.activePairs.add(a.id);
        collisionSettings.activePairs.add(b.id);
      }
    }
  }
}

/* DRAWING */

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, "#10182c");
  gradient.addColorStop(1, "#080d19");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  environment.stars.forEach(star => {
    ctx.globalAlpha = 0.35 + Math.sin(environment.time * 2 + star.x) * 0.2;
    ctx.fillStyle = "#dce7ff";
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.globalAlpha = 1;

  const glow = ctx.createRadialGradient(
    WIDTH / 2, HEIGHT / 2, 20,
    WIDTH / 2, HEIGHT / 2, 430
  );
  glow.addColorStop(0, "rgba(47, 75, 125, 0.20)");
  glow.addColorStop(1, "rgba(10, 15, 30, 0)");

  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

function drawFloor() {
  const gradient = ctx.createLinearGradient(0, HEIGHT - 90, 0, HEIGHT);
  gradient.addColorStop(0, "#17243a");
  gradient.addColorStop(1, "#0b1220");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, HEIGHT - 90, WIDTH, 90);

  ctx.strokeStyle = "rgba(246, 200, 95, 0.15)";
  ctx.beginPath();
  ctx.moveTo(0, HEIGHT - 90);
  ctx.lineTo(WIDTH, HEIGHT - 90);
  ctx.stroke();
}

function drawMetalBeam() {
  ctx.save();
  ctx.translate(scale.centerX, scale.centerY);
  ctx.rotate(scale.beamAngle);

  const gradient = ctx.createLinearGradient(
    0, -8, 0, 8
  );
  gradient.addColorStop(0, "#fff0bd");
  gradient.addColorStop(0.5, "#c49a43");
  gradient.addColorStop(1, "#76531e");

  ctx.fillStyle = gradient;
  ctx.shadowColor = "rgba(246, 200, 95, 0.35)";
  ctx.shadowBlur = 14;
  ctx.fillRect(-scale.beamLength / 2, -5, scale.beamLength, 10);
  ctx.restore();
}

function drawHangingPlatform(platform) {
  const position = getPlatformScreenPosition(platform);

  ctx.save();
  ctx.strokeStyle = "#b88d3b";
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.moveTo(position.x - 34, position.y - 68);
  ctx.lineTo(position.x - 34, position.y);
  ctx.moveTo(position.x + 34, position.y - 68);
  ctx.lineTo(position.x + 34, position.y);
  ctx.stroke();

  const gradient = ctx.createLinearGradient(
    0, position.y, 0, position.y + 18
  );
  gradient.addColorStop(0, "#f2ca70");
  gradient.addColorStop(1, "#8c6426");

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.roundRect(
    position.x - platform.width / 2,
    position.y,
    platform.width,
    platform.height,
    6
  );
  ctx.fill();

  ctx.restore();
}

function drawPivot() {
  ctx.save();

  ctx.fillStyle = "#c49a43";
  ctx.shadowColor = "#f6c85f";
  ctx.shadowBlur = 18;

  ctx.beginPath();
  ctx.arc(
    scale.centerX,
    scale.centerY,
    scale.pivotRadius,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.fillStyle = "#263247";
  ctx.beginPath();
  ctx.arc(scale.centerX, scale.centerY, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawScale() {
  drawMetalBeam();
  platforms.forEach(drawHangingPlatform);
  drawPivot();
}

function drawWeightObject(object) {
  ctx.save();

  const isSelected = selectedObject === object;
  const isColliding = collisionSettings.activePairs.has(object.id);

  ctx.shadowColor = isColliding
    ? "#ff5266"
    : isSelected ? "#ffffff" : object.color;

  ctx.shadowBlur = isSelected ? 24 : 12;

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
  gradient.addColorStop(1, "#25334b");

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(object.x, object.y, object.radius, 0, Math.PI * 2);
  ctx.fill();

  if (isColliding) {
    ctx.strokeStyle = "#ff5266";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  ctx.shadowBlur = 0;
  ctx.fillStyle = "#101827";
  ctx.font = "bold 15px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(object.label, object.x, object.y);

  ctx.restore();
}

function drawObjects() {
  weightObjects.forEach(drawWeightObject);
}

function drawPlatformLabels() {
  platforms.forEach(platform => {
    const position = getPlatformScreenPosition(platform);
    const weight = getPlatformWeight(platform.id);

    ctx.fillStyle = "#f6d58c";
    ctx.font = "bold 12px Arial";
    ctx.textAlign = "center";
    ctx.fillText(
      `${platform.label}  ${weight} kg`,
      position.x,
      position.y + 34
    );
  });
}

function drawWeightPanel() {
  calculateAllWeights();

  ctx.save();
  ctx.fillStyle = "rgba(9, 16, 30, 0.78)";
  ctx.strokeStyle = "rgba(246, 200, 95, 0.35)";
  ctx.lineWidth = 1;

  ctx.beginPath();
  ctx.roundRect(22, 22, 220, 112, 12);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#f6d58c";
  ctx.font = "bold 13px Arial";
  ctx.fillText("WEIGHT MONITOR", 38, 45);

  ctx.fillStyle = "#e8edf7";
  ctx.font = "13px Arial";
  ctx.fillText(`Left: ${weightSystem.leftWeight} kg`, 38, 70);
  ctx.fillText(`Right: ${weightSystem.rightWeight} kg`, 38, 91);
  ctx.fillText(`Difference: ${weightSystem.difference} kg`, 38, 112);

  ctx.restore();
}

function drawBalanceIndicator() {
  const balanced = balanceSettings.isBalanced;

  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "bold 16px Arial";
  ctx.fillStyle = balanced ? "#55d6be" : "#ff8291";

  ctx.fillText(
    balanced ? "● BALANCED" : "● UNBALANCED",
    WIDTH / 2,
    35
  );

  if (balanceSettings.hasBalanced) {
    ctx.fillStyle = "#f6d58c";
    ctx.font = "bold 14px Arial";
    ctx.fillText("BALANCE ACHIEVED!", WIDTH / 2, 58);
  }

  ctx.restore();
}

function drawStatus() {
  ctx.save();
  ctx.fillStyle = "#f6d58c";
  ctx.font = "bold 13px Arial";
  ctx.textAlign = "right";
  ctx.fillText(`LEVEL ${game.level}`, WIDTH - 25, 30);
  ctx.fillText(`SCORE ${game.score}`, WIDTH - 25, 52);
  ctx.fillText(
    `TIME ${Math.ceil(game.timeRemaining)}s`,
    WIDTH - 25,
    74
  );
  ctx.restore();

  if (game.state === GameState.PAUSED) {
    drawCenterMessage("PAUSED");
  } else if (game.state === GameState.WON) {
    drawCenterMessage("LEVEL COMPLETE!");
  } else if (game.state === GameState.LOST) {
    drawCenterMessage("TIME UP!");
  }
}

function drawCenterMessage(message) {
  ctx.save();
  ctx.fillStyle = "rgba(5, 10, 20, 0.75)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = "#f6d58c";
  ctx.font = "bold 34px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(message, WIDTH / 2, HEIGHT / 2);

  ctx.restore();
}

/* ANIMATION UPDATE */

function updateObjectAnimations(deltaTime) {
  weightObjects.forEach(object => {
    if (object.dragging || object === selectedObject) return;

    const factor = 1 - Math.exp(-object.animationSpeed * deltaTime);

    object.x += (object.targetX - object.x) * factor;
    object.y += (object.targetY - object.y) * factor;

    if (Math.abs(object.targetX - object.x) < 0.15) {
      object.x = object.targetX;
    }

    if (Math.abs(object.targetY - object.y) < 0.15) {
      object.y = object.targetY;
    }

    if (object.bounce > 0) {
      object.bounce = Math.max(0, object.bounce - deltaTime * 2.8);
    }
  });
}

function updateGame(deltaTime) {
  environment.time += deltaTime;

  environment.stars.forEach(star => {
    star.y += star.speed * deltaTime;
    if (star.y > HEIGHT) {
      star.y = 0;
      star.x = Math.random() * WIDTH;
    }
  });

  if (game.state === GameState.PLAYING) {
    game.elapsed += deltaTime;
    game.timeRemaining -= deltaTime;

    if (game.timeRemaining <= 0) {
      game.timeRemaining = 0;
      game.state = GameState.LOST;
    }
  }

  calculateAllWeights();

  const difference = weightSystem.leftWeight - weightSystem.rightWeight;
  scale.targetAngle = Math.max(
    -scale.maxAngle,
    Math.min(scale.maxAngle, difference * 0.025)
  );

  scale.beamAngle +=
    (scale.targetAngle - scale.beamAngle) *
    (1 - Math.exp(-4 * deltaTime));

  arrangeAllPlatforms();
  updateObjectAnimations(deltaTime);
  updateBalanceDetection(deltaTime);
  resolveObjectCollisions();
}

/* POINTER INTERACTION */

function getCanvasPointer(event) {
  const rect = canvas.getBoundingClientRect();

  return {
    x: (event.clientX - rect.left) * (WIDTH / rect.width),
    y: (event.clientY - rect.top) * (HEIGHT / rect.height)
  };
}

function findObjectAt(x, y) {
  return [...weightObjects].reverse().find(object =>
    Math.hypot(object.x - x, object.y - y) <= object.radius + 8
  );
}

function findPlatformAt(x, y) {
  return platforms.find(platform => {
    const position = getPlatformScreenPosition(platform);

    return (
      Math.abs(x - position.x) < platform.width / 2 + 15 &&
      Math.abs(y - position.y) < 45
    );
  });
}

canvas.addEventListener("pointerdown", event => {
  if (
    game.state === GameState.PAUSED ||
    game.state === GameState.WON ||
    game.state === GameState.LOST
  ) return;

  const point = getCanvasPointer(event);
  pointer = { ...point, down: true };

  const object = findObjectAt(point.x, point.y);
  if (!object) return;

  selectedObject = object;
  object.dragging = true;

  dragOffset.x = object.x - point.x;
  dragOffset.y = object.y - point.y;

  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener("pointermove", event => {
  if (!selectedObject || !pointer.down) return;

  const point = getCanvasPointer(event);

  pointer.x = point.x;
  pointer.y = point.y;

  selectedObject.x = point.x + dragOffset.x;
  selectedObject.y = point.y + dragOffset.y;
  selectedObject.targetX = selectedObject.x;
  selectedObject.targetY = selectedObject.y;
});

function finishPointerInteraction(event) {
  if (!selectedObject) {
    pointer.down = false;
    return;
  }

  const object = selectedObject;
  const point = getCanvasPointer(event);

  object.dragging = false;
  selectedObject = null;
  pointer.down = false;

  const platform = findPlatformAt(point.x, point.y);

  if (platform) {
    const result = placeObjectOnPlatform(object.id, platform.id);

    if (!result.success) {
      if (object.platformId) {
        const oldPlatform = platforms.find(
          item => item.id === object.platformId
        );
        if (oldPlatform) arrangePlatformObjects(oldPlatform);
      } else {
        returnObjectToTray(object.id);
      }
    }
  } else if (
    point.y > HEIGHT - 105 ||
    point.y < HEIGHT - 130
  ) {
    returnObjectToTray(object.id);
  } else if (object.platformId) {
    const oldPlatform = platforms.find(
      item => item.id === object.platformId
    );
    if (oldPlatform) arrangePlatformObjects(oldPlatform);
  } else {
    returnObjectToTray(object.id);
  }

  calculateAllWeights();
}

canvas.addEventListener("pointerup", finishPointerInteraction);
canvas.addEventListener("pointercancel", finishPointerInteraction);

/* GAME CONTROLS */

function setGameState(state) {
  game.state = state;
}

function startGame() {
  game.state = GameState.PLAYING;
  game.timeRemaining = 120;
  game.lastFrame = 0;
}

function pauseGame() {
  if (game.state === GameState.PLAYING) {
    game.state = GameState.PAUSED;
  }
}

function resumeGame() {
  if (game.state === GameState.PAUSED) {
    game.state = GameState.PLAYING;
  }
}

function restartGame() {
  game.score = 0;
  game.timeRemaining = 120;
  game.elapsed = 0;
  game.level = 1;

  balanceSettings.stableTime = 0;
  balanceSettings.hasBalanced = false;

  createInitialObjects();
  resetPlatforms();

  scale.beamAngle = 0;
  scale.targetAngle = 0;

  game.state = GameState.MENU;
}

/* MAIN RENDER LOOP */

function render(timestamp = 0) {
  const deltaTime = game.lastFrame
    ? Math.min((timestamp - game.lastFrame) / 1000, 0.05)
    : 0;

  game.lastFrame = timestamp;

  updateGame(deltaTime);

  ctx.clearRect(0, 0, WIDTH, HEIGHT);

  drawBackground();
  drawFloor();
  drawScale();
  drawPlatformLabels();
  drawObjects();
  drawWeightPanel();
  drawBalanceIndicator();
  drawStatus();

  requestAnimationFrame(render);
}

/* PUBLIC API */

window.WeightBalance = Object.freeze({
  getState: () => ({ ...game }),
  getObjects: () => weightObjects.map(object => ({ ...object })),
  getTotalWeight,
  getPlatformWeight,
  getPlatformObjectCount,
  placeObjectOnPlatform,
  returnObjectToTray,
  calculateAllWeights,
  detectBalance,
  getBalanceStatus: () => ({ ...balanceSettings }),
  createWeightObject,
  start: startGame,
  pause: pauseGame,
  resume: resumeGame,
  restart: restartGame
});

/* INITIALIZE */

createInitialObjects();
render();
