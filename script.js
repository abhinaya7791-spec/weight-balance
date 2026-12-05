const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const levelText = document.getElementById("level");
const scoreText = document.getElementById("score");
const timerText = document.getElementById("timer");
const targetText = document.getElementById("target");
const message = document.getElementById("message");

const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");

let level = 1;
let score = 0;
let time = 90;
let running = false;
let gameOver = false;
let timerInterval = null;

let weights = [];
let selectedWeight = null;
let dragOffsetX = 0;
let dragOffsetY = 0;

let hazardX = 300;
let hazardDirection = 1;
let animationFrame = null;

const platforms = {
    left: { x: 260, y: 340, w: 180, h: 18 },
    right: { x: 640, y: 340, w: 180, h: 18 }
};

const levels = {
    1: {
        target: 5,
        time: 90,
        values: [1, 2, 3, 4]
    },
    2: {
        target: 7,
        time: 120,
        values: [1, 2, 3, 4, 5]
    }
};

function createWeights() {
    weights = levels[level].values.map((value, index) => ({
        value: value,
        x: 150 + index * 150,
        y: 485,
        homeX: 150 + index * 150,
        homeY: 485,
        side: "tray",
        radius: 28
    }));
}

function startGame() {
    level = 1;
    score = 0;
    loadLevel();
    message.classList.add("hidden");
}

function loadLevel() {
    clearInterval(timerInterval);

    time = levels[level].time;
    running = true;
    gameOver = false;
    selectedWeight = null;
    hazardX = 300;
    hazardDirection = 1;

    createWeights();
    updateHUD();
    draw();

    timerInterval = setInterval(() => {
        if (!running) return;

        time--;
        updateHUD();

        if (time <= 0) {
            endGame(false);
        }
    }, 1000);
}

function updateHUD() {
    levelText.textContent = level;
    scoreText.textContent = score;
    timerText.textContent = time;
    targetText.textContent =
        levels[level].target + " / " + levels[level].target;
}

function getTotal(side) {
    return weights
        .filter(w => w.side === side)
        .reduce((total, w) => total + w.value, 0);
}

function isBalanced() {
    const target = levels[level].target;

    return getTotal("left") === target &&
           getTotal("right") === target;
}

function checkWin() {
    if (isBalanced()) {
        score += level === 1 ? 100 : 200;
        updateHUD();

        if (level === 1) {
            running = false;
            clearInterval(timerInterval);

            showMessage(
                "🎉 LEVEL 1 COMPLETE!",
                "Excellent! Get ready for Level 2.",
                "NEXT LEVEL",
                () => {
                    level = 2;
                    loadLevel();
                    message.classList.add("hidden");
                }
            );
        } else {
            endGame(true);
        }
    }
}

function endGame(won) {
    running = false;
    gameOver = true;
    clearInterval(timerInterval);

    if (won) {
        showMessage(
            "🏆 YOU WON!",
            "Both levels completed! Final Score: " + score,
            "PLAY AGAIN",
            startGame
        );
    } else {
        showMessage(
            "⏰ TIME UP!",
            "Game over! Final Score: " + score,
            "TRY AGAIN",
            startGame
        );
    }
}

function showMessage(title, description, buttonText, callback) {
    message.innerHTML = `
        <h2>${title}</h2>
        <p>${description}</p>
        <button id="messageBtn">${buttonText}</button>
    `;

    message.classList.remove("hidden");

    document.getElementById("messageBtn")
        .addEventListener("click", callback);
}

