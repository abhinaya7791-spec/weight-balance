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

const scoreSystem = {
  basePoints: 0,
  timeBonus: 0,
  precisionBonus: 0,
  totalPoints: 0,
  lastAward: 0
};

function calculateGameScore() {
  const base = game.level === 2 ? 150 : 100;
  const timeBonus = Math.max(0, Math.floor(game.timeRemaining));
  const precisionBonus =
    game.level === 2 && detectDualTargets().bothMatched ? 50 : 0;

  return {
    base,
    timeBonus,
    precisionBonus,
    total: base + timeBonus + precisionBonus
  };
}

function awardGameScore() {
  const result = calculateGameScore();

  scoreSystem.basePoints = result.base;
  scoreSystem.timeBonus = result.timeBonus;
  scoreSystem.precisionBonus = result.precisionBonus;
  scoreSystem.totalPoints = result.total;
  scoreSystem.lastAward = result.total;

  game.score = result.total;

  return result;
}

function getScoreReport() {
  return {
    base: scoreSystem.basePoints,
    timeBonus: scoreSystem.timeBonus,
    precisionBonus: scoreSystem.precisionBonus,
    total: scoreSystem.totalPoints
  };
}
const game = {
  state: GameState.MENU,
  level: 1,
  score: 0,
  timeRemaining: 120,
  lastFrame: 0,
  elapsed: 0
};

const levelOne = {
  title: "THE FIRST BALANCE",
  objective: "Balance both platforms equally",
  steps: [
    "STEP 1: Drag weight objects onto either platform.",
    "STEP 2: Make both platform weights equal and hold steady."
  ],
  currentStep: 0,
  completed: false,
  targetWeight: 0
};

const tutorial = {
  visible: true,
  step: 0,
  messages: [
    "WELCOME! Learn how to balance the scale.",
    "STEP 1: Drag a weight object from the bottom tray.",
    "STEP 2: Drop it onto the LEFT or RIGHT platform.",
    "STEP 3: Place equal total weights on both platforms.",
    "FINAL: Keep the scale balanced to complete Level 1."
  ]
};
const levelOneObstacles = [
  { x: 305, y: 365, radius: 24, label: "!" },
  { x: 695, y: 365, radius: 24, label: "!" }
];
const levelCompletion = {
  completed: false,
  finalScore: 0,
  timeBonus: 0,
  particles: [],
  completionCount: 0
};
const scoreSettings = {
  placementPoints: 10,
  exactTargetBonus: 50,
  levelOneBonus: 100,
  levelTwoBonus: 150,
  awardedTargets: false
};

function awardPlacementPoints() {
  if (game.state !== GameState.PLAYING) return;
  game.score += scoreSettings.placementPoints;
}

function awardTargetBonus() {
  if (game.level !== 2 || scoreSettings.awardedTargets) return;

  const targets = detectDualTargets();

  if (targets.bothMatched) {
    game.score += scoreSettings.exactTargetBonus;
    scoreSettings.awardedTargets = true;
  }
}

function drawScoreDisplay() {
  ctx.save();

  ctx.fillStyle = "rgba(10, 18, 35, 0.94)";
  ctx.strokeStyle = "#d6b45c";
  ctx.lineWidth = 1.5;

  ctx.beginPath();
  ctx.roundRect(WIDTH - 155, 84, 135, 55, 10);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#f6d77a";
  ctx.font = "bold 11px Arial";
  ctx.fillText("SCORE", WIDTH - 87, 103);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px Arial";
  ctx.fillText(String(game.score), WIDTH - 87, 127);

  ctx.restore();
}
const levelTwo = {
  title: "PRECISION CHALLENGE",
  objective: "Prepare for two simultaneous balance targets",
  targetLeft: 4,
  targetRight: 4,
  timeLimit: 150,
  unlocked: false,
  completed: false,
  description: "A more challenging balance experience."
};

function startLevelTwo() {
  levelTwo.unlocked = true;
  scoreSettings.awardedTargets = false;
  levelTwo.completed = false;

  game.level = 2;
  game.score = 0;
  game.timeRemaining = levelTwo.timeLimit;
  game.state = GameState.PLAYING;

  levelOne.completed = false;

  levelCompletion.completed = false;
  levelCompletion.finalScore = 0;
  levelCompletion.timeBonus = 0;
  levelCompletion.particles = [];

  weightObjects.length = 0;
  nextObjectId = 1;

  resetPlatforms();
  createInitialObjects();

  balanceSettings.stableTime = 0;
  balanceSettings.isBalanced = false;
  balanceSettings.hasBalanced = false;
  balanceSettings.indicator = "UNBALANCED";
}

function drawLevelTwoPanel() {
  if (game.level !== 2) return;

  ctx.save();

  ctx.fillStyle = "rgba(10, 18, 35, 0.94)";
  ctx.strokeStyle = "#d6b45c";
  ctx.lineWidth = 1.5;

  ctx.beginPath();
  ctx.roundRect(350, 18, 300, 76, 12);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#f6d77a";
  ctx.font = "bold 17px Arial";
  ctx.fillText(levelTwo.title, WIDTH / 2, 47);

  ctx.fillStyle = "#dce5f5";
  ctx.font = "12px Arial";
  ctx.fillText("LEVEL 2  |  PRECISION MODE", WIDTH / 2, 70);

  ctx.restore();
}

window.addEventListener("keydown", function(event) {
  if (
    event.key === "2" &&
    game.state === GameState.WON &&
    levelCompletion.completed
  ) {
    startLevelTwo();
  }
});

const previousWeightBalanceRender = render;

render = function(...args) {
  previousWeightBalanceRender(...args);
  drawLevelTwoPanel();
  drawDualTargetStatus();
};

window.WeightBalance = Object.freeze({
  ...window.WeightBalance,
  startLevelTwo
});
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
  }))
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
let pointerDown = false;
let dragOffset = { x: 0, y: 0 };

const platforms = [
  {
    id: "left",
    label: "LEFT",
    capacity: 5,
    objectIds: [],
    width: 112,
    height: 13
  },
  {
    id: "right",
    label: "RIGHT",
    capacity: 5,
    objectIds: [],
    width: 112,
    height: 13
  }
];

const balanceSettings = {
  tolerance: 0,
  requiredStableTime: 1.5,
  stableTime: 0,
  isBalanced: false,
  hasBalanced: false,
  indicator: "UNBALANCED"
};

