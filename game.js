(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const p1HealthEl = document.getElementById("p1-health");
  const p2HealthEl = document.getElementById("p2-health");
  const p1HeartsEl = document.getElementById("p1-hearts");
  const p2HeartsEl = document.getElementById("p2-hearts");
  const p1RoundsEl = document.getElementById("p1-rounds");
  const p2RoundsEl = document.getElementById("p2-rounds");
  const p2LabelEl = document.getElementById("p2-label");
  const timerEl = document.getElementById("round-timer");
  const scoreEl = document.getElementById("score-display");
  const levelProgressEl = document.getElementById("level-progress");
  const ropeStatusEl = document.getElementById("rope-status");
  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlaySubtitle = document.getElementById("overlay-subtitle");
  const startBtn = document.getElementById("start-btn");
  const hudStartBtn = document.getElementById("hud-start-btn");
  const restartBtn = document.getElementById("restart-btn");
  const tutorialBtn = document.getElementById("tutorial-btn");
  const arenaBtn = document.getElementById("arena-btn");
  const modeBtn = document.getElementById("mode-btn");
  const muteBtn = document.getElementById("mute-btn");

  const W = canvas.width;
  const H = canvas.height;
  const GROUND_Y = 470;
  const GRAVITY = 0.62;
  const ROPE_SEGMENTS = 18;
  const ROPE_MAX_LEN = 290;

  let isAI = true;
  let isMuted = false;
  let gameState = "menu"; // "menu" | "playing" | "roundOver" | "matchOver"
  let roundTimer = 60;
  let lastTime = 0;
  let shakeTime = 0;
  let shakeIntensity = 0;
  let hitStop = 0;
  let activeAnchor = null;
  let tutorialStep = 0; // 0 = off, 1 = grapple challenge, 2 = activate target, 3 = complete
  let score = 0;
  let currentArena = 1;
  let holdTimer = 0; // frames where 2+ targets are simultaneously activated in Arena 2
  const HOLD_REQUIRED = 180; // 3 seconds at 60fps

  const keys = {};
  const particles = [];
  const pulseRings = [];
  const floatingTexts = [];

  const arenaConfigs = {
    1: {
      platforms: [
        { x: 140, y: 360, w: 185, h: 16, color: "#ff3b5c", glow: "rgba(255, 59, 92, 0.55)" },
        { x: 675, y: 360, w: 185, h: 16, color: "#2bd9fe", glow: "rgba(43, 217, 254, 0.55)" },
        { x: 400, y: 265, w: 200, h: 16, color: "#ffd166", glow: "rgba(255, 209, 102, 0.55)" },
        { x: 250, y: 180, w: 120, h: 14, color: "#c77dff", glow: "rgba(199, 125, 255, 0.55)" },
        { x: 630, y: 180, w: 120, h: 14, color: "#06d6a0", glow: "rgba(6, 214, 160, 0.55)" }
      ],
      hazards: [
        { x: 340, y: GROUND_Y - 16, w: 56, h: 16 },
        { x: 604, y: GROUND_Y - 16, w: 56, h: 16 }
      ],
      anchors: [
        { x: 70, y: 140, color: "#ff3b5c", activated: false, activeTimer: 0, scored: false },
        { x: W - 70, y: 140, color: "#2bd9fe", activated: false, activeTimer: 0, scored: false },
        { x: W / 2, y: 95, color: "#ffd166", activated: false, activeTimer: 0, scored: false },
        { x: 70, y: 310, color: "#c77dff", activated: false, activeTimer: 0, scored: false },
        { x: W - 70, y: 310, color: "#06d6a0", activated: false, activeTimer: 0, scored: false }
      ],
      movingObstacles: [],
      timedBarriers: []
    },
    2: {
      platforms: [
        { x: 80, y: 330, w: 150, h: 16, color: "#06d6a0", glow: "rgba(6, 214, 160, 0.55)" },
        { x: 770, y: 330, w: 150, h: 16, color: "#06d6a0", glow: "rgba(6, 214, 160, 0.55)" },
        { x: 310, y: 300, w: 130, h: 16, color: "#c77dff", glow: "rgba(199, 125, 255, 0.55)" },
        { x: 560, y: 300, w: 130, h: 16, color: "#c77dff", glow: "rgba(199, 125, 255, 0.55)" },
        { x: 425, y: 175, w: 150, h: 16, color: "#ffd166", glow: "rgba(255, 209, 102, 0.55)" }
      ],
      hazards: [
        { x: 220, y: GROUND_Y - 16, w: 56, h: 16 },
        { x: 472, y: GROUND_Y - 16, w: 56, h: 16 },
        { x: 724, y: GROUND_Y - 16, w: 56, h: 16 }
      ],
      anchors: [
        { x: 210, y: 120, color: "#06d6a0", activated: false, activeTimer: 0, scored: false },
        { x: W - 210, y: 120, color: "#c77dff", activated: false, activeTimer: 0, scored: false },
        { x: W / 2, y: 245, color: "#ff3b5c", activated: false, activeTimer: 0, scored: false },
        { x: 130, y: 255, color: "#2bd9fe", activated: false, activeTimer: 0, scored: false },
        { x: W - 130, y: 255, color: "#ffd166", activated: false, activeTimer: 0, scored: false }
      ],
      movingObstacles: [
        { x: 260, y: 215, w: 32, h: 32, minX: 220, maxX: 420, vx: 1.1 },
        { x: 700, y: 215, w: 32, h: 32, minX: 550, maxX: 750, vx: -1.1 }
      ],
      timedBarriers: [
        { x: 290, y: 330, w: 12, h: 140, timer: 0, cycle: 220, activeLen: 110 },
        { x: 698, y: 330, w: 12, h: 140, timer: 110, cycle: 220, activeLen: 110 }
      ]
    }
  };

  let platforms = arenaConfigs[1].platforms;
  let hazards = arenaConfigs[1].hazards;
  let anchors = arenaConfigs[1].anchors;
  let movingObstacles = arenaConfigs[1].movingObstacles;
  let timedBarriers = arenaConfigs[1].timedBarriers;

  // Lightweight Web Audio synth + Background Music
  let audioCtx = null;
  let bgmInterval = null;
  let bgmStep = 0;

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      audioCtx = new AC();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    return true;
  }

  function startBGM() {
    if (isMuted || bgmInterval || !ensureAudio()) return;
    const notes = [130.81, 164.81, 196.0, 220.0, 196.0, 164.81, 146.83, 196.0];
    bgmInterval = setInterval(() => {
      if (isMuted || gameState !== "playing" || !audioCtx) return;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(notes[bgmStep % notes.length], audioCtx.currentTime);
      gain.gain.setValueAtTime(0.035, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.18);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.18);
      bgmStep++;
    }, 220);
  }

  function stopBGM() {
    if (bgmInterval) {
      clearInterval(bgmInterval);
      bgmInterval = null;
    }
  }

  function playSound(type) {
    if (isMuted || !ensureAudio()) return;

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    const now = audioCtx.currentTime;

    if (type === "jump") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(480, now + 0.11);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === "hit") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(45, now + 0.14);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === "yank") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.16);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (type === "dash") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.09);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (type === "ko") {
      osc.type = "square";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.45);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.start(now);
      osc.stop(now + 0.45);
    } else if (type === "swing") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.14);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === "target") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.18);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.start(now);
      osc.stop(now + 0.19);
    } else if (type === "click") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(660, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === "victory") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(554.37, now + 0.1);
      osc.frequency.setValueAtTime(659.25, now + 0.2);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.4);
    }
  }

  class Fighter {
    constructor(x, color, glow, facing) {
      this.spawnX = x;
      this.color = color;
      this.glow = glow;
      this.w = 34;
      this.h = 54;
      this.rounds = 0;
      this.reset(facing);
    }

    reset(facing) {
      this.x = this.spawnX;
      this.y = GROUND_Y - this.h;
      this.vx = 0;
      this.vy = 0;
      this.facing = facing;
      this.hp = 100;
      this.hearts = 3;
      this.hazardCooldown = 0;
      this.onGround = false;
      this.attackTimer = 0;
      this.attackCooldown = 0;
      this.attackHit = false;
      this.dashTimer = 0;
      this.dashCooldown = 0;
      this.yankCooldown = 0;
      this.hitFlash = 0;
      this.stunTimer = 0;
    }

    get cx() {
      return this.x + this.w / 2;
    }

    get cy() {
      return this.y + this.h / 2;
    }
  }

  const p1 = new Fighter(240, "#ff3b5c", "rgba(255, 59, 92, 0.55)", 1);
  const p2 = new Fighter(W - 274, "#2bd9fe", "rgba(43, 217, 254, 0.55)", -1);

  // Verlet rope nodes
  const ropeNodes = [];
  function initRope() {
    ropeNodes.length = 0;
    for (let i = 0; i <= ROPE_SEGMENTS; i++) {
      const t = i / ROPE_SEGMENTS;
      const x = p1.cx + (p2.cx - p1.cx) * t;
      const y = p1.cy + (p2.cy - p1.cy) * t;
      ropeNodes.push({ x, y, oldX: x, oldY: y });
    }
  }

  function spawnParticles(x, y, color, count = 12, speed = 5) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const mag = (0.3 + Math.random() * 0.7) * speed;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - 1,
        life: 18 + Math.random() * 14,
        maxLife: 32,
        color,
        size: 2 + Math.random() * 3
      });
    }
  }

  function triggerShake(intensity, duration) {
    shakeIntensity = intensity;
    shakeTime = duration;
  }

  function updateHUD() {
    p1HealthEl.style.width = `${Math.max(0, p1.hp)}%`;
    p2HealthEl.style.width = `${Math.max(0, p2.hp)}%`;
    p1HeartsEl.textContent = "♥".repeat(p1.hearts) + "♡".repeat(3 - p1.hearts);
    p2HeartsEl.textContent = "♥".repeat(p2.hearts) + "♡".repeat(3 - p2.hearts);
    p1RoundsEl.textContent = "●".repeat(p1.rounds) + "○".repeat(3 - p1.rounds);
    p2RoundsEl.textContent = "●".repeat(p2.rounds) + "○".repeat(3 - p2.rounds);
    timerEl.textContent = Math.ceil(roundTimer);
    scoreEl.firstChild.textContent = `SCORE: ${score} • `;
    levelProgressEl.textContent = `LEVEL ${currentArena} / 2`;
    const dist = Math.hypot(p2.cx - p1.cx, p2.cy - p1.cy);
    if (ropeStatusEl) {
      ropeStatusEl.textContent = activeAnchor
        ? "ROPE: GRAPPLING"
        : dist > ROPE_MAX_LEN * 0.9
        ? "ROPE: TAUT"
        : "ROPE: READY";
    }
  }

  function startRound() {
    p1.reset(1);
    p2.reset(-1);
    initRope();
    activeAnchor = null;
    roundTimer = 60;
    holdTimer = 0;
    particles.length = 0;
    gameState = "playing";
    overlay.classList.add("hidden");
    updateHUD();
    startBGM();
  }

  function startTutorial() {
    tutorialStep = 1;
    p1.rounds = 0;
    p2.rounds = 0;
    startRound();
  }

  function startMatch() {
    tutorialStep = 0;
    score = 0;
    for (const a of anchors) a.scored = false;
    p1.rounds = 0;
    p2.rounds = 0;
    startRound();
  }

  function loadArena(num) {
    currentArena = num;
    platforms = arenaConfigs[num].platforms;
    hazards = arenaConfigs[num].hazards;
    anchors = arenaConfigs[num].anchors;
    movingObstacles = arenaConfigs[num].movingObstacles;
    timedBarriers = arenaConfigs[num].timedBarriers;
    for (const a of anchors) {
      a.activated = false;
      a.activeTimer = 0;
      a.scored = false;
    }
    arenaBtn.textContent = `Arena ${currentArena}`;
  }

  function advanceToLevel2() {
    gameState = "roundOver";
    playSound("ko");
    overlayTitle.textContent = "LEVEL 1 CLEAR!";
    overlaySubtitle.textContent = "Advancing to Arena 2: Hold 2 targets for 3s to win!";
    startBtn.textContent = "START LEVEL 2";
    overlay.classList.remove("hidden");
    setTimeout(() => {
      if (gameState === "roundOver") {
        loadArena(2);
        startRound();
      }
    }, 1800);
  }

  function endRound(winner) {
    if (gameState !== "playing") return;
    gameState = "roundOver";
    playSound("ko");
    triggerShake(10, 22);

    if (winner === p1) {
      p1.rounds++;
      updateHUD();
      if (currentArena === 1) {
        advanceToLevel2();
        return;
      }
    } else if (winner === p2) {
      p2.rounds++;
      updateHUD();
    }

    if (winner === p2 || p1.hearts <= 0 || p1.hp <= 0) {
      gameState = "matchOver";
      overlayTitle.textContent = "YOU LOSE!";
      overlaySubtitle.textContent = `Defeated in Arena ${currentArena}. Final Score: ${score}`;
      startBtn.textContent = "TRY AGAIN";
      overlay.classList.remove("hidden");
    } else if (p1.rounds >= 3) {
      gameState = "matchOver";
      overlayTitle.textContent = "FINAL VICTORY!";
      overlaySubtitle.textContent = `You conquered Rope Fighter! Final Score: ${score}`;
      startBtn.textContent = "PLAY AGAIN";
      overlay.classList.remove("hidden");
    } else {
      overlayTitle.textContent = "ROUND COMPLETE!";
      overlaySubtitle.textContent = "Next round starting...";
      startBtn.textContent = "NEXT ROUND";
      overlay.classList.remove("hidden");
      setTimeout(() => {
        if (gameState === "roundOver") startRound();
      }, 1700);
    }
  }

  function handleFighterInput(f, controls) {
    if (f.stunTimer > 0) return;

    const moveSpeed = f.dashTimer > 0 ? 11.5 : 4.9;
    const goLeft = keys[controls.left] || (controls.altLeft && keys[controls.altLeft]);
    const goRight = keys[controls.right] || (controls.altRight && keys[controls.altRight]);

    if (goLeft) {
      f.vx = -moveSpeed;
      f.facing = -1;
    } else if (goRight) {
      f.vx = moveSpeed;
      f.facing = 1;
    } else {
      f.vx *= f.onGround ? 0.72 : 0.92;
    }

    const jumpPressed = keys[controls.jump] || (controls.altJump && keys[controls.altJump]);
    if (jumpPressed && f.onGround) {
      f.vy = -12.8;
      f.onGround = false;
      playSound("jump");
      spawnParticles(f.cx, f.y + f.h, f.color, 6, 3);
    }

    if (keys[controls.dash] && f.dashCooldown <= 0) {
      f.dashTimer = 9;
      f.dashCooldown = 42;
      f.vx = f.facing * 12;
      playSound("dash");
      spawnParticles(f.cx, f.cy, f.color, 8, 4);
    }

    if (keys[controls.attack] && f.attackCooldown <= 0) {
      f.attackTimer = 12;
      f.attackCooldown = 24;
      f.attackHit = false;
      if (f === p1) {
        pulseRings.push({ x: f.cx, y: f.cy, radius: 14, maxRadius: 210, life: 20, color: "#ffd166" });
        for (const a of anchors) {
          if (Math.hypot(a.x - f.cx, a.y - f.cy) <= 210) {
            a.activated = true;
            a.activeTimer = 180;
            if (!a.scored) {
              a.scored = true;
              score += 100;
              floatingTexts.push({ x: a.x, y: a.y - 12, text: "+100", life: 40, color: "#ffd166" });
              updateHUD();
            }
            spawnParticles(a.x, a.y, a.color, 12, 5);
            playSound("target");
          }
        }
      }
    }

    if (keys[controls.yank] && f.yankCooldown <= 0) {
      f.yankCooldown = 48;
      const other = f === p1 ? p2 : p1;
      const dx = f.cx - other.cx;
      const dy = f.cy - other.cy;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > 60) {
        other.vx += (dx / dist) * 10.5;
        other.vy += (dy / dist) * 6.5 - 2.5;
        other.stunTimer = 8;
        playSound("yank");
        spawnParticles((f.cx + other.cx) / 2, (f.cy + other.cy) / 2, "#ffd166", 10, 4);
      }
    }
  }

  let aiDecisionTimer = 0;
  function updateAI() {
    if (p2.stunTimer > 0) return;
    aiDecisionTimer--;

    const dx = p1.cx - p2.cx;
    const dy = p1.cy - p2.cy;
    const dist = Math.hypot(dx, dy);

    p2.facing = dx >= 0 ? 1 : -1;

    if (dist > 68) {
      p2.vx = p2.facing * 4.3;
    } else if (dist < 42) {
      p2.vx = -p2.facing * 3.2;
    } else {
      p2.vx *= 0.8;
    }

    if (dy < -45 && p2.onGround && Math.random() < 0.08) {
      p2.vy = -12.6;
      p2.onGround = false;
      playSound("jump");
    }

    if (dist < 78 && p2.attackCooldown <= 0 && Math.random() < 0.16) {
      p2.attackTimer = 12;
      p2.attackCooldown = 28;
      p2.attackHit = false;
    }

    if (dist > 170 && p2.yankCooldown <= 0 && Math.random() < 0.04) {
      p2.yankCooldown = 65;
      const d = dist || 1;
      p1.vx += ((p2.cx - p1.cx) / d) * 9.5;
      p1.vy += ((p2.cy - p1.cy) / d) * 5.5 - 2;
      p1.stunTimer = 8;
      playSound("yank");
      spawnParticles((p1.cx + p2.cx) / 2, (p1.cy + p2.cy) / 2, "#ffd166", 10, 4);
    }
  }

  function updateFighterPhysics(f) {
    if (f.attackTimer > 0) f.attackTimer--;
    if (f.attackCooldown > 0) f.attackCooldown--;
    if (f.dashTimer > 0) f.dashTimer--;
    if (f.dashCooldown > 0) f.dashCooldown--;
    if (f.yankCooldown > 0) f.yankCooldown--;
    if (f.hitFlash > 0) f.hitFlash--;
    if (f.stunTimer > 0) f.stunTimer--;
    if (f.hazardCooldown > 0) f.hazardCooldown--;

    f.vy += GRAVITY;
    f.x += f.vx;
    const prevBottom = f.y + f.h;
    f.y += f.vy;
    f.onGround = false;

    // Platform collisions (one-way from above)
    if (f.vy >= 0) {
      for (const plat of platforms) {
        if (
          f.x + f.w > plat.x &&
          f.x < plat.x + plat.w &&
          prevBottom <= plat.y + 4 &&
          f.y + f.h >= plat.y
        ) {
          f.y = plat.y - f.h;
          f.vy = 0;
          f.onGround = true;
        }
      }
    }

    // Ground collision
    if (f.y + f.h >= GROUND_Y) {
      f.y = GROUND_Y - f.h;
      f.vy = 0;
      f.onGround = true;
    }

    // Arena walls
    if (f.x < 24) {
      f.x = 24;
      if (Math.abs(f.vx) > 3) spawnParticles(24, f.cy, "#ff3b5c", 6, 3);
      f.vx = Math.abs(f.vx) * 0.55;
    } else if (f.x + f.w > W - 24) {
      f.x = W - 24 - f.w;
      if (Math.abs(f.vx) > 3) spawnParticles(W - 24, f.cy, "#2bd9fe", 6, 3);
      f.vx = -Math.abs(f.vx) * 0.55;
    }
  }

  function applyRopeConstraint() {
    const dx = p2.cx - p1.cx;
    const dy = p2.cy - p1.cy;
    const dist = Math.hypot(dx, dy) || 1;

    if (dist > ROPE_MAX_LEN) {
      const excess = dist - ROPE_MAX_LEN;
      const nx = dx / dist;
      const ny = dy / dist;
      const pull = excess * 0.16;

      p1.vx += nx * pull;
      p1.vy += ny * pull;
      p2.vx -= nx * pull;
      p2.vy -= ny * pull;

      // Positional correction
      const corr = excess * 0.35;
      p1.x += nx * corr;
      p1.y += ny * corr;
      p2.x -= nx * corr;
      p2.y -= ny * corr;
    }

    // Update Verlet rope visual nodes
    for (let i = 1; i < ROPE_SEGMENTS; i++) {
      const n = ropeNodes[i];
      const vx = (n.x - n.oldX) * 0.9;
      const vy = (n.y - n.oldY) * 0.9;
      n.oldX = n.x;
      n.oldY = n.y;
      n.x += vx;
      n.y += vy + 0.45;
    }

    const segLen = ROPE_MAX_LEN / ROPE_SEGMENTS;
    for (let iter = 0; iter < 5; iter++) {
      ropeNodes[0].x = p1.cx;
      ropeNodes[0].y = p1.cy;
      ropeNodes[ROPE_SEGMENTS].x = p2.cx;
      ropeNodes[ROPE_SEGMENTS].y = p2.cy;

      for (let i = 0; i < ROPE_SEGMENTS; i++) {
        const a = ropeNodes[i];
        const b = ropeNodes[i + 1];
        const rx = b.x - a.x;
        const ry = b.y - a.y;
        const d = Math.hypot(rx, ry) || 1;
        const diff = (d - segLen) / d;
        if (i !== 0) {
          a.x += rx * diff * 0.5;
          a.y += ry * diff * 0.5;
        }
        if (i + 1 !== ROPE_SEGMENTS) {
          b.x -= rx * diff * 0.5;
          b.y -= ry * diff * 0.5;
        }
      }
    }
  }

  function checkHazardHit(f, other) {
    if (f.hazardCooldown > 0) return;
    const allHazards = [...hazards, ...movingObstacles];
    for (const b of timedBarriers) {
      if (b.timer % b.cycle < b.activeLen) allHazards.push(b);
    }
    for (const h of allHazards) {
      if (
        f.x < h.x + h.w &&
        f.x + f.w > h.x &&
        f.y < h.y + h.h &&
        f.y + f.h > h.y
      ) {
        f.hearts = Math.max(0, f.hearts - 1);
        f.hazardCooldown = 60;
        f.hitFlash = 14;
        f.vy = -8.5;
        f.vx = f.cx < h.x + h.w / 2 ? -6 : 6;
        triggerShake(7, 12);
        playSound("hit");
        spawnParticles(f.cx, f.y + f.h, "#ff3b5c", 14, 5);
        updateHUD();
        if (f.hearts <= 0) {
          endRound(other);
        }
        break;
      }
    }
  }

  function checkAttackHit(attacker, defender) {
    if (attacker.attackTimer <= 0 || attacker.attackHit) return;
    const reach = 42;
    const hitX = attacker.facing === 1 ? attacker.x + attacker.w : attacker.x - reach;
    const hitY = attacker.y + 8;
    const hitW = reach;
    const hitH = 36;

    if (
      hitX < defender.x + defender.w &&
      hitX + hitW > defender.x &&
      hitY < defender.y + defender.h &&
      hitY + hitH > defender.y
    ) {
      attacker.attackHit = true;
      const dmg = attacker.dashTimer > 0 ? 16 : 11;
      defender.hp = Math.max(0, defender.hp - dmg);
      defender.vx = attacker.facing * 9.5;
      defender.vy = -5.5;
      defender.hitFlash = 10;
      defender.stunTimer = 10;
      hitStop = 3;
      triggerShake(6, 10);
      playSound("hit");
      spawnParticles(defender.cx, defender.cy, "#ffd166", 14, 6);
      updateHUD();

      if (defender.hp <= 0) {
        endRound(attacker);
      }
    }
  }

  function update(dt) {
    if (gameState !== "playing") return;
    if (hitStop > 0) {
      hitStop--;
      return;
    }

    roundTimer -= dt;
    if (roundTimer <= 0) {
      roundTimer = 0;
      updateHUD();
      gameState = "matchOver";
      playSound("ko");
      overlayTitle.textContent = "GAME OVER";
      overlaySubtitle.textContent = `Time's up! Final Score: ${score}`;
      startBtn.textContent = "PLAY AGAIN";
      overlay.classList.remove("hidden");
      return;
    }
    timerEl.textContent = Math.ceil(roundTimer);

    handleFighterInput(p1, {
      left: "KeyA",
      right: "KeyD",
      altLeft: isAI ? "ArrowLeft" : null,
      altRight: isAI ? "ArrowRight" : null,
      jump: "KeyW",
      altJump: "Space",
      yank: "KeyS",
      attack: "KeyF",
      dash: "KeyE"
    });

    if (isAI) {
      updateAI();
    } else {
      handleFighterInput(p2, {
        left: "ArrowLeft",
        right: "ArrowRight",
        jump: "ArrowUp",
        yank: "ArrowDown",
        attack: "KeyK",
        dash: "KeyL"
      });
    }

    if (keys["Enter"] && !isAI && p2.attackCooldown <= 0 && p2.stunTimer <= 0) {
      p2.attackTimer = 12;
      p2.attackCooldown = 24;
      p2.attackHit = false;
    }

    updateFighterPhysics(p1);
    updateFighterPhysics(p2);

    // Grapple rope pull toward active anchor while mouse button is held
    if (activeAnchor) {
      const dx = activeAnchor.x - p1.cx;
      const dy = activeAnchor.y - p1.cy;
      const dist = Math.hypot(dx, dy) || 1;
      const pullForce = 1.15;
      p1.vx += (dx / dist) * pullForce;
      p1.vy += (dy / dist) * pullForce;
      p1.vx *= 0.985;
      p1.vy *= 0.985;
    }

    applyRopeConstraint();

    checkAttackHit(p1, p2);
    checkAttackHit(p2, p1);
    checkHazardHit(p1, p2);
    checkHazardHit(p2, p1);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.15;
      p.life--;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = pulseRings.length - 1; i >= 0; i--) {
      const r = pulseRings[i];
      r.radius += (r.maxRadius - r.radius) * 0.22;
      r.life--;
      if (r.life <= 0) pulseRings.splice(i, 1);
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y -= 0.7;
      ft.life--;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }

    for (const a of anchors) {
      if (a.activeTimer > 0) {
        a.activeTimer--;
        if (a.activeTimer === 0) a.activated = false;
      }
      if (tutorialStep === 2 && a.activated) {
        tutorialStep = 3;
        setTimeout(() => {
          if (tutorialStep === 3) startMatch();
        }, 1600);
      }
    }

    for (const m of movingObstacles) {
      m.x += m.vx;
      if (m.x <= m.minX || m.x + m.w >= m.maxX) m.vx *= -1;
    }
    for (const b of timedBarriers) {
      b.timer = (b.timer + 1) % b.cycle;
    }

    if (tutorialStep === 1 && activeAnchor) {
      tutorialStep = 2;
    }

    if (currentArena === 2) {
      const activeCount = anchors.filter((a) => a.activated).length;
      if (activeCount >= 2) {
        holdTimer++;
        if (holdTimer >= HOLD_REQUIRED) {
          gameState = "matchOver";
          playSound("ko");
          overlayTitle.textContent = "FINAL VICTORY!";
          overlaySubtitle.textContent = `You conquered both arenas! Final Score: ${score}`;
          startBtn.textContent = "PLAY AGAIN";
          overlay.classList.remove("hidden");
        }
      } else {
        holdTimer = 0;
      }
    }
  }

  function drawArena() {
    const t = performance.now() * 0.003;

    // Colourful ambient backdrop glow
    const bgGrad = ctx.createRadialGradient(W / 2, H * 0.35, 40, W / 2, H * 0.5, W * 0.65);
    bgGrad.addColorStop(0, "rgba(43, 217, 254, 0.12)");
    bgGrad.addColorStop(0.5, "rgba(199, 125, 255, 0.07)");
    bgGrad.addColorStop(1, "rgba(11, 14, 23, 0)");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Background grid
    ctx.strokeStyle = "rgba(80, 110, 180, 0.16)";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 50) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 50) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Glowing anchor points / targets
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      const pulse = 0.7 + 0.3 * Math.sin(t * 2 + i * 1.3);
      ctx.save();
      ctx.strokeStyle = a.activated ? "#ffffff" : a.color;
      ctx.lineWidth = a.activated ? 3 : 2;
      ctx.globalAlpha = a.activated ? 0.85 : 0.35 * pulse;
      ctx.beginPath();
      ctx.arc(a.x, a.y, (a.activated ? 24 : 18) + pulse * 6, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = 0.95;
      ctx.fillStyle = a.color;
      ctx.shadowColor = a.color;
      ctx.shadowBlur = a.activated ? 26 : 16;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.activated ? 10 : 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.activated ? 4 : 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Colourful neon platforms
    for (const plat of platforms) {
      ctx.save();
      ctx.fillStyle = "#161f36";
      ctx.strokeStyle = plat.color;
      ctx.shadowColor = plat.glow;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(plat.x, plat.y, plat.w, plat.h, 7);
      ctx.fill();
      ctx.stroke();

      // Top highlight strip
      ctx.shadowBlur = 0;
      ctx.fillStyle = plat.color;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(plat.x + 6, plat.y + 2, plat.w - 12, 3);
      ctx.restore();
    }

    // Left & Right neon walls
    ctx.save();
    ctx.fillStyle = "#141c30";
    ctx.fillRect(0, 0, 24, GROUND_Y);
    ctx.fillRect(W - 24, 0, 24, GROUND_Y);

    ctx.strokeStyle = "#ff3b5c";
    ctx.shadowColor = "#ff3b5c";
    ctx.shadowBlur = 12;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.lineTo(24, GROUND_Y);
    ctx.stroke();

    ctx.strokeStyle = "#2bd9fe";
    ctx.shadowColor = "#2bd9fe";
    ctx.beginPath();
    ctx.moveTo(W - 24, 0);
    ctx.lineTo(W - 24, GROUND_Y);
    ctx.stroke();
    ctx.restore();

    // Static neon spike hazards
    for (const h of hazards) {
      ctx.save();
      ctx.fillStyle = "#ff3b5c";
      ctx.shadowColor = "#ff3b5c";
      ctx.shadowBlur = 12;
      const spikes = 4;
      const sw = h.w / spikes;
      for (let i = 0; i < spikes; i++) {
        ctx.beginPath();
        ctx.moveTo(h.x + i * sw, h.y + h.h);
        ctx.lineTo(h.x + i * sw + sw / 2, h.y);
        ctx.lineTo(h.x + (i + 1) * sw, h.y + h.h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Moving obstacles (Arena 2)
    for (const m of movingObstacles) {
      ctx.save();
      ctx.fillStyle = "#ff9f1c";
      ctx.strokeStyle = "#ffffff";
      ctx.shadowColor = "#ff9f1c";
      ctx.shadowBlur = 14;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(m.x, m.y, m.w, m.h, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Timed laser barriers (Arena 2)
    for (const b of timedBarriers) {
      const active = b.timer % b.cycle < b.activeLen;
      ctx.save();
      if (active) {
        ctx.fillStyle = "rgba(255, 59, 92, 0.85)";
        ctx.shadowColor = "#ff3b5c";
        ctx.shadowBlur = 16;
        ctx.fillRect(b.x, b.y, b.w, b.h);
      } else {
        ctx.strokeStyle = "rgba(255, 59, 92, 0.3)";
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2;
        ctx.strokeRect(b.x + 2, b.y, b.w - 4, b.h);
      }
      ctx.restore();
    }

    // Floor with neon trim
    ctx.save();
    ctx.fillStyle = "#101728";
    ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    const floorGrad = ctx.createLinearGradient(0, GROUND_Y, W, GROUND_Y);
    floorGrad.addColorStop(0, "#ff3b5c");
    floorGrad.addColorStop(0.5, "#ffd166");
    floorGrad.addColorStop(1, "#2bd9fe");
    ctx.strokeStyle = floorGrad;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(W, GROUND_Y);
    ctx.stroke();
    ctx.restore();
  }

  function drawRope() {
    const dist = Math.hypot(p2.cx - p1.cx, p2.cy - p1.cy);
    const tension = Math.min(1, dist / ROPE_MAX_LEN);

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 5;
    ctx.strokeStyle = tension > 0.9 ? "#ffd166" : "#9fb2de";
    ctx.shadowColor = tension > 0.9 ? "#ffd166" : "rgba(159, 178, 222, 0.4)";
    ctx.shadowBlur = tension > 0.9 ? 12 : 4;

    ctx.beginPath();
    ctx.moveTo(ropeNodes[0].x, ropeNodes[0].y);
    for (let i = 1; i < ropeNodes.length; i++) {
      ctx.lineTo(ropeNodes[i].x, ropeNodes[i].y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawFighter(f, label) {
    ctx.save();
    const drawColor = f.hitFlash > 0 ? "#ffffff" : f.color;
    ctx.shadowColor = f.glow;
    ctx.shadowBlur = 14;
    ctx.fillStyle = drawColor;

    // Legs / feet
    ctx.fillRect(f.x + 5, f.y + f.h - 10, 9, 10);
    ctx.fillRect(f.x + f.w - 14, f.y + f.h - 10, 9, 10);

    // Body
    ctx.beginPath();
    ctx.roundRect(f.x, f.y, f.w, f.h - 8, 8);
    ctx.fill();

    // Headband / visor
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#0b0e17";
    const eyeX = f.facing === 1 ? f.x + 18 : f.x + 4;
    ctx.fillRect(eyeX, f.y + 11, 12, 6);

    // Player tag above character
    ctx.fillStyle = "#eef2ff";
    ctx.font = "bold 11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, f.cx, f.y - 8);

    // Attack slash arc
    if (f.attackTimer > 0) {
      ctx.fillStyle = "rgba(255, 209, 102, 0.85)";
      const slashX = f.facing === 1 ? f.x + f.w : f.x - 36;
      ctx.beginPath();
      ctx.roundRect(slashX, f.y + 12, 36, 22, 6);
      ctx.fill();
    }
    ctx.restore();
  }

  function draw() {
    ctx.save();
    if (shakeTime > 0) {
      shakeTime--;
      const sx = (Math.random() - 0.5) * shakeIntensity;
      const sy = (Math.random() - 0.5) * shakeIntensity;
      ctx.translate(sx, sy);
    }

    ctx.clearRect(0, 0, W, H);
    drawArena();

    // Draw grapple rope to active anchor
    if (activeAnchor) {
      ctx.save();
      ctx.strokeStyle = activeAnchor.color;
      ctx.shadowColor = activeAnchor.color;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(p1.cx, p1.cy);
      ctx.lineTo(activeAnchor.x, activeAnchor.y);
      ctx.stroke();
      ctx.restore();
    }

    drawRope();
    drawFighter(p1, "P1");
    drawFighter(p2, isAI ? "CPU" : "P2");

    for (const r of pulseRings) {
      ctx.save();
      ctx.globalAlpha = r.life / 20;
      ctx.strokeStyle = r.color;
      ctx.shadowColor = r.color;
      ctx.shadowBlur = 16;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const ft of floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / 40);
      ctx.fillStyle = ft.color;
      ctx.font = "bold 14px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.globalAlpha = 1;

    if (currentArena === 2 && gameState === "playing") {
      const pct = Math.min(1, holdTimer / HOLD_REQUIRED);
      const barW = 280;
      const barH = 18;
      const bx = W / 2 - barW / 2;
      const by = 18;
      ctx.save();
      ctx.fillStyle = "rgba(11, 14, 23, 0.82)";
      ctx.strokeStyle = "#06d6a0";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, by, barW, barH, 8);
      ctx.fill();
      ctx.stroke();

      if (pct > 0) {
        ctx.fillStyle = "#06d6a0";
        ctx.beginPath();
        ctx.roundRect(bx + 2, by + 2, (barW - 4) * pct, barH - 4, 6);
        ctx.fill();
      }

      ctx.fillStyle = "#eef2ff";
      ctx.font = "bold 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`HOLD 2 TARGETS: ${(holdTimer / 60).toFixed(1)}s / 3.0s`, W / 2, by + 13);
      ctx.restore();
    }

    if (tutorialStep > 0) {
      const msg =
        tutorialStep === 1
          ? "TUTORIAL 1/2: Hold MOUSE BUTTON to grapple to an anchor!"
          : tutorialStep === 2
          ? "TUTORIAL 2/2: Press F near a glowing target to activate it!"
          : "TUTORIAL COMPLETE! Starting Match...";
      ctx.save();
      ctx.fillStyle = "rgba(11, 14, 23, 0.82)";
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(W / 2 - 270, 18, 540, 38, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffd166";
      ctx.font = "bold 15px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(msg, W / 2, 42);
      ctx.restore();
    }

    ctx.restore();
  }

  function loop(timestamp) {
    const dt = Math.min(0.05, (timestamp - lastTime) / 1000 || 0);
    lastTime = timestamp;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  function restartCurrentLevel() {
    for (const a of anchors) {
      a.activated = false;
      a.activeTimer = 0;
      a.scored = false;
    }
    startRound();
    canvas.focus?.();
  }

  window.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if (e.code === "KeyR") {
      restartCurrentLevel();
    }
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
      e.preventDefault();
    }
  });

  window.addEventListener("keyup", (e) => {
    keys[e.code] = false;
  });

  canvas.addEventListener("mousedown", (e) => {
    if (gameState !== "playing") return;
    const rect = canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * W;
    const my = ((e.clientY - rect.top) / rect.height) * H;

    let best = null;
    let bestDist = Infinity;
    for (const a of anchors) {
      const d = Math.hypot(a.x - mx, a.y - my);
      if (d < bestDist) {
        bestDist = d;
        best = a;
      }
    }
    if (best) {
      activeAnchor = best;
      playSound("swing");
      spawnParticles(best.x, best.y, best.color, 8, 4);
      updateHUD();
    }
  });

  window.addEventListener("mouseup", () => {
    activeAnchor = null;
  });

  canvas.addEventListener("mouseleave", () => {
    activeAnchor = null;
  });

  function startGameLevel() {
    if (gameState === "roundOver") startRound();
    else startMatch();
    canvas.focus?.();
  }

  startBtn.addEventListener("click", startGameLevel);
  hudStartBtn.addEventListener("click", startGameLevel);
  restartBtn.addEventListener("click", restartCurrentLevel);
  tutorialBtn.addEventListener("click", () => {
    startTutorial();
    canvas.focus?.();
  });

  arenaBtn.addEventListener("click", () => {
    loadArena(currentArena === 1 ? 2 : 1);
    startMatch();
  });

  modeBtn.addEventListener("click", () => {
    isAI = !isAI;
    modeBtn.textContent = isAI ? "1P vs AI" : "2P Local";
    p2LabelEl.textContent = isAI ? "CPU: COBALT" : "P2: COBALT";
    startMatch();
  });

  muteBtn.addEventListener("click", () => {
    isMuted = !isMuted;
    muteBtn.textContent = isMuted ? "SFX: OFF" : "SFX: ON";
    if (isMuted) stopBGM();
    else {
      playSound("click");
      if (gameState === "playing") startBGM();
    }
  });

  initRope();
  updateHUD();
  requestAnimationFrame(loop);
})();
