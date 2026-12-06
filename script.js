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
  elapsed: 0,
  message: "Drag weights onto either platform"
};

const environment = {
  time: 0,
  stars: Array.from({ length: 65 }, () => ({
    x: Math.random() * WIDTH,
    y: Math.random() * 300,
    radius: Math.random() * 1.5 + 0.3,
    phase: Math.random() * Math.PI * 2
  })),
  particles: []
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

const objectTypes = {
  light: { weight: 1, radius: 17, color: "#55d6be", label: "1" },
  medium: { weight: 2, radius: 21, color: "#68a8ff", label: "2" },
  heavy: { weight: 3, radius: 25, color: "#f6c85f", label: "3" },
  extraHeavy: { weight: 5, radius: 29, color: "#ff8291", label: "5" }
};

let weightObjects = [];
let nextObjectId = 1;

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

const pointer = {
  active: false,
  objectId: null,
  offsetX: 0,
  offsetY: 0,
  originalLocation: null,
  originalPlatformId: null,
  originalX: 0,
  originalY: 0
};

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
    location: "tray",
    platformId: null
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

  const positions = [160, 270, 380, 490, 600, 710, 820];

  types.forEach((type, index) => {
    createWeightObject(type, positions[index], 420);
  });
}

function resetPlatforms() {
  platforms.forEach(platform => {
    platform.objectIds = [];
  });
}

function getObjectById(id) {
  return weightObjects.find(object => object.id === id);
}

function getTotalWeight() {
  return weightObjects.reduce((total, object) => total + object.weight, 0);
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

  const platform = platforms.find(
    item => item.id === object.platformId
  );

  if (platform) {
    platform.objectIds = platform.objectIds.filter(
      id => id !== object.id
    );
  }

  object.platformId = null;
}

function getPlatformScreenPosition(platformId) {
  const platform = platforms.find(item => item.id === platformId);
  if (!platform) return null;

  const offset = platformId === "left"
    ? -scale.beamLength / 2
    : scale.beamLength / 2;

  const angle = scale.beamAngle;

  return {
    x: scale.centerX + offset * Math.cos(angle)
      - scale.ropeLength * Math.sin(angle),
    y: scale.centerY + offset * Math.sin(angle)
      + scale.ropeLength * Math.cos(angle) + 14
  };
}