const weightSystem = {
  leftWeight: 0,
  rightWeight: 0,
  difference: 0,
  totalWeight: 0,
  balancePercentage: 0
};

const collisionSettings = {
  activePairs: new Set()
};

/* LEVEL 1 SETUP */

function setupLevelOne() {
  levelOne.currentStep = 0;
  levelOne.completed = false;
  levelOne.targetWeight = 0;

  game.level = 1;
  game.score = 0;
  game.timeRemaining = 120;
  game.elapsed = 0;

  balanceSettings.stableTime = 0;
  balanceSettings.hasBalanced = false;

  createInitialObjects();
  resetPlatforms();
}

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
    dragging: false,
    animationSpeed: 11
  };

  weightObjects.push(object);
  return object;
}

function createInitialObjects() {
  weightObjects = [];
  nextObjectId = 1;

  const types = [
    "light", "medium", "heavy",
    "light", "extraHeavy", "medium", "heavy"
  ];

  types.forEach((type, index) => {
    createWeightObject(type, 160 + index * 110, HEIGHT - 65);
  });
}

function getObjectById(id) {
  return weightObjects.find(object => object.id === id);
}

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

function getPlatformScreenPosition(platform) {
  const side = platform.id === "left" ? -1 : 1;
  const angle = scale.beamAngle;

  return {
    x: scale.centerX + side * (scale.beamLength / 2) * Math.cos(angle),
    y: scale.centerY + side * (scale.beamLength / 2) * Math.sin(angle)
      + scale.ropeLength + 14
  };
}

function getPlatformWeight(platformId) {
  const platform = platforms.find(item => item.id === platformId);
  if (!platform) return 0;

  return platform.objectIds.reduce((total, id) => {
    const object = getObjectById(id);
    return total + (object ? object.weight : 0);
  }, 0);
}

function getTotalWeight() {
  return weightObjects.reduce((total, object) => total + object.weight, 0);
}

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

  weightSystem.balancePercentage = Math.max(
    0,
    100 - (weightSystem.difference / maximum) * 100
  );

  return weightSystem;
}

function detectBalance() {
  calculateAllWeights();

  return {
    left: weightSystem.leftWeight,
    right: weightSystem.rightWeight,
    difference: weightSystem.difference,
    percentage: weightSystem.balancePercentage,
    balanced:
      weightSystem.difference <= balanceSettings.tolerance &&
      weightSystem.leftWeight > 0 &&
      weightSystem.rightWeight > 0
  };
}

/* PLATFORM OBJECT ARRANGEMENT */

function animateObjectTo(object, x, y) {
  if (!object || object.dragging) return;

  object.targetX = x;
  object.targetY = y;
}

function arrangePlatformObjects(platform) {
  const position = getPlatformScreenPosition(platform);
  const ids = platform.objectIds;

  let totalWidth = 0;

  ids.forEach(id => {
    const object = getObjectById(id);
    if (object) totalWidth += object.radius * 1.8;
  });

  let offset = -totalWidth / 2;

  ids.forEach(id => {
    const object = getObjectById(id);
    if (!object) return;

    offset += object.radius * 0.9;

    animateObjectTo(
      object,
      position.x + offset,
      position.y - object.radius - 9
    );

    offset += object.radius * 0.9;
  });
}

function arrangeAllPlatforms() {
  platforms.forEach(arrangePlatformObjects);
}

function removeFromCurrentPlatform(object) {
  if (!object.platformId) return;

  const previous = platforms.find(
    item => item.id === object.platformId
  );

  if (previous) {
    previous.objectIds = previous.objectIds.filter(
      id => id !== object.id
    );
  }
}

