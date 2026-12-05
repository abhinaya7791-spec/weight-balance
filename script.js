"use strict";

/* =====================================
   WEIGHT BALANCE
   PHASE 04 - CANVAS RENDERING ENGINE
===================================== */

const canvas = document.getElementById("gameCanvas");

if (!canvas) {
  throw new Error("Game canvas not found. Check index.html.");
}

const ctx = canvas.getContext("2d");

if (!ctx) {
  throw new Error("Canvas rendering is not supported.");
}

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

const scene = {
  background: "#101b31",
  floorY: HEIGHT - 65,
  time: 0
};

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, "#172844");
  gradient.addColorStop(1, "#0b1426");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.save();
  ctx.globalAlpha = 0.12;
  ctx.strokeStyle = "#9db4d9";
  ctx.lineWidth = 1;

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
  const gradient = ctx.createLinearGradient(
    0,
    scene.floorY,
    0,
    HEIGHT
  );

  gradient.addColorStop(0, "#263c5d");
  gradient.addColorStop(1, "#101a2d");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, scene.floorY, WIDTH, HEIGHT - scene.floorY);

  ctx.fillStyle = "#f6c85f";
  ctx.fillRect(0, scene.floorY, WIDTH, 3);
}

function drawDecorations() {
  ctx.save();

  for (let i = 0; i < 18; i++) {
    const x = (i * 137 + 47) % WIDTH;
    const y = 35 + (i * 83) % 350;
    const pulse = 0.35 + Math.sin(scene.time * 0.001 + i) * 0.15;

    ctx.globalAlpha = pulse;
    ctx.fillStyle = "#ffe5a0";
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawPlatform(x, y, width, height) {
  ctx.save();

  ctx.shadowColor = "rgba(0,0,0,.35)";
  ctx.shadowBlur = 15;
  ctx.shadowOffsetY = 7;

  const gradient = ctx.createLinearGradient(x, y, x, y + height);
  gradient.addColorStop(0, "#f6d27e");
  gradient.addColorStop(1, "#a9752e");

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 8);
  ctx.fill();

  ctx.shadowColor = "transparent";
  ctx.fillStyle = "rgba(255,255,255,.22)";
  ctx.fillRect(x + 8, y + 5, width - 16, 3);

  ctx.restore();
}

function drawBalanceScale() {
  const centerX = WIDTH / 2;
  const baseY = scene.floorY - 12;

  ctx.save();

  ctx.fillStyle = "#d69b43";
  ctx.beginPath();
  ctx.moveTo(centerX - 75, baseY);
  ctx.lineTo(centerX + 75, baseY);
  ctx.lineTo(centerX, baseY - 24);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#f6c85f";
  ctx.beginPath();
  ctx.arc(centerX, baseY - 125, 11, 0, Math.PI * 2);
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

  drawPlatform(centerX - 255, baseY - 105, 100, 12);
  drawPlatform(centerX + 155, baseY - 105, 100, 12);

  ctx.restore();
}

function drawScene() {
  drawBackground();
  drawDecorations();
  drawFloor();
  drawBalanceScale();
}

function render(timestamp = 0) {
  scene.time = timestamp;
  ctx.clearRect(0, 0, WIDTH, HEIGHT);

  drawScene();

  requestAnimationFrame(render);
}

render();

console.log("Weight Balance: Canvas rendering engine initialized.");