function arrangePlatformObjects(platform) {
  const position = getPlatformScreenPosition(platform.id);
  if (!position) return;

  platform.objectIds.forEach((id, index) => {
    const object = getObjectById(id);
    if (!object) return;

    const spacing = 31;
    const totalWidth = (platform.objectIds.length - 1) * spacing;

    object.x = position.x - totalWidth / 2 + index * spacing;
    object.y = position.y - object.radius - 9;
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

  if (
    object.platformId === platformId &&
    platform.objectIds.includes(objectId)
  ) {
    return { success: true, message: "Object already placed" };
  }

  if (platform.objectIds.length >= platform.capacity) {
    return { success: false, message: "Platform is full" };
  }

  removeFromCurrentPlatform(object);

  platform.objectIds.push(object.id);
  object.location = "platform";
  object.platformId = platformId;

  arrangePlatformObjects(platform);

  return {
    success: true,
    message: `${object.weight} weight placed on ${platform.label}`
  };
}

function returnObjectToTray(objectId) {
  const object = getObjectById(objectId);
  if (!object) return false;

  removeFromCurrentPlatform(object);

  object.location = "tray";
  object.platformId = null;

  const trayObjects = weightObjects.filter(
    item => item.location === "tray" && item.id !== object.id
  );

  const index = trayObjects.length;
  object.x = 125 + (index % 8) * 105;
  object.y = 420;

  return true;
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, "#101a30");
  gradient.addColorStop(1, "#080d19");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  environment.stars.forEach(star => {
    const alpha = 0.25 + Math.sin(
      environment.time * 1.5 + star.phase
    ) * 0.2;

    ctx.globalAlpha = Math.max(0.1, alpha);
    ctx.fillStyle = "#d7e5ff";
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.globalAlpha = 1;

  const glow = ctx.createRadialGradient(
    WIDTH / 2, 260, 10,
    WIDTH / 2, 260, 390
  );

  glow.addColorStop(0, "rgba(40,90,150,0.16)");
  glow.addColorStop(1, "rgba(10,15,30,0)");

  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

function drawFloor() {
  ctx.fillStyle = "#17243a";
  ctx.fillRect(0, HEIGHT - 75, WIDTH, 75);

  ctx.strokeStyle = "rgba(120,160,210,0.15)";
  ctx.lineWidth = 1;

  for (let x = 0; x < WIDTH; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, HEIGHT - 75);
    ctx.lineTo(x, HEIGHT);
    ctx.stroke();
  }
}

function drawMetalBeam() {
  const halfLength = scale.beamLength / 2;

  ctx.save();
  ctx.translate(scale.centerX, scale.centerY);
  ctx.rotate(scale.beamAngle);

  const gradient = ctx.createLinearGradient(
    0, -8, 0, 8
  );

  gradient.addColorStop(0, "#ffe6a0");
  gradient.addColorStop(0.5, "#c99537");
  gradient.addColorStop(1, "#80551c");

  ctx.fillStyle = gradient;
  ctx.shadowColor = "rgba(246,200,95,0.35)";
  ctx.shadowBlur = 16;
  ctx.fillRect(-halfLength, -7, scale.beamLength, 14);

  ctx.shadowBlur = 0;
  drawHangingPlatform(-halfLength);
  drawHangingPlatform(halfLength);

  ctx.restore();
}

function drawHangingPlatform(offset) {
  ctx.strokeStyle = "#c5a15b";
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.moveTo(offset - 38, 0);
  ctx.lineTo(offset - 38, scale.ropeLength);
  ctx.moveTo(offset + 38, 0);
  ctx.lineTo(offset + 38, scale.ropeLength);
  ctx.stroke();

  ctx.fillStyle = "#a87a31";
  ctx.fillRect(
    offset - scale.platformWidth / 2,
    scale.ropeLength,
    scale.platformWidth,
    scale.platformHeight
  );

  ctx.fillStyle = "#f3cd78";
  ctx.fillRect(
    offset - scale.platformWidth / 2,
    scale.ropeLength,
    scale.platformWidth,
    3
  );
}

function drawPivot() {
  ctx.fillStyle = "#d6a94e";
  ctx.beginPath();
  ctx.moveTo(scale.centerX, scale.centerY - 28);
  ctx.lineTo(scale.centerX - 25, scale.centerY + 24);
  ctx.lineTo(scale.centerX + 25, scale.centerY + 24);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#ffe6a0";
  ctx.beginPath();
  ctx.arc(
    scale.centerX,
    scale.centerY,
    scale.pivotRadius,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.strokeStyle = "#80551c";
  ctx.lineWidth = 4;
  ctx.stroke();
}

function drawWeightObject(object) {
  ctx.save();

  ctx.shadowColor = object.color;
  ctx.shadowBlur = pointer.objectId === object.id ? 22 : 10;

  const gradient = ctx.createRadialGradient(
    object.x - 5,
    object.y - 6,
    2,
    object.x,
    object.y,
    object.radius
  );

  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.25, object.color);
  gradient.addColorStop(1, "#25354e");

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(
    object.x,
    object.y,
    object.radius,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#101a30";
  ctx.font = "bold 15px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(object.label, object.x, object.y);

  ctx.restore();
}

function drawObjectTray() {
  ctx.fillStyle = "rgba(18,30,50,0.9)";
  ctx.strokeStyle = "rgba(246,200,95,0.5)";
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.roundRect(65, 365, 870, 105, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#d8b66b";
  ctx.font = "bold 13px Arial";
  ctx.textAlign = "left";
  ctx.fillText("WEIGHT OBJECTS", 82, 385);

  weightObjects
    .filter(object => object.location === "tray")
    .forEach(drawWeightObject);
}

function drawPlatformObjects() {
  weightObjects
    .filter(object => object.location === "platform")
    .forEach(drawWeightObject);
}

function drawPlatformLabels() {
  platforms.forEach(platform => {
    const position = getPlatformScreenPosition(platform.id);

    ctx.fillStyle = "#f3d28b";
    ctx.font = "bold 12px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
      `${platform.label}: ${getPlatformWeight(platform.id)} / ${platform.capacity}`,
      position.x,
      position.y + 42
    );
  });
}

function drawStatus() {
  ctx.fillStyle = "#f6d58e";
  ctx.font = "bold 22px Arial";
  ctx.textAlign = "center";
  ctx.fillText("WEIGHT BALANCE", WIDTH / 2, 42);

  ctx.fillStyle = "#b7c6dc";
  ctx.font = "14px Arial";
  ctx.fillText(game.message, WIDTH / 2, 68);

  ctx.textAlign = "left";
  ctx.fillStyle = "#dce7f7";
  ctx.font = "14px Arial";
  ctx.fillText(`Level: ${game.level}`, 28, 35);
  ctx.fillText(`Score: ${game.score}`, 28, 58);
}

function drawScene() {
  drawBackground();
  drawFloor();
  drawMetalBeam();
  drawPivot();
  drawPlatformObjects();
  drawObjectTray();
  drawPlatformLabels();
  drawStatus();
}

function getCanvasPointer(event) {
  const rect = canvas.getBoundingClientRect();

  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height)
  };
}

function findDraggableObject(x, y) {
  for (let index = weightObjects.length - 1; index >= 0; index--) {
    const object = weightObjects[index];

    if (object.location === "dragging") continue;

    const distance = Math.hypot(
      x - object.x,
      y - object.y
    );

    if (distance <= object.radius + 8) {
      return object;
    }
  }

  return null;
}

function findTargetPlatform(x, y) {
  for (const platform of platforms) {
    const position = getPlatformScreenPosition(platform.id);

    if (
      Math.abs(x - position.x) <= platform.width / 2 + 18 &&
      Math.abs(y - position.y) <= 42
    ) {
      return platform;
    }
  }

  return null;
}

function isInsideTray(x, y) {
  return x >= 65 && x <= 935 && y >= 365 && y <= 470;
}

function handlePointerDown(event) {
  if (
    game.state === GameState.PAUSED ||
    game.state === GameState.WON ||
    game.state === GameState.LOST
  ) return;

  const position = getCanvasPointer(event);
  const object = findDraggableObject(position.x, position.y);

  if (!object) return;

  pointer.active = true;
  pointer.objectId = object.id;
  pointer.offsetX = object.x - position.x;
  pointer.offsetY = object.y - position.y;
  pointer.originalLocation = object.location;
  pointer.originalPlatformId = object.platformId;
  pointer.originalX = object.x;
  pointer.originalY = object.y;

  object.location = "dragging";

  canvas.setPointerCapture(event.pointerId);
  game.message = `Dragging weight ${object.weight}`;
  event.preventDefault();
}

function handlePointerMove(event) {
  if (!pointer.active) return;

  const object = getObjectById(pointer.objectId);
  if (!object) return;

  const position = getCanvasPointer(event);

  object.x = position.x + pointer.offsetX;
  object.y = position.y + pointer.offsetY;

  event.preventDefault();
}

function handlePointerUp(event) {
  if (!pointer.active) return;

  const object = getObjectById(pointer.objectId);
  const position = getCanvasPointer(event);

  if (object) {
    const target = findTargetPlatform(position.x, position.y);

    if (target) {
      object.location = pointer.originalLocation;

      const result = placeObjectOnPlatform(
        object.id,
        target.id
      );

      if (!result.success) {
        restoreDraggedObject(object);
      }

      game.message = result.message;
      if (result.success) game.score += 10;
    } else if (isInsideTray(position.x, position.y)) {
      returnObjectToTray(object.id);
      game.message = "Weight returned to tray";
    } else {
      restoreDraggedObject(object);
      game.message = "Move cancelled";
    }
  }

  pointer.active = false;
  pointer.objectId = null;
  pointer.originalLocation = null;
  pointer.originalPlatformId = null;

  arrangeAllPlatforms();

  if (canvas.hasPointerCapture(event.pointerId)) {
    canvas.releasePointerCapture(event.pointerId);
  }
}

function restoreDraggedObject(object) {
  if (pointer.originalLocation === "platform") {
    const originalPlatform = platforms.find(
      item => item.id === pointer.originalPlatformId
    );

    if (
      originalPlatform &&
      originalPlatform.objectIds.length < originalPlatform.capacity
    ) {
      object.location = "platform";
      object.platformId = originalPlatform.id;

      if (!originalPlatform.objectIds.includes(object.id)) {
        originalPlatform.objectIds.push(object.id);
      }

      arrangePlatformObjects(originalPlatform);
      return;
    }
  }

  object.location = "tray";
  object.platformId = null;
  object.x = pointer.originalX;
  object.y = pointer.originalY;
}

function startGame() {
  game.state = GameState.PLAYING;
  game.message = "Drag weights onto either platform";
}

function pauseGame() {
  game.state = GameState.PAUSED;
}

function resumeGame() {
  game.state = GameState.PLAYING;
}

function restartGame() {
  game.state = GameState.MENU;
  game.score = 0;
  game.timeRemaining = 120;
  game.elapsed = 0;
  game.message = "Drag weights onto either platform";

  pointer.active = false;
  pointer.objectId = null;

  scale.beamAngle = 0;
  scale.targetAngle = 0;

  resetPlatforms();
  createInitialObjects();
}

function updateGame(deltaTime) {
  environment.time += deltaTime;

  const leftWeight = getPlatformWeight("left");
  const rightWeight = getPlatformWeight("right");

  const difference = leftWeight - rightWeight;

  scale.targetAngle = Math.max(
    -scale.maxAngle,
    Math.min(scale.maxAngle, difference * 0.025)
  );

  scale.beamAngle +=
    (scale.targetAngle - scale.beamAngle) *
    Math.min(1, deltaTime * 4);

  if (!pointer.active) {
    arrangeAllPlatforms();
  }
}

function render(timestamp) {
  if (!game.lastFrame) game.lastFrame = timestamp;

  const deltaTime = Math.min(
    (timestamp - game.lastFrame) / 1000,
    0.05
  );

  game.lastFrame = timestamp;

  updateGame(deltaTime);
  drawScene();

  requestAnimationFrame(render);
}

canvas.style.touchAction = "none";

canvas.addEventListener("pointerdown", handlePointerDown);
canvas.addEventListener("pointermove", handlePointerMove);
canvas.addEventListener("pointerup", handlePointerUp);
canvas.addEventListener("pointercancel", handlePointerUp);

restartGame();
requestAnimationFrame(render);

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