function placeObjectOnPlatform(objectId, platformId) {
  const scoreBeforePlacement = game.score;
  const object = getObjectById(objectId);
  const platform = platforms.find(item => item.id === platformId);

  if (!object || !platform) {
    return { success: false, message: "Invalid target" };
  }

  if (platform.objectIds.includes(object.id)) {
    return { success: false, message: "Already placed" };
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
  updateLevelProgress();
  updateTutorialProgress();

  return { success: true, message: "Placed successfully" };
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

  animateObjectTo(
    object,
    160 + trayObjects.length * 110,
    HEIGHT - 65
  );

  updateLevelProgress();
  updateTutorialProgress();
  return true;
}

/* LEVEL PROGRESS */

function updateTutorialProgress() {
  const placed = platforms.reduce(
    (total, platform) => total + platform.objectIds.length,
    0
  );

  if (levelOne.completed || game.state === GameState.WON) {
    tutorial.step = 4;
  } else if (placed === 0) {
    tutorial.step = 1;
  } else if (placed > 0 && !detectBalance().balanced) {
    tutorial.step = 2;
  } else if (detectBalance().balanced) {
    tutorial.step = 3;
  }
}
function updateLevelProgress() {
  calculateAllWeights();

  const placedCount = platforms.reduce(
    (total, platform) => total + platform.objectIds.length,
    0
  );

  if (placedCount > 0) {
    levelOne.currentStep = 1;
  } else {
    levelOne.currentStep = 0;
  }

  levelOne.targetWeight = Math.max(
    weightSystem.leftWeight,
    weightSystem.rightWeight
  );
}

/* BALANCE DETECTION */

function finishLevelOne() {
  awardGameScore();
  if (levelCompletion.completed) return;

  balanceSettings.hasBalanced = true;
  levelOne.completed = true;

  levelCompletion.completed = true;
  levelCompletion.timeBonus = Math.max(
    0,
    Math.floor(game.timeRemaining)
  );

  game.score = 100 + levelCompletion.timeBonus;
  levelCompletion.finalScore = game.score;
  levelCompletion.completionCount += 1;

  game.state = GameState.WON;

  for (let i = 0; i < 55; i++) {
    levelCompletion.particles.push({
      x: WIDTH / 2,
      y: HEIGHT / 2,
      vx: (Math.random() - 0.5) * 340,
      vy: (Math.random() - 0.8) * 340,
      life: 1.5 + Math.random(),
      size: 3 + Math.random() * 5
    });
  }
}

function updateCompletionParticles(deltaTime) {
  levelCompletion.particles =
    levelCompletion.particles.filter(particle => {
      particle.x += particle.vx * deltaTime;
      particle.y += particle.vy * deltaTime;
      particle.vy += 180 * deltaTime;
      particle.life -= deltaTime;

      return particle.life > 0;
    });
}

function drawCompletionParticles() {
  levelCompletion.particles.forEach(particle => {
    ctx.save();
    ctx.globalAlpha = Math.min(1, particle.life);

    ctx.fillStyle = "#f6c85f";
    ctx.beginPath();
    ctx.arc(
      particle.x,
      particle.y,
      particle.size,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.restore();
  });
}

function drawLevelCompletion() {
  if (!levelCompletion.completed) return;

  ctx.save();

  ctx.fillStyle = "rgba(5, 10, 20, 0.82)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const cardX = WIDTH / 2 - 190;
  const cardY = HEIGHT / 2 - 115;

  ctx.fillStyle = "#17243a";
  ctx.strokeStyle = "#f6c85f";
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.roundRect(cardX, cardY, 380, 230, 18);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "center";

  ctx.fillStyle = "#f6c85f";
  ctx.font = "bold 27px Arial";
  ctx.fillText("LEVEL 1 COMPLETE!", WIDTH / 2, cardY + 48);

  ctx.fillStyle = "#55d6be";
  ctx.font = "bold 17px Arial";
  ctx.fillText("PERFECT BALANCE ACHIEVED", WIDTH / 2, cardY + 82);

  ctx.fillStyle = "#e8edf7";
  ctx.font = "15px Arial";
  ctx.fillText(
    `Final Score: ${levelCompletion.finalScore}`,
    WIDTH / 2,
    cardY + 125
  );

  ctx.fillText(
    `Time Bonus: ${levelCompletion.timeBonus}`,
    WIDTH / 2,
    cardY + 153
  );

  ctx.fillStyle = "#aab7ca";
  ctx.font = "12px Arial";
  ctx.fillText(
    "Use the Restart control to play again",
    WIDTH / 2,
    cardY + 193
  );

  ctx.restore();
}
function detectDualTargets() {
  const left = getPlatformWeight("left");
  const right = getPlatformWeight("right");

  return {
    left,
    right,
    leftMatched: left === levelTwo.targetLeft,
    rightMatched: right === levelTwo.targetRight,
    bothMatched:
      left === levelTwo.targetLeft &&
      right === levelTwo.targetRight
  };
}

function finishLevelTwo() {
  awardGameScore();
  if (levelTwo.completed) return;

  const targets = detectDualTargets();
  if (!targets.bothMatched) return;

  levelTwo.completed = true;
  levelCompletion.completed = true;
  levelCompletion.timeBonus = Math.floor(game.timeRemaining);
  game.score = 150 + levelCompletion.timeBonus;
  levelCompletion.finalScore = game.score;
  game.state = GameState.WON;

  for (let i = 0; i < 55; i++) {
    levelCompletion.particles.push({
      x: WIDTH / 2,
      y: HEIGHT / 2,
      vx: (Math.random() - 0.5) * 260,
      vy: (Math.random() - 0.5) * 260,
      life: 1.5,
      maxLife: 1.5,
      size: 3 + Math.random() * 5
    });
  }
}

function getPrecisionStatus() {
  const targets = detectDualTargets();

  return {
    left: {
      current: targets.left,
      target: levelTwo.targetLeft,
      difference: Math.abs(targets.left - levelTwo.targetLeft),
      status: targets.leftMatched ? "PERFECT" :
        targets.left > levelTwo.targetLeft ? "OVER TARGET" : "KEEP ADDING"
    },
    right: {
      current: targets.right,
      target: levelTwo.targetRight,
      difference: Math.abs(targets.right - levelTwo.targetRight),
      status: targets.rightMatched ? "PERFECT" :
        targets.right > levelTwo.targetRight ? "OVER TARGET" : "KEEP ADDING"
    }
  };
}

function drawPrecisionGuides() {
  if (game.level !== 2) return;

  const precision = getPrecisionStatus();

  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "bold 11px Arial";

  const items = [
    { x: 390, data: precision.left },
    { x: 610, data: precision.right }
  ];

  items.forEach(item => {
    const perfect = item.data.status === "PERFECT";
    const over = item.data.status === "OVER TARGET";

    ctx.fillStyle = perfect ? "#55d6be" : over ? "#ff8291" : "#f6d77a";
    ctx.fillText(item.data.status, item.x, 520);

    ctx.fillStyle = "#dce5f5";
    ctx.font = "10px Arial";
    ctx.fillText(
      "Difference: " + item.data.difference,
      item.x,
      536
    );

    ctx.font = "bold 11px Arial";
  });

  ctx.restore();
}
function drawDualTargetStatus() {
  if (game.level !== 2) return;

  const targets = detectDualTargets();

  ctx.save();
  ctx.fillStyle = "rgba(10, 18, 35, 0.94)";
  ctx.strokeStyle = "#d6b45c";
  ctx.lineWidth = 1.2;

  ctx.beginPath();
  ctx.roundRect(20, 18, 210, 88, 10);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.font = "bold 12px Arial";
  ctx.fillStyle = "#f6d77a";
  ctx.fillText("DUAL TARGETS", 35, 39);

  ctx.font = "13px Arial";
  ctx.fillStyle = targets.leftMatched ? "#55d6be" : "#ffffff";
  ctx.fillText(
    "LEFT: " + targets.left + " / " + levelTwo.targetLeft,
    35, 62
  );

  ctx.fillStyle = targets.rightMatched ? "#55d6be" : "#ffffff";
  ctx.fillText(
    "RIGHT: " + targets.right + " / " + levelTwo.targetRight,
    35, 84
  );

  ctx.restore();
}
function updateBalanceDetection(deltaTime) {
  const result = detectBalance();

  balanceSettings.isBalanced = result.balanced;
  balanceSettings.indicator = result.balanced
    ? "BALANCED"
    : "UNBALANCED";

  if (game.state !== GameState.PLAYING) return;

  if (result.balanced) {
    balanceSettings.stableTime += deltaTime;

    if (
      balanceSettings.stableTime >=
      balanceSettings.requiredStableTime
    ) {
      if (game.level === 2) {
        finishLevelTwo();
      } else {
        finishLevelOne();
      }
    }
  } else {
    balanceSettings.stableTime = 0;
  }
}

/* COLLISION DETECTION */

function resolveObjectCollisions() {
  collisionSettings.activePairs.clear();

  const objects = weightObjects.filter(object =>
    object.location === "platform" && !object.dragging
  );

  for (let i = 0; i < objects.length; i++) {
    for (let j = i + 1; j < objects.length; j++) {
      const a = objects[i];
      const b = objects[j];

      if (Math.hypot(a.x - b.x, a.y - b.y) <
          a.radius + b.radius - 3) {
        collisionSettings.activePairs.add(a.id);
        collisionSettings.activePairs.add(b.id);
      }
    }
  }
}

/* LEVEL 1 VISUALS */

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, "#10182c");
  gradient.addColorStop(1, "#080d19");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  environment.stars.forEach(star => {
    ctx.globalAlpha =
      0.35 + Math.sin(environment.time * 2 + star.x) * 0.2;

    ctx.fillStyle = "#dce7ff";
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.globalAlpha = 1;
}

function drawFloor() {
  ctx.fillStyle = "#142139";
  ctx.fillRect(0, HEIGHT - 90, WIDTH, 90);

  ctx.strokeStyle = "rgba(246, 200, 95, 0.15)";
  ctx.beginPath();
  ctx.moveTo(0, HEIGHT - 90);
  ctx.lineTo(WIDTH, HEIGHT - 90);
  ctx.stroke();
}

function drawScale() {
  ctx.save();
  ctx.translate(scale.centerX, scale.centerY);
  ctx.rotate(scale.beamAngle);

  const gradient = ctx.createLinearGradient(0, -8, 0, 8);
  gradient.addColorStop(0, "#fff0bd");
  gradient.addColorStop(0.5, "#c49a43");
  gradient.addColorStop(1, "#76531e");

  ctx.fillStyle = gradient;
  ctx.shadowColor = "rgba(246, 200, 95, 0.35)";
  ctx.shadowBlur = 14;
  ctx.fillRect(-scale.beamLength / 2, -5, scale.beamLength, 10);
  ctx.restore();

  platforms.forEach(platform => {
    const position = getPlatformScreenPosition(platform);

    ctx.strokeStyle = "#b88d3b";
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.moveTo(position.x - 34, position.y - 68);
    ctx.lineTo(position.x - 34, position.y);
    ctx.moveTo(position.x + 34, position.y - 68);
    ctx.lineTo(position.x + 34, position.y);
    ctx.stroke();

    const trayGradient = ctx.createLinearGradient(
      0, position.y, 0, position.y + 18
    );
    trayGradient.addColorStop(0, "#f2ca70");
    trayGradient.addColorStop(1, "#8c6426");

    ctx.fillStyle = trayGradient;
    ctx.beginPath();
    ctx.roundRect(
      position.x - platform.width / 2,
      position.y,
      platform.width,
      platform.height,
      6
    );
    ctx.fill();

    ctx.fillStyle = "#f6d58c";
    ctx.font = "bold 12px Arial";
    ctx.textAlign = "center";
    ctx.fillText(
      `${platform.label}  ${getPlatformWeight(platform.id)} kg`,
      position.x,
      position.y + 34
    );
  });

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

  ctx.shadowBlur = 0;
  ctx.fillStyle = "#263247";
  ctx.beginPath();
  ctx.arc(scale.centerX, scale.centerY, 7, 0, Math.PI * 2);
  ctx.fill();
}

function drawWeightObject(object) {
  ctx.save();

  const selected = selectedObject === object;
  const collision = collisionSettings.activePairs.has(object.id);

  ctx.shadowColor = collision
    ? "#ff5266"
    : selected ? "#ffffff" : object.color;

  ctx.shadowBlur = selected ? 24 : 12;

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

  if (collision) {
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

function drawWeightPanel() {
  calculateAllWeights();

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
}

function drawLevelOnePanel() {
  ctx.save();

  ctx.fillStyle = "rgba(9, 16, 30, 0.82)";
  ctx.strokeStyle = "rgba(246, 200, 95, 0.45)";

  ctx.beginPath();
  ctx.roundRect(WIDTH - 300, 95, 278, 112, 12);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#f6d58c";
  ctx.font = "bold 14px Arial";
  ctx.fillText(game.level === 2 ? levelTwo.title : levelOne.title, WIDTH - 282, 120);

  ctx.fillStyle = "#e8edf7";
  ctx.font = "12px Arial";
  ctx.fillText(levelOne.objective, WIDTH - 282, 145);

  ctx.fillStyle = "#55d6be";
  ctx.font = "11px Arial";
  ctx.fillText(
    levelOne.steps[levelOne.currentStep],
    WIDTH - 282,
    174,
    245
  );

  ctx.restore();
}

function drawTutorialOverlay() {
  if (!tutorial.visible) return;

  const panelX = WIDTH / 2 - 205;
  const panelY = 58;
  const panelWidth = 410;
  const panelHeight = 75;

  ctx.save();

  ctx.fillStyle = "rgba(8, 15, 29, 0.92)";
  ctx.strokeStyle = "rgba(246, 200, 95, 0.65)";
  ctx.lineWidth = 1.5;

  ctx.beginPath();
  ctx.roundRect(panelX, panelY, panelWidth, panelHeight, 12);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#f6d58c";
  ctx.font = "bold 13px Arial";
  ctx.fillText("LEVEL 1 TUTORIAL", WIDTH / 2, panelY + 23);

  ctx.fillStyle = "#e8edf7";
  ctx.font = "12px Arial";
  ctx.fillText(
    tutorial.messages[tutorial.step],
    WIDTH / 2,
    panelY + 48,
    panelWidth - 28
  );

  ctx.fillStyle = "#9eabc2";
  ctx.font = "10px Arial";
  ctx.fillText("Press H to hide or show this guide", WIDTH / 2, panelY + 65);

  ctx.restore();
}
function drawBalanceIndicator() {
  ctx.save();

  ctx.textAlign = "center";
  ctx.font = "bold 16px Arial";
  ctx.fillStyle = balanceSettings.isBalanced
    ? "#55d6be"
    : "#ff8291";

  ctx.fillText(
    balanceSettings.isBalanced
      ? "● BALANCED"
      : "● UNBALANCED",
    WIDTH / 2,
    35
  );

  ctx.restore();
}

function drawStatus() {
  ctx.save();

  ctx.fillStyle = "#f6d58c";
  ctx.font = "bold 13px Arial";
  ctx.textAlign = "right";

  ctx.fillText("LEVEL 1", WIDTH - 25, 30);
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
    drawCenterMessage("LEVEL 1 COMPLETE!");
  } else if (game.state === GameState.LOST) {
    drawCenterMessage("TIME UP!");
  }
}

function drawCenterMessage(message) {
  ctx.save();

  ctx.fillStyle = "rgba(5, 10, 20, 0.78)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = "#f6d58c";
  ctx.font = "bold 34px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(message, WIDTH / 2, HEIGHT / 2);

  ctx.restore();
}

/* UPDATE */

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
  });
}