function drawBackground() {
    ctx.fillStyle = "#151332";
    ctx.fillRect(0, 0, 900, 560);

    // Background stars
    for (let i = 0; i < 45; i++) {
        const x = (i * 173) % 900;
        const y = (i * 97) % 300;

        ctx.fillStyle = "#514878";
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.fillStyle = "#bca5ff";
    ctx.font = "bold 20px Arial";
    ctx.textAlign = "center";
    ctx.fillText("BALANCE BOTH SIDES!", 450, 40);

    ctx.fillStyle = "#b6aacd";
    ctx.font = "15px Arial";
    ctx.fillText("Drag weights from the tray onto the platforms", 450, 68);
}

function drawScale() {
    // Main stand
    ctx.fillStyle = "#a78bfa";
    ctx.beginPath();
    ctx.moveTo(450, 180);
    ctx.lineTo(365, 365);
    ctx.lineTo(535, 365);
    ctx.closePath();
    ctx.fill();

    // Center support
    ctx.fillStyle = "#e6c9ff";
    ctx.fillRect(438, 170, 24, 35);

    // Beam
    ctx.fillStyle = "#f5d18a";
    ctx.fillRect(180, 170, 540, 14);

    // Center pivot
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(450, 177, 13, 0, Math.PI * 2);
    ctx.fill();

    // Platform support lines
    ctx.strokeStyle = "#c9a7ff";
    ctx.lineWidth = 5;

    ctx.beginPath();
    ctx.moveTo(300, 184);
    ctx.lineTo(300, 340);
    ctx.moveTo(680, 184);
    ctx.lineTo(680, 340);
    ctx.stroke();

    // Platforms
    drawPlatform("left");
    drawPlatform("right");

    // Base
    ctx.fillStyle = "#7756bc";
    ctx.fillRect(345, 365, 210, 18);
}

function drawPlatform(side) {
    const p = platforms[side];

    ctx.fillStyle = "#b08aff";
    ctx.fillRect(p.x, p.y, p.w, p.h);

    ctx.fillStyle = "#ded0ff";
    ctx.fillRect(p.x, p.y, p.w, 5);

    const total = getTotal(side);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 18px Arial";
    ctx.textAlign = "center";
    ctx.fillText(total, p.x + p.w / 2, p.y + 42);

    ctx.font = "13px Arial";
    ctx.fillStyle = "#c6b6eb";
    ctx.fillText(
        side.toUpperCase(),
        p.x + p.w / 2,
        p.y + 65
    );
}

function drawWeights() {
    weights.forEach(w => {
        ctx.save();

        ctx.shadowColor = "#9b72ff";
        ctx.shadowBlur = selectedWeight === w ? 20 : 5;

        ctx.fillStyle = w.side === "tray"
            ? "#7655c9"
            : "#a36aff";

        ctx.beginPath();
        ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#dfcaff";
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 22px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(w.value, w.x, w.y);

        ctx.restore();
    });
}

function drawTray() {
    ctx.fillStyle = "#29234f";
    ctx.fillRect(45, 425, 810, 110);

    ctx.strokeStyle = "#6d5ba3";
    ctx.lineWidth = 2;
    ctx.strokeRect(45, 425, 810, 110);

    ctx.fillStyle = "#d2c1ff";
    ctx.font = "bold 16px Arial";
    ctx.textAlign = "left";
    ctx.fillText("WEIGHT TRAY", 65, 450);

    ctx.font = "12px Arial";
    ctx.fillStyle = "#a99bcf";
    ctx.fillText("Unused weights", 65, 470);
}

function drawHazard() {
    if (level !== 2 || !running) return;

    ctx.fillStyle = "#ff5d72";
    ctx.fillRect(hazardX, 310, 55, 18);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 12px Arial";
    ctx.textAlign = "center";
    ctx.fillText("!", hazardX + 27, 323);

    ctx.fillStyle = "#ff9aab";
    ctx.font = "12px Arial";
    ctx.fillText("MOVING HAZARD", 450, 295);
}

function draw() {
    drawBackground();
    drawScale();
    drawTray();
    drawHazard();
    drawWeights();
}

function animate() {
    if (level === 2 && running && !selectedWeight) {
        hazardX += 3 * hazardDirection;

        if (hazardX > 790 || hazardX < 110) {
            hazardDirection *= -1;
        }
    }

    draw();
    animationFrame = requestAnimationFrame(animate);
}

function getMousePosition(event) {
    const rect = canvas.getBoundingClientRect();

    return {
        x: (event.clientX - rect.left) * canvas.width / rect.width,
        y: (event.clientY - rect.top) * canvas.height / rect.height
    };
}

canvas.addEventListener("pointerdown", event => {
    if (!running || gameOver) return;

    const pos = getMousePosition(event);

    selectedWeight = [...weights].reverse().find(w =>
        Math.hypot(pos.x - w.x, pos.y - w.y) < w.radius + 5
    );

    if (selectedWeight) {
        dragOffsetX = pos.x - selectedWeight.x;
        dragOffsetY = pos.y - selectedWeight.y;
        canvas.setPointerCapture(event.pointerId);
    }
});

canvas.addEventListener("pointermove", event => {
    if (!selectedWeight) return;

    const pos = getMousePosition(event);

    selectedWeight.x = pos.x - dragOffsetX;
    selectedWeight.y = pos.y - dragOffsetY;

    draw();
});

canvas.addEventListener("pointerup", event => {
    if (!selectedWeight) return;

    const pos = getMousePosition(event);

    const left = platforms.left;
    const right = platforms.right;

    let destination = "tray";

    if (
        pos.x >= left.x &&
        pos.x <= left.x + left.w &&
        pos.y >= 280 &&
        pos.y <= 420
    ) {
        destination = "left";
    }

    if (
        pos.x >= right.x &&
        pos.x <= right.x + right.w &&
        pos.y >= 280 &&
        pos.y <= 420
    ) {
        destination = "right";
    }

    // Level 2 hazard collision
    if (
        level === 2 &&
        destination !== "tray" &&
        hazardX < pos.x + 35 &&
        hazardX + 55 > pos.x - 35
    ) {
        destination = "tray";
        score = Math.max(0, score - 5);
    }

    selectedWeight.side = destination;

    if (destination === "left") {
        selectedWeight.x = 350;
        selectedWeight.y = 335;
    } else if (destination === "right") {
        selectedWeight.x = 730;
        selectedWeight.y = 335;
    } else {
        selectedWeight.x = selectedWeight.homeX;
        selectedWeight.y = selectedWeight.homeY;
    }

    selectedWeight = null;

    updateHUD();
    checkWin();
    draw();
});

startBtn.addEventListener("click", startGame);

restartBtn.addEventListener("click", () => {
    startGame();
    message.classList.add("hidden");
});

createWeights();
draw();
animate();