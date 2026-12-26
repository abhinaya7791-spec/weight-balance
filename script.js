
"use strict";

/* =========================================================
   G0013 WEIGHT BALANCE
   FIVE LEVEL GAME ENGINE
   Drag & Drop | Balance Detection | Progress Saving
========================================================= */

(() => {
    const canvas = document.getElementById("gameCanvas");
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;

    const $ = id => document.getElementById(id);

    const State = {
        MENU: "menu",
        PLAYING: "playing",
        PAUSED: "paused",
        WON: "won",
        LOST: "lost"
    };

    const objectTypes = {
        1: { color: "#55d6be", radius: 17 },
        2: { color: "#68a8ff", radius: 20 },
        3: { color: "#f6c85f", radius: 23 },
        4: { color: "#ff8291", radius: 26 }
    };

    /* =====================================================
       LEVEL CONFIGURATION
    ===================================================== */

    const levels = [
        {
            title: "FIRST BALANCE",
            difficulty: "EASY",
            mode: "equal",
            target: 0,
            time: 120,
            inventory: [1, 1, 2, 2, 3, 3, 4, 4],
            hint: "Make both platform weights equal and hold steady."
        },
        {
            title: "DUAL BALANCE",
            difficulty: "EASY",
            mode: "target",
            target: 4,
            time: 150,
            inventory: [1, 1, 2, 2, 3, 3, 4, 4],
            hint: "Reach exactly 4 KG on BOTH platforms."
        },
        {
            title: "MOVING WEIGHTS",
            difficulty: "MEDIUM",
            mode: "target",
            target: 5,
            time: 135,
            inventory: [1, 1, 2, 2, 3, 3, 4, 4],
            hazards: 1,
            hint: "Reach 5 KG on each side. Watch the moving blocker."
        },
        {
            title: "PRECISION CHALLENGE",
            difficulty: "MEDIUM",
            mode: "target",
            target: 6,
            time: 120,
            inventory: [1, 1, 2, 2, 3, 3, 4, 4],
            hazards: 2,
            hint: "Reach 6 KG on both sides while avoiding moving zones."
        },
        {
            title: "MASTER EQUILIBRIUM",
            difficulty: "HARD",
            mode: "target",
            target: 8,
            time: 110,
            inventory: [1, 1, 2, 2, 3, 3, 4, 4],
            hazards: 2,
            hint: "The final test: reach 8 KG on each platform."
        }
    ];

    /* =====================================================
       PROGRESS
    ===================================================== */

    function readProgress() {
        try {
            const data = JSON.parse(
                localStorage.getItem("weightBalanceProgress") || "{}"
            );

            return {
                completed: Array.isArray(data.completed)
                    ? data.completed.filter(
                        n => Number.isInteger(n) && n >= 1 && n <= 5
                    )
                    : [],
                unlocked: Number(data.unlocked) || 1
            };
        } catch (_) {
            return {
                completed: [],
                unlocked: 1
            };
        }
    }

    const saved = readProgress();

    const progress = {
        completed: saved.completed,
        unlocked: Math.max(1, saved.unlocked)
    };

    function saveProgress() {
        try {
            localStorage.setItem(
                "weightBalanceProgress",
                JSON.stringify(progress)
            );
        } catch (_) {}

        updateLevelMenu();
    }

    function updateLevelMenu() {
        const count = progress.completed.length;

        if ($("level-progress-text")) {
            $("level-progress-text").textContent =
                `${count} / 5 COMPLETED`;
        }

        if ($("level-progress-fill")) {
            $("level-progress-fill").style.width =
                `${count * 20}%`;
        }

        for (let n = 1; n <= 5; n++) {
            const card = document.querySelector(
                `.level-card[data-level="${n}"]`
            );

            const button = document.querySelector(
                `.level-button[data-level="${n}"]`
            );

            const status = $(`level-status-${n}`);

            if (!card || !button || !status) continue;

            const unlocked =
                n <= progress.unlocked ||
                progress.completed.includes(n);

            const done = progress.completed.includes(n);

            card.classList.toggle("unlocked", unlocked);
            card.classList.toggle("locked", !unlocked);

            status.textContent = done
                ? "COMPLETED"
                : unlocked
                    ? "UNLOCKED"
                    : "LOCKED";

            button.disabled = !unlocked;

            button.textContent = done
                ? `REPLAY LEVEL 0${n} ↻`
                : unlocked
                    ? `PLAY LEVEL 0${n} →`
                    : "🔒 LOCKED";
        }
    }

    /* =====================================================
       SCREEN MANAGEMENT
    ===================================================== */

    function showScreen(id) {
        document.querySelectorAll(".screen").forEach(screen => {
            screen.classList.toggle("active", screen.id === id);
        });

        if (id === "levels-screen") {
            updateLevelMenu();
        }

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    /* =====================================================
       GAME VARIABLES
    ===================================================== */

    let state = State.MENU;
    let currentLevel = 1;

    let objects = [];
    let nextId = 1;

    let dragging = null;

    let dragOffset = {
        x: 0,
        y: 0
    };

    let leftWeight = 0;
    let rightWeight = 0;

    let stableTime = 0;
    let timeLeft = 120;
    let score = 0;
    let elapsed = 0;

    let lastFrame = 0;

    let soundEnabled = true;

    let hazards = [];
    let overlay = null;

    let audioContext = null;

    /* =====================================================
       SOUND SYSTEM
    ===================================================== */

    function playTone(freq = 520, duration = 0.09) {
        if (!soundEnabled) return;

        try {
            audioContext ||= new (
                window.AudioContext ||
                window.webkitAudioContext
            )();

            if (audioContext.state === "suspended") {
                audioContext.resume();
            }

            const oscillator = audioContext.createOscillator();
            const gain = audioContext.createGain();

            oscillator.type = "sine";
            oscillator.frequency.value = freq;

            gain.gain.setValueAtTime(
                0.07,
                audioContext.currentTime
            );

            gain.gain.exponentialRampToValueAtTime(
                0.001,
                audioContext.currentTime + duration
            );

            oscillator.connect(gain);
            gain.connect(audioContext.destination);

            oscillator.start();
            oscillator.stop(
                audioContext.currentTime + duration
            );

        } catch (_) {}
    }

    function setSoundButton() {
        const label = soundEnabled
            ? "Sound: On"
            : "Sound: Off";

        if ($("sound-button")) {
            $("sound-button").textContent = label;
        }

        if ($("settings-sound-button")) {
            $("settings-sound-button").textContent =
                soundEnabled ? "ON" : "OFF";

            $("settings-sound-button").classList.toggle(
                "active",
                soundEnabled
            );
        }
    }

    /* =====================================================
       LEVEL HUD
    ===================================================== */

    function updateHud() {
        const cfg = levels[currentLevel - 1];

        if ($("current-level-title")) {
            $("current-level-title").textContent =
                `LEVEL 0${currentLevel} — ${cfg.title}`;
        }

        if ($("game-level-badge")) {
            $("game-level-badge").textContent =
                `LEVEL 0${currentLevel} • ${cfg.difficulty}`;
        }
    }

    /* =====================================================
       START LEVEL
    ===================================================== */

    function startLevel(level) {
        if (
            !Number.isInteger(level) ||
            level < 1 ||
            level > 5 ||
            level > progress.unlocked
        ) {
            return;
        }

        currentLevel = level;

        const cfg = levels[level - 1];

        state = State.PLAYING;

        objects = [];
        nextId = 1;

        cfg.inventory.forEach((weight, i) => {
            objects.push({
                id: nextId++,
                weight,

                x: 150 + i * 100,
                y: 492,

                homeX: 150 + i * 100,
                homeY: 492,

                platform: null,

                radius: objectTypes[weight].radius,
                color: objectTypes[weight].color
            });
        });

        leftWeight = 0;
        rightWeight = 0;

        stableTime = 0;
        timeLeft = cfg.time;

        score = 0;
        elapsed = 0;

        hazards = Array.from(
            { length: cfg.hazards || 0 },
            (_, i) => ({
                x: i === 0 ? 500 : 300,
                y: 390 + i * 28,
                phase: i * 2.1,
                radius: 27
            })
        );

        dragging = null;

        removeOverlay();

        updateHud();

        if ($("start-button")) {
            $("start-button").textContent = "Playing";
        }

        if ($("pause-button")) {
            $("pause-button").disabled = false;
            $("pause-button").textContent = "Pause";
        }

        if ($("level-two-button")) {
            $("level-two-button").disabled = true;
        }

        playTone(620, 0.12);

        draw();
    }

    function startGame() {
        startLevel(currentLevel);
    }

    function startLevelTwo() {
        startLevel(2);
    }

    function resetLevel() {
        startLevel(currentLevel);
    }

    /* =====================================================
       PAUSE / RESUME
    ===================================================== */

    function pauseGame() {
        if (state === State.PLAYING) {
            state = State.PAUSED;

            if ($("pause-button")) {
                $("pause-button").textContent = "Resume";
            }

        } else if (state === State.PAUSED) {
            state = State.PLAYING;

            if ($("pause-button")) {
                $("pause-button").textContent = "Pause";
            }
        }

        draw();
    }

    /* =====================================================
       POINTER / DRAG AND DROP
    ===================================================== */

    function getCanvasPoint(event) {
        const rect = canvas.getBoundingClientRect();

        return {
            x: (event.clientX - rect.left) * W / rect.width,
            y: (event.clientY - rect.top) * H / rect.height
        };
    }

    function getObjectAt(point) {
        for (let i = objects.length - 1; i >= 0; i--) {
            const object = objects[i];

            if (
                Math.hypot(
                    point.x - object.x,
                    point.y - object.y
                ) <= object.radius + 5
            ) {
                return object;
            }
        }

        return null;
    }

    function hazardBlocks(point) {
        return hazards.some(hazard => {
            return Math.hypot(
                point.x - hazard.x,
                point.y - hazard.y
            ) < hazard.radius + 18;
        });
    }

    function pointerStart(event) {
        if (state !== State.PLAYING) return;

        const point = getCanvasPoint(event);
        const object = getObjectAt(point);

        if (!object) return;

        dragging = object;

        dragOffset = {
            x: point.x - object.x,
            y: point.y - object.y
        };

        if (object.platform) {
            removeFromPlatform(object);
        }

        object.platform = null;

        canvas.setPointerCapture?.(event.pointerId);

        playTone(430, 0.05);

        draw();
    }

    function pointerMove(event) {
        if (!dragging) return;

        const point = getCanvasPoint(event);

        dragging.x = Math.max(
            25,
            Math.min(W - 25, point.x - dragOffset.x)
        );

        dragging.y = Math.max(
            30,
            Math.min(H - 25, point.y - dragOffset.y)
        );

        draw();
    }

    function pointerEnd() {
        if (!dragging) return;

        const object = dragging;
        dragging = null;

        const leftZone = {
            x: 285,
            y: 320,
            w: 205,
            h: 115
        };

        const rightZone = {
            x: 510,
            y: 320,
            w: 205,
            h: 115
        };

        const point = {
            x: object.x,
            y: object.y
        };

        let destination = null;

        if (inside(point, leftZone)) {
            destination = "left";
        }

        if (inside(point, rightZone)) {
            destination = "right";
        }

        if (destination && !hazardBlocks(point)) {
            object.platform = destination;

            const placed = objects.filter(o =>
                o.platform === destination &&
                o.id !== object.id
            ).length;

            object.x =
                (destination === "left" ? 365 : 635) +
                (placed % 3 - 1) * 48;

            object.y =
                405 - Math.floor(placed / 3) * 45;

            score += 10;

            playTone(700, 0.08);

        } else {
            object.platform = null;

            object.x = object.homeX;
            object.y = object.homeY;

            if (destination && hazardBlocks(point)) {
                playTone(180, 0.12);
            }
        }

        recalculate();
        draw();
    }

    function inside(point, rect) {
        return (
            point.x >= rect.x &&
            point.x <= rect.x + rect.w &&
            point.y >= rect.y &&
            point.y <= rect.y + rect.h
        );
    }

    function removeFromPlatform(object) {
        if (
            object.platform !== "left" &&
            object.platform !== "right"
        ) {
            return;
        }

        const side = object.platform;

        const remaining = objects.filter(o =>
            o.platform === side &&
            o.id !== object.id
        );

        object.x = object.homeX;
        object.y = object.homeY;

        remaining.forEach((o, i) => {
            o.x =
                (side === "left" ? 365 : 635) +
                (i % 3 - 1) * 48;

            o.y =
                405 - Math.floor(i / 3) * 45;
        });
    }

    /* =====================================================
       WEIGHT CALCULATIONS
    ===================================================== */

    function recalculate() {
        leftWeight = objects
            .filter(o => o.platform === "left")
            .reduce((sum, o) => sum + o.weight, 0);

        rightWeight = objects
            .filter(o => o.platform === "right")
            .reduce((sum, o) => sum + o.weight, 0);

        stableTime = 0;
    }

    function isGoal() {
        const cfg = levels[currentLevel - 1];

        if (cfg.mode === "equal") {
            return (
                leftWeight > 0 &&
                leftWeight === rightWeight
            );
        }

        return (
            leftWeight === cfg.target &&
            rightWeight === cfg.target
        );
    }

    /* =====================================================
       LEVEL COMPLETION
    ===================================================== */

    function finishLevel() {
        if (state !== State.PLAYING) return;

        state = State.WON;

        const bonus = Math.max(
            0,
            Math.floor(timeLeft)
        );

        score += 100 + bonus;

        if (!progress.completed.includes(currentLevel)) {
            progress.completed.push(currentLevel);
        }

        progress.unlocked = Math.max(
            progress.unlocked,
            Math.min(5, currentLevel + 1)
        );

        saveProgress();

        playTone(880, 0.25);

        showOverlay(
            "LEVEL COMPLETED!",
            `LEVEL 0${currentLevel} • ${levels[currentLevel - 1].title}`,
            `Final Score: ${score}  |  Time Bonus: ${bonus}`,
            currentLevel < 5 ? "NEXT LEVEL" : "BACK TO LEVELS",
            currentLevel < 5
                ? () => startLevel(currentLevel + 1)
                : () => showScreen("levels-screen"),
            true
        );

        if ($("pause-button")) {
            $("pause-button").disabled = true;
            $("pause-button").textContent = "Pause";
        }

        updateLevelMenu();
    }

    /* =====================================================
       LEVEL FAILURE
    ===================================================== */

    function loseLevel(reason) {
        if (state !== State.PLAYING) return;

        state = State.LOST;

        playTone(160, 0.3);

        showOverlay(
            "CHALLENGE FAILED",
            reason,
            "Your progress is safe. Try this level again.",
            "RETRY LEVEL",
            resetLevel,
            false
        );

        if ($("pause-button")) {
            $("pause-button").disabled = true;
        }
    }

    /* =====================================================
       RESULT OVERLAY
    ===================================================== */

    function showOverlay(
        title,
        subtitle,
        detail,
        buttonText,
        action,
        won
    ) {
        removeOverlay();

        const wrapper = document.createElement("div");
        wrapper.id = "game-result-overlay";

        Object.assign(wrapper.style, {
            position: "absolute",
            inset: "0",
            zIndex: "10",
            display: "grid",
            placeItems: "center",
            padding: "18px",
            background: "rgba(5,10,20,.84)"
        });

        const card = document.createElement("div");

        Object.assign(card.style, {
            width: "min(440px, 100%)",
            padding: "28px 22px",
            textAlign: "center",
            border: "2px solid #f6c85f",
            borderRadius: "18px",
            background: "#17243a",
            boxShadow: "0 20px 60px rgba(0,0,0,.45)",
            color: "#f5f7ff"
        });

        const heading = document.createElement("h2");
        heading.textContent = title;

        Object.assign(heading.style, {
            margin: "0 0 12px",
            color: won ? "#f6c85f" : "#ff8291",
            fontSize: "clamp(20px,4vw,28px)"
        });

        const sub = document.createElement("p");
        sub.textContent = subtitle;

        Object.assign(sub.style, {
            margin: "8px 0",
            fontWeight: "800",
            fontSize: "14px"
        });

        const info = document.createElement("p");
        info.textContent = detail;

        Object.assign(info.style, {
            margin: "12px 0 20px",
            color: "#b9c5d9",
            fontSize: "13px",
            lineHeight: "1.6"
        });

        const button = document.createElement("button");

        button.type = "button";
        button.textContent = buttonText;

        Object.assign(button.style, {
            padding: "12px 20px",
            border: "0",
            borderRadius: "9px",
            background: "linear-gradient(135deg,#ffe5a0,#f6c85f)",
            color: "#171a21",
            fontWeight: "900",
            cursor: "pointer"
        });

        button.addEventListener("click", action);

        card.append(
            heading,
            sub,
            info,
            button
        );

        wrapper.append(card);

        const parent = canvas.parentElement;
        parent.style.position = "relative";
        parent.append(wrapper);

        overlay = wrapper;
    }

    function removeOverlay() {
        if (overlay?.parentElement) {
            overlay.remove();
        }

        overlay = null;
    }

    /* =====================================================
       GAME UPDATE
    ===================================================== */

    function update(dt) {
        if (state !== State.PLAYING) return;

        elapsed += dt;
        timeLeft -= dt;

        hazards.forEach((hazard, i) => {
            hazard.phase += dt * (1.15 + i * 0.35);

            hazard.x =
                (i === 0 ? 500 : 300) +
                Math.sin(hazard.phase) *
                (i === 0 ? 125 : 95);
        });

        if (isGoal()) {
            stableTime += dt;

            if (stableTime >= 1.15) {
                finishLevel();
            }
        } else {
            stableTime = 0;
        }

        if (timeLeft <= 0) {
            loseLevel(
                "Time is up. Review the weights and try again."
            );
        }
    }

    /* =====================================================
       DRAW HELPERS
    ===================================================== */

    function roundedRect(
        x, y, w, h, r, fill, stroke
    ) {
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, r);

        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill();
        }

        if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }
    }

    /* =====================================================
       BACKGROUND
    ===================================================== */

    function drawBackground() {
        const gradient = ctx.createLinearGradient(
            0, 0, 0, H
        );

        gradient.addColorStop(0, "#172641");
        gradient.addColorStop(1, "#0b1425");

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, W, H);

        for (let i = 0; i < 45; i++) {
            const x = (i * 197 + 31) % W;
            const y = (i * 83 + 17) % 300;

            ctx.fillStyle = "rgba(255,255,255,.25)";
            ctx.fillRect(x, y, 2, 2);
        }

        ctx.strokeStyle = "rgba(255,255,255,.035)";
        ctx.lineWidth = 1;

        for (let x = 0; x < W; x += 50) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, H);
            ctx.stroke();
        }
    }

    /* =====================================================
       BALANCE SCALE
    ===================================================== */

    function drawScale() {
        const difference = leftWeight - rightWeight;

        const angle = Math.max(
            -0.13,
            Math.min(0.13, difference * 0.012)
        );

        ctx.save();

        ctx.translate(500, 265);
        ctx.rotate(angle);

        ctx.strokeStyle = "#d6b45c";
        ctx.lineWidth = 9;
        ctx.lineCap = "round";

        ctx.beginPath();
        ctx.moveTo(-215, 0);
        ctx.lineTo(215, 0);
        ctx.stroke();

        ctx.fillStyle = "#f6c85f";

        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#d6b45c";
        ctx.lineWidth = 5;

        [-180, 180].forEach(x => {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, 90);
            ctx.stroke();
        });

        ctx.restore();

        ctx.fillStyle = "#d6b45c";

        ctx.beginPath();
        ctx.moveTo(500, 270);
        ctx.lineTo(458, 455);
        ctx.lineTo(542, 455);
        ctx.closePath();
        ctx.fill();

        drawPlatform("left", 365);
        drawPlatform("right", 635);
    }

    function drawPlatform(side, x) {
        const y = 355;

        ctx.save();

        ctx.fillStyle = "#d6b45c";
        ctx.fillRect(x - 100, y, 200, 9);

        ctx.fillStyle = "#263957";
        ctx.fillRect(x - 100, y + 9, 200, 74);

        ctx.strokeStyle = "rgba(246,200,95,.45)";
        ctx.strokeRect(x - 100, y + 9, 200, 74);

        ctx.textAlign = "center";

        ctx.fillStyle = "#f6d77a";
        ctx.font = "bold 12px Arial";
        ctx.fillText(side.toUpperCase(), x, y + 101);

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 18px Arial";

        ctx.fillText(
            `${side === "left" ? leftWeight : rightWeight} KG`,
            x,
            y + 126
        );

        ctx.restore();
    }

    /* =====================================================
       WEIGHT OBJECTS
    ===================================================== */

    function drawObject(object) {
        ctx.save();

        ctx.shadowColor = object.color;
        ctx.shadowBlur = dragging === object ? 22 : 10;

        const gradient = ctx.createRadialGradient(
            object.x - 6,
            object.y - 7,
            2,
            object.x,
            object.y,
            object.radius + 5
        );

        gradient.addColorStop(0, "#ffffff");
        gradient.addColorStop(0.18, object.color);
        gradient.addColorStop(1, "#18243a");

        ctx.fillStyle = gradient;
        ctx.strokeStyle = object.color;
        ctx.lineWidth = 2;

        ctx.beginPath();

        ctx.arc(
            object.x,
            object.y,
            object.radius,
            0,
            Math.PI * 2
        );

        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;

        ctx.fillStyle = "#07101e";
        ctx.font = "bold 15px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.fillText(
            String(object.weight),
            object.x,
            object.y + 1
        );

        ctx.restore();
    }

    /* =====================================================
       MOVING HAZARDS
    ===================================================== */

    function drawHazards() {
        hazards.forEach(hazard => {
            ctx.save();

            ctx.fillStyle = "rgba(255,107,120,.15)";
            ctx.strokeStyle = "#ff8291";
            ctx.lineWidth = 2;

            ctx.beginPath();

            ctx.arc(
                hazard.x,
                hazard.y,
                hazard.radius,
                0,
                Math.PI * 2
            );

            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#ff9aa5";
            ctx.font = "bold 15px Arial";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";

            ctx.fillText("!", hazard.x, hazard.y);

            ctx.restore();
        });
    }

    /* =====================================================
       HUD
    ===================================================== */

    function drawHud() {
        const cfg = levels[currentLevel - 1];

        roundedRect(
            20, 18, 255, 100, 10,
            "rgba(7,14,27,.82)",
            "#b9974c"
        );

        ctx.textAlign = "left";

        ctx.fillStyle = "#f6d77a";
        ctx.font = "bold 14px Arial";

        ctx.fillText(
            `LEVEL 0${currentLevel} • ${cfg.difficulty}`,
            36,
            43
        );

        ctx.fillStyle = "#ffffff";
        ctx.font = "12px Arial";

        ctx.fillText(
            cfg.mode === "equal"
                ? "OBJECTIVE: EQUAL WEIGHTS"
                : `TARGET: ${cfg.target} KG EACH`,
            36,
            67
        );

        ctx.fillStyle = "#b9c5d9";

        ctx.fillText(
            `TIME: ${Math.max(0, Math.ceil(timeLeft))}s`,
            36,
            91
        );

        roundedRect(
            815, 18, 165, 65, 10,
            "rgba(7,14,27,.82)",
            "#b9974c"
        );

        ctx.textAlign = "center";
        ctx.fillStyle = "#f6d77a";
        ctx.font = "bold 11px Arial";

        ctx.fillText("SCORE", 897, 40);

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 23px Arial";

        ctx.fillText(String(score), 897, 68);

        roundedRect(
            300, 18, 400, 58, 10,
            "rgba(7,14,27,.78)",
            "rgba(214,180,92,.4)"
        );

        ctx.textAlign = "center";
        ctx.fillStyle = "#dce5f5";
        ctx.font = "12px Arial";

        ctx.fillText(cfg.hint, 500, 52);

        if (isGoal()) {
            ctx.fillStyle = "#55d6be";
            ctx.font = "bold 13px Arial";

            ctx.fillText(
                `BALANCE STABLE: ${Math.min(
                    100,
                    Math.floor(stableTime / 1.15 * 100)
                )}%`,
                500,
                98
            );
        }
    }

    /* =====================================================
       OBJECT TRAY
    ===================================================== */

    function drawTray() {
        roundedRect(
            20, 455, 960, 90, 12,
            "rgba(5,12,24,.72)",
            "rgba(214,180,92,.35)"
        );

        ctx.textAlign = "left";
        ctx.fillStyle = "#f6d77a";
        ctx.font = "bold 11px Arial";

        ctx.fillText(
            "WEIGHT OBJECT TRAY — DRAG OBJECTS TO THE PLATFORMS",
            35,
            475
        );

        ctx.fillStyle = "#9ba8c4";
        ctx.font = "10px Arial";

        ctx.fillText(
            "Unused objects stay here. Drag a placed object back to reposition it.",
            35,
            532
        );
    }

    /* =====================================================
       PAUSE OVERLAY
    ===================================================== */

    function drawStateMessage() {
        if (state !== State.PAUSED) return;

        ctx.fillStyle = "rgba(5,10,20,.75)";
        ctx.fillRect(0, 0, W, H);

        ctx.textAlign = "center";
        ctx.fillStyle = "#f6d77a";
        ctx.font = "bold 36px Arial";

        ctx.fillText(
            "PAUSED",
            W / 2,
            H / 2
        );

        ctx.fillStyle = "#ffffff";
        ctx.font = "15px Arial";

        ctx.fillText(
            "Press Resume to continue",
            W / 2,
            H / 2 + 32
        );
    }

    /* =====================================================
       MAIN DRAW
    ===================================================== */

    function draw() {
        drawBackground();
        drawHud();
        drawScale();
        drawHazards();
        drawTray();

        objects.forEach(drawObject);

        drawStateMessage();
    }

    /* =====================================================
       GAME LOOP
    ===================================================== */

    function frame(timestamp) {
        const dt = lastFrame
            ? Math.min((timestamp - lastFrame) / 1000, 0.05)
            : 0;

        lastFrame = timestamp;

        update(dt);

        if (
            state === State.PLAYING ||
            state === State.PAUSED ||
            state === State.WON ||
            state === State.LOST
        ) {
            draw();
        }

        requestAnimationFrame(frame);
    }

    /* =====================================================
       EVENT LISTENERS
    ===================================================== */

    canvas.addEventListener("pointerdown", pointerStart);
    canvas.addEventListener("pointermove", pointerMove);
    canvas.addEventListener("pointerup", pointerEnd);
    canvas.addEventListener("pointercancel", pointerEnd);

    if ($("start-button")) {
        $("start-button").addEventListener("click", startGame);
    }

    if ($("pause-button")) {
        $("pause-button").addEventListener("click", pauseGame);
    }

    if ($("restart-button")) {
        $("restart-button").addEventListener("click", resetLevel);
    }

    if ($("level-two-button")) {
        $("level-two-button").addEventListener(
            "click",
            startLevelTwo
        );
    }

    if ($("sound-button")) {
        $("sound-button").addEventListener("click", () => {
            soundEnabled = !soundEnabled;
            setSoundButton();
            playTone(500);
        });
    }

    window.addEventListener(
        "weightbalance:selectlevel",
        event => {
            const level = Number(event.detail?.level);

            if (level >= 1 && level <= 5) {
                showScreen("game-screen");
                startLevel(level);
            }
        }
    );

    if ($("game-levels-button")) {
        $("game-levels-button").addEventListener("click", () => {
            if (state === State.PLAYING) {
                state = State.PAUSED;
            }
        });
    }

    /* =====================================================
       PUBLIC GAME API
    ===================================================== */

    window.WeightBalance = Object.freeze({
        start: startGame,
        startLevel,
        startLevelTwo,
        restart: resetLevel,
        pause: pauseGame,

        toggleSound: () => {
            soundEnabled = !soundEnabled;
            setSoundButton();
            return soundEnabled;
        },

        getProgress: () => ({
            completed: [...progress.completed],
            unlocked: progress.unlocked
        }),

        getState: () => ({
            state,
            level: currentLevel,
            leftWeight,
            rightWeight,
            timeLeft,
            score
        })
    });

    /* =====================================================
       INITIALIZATION
    ===================================================== */

    updateLevelMenu();
    setSoundButton();

    if ($("pause-button")) {
        $("pause-button").disabled = true;
    }

    if ($("level-two-button")) {
        $("level-two-button").disabled = true;
    }

    draw();

    requestAnimationFrame(frame);

})();