function updateGameTimer(deltaTime) {
  if (game.state !== GameState.PLAYING) return;

  game.timeRemaining = Math.max(0, game.timeRemaining - deltaTime);

  if (game.timeRemaining <= 0) {
    game.timeRemaining = 0;
    game.state = GameState.LOST;
    balanceSettings.indicator = "TIME UP";
  }
}

function drawGameTimer() {
  const minutes = Math.floor(game.timeRemaining / 60);
  const seconds = Math.floor(game.timeRemaining % 60);
  const timerText =
    String(minutes).padStart(2, "0") + ":" +
    String(seconds).padStart(2, "0");

  ctx.save();
  ctx.fillStyle = "rgba(10, 18, 35, 0.94)";
  ctx.strokeStyle = game.timeRemaining <= 20 ? "#ff5964" : "#d6b45c";
  ctx.lineWidth = 1.5;

  ctx.beginPath();
  ctx.roundRect(WIDTH - 150, 18, 125, 58, 10);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#f6d77a";
  ctx.font = "bold 11px Arial";
  ctx.fillText("TIME REMAINING", WIDTH - 87, 37);

  ctx.fillStyle = game.timeRemaining <= 20 ? "#ff8291" : "#ffffff";
  ctx.font = "bold 23px Arial";
  ctx.fillText(timerText, WIDTH - 87, 63);

  ctx.restore();
}
function updateGame(deltaTime) {
  updateGameTimer(deltaTime);
  environment.time += deltaTime;
  updateCompletionParticles(deltaTime);

  environment.stars.forEach(star => {
    star.y += star.speed * deltaTime;

    if (star.y > HEIGHT) {
      star.y = 0;
      star.x = Math.random() * WIDTH;
    }
  });

  if (game.state === GameState.PLAYING) {
    game.elapsed += deltaTime;
  }

  calculateAllWeights();

  const difference =
    weightSystem.leftWeight - weightSystem.rightWeight;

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

/* POINTER INPUT */

function getCanvasPointer(event) {
  const rect = canvas.getBoundingClientRect();

  return {
    x: (event.clientX - rect.left) * WIDTH / rect.width,
    y: (event.clientY - rect.top) * HEIGHT / rect.height
  };
}

function findObjectAt(x, y) {
  return [...weightObjects].reverse().find(object =>
    Math.hypot(object.x - x, object.y - y) <= object.radius + 8
  );
}

function isObstaclePosition(x, y, objectRadius = 0) {
  return levelOneObstacles.some(obstacle => {
    const distance = Math.hypot(
      x - obstacle.x,
      y - obstacle.y
    );

    return distance < obstacle.radius + objectRadius;
  });
}

function drawLevelOneObstacles() {
  levelOneObstacles.forEach(obstacle => {
    ctx.save();

    ctx.fillStyle = "rgba(255, 130, 145, 0.12)";
    ctx.strokeStyle = "rgba(255, 130, 145, 0.75)";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.arc(
      obstacle.x,
      obstacle.y,
      obstacle.radius,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ff8291";
    ctx.font = "bold 17px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(obstacle.label, obstacle.x, obstacle.y);

    ctx.restore();
  });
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
  if (game.state !== GameState.PLAYING) return;

  const point = getCanvasPointer(event);
  const object = findObjectAt(point.x, point.y);

  if (!object) return;

  pointerDown = true;
  selectedObject = object;
  object.dragging = true;

  dragOffset.x = object.x - point.x;
  dragOffset.y = object.y - point.y;

  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener("pointermove", event => {
  if (!pointerDown || !selectedObject) return;

  const point = getCanvasPointer(event);

  selectedObject.x = point.x + dragOffset.x;
  selectedObject.y = point.y + dragOffset.y;

  selectedObject.targetX = selectedObject.x;
  selectedObject.targetY = selectedObject.y;
});

function finishPointerInteraction(event) {
  if (!selectedObject) {
    pointerDown = false;
    return;
  }

  const object = selectedObject;
  const point = getCanvasPointer(event);

  object.dragging = false;
  selectedObject = null;
  pointerDown = false;

  if (isObstaclePosition(point.x, point.y, object.radius)) {
    if (object.platformId) {
      const previous = platforms.find(
        item => item.id === object.platformId
      );
      if (previous) arrangePlatformObjects(previous);
    } else {
      returnObjectToTray(object.id);
    }

    updateLevelProgress();
    updateTutorialProgress();
    return;
  }

  const platform = findPlatformAt(point.x, point.y);

  if (platform) {
    const result = placeObjectOnPlatform(object.id, platform.id);

    if (!result.success) {
      if (object.platformId) {
        const previous = platforms.find(
          item => item.id === object.platformId
        );
        if (previous) arrangePlatformObjects(previous);
      } else {
        returnObjectToTray(object.id);
      }
    }
  } else if (point.y > HEIGHT - 105) {
    returnObjectToTray(object.id);
  } else if (object.platformId) {
    const previous = platforms.find(
      item => item.id === object.platformId
    );
    if (previous) arrangePlatformObjects(previous);
  } else {
    returnObjectToTray(object.id);
  }

  updateLevelProgress();
  updateTutorialProgress();
}

canvas.addEventListener("pointerup", finishPointerInteraction);
canvas.addEventListener("pointercancel", finishPointerInteraction);

/* GAME CONTROLS */

function startGame() {
  if (game.state === GameState.WON || game.state === GameState.LOST) {
    setupLevelOne();
    levelCompletion.completed = false;
    levelCompletion.finalScore = 0;
    levelCompletion.timeBonus = 0;
    levelCompletion.particles = [];
    levelTwo.completed = false;
  }

  game.state = GameState.PLAYING;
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
  setupLevelOne();

  levelCompletion.completed = false;
  levelCompletion.finalScore = 0;
  levelCompletion.timeBonus = 0;
  levelCompletion.particles = [];
  levelTwo.completed = false;
  scoreSettings.awardedTargets = false;
  balanceSettings.indicator = "UNBALANCED";
  balanceSettings.isBalanced = false;

  game.state = GameState.MENU;
}

/* MAIN LOOP */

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
  drawLevelOneObstacles();
  drawWeightObjects();
  drawWeightPanel();
  drawLevelOnePanel();
  drawTutorialOverlay();
  drawBalanceIndicator();
  drawStatus();
  drawCompletionParticles();
  drawLevelCompletion();

  requestAnimationFrame(render);
}

function drawWeightObjects() {
  weightObjects.forEach(drawWeightObject);
}

window.WeightBalance = Object.freeze({
  getState: () => ({ ...game }),
  getObjects: () => weightObjects.map(object => ({ ...object })),
  getTotalWeight,
  getPlatformWeight,
  getPlatformObjectCount: id => {
    const platform = platforms.find(item => item.id === id);
    return platform ? platform.objectIds.length : 0;
  },
  placeObjectOnPlatform,
  returnObjectToTray,
  calculateAllWeights,
  detectBalance,
  getLevelProgress: () => ({ ...levelOne }),
  start: startGame,
  pause: pauseGame,
  resume: resumeGame,
  restart: restartGame
});


// Tutorial visibility shortcut
window.addEventListener("keydown", event => {
  if (event.key.toLowerCase() === "h") {
    tutorial.visible = !tutorial.visible;
  }
});
setupLevelOne();
render();

// PHASE 21 - DYNAMIC LEVEL TWO HAZARDS
const levelTwoHazards = [
  { baseX: 390, baseY: 390, range: 65, speed: 1.4, phase: 0, radius: 19 },
  { baseX: 610, baseY: 390, range: 65, speed: 1.1, phase: 2, radius: 19 }
];

function getHazardPosition(hazard) {
  const t = environment.time * hazard.speed + hazard.phase;

  return {
    x: hazard.baseX + Math.sin(t) * hazard.range,
    y: hazard.baseY + Math.cos(t * 0.8) * 15
  };
}

function isHazardPosition(x, y, objectRadius = 20) {
  if (game.level !== 2) return false;

  return levelTwoHazards.some(hazard => {
    const position = getHazardPosition(hazard);
    const dx = x - position.x;
    const dy = y - position.y;
    const minimumDistance = hazard.radius + objectRadius + 5;

    return dx * dx + dy * dy < minimumDistance * minimumDistance;
  });
}

function drawLevelTwoHazards() {
  if (game.level !== 2) return;

  ctx.save();

  levelTwoHazards.forEach(hazard => {
    const position = getHazardPosition(hazard);

    ctx.shadowColor = "#ff5964";
    ctx.shadowBlur = 18;

    ctx.fillStyle = "rgba(255, 75, 90, 0.18)";
    ctx.beginPath();
    ctx.arc(position.x, position.y, hazard.radius + 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#e84b5b";
    ctx.strokeStyle = "#ffb0b7";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.arc(position.x, position.y, hazard.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 14px Arial";
    ctx.textAlign = "center";
    ctx.fillText("!", position.x, position.y + 5);
  });

  ctx.restore();
}

const originalHazardPlacement = placeObjectOnPlatform;

placeObjectOnPlatform = function(objectId, platformId) {
  if (game.level === 2) {
    const object = getObjectById(objectId);

    if (object && isHazardPosition(object.x, object.y, object.radius || 20)) {
      return {
        success: false,
        message: "Moving hazard detected! Try another position."
      };
    }
  }

  return originalHazardPlacement(objectId, platformId);
};

const previousHazardRender = render;

render = function(...args) {
  previousHazardRender(...args);
  drawLevelTwoHazards();
};

const previousPrecisionRender = render;

render = function(...args) {
  previousPrecisionRender(...args);
  drawPrecisionGuides();
};

const previousTimerRender = render;

render = function(...args) {
  previousTimerRender(...args);
  drawGameTimer();
};

// PHASE 25 - PREMIUM GAME HUD
function drawPremiumHUD() {
  ctx.save();

  const panelX = 250;
  const panelY = 110;
  const panelW = 500;
  const panelH = 65;

  ctx.fillStyle = "rgba(8, 15, 30, 0.90)";
  ctx.strokeStyle = "rgba(214, 180, 92, 0.75)";
  ctx.lineWidth = 1.4;

  ctx.beginPath();
  ctx.roundRect(panelX, panelY, panelW, panelH, 12);
  ctx.fill();
  ctx.stroke();

  const columns = [
    {
      x: panelX + 65,
      label: "LEVEL",
      value: String(game.level)
    },
    {
      x: panelX + 185,
      label: "SCORE",
      value: String(game.score)
    },
    {
      x: panelX + 315,
      label: "BALANCE",
      value: balanceSettings.indicator
    },
    {
      x: panelX + 435,
      label: "STATUS",
      value: game.state.toUpperCase()
    }
  ];

  columns.forEach(item => {
    ctx.textAlign = "center";
    ctx.fillStyle = "#aab7ca";
    ctx.font = "10px Arial";
    ctx.fillText(item.label, item.x, panelY + 23);

    ctx.fillStyle = "#f6d77a";
    ctx.font = "bold 12px Arial";
    ctx.fillText(item.value, item.x, panelY + 45);
  });

  ctx.restore();
}

const previousHUDRender = render;

render = function(...args) {
  previousHUDRender(...args);
  drawPremiumHUD();
};

// PHASE 26 - PROCEDURAL AUDIO SYSTEM
const audioSystem = {
  context: null,
  enabled: true,
  masterVolume: 0.16
};

function initializeAudio() {
  if (!audioSystem.enabled) return;

  const AudioContextClass =
    window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) return;

  if (!audioSystem.context) {
    audioSystem.context = new AudioContextClass();
  }

  if (audioSystem.context.state === "suspended") {
    audioSystem.context.resume();
  }
}

function playTone(frequency, duration = 0.12, type = "sine") {
  if (!audioSystem.enabled) return;

  initializeAudio();
  if (!audioSystem.context) return;

  const context = audioSystem.context;
  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(
    frequency,
    context.currentTime
  );

  gain.gain.setValueAtTime(
    audioSystem.masterVolume,
    context.currentTime
  );

  gain.gain.exponentialRampToValueAtTime(
    0.001,
    context.currentTime + duration
  );

  oscillator.connect(gain);
  gain.connect(context.destination);

  oscillator.start();
  oscillator.stop(context.currentTime + duration);
}

function playPlacementSound() {
  playTone(520, 0.10, "triangle");
}

function playBalanceSound() {
  playTone(660, 0.16);
  setTimeout(() => playTone(880, 0.22), 120);
}

function playButtonSound() {
  playTone(420, 0.07, "sine");
}

function toggleGameSound() {
  audioSystem.enabled = !audioSystem.enabled;

  if (audioSystem.enabled) {
    initializeAudio();
    playButtonSound();
  }

  return audioSystem.enabled;
}

canvas.addEventListener("pointerdown", initializeAudio, { once: true });

// Sound controls available through the game API.
window.WeightBalance = Object.freeze({
  ...window.WeightBalance,
  toggleSound: toggleGameSound,
  playButtonSound,
  playPlacementSound,
  playBalanceSound
});

// PHASE 27 - PARTICLE EFFECTS SYSTEM
const visualEffects = {
  particles: [],
  maxParticles: 180
};

function spawnParticles(x, y, count = 12) {
  for (let i = 0; i < count; i++) {
    if (visualEffects.particles.length >= visualEffects.maxParticles) {
      visualEffects.particles.shift();
    }

    const angle = Math.random() * Math.PI * 2;
    const speed = 35 + Math.random() * 110;
    const life = 0.5 + Math.random() * 0.8;

    visualEffects.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 2 + Math.random() * 4,
      life,
      maxLife: life
    });
  }
}

function updateVisualEffects(deltaTime) {
  visualEffects.particles.forEach(particle => {
    particle.x += particle.vx * deltaTime;
    particle.y += particle.vy * deltaTime;
    particle.vy += 35 * deltaTime;
    particle.life -= deltaTime;
  });

  visualEffects.particles =
    visualEffects.particles.filter(particle => particle.life > 0);
}

function drawVisualEffects() {
  ctx.save();

  visualEffects.particles.forEach(particle => {
    const alpha = Math.max(0, particle.life / particle.maxLife);

    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#f6d77a";
    ctx.shadowColor = "#f6d77a";
    ctx.shadowBlur = 12;

    ctx.beginPath();
    ctx.arc(
      particle.x,
      particle.y,
      particle.size,
      0,
      Math.PI * 2
    );
    ctx.fill();
  });

  ctx.restore();
}

// Integrate particle updates and rendering.
const previousParticleUpdate = updateGame;

updateGame = function(deltaTime) {
  previousParticleUpdate(deltaTime);
  updateVisualEffects(deltaTime);
};

const previousParticleRender = render;

render = function(...args) {
  previousParticleRender(...args);
  drawVisualEffects();
};

const previousScoreRender = render;

render = function(...args) {
  previousScoreRender(...args);
  awardTargetBonus();
  drawScoreDisplay();
};

// PHASE 25 - PREMIUM GAME HUD
function drawGameHUD() {
  ctx.save();

  ctx.fillStyle = "rgba(8, 15, 30, 0.88)";
  ctx.strokeStyle = "rgba(214, 180, 92, 0.65)";
  ctx.lineWidth = 1.2;

  ctx.beginPath();
  ctx.roundRect(20, HEIGHT - 75, WIDTH - 40, 55, 12);
  ctx.fill();
  ctx.stroke();

  const report = getWeightReport();

  const hudItems = [
    { label: "LEVEL", value: String(game.level) },
    { label: "SCORE", value: String(game.score) },
    { label: "LEFT WEIGHT", value: String(report.leftWeight) },
    { label: "RIGHT WEIGHT", value: String(report.rightWeight) },
    { label: "STATUS", value: balanceSettings.indicator }
  ];

  const sectionWidth = (WIDTH - 70) / hudItems.length;

  hudItems.forEach((item, index) => {
    const x = 35 + sectionWidth * index + sectionWidth / 2;

    ctx.textAlign = "center";
    ctx.fillStyle = "#b9c6dc";
    ctx.font = "bold 10px Arial";
    ctx.fillText(item.label, x, HEIGHT - 53);

    ctx.fillStyle =
      item.label === "STATUS" && balanceSettings.isBalanced
        ? "#55d6be"
        : "#f6d77a";

    ctx.font = "bold 13px Arial";
    ctx.fillText(item.value, x, HEIGHT - 32);
  });

  ctx.restore();
}


// PHASE 27 - GAMEPLAY PARTICLE EFFECTS
const gameplayParticles = [];

function createGameplayBurst(x, y, amount = 18) {
  for (let i = 0; i < amount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 35 + Math.random() * 110;
    const life = 0.5 + Math.random() * 0.7;

    gameplayParticles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life,
      maxLife: life,
      size: 2 + Math.random() * 4
    });
  }
}

function updateGameplayParticles(deltaTime) {
  for (let i = gameplayParticles.length - 1; i >= 0; i--) {
    const particle = gameplayParticles[i];

    particle.x += particle.vx * deltaTime;
    particle.y += particle.vy * deltaTime;
    particle.vy += 35 * deltaTime;
    particle.life -= deltaTime;

    if (particle.life <= 0) {
      gameplayParticles.splice(i, 1);
    }
  }
}

function drawGameplayParticles() {
  ctx.save();

  gameplayParticles.forEach(particle => {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = "#f6d77a";
    ctx.shadowColor = "#f6d77a";
    ctx.shadowBlur = 10;

    ctx.beginPath();
    ctx.arc(
      particle.x,
      particle.y,
      particle.size,
      0,
      Math.PI * 2
    );
    ctx.fill();
  });

  ctx.restore();
}


const previousGameplayParticleRender = render;

render = function(...args) {
  previousGameplayParticleRender(...args);
  drawGameplayParticles();
};

// PHASE 28 - PAUSE AND RESTART SYSTEM
function drawPauseOverlay() {
  if (game.state !== GameState.PAUSED) return;

  ctx.save();
  ctx.fillStyle = "rgba(4, 9, 20, 0.78)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.textAlign = "center";
  ctx.fillStyle = "#f6d77a";
  ctx.font = "bold 42px Arial";
  ctx.fillText("GAME PAUSED", WIDTH / 2, HEIGHT / 2 - 15);

  ctx.fillStyle = "#ffffff";
  ctx.font = "16px Arial";
  ctx.fillText("Press P to Resume", WIDTH / 2, HEIGHT / 2 + 25);
  ctx.fillText("Press R to Restart", WIDTH / 2, HEIGHT / 2 + 52);

  ctx.restore();
}

function handlePauseRestartKeys(event) {
  const key = event.key.toLowerCase();

  if (key === "p") {
    if (game.state === GameState.PLAYING) {
      pauseGame();
    } else if (game.state === GameState.PAUSED) {
      resumeGame();
    }
  }

  if (key === "r") {
    restartGame();
  }
}

window.addEventListener("keydown", handlePauseRestartKeys);

const previousPauseRender = render;

render = function(...args) {
  previousPauseRender(...args);
  drawPauseOverlay();
};

// PHASE 29 - VICTORY SCREEN
function drawVictoryScreen() {
  if (game.state !== GameState.WON) return;

  ctx.save();

  ctx.fillStyle = "rgba(5, 12, 25, 0.82)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const title = game.level === 2
    ? "PRECISION MASTERED!"
    : "LEVEL COMPLETED!";

  ctx.textAlign = "center";

  ctx.shadowColor = "#f6d77a";
  ctx.shadowBlur = 24;
  ctx.fillStyle = "#f6d77a";
  ctx.font = "bold 38px Arial";
  ctx.fillText(title, WIDTH / 2, HEIGHT / 2 - 65);

  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 21px Arial";
  ctx.fillText("FINAL SCORE: " + game.score, WIDTH / 2, HEIGHT / 2 - 15);

  ctx.fillStyle = "#55d6be";
  ctx.font = "16px Arial";
  ctx.fillText(
    "TIME BONUS: " + Math.floor(game.timeRemaining),
    WIDTH / 2,
    HEIGHT / 2 + 20
  );

  ctx.fillStyle = "#dce5f5";
  ctx.font = "14px Arial";

  if (game.level === 1) {
    ctx.fillText(
      "Press 2 to enter the next challenge",
      WIDTH / 2,
      HEIGHT / 2 + 65
    );
  } else {
    ctx.fillText(
      "Press R to play again",
      WIDTH / 2,
      HEIGHT / 2 + 65
    );
  }

  ctx.restore();
}

const previousVictoryRender = render;

render = function(...args) {
  previousVictoryRender(...args);
  drawVictoryScreen();
};

// PHASE 30 - GAME OVER SCREEN
function drawGameOverScreen() {
  if (game.state !== GameState.LOST) return;

  ctx.save();

  ctx.fillStyle = "rgba(5, 8, 18, 0.86)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.textAlign = "center";

  ctx.fillStyle = "#ff8291";
  ctx.font = "bold 40px Arial";
  ctx.fillText("TIME'S UP!", WIDTH / 2, HEIGHT / 2 - 55);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 21px Arial";
  ctx.fillText("FINAL SCORE: " + game.score, WIDTH / 2, HEIGHT / 2);

  ctx.fillStyle = "#dce5f5";
  ctx.font = "15px Arial";
  ctx.fillText("Press R to try again", WIDTH / 2, HEIGHT / 2 + 48);

  ctx.restore();
}

const previousGameOverRender = render;

render = function(...args) {
  previousGameOverRender(...args);
  drawGameOverScreen();
};

// =========================================
// PHASE 33 - PERFORMANCE OPTIMIZATION
// =========================================

const performanceSettings = {
  maxGameplayParticles: 180,
  maxCompletionParticles: 100,
  targetFrameInterval: 1000 / 60,
  lastRenderTime: 0
};

function optimizeParticleCollections() {
  if (gameplayParticles.length > performanceSettings.maxGameplayParticles) {
    gameplayParticles.splice(
      0,
      gameplayParticles.length - performanceSettings.maxGameplayParticles
    );
  }

  if (
    levelCompletion.particles &&
    levelCompletion.particles.length >
      performanceSettings.maxCompletionParticles
  ) {
    levelCompletion.particles.splice(
      0,
      levelCompletion.particles.length -
        performanceSettings.maxCompletionParticles
    );
  }
}

const previousOptimizedParticleUpdate = updateGame;

updateGame = function(deltaTime) {
  previousOptimizedParticleUpdate(deltaTime);
  optimizeParticleCollections();
};


// HTML control wiring for the visible game buttons.
const startButton = document.getElementById("start-button");
const pauseButton = document.getElementById("pause-button");
const restartButton = document.getElementById("restart-button");
const levelTwoButton = document.getElementById("level-two-button");
const soundButton = document.getElementById("sound-button");

if (startButton) startButton.addEventListener("click", startGame);
if (pauseButton) pauseButton.addEventListener("click", () => {
  if (game.state === GameState.PLAYING) pauseGame();
  else if (game.state === GameState.PAUSED) resumeGame();
});
if (restartButton) restartButton.addEventListener("click", restartGame);
if (levelTwoButton) levelTwoButton.addEventListener("click", () => {
  if (game.state === GameState.WON && game.level === 1) startLevelTwo();
});
if (soundButton) soundButton.addEventListener("click", () => {
  const enabled = toggleGameSound();
  soundButton.textContent = enabled ? "Sound: On" : "Sound: Off";
});

function syncControlButtons() {
  if (startButton) {
    startButton.disabled = game.state === GameState.PLAYING || game.state === GameState.PAUSED;
    startButton.textContent = game.state === GameState.MENU ? "Start Game" : "Play Again";
  }
  if (pauseButton) {
    pauseButton.disabled = game.state !== GameState.PLAYING && game.state !== GameState.PAUSED;
    pauseButton.textContent = game.state === GameState.PAUSED ? "Resume" : "Pause";
  }
  if (levelTwoButton) {
    levelTwoButton.disabled = !(game.state === GameState.WON && game.level === 1);
  }
}

const previousControlSyncUpdate = updateGame;
updateGame = function(deltaTime) {
  previousControlSyncUpdate(deltaTime);
  syncControlButtons();
};
