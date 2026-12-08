// Street Strikers — pitch constants + ball/player physics.
// No dependencies: pure functions over the game state object.
(function () {
  var C = {
    W: 1280, H: 720,
    PITCH_L: 70, PITCH_R: 1210, PITCH_T: 70, PITCH_B: 650,
    GOAL_HALF: 60,          // goal mouth half-height (mouth = 120 tall)
    GOAL_DEPTH: 28,
    PLAYER_R: 16, BALL_R: 11,
    WALK: 235, SPRINT: 335, AI_SPEED: 215,
    SHOOT_POWER: 640
  };
  C.GOAL_CY = (C.PITCH_T + C.PITCH_B) / 2;

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function homePos(team, role) {
    // Azure attacks right (+x). Crimson is mirrored.
    var L = C.PITCH_L, R = C.PITCH_R, CY = C.GOAL_CY;
    var spots = {
      keeper:   { x: L + 42,  y: CY },
      defender: { x: L + 270, y: CY },
      striker:  { x: L + 540, y: CY - 40 }
    };
    var p = spots[role];
    if (team === 'crimson') p = { x: R - (p.x - L), y: p.y };
    return { x: p.x, y: p.y };
  }

  function makePlayer(team, role, num) {
    var h = homePos(team, role);
    return {
      team: team, role: role, num: num,
      x: h.x, y: h.y, vx: 0, vy: 0,
      hx: h.x, hy: h.y,
      speed: C.WALK, sprinting: false
    };
  }

  function newMatch(seed) {
    return {
      state: 'title',           // title | play | goal | paused | fulltime
      prevState: 'play',
      score: { azure: 0, crimson: 0 },
      clock: 90,                // seconds remaining
      goalTimer: 0,
      scorer: null,             // 'azure' | 'crimson' | 'own goal'
      ball: { x: 640, y: 360, vx: 0, vy: 0 },
      players: [
        makePlayer('azure', 'keeper', 1),
        makePlayer('azure', 'defender', 4),
        makePlayer('azure', 'striker', 9),
        makePlayer('crimson', 'keeper', 1),
        makePlayer('crimson', 'defender', 4),
        makePlayer('crimson', 'striker', 9)
      ],
      controlled: null,         // the Azure player the human drives
      particles: [],
      rng: mulberry32(seed || 1),
      seed: seed || 1,
      message: '',
      shot: null
    };
  }

  function resetPositions(G) {
    for (var i = 0; i < G.players.length; i++) {
      var p = G.players[i];
      p.x = p.hx; p.y = p.hy; p.vx = 0; p.vy = 0;
    }
    G.ball.x = 640; G.ball.y = 360; G.ball.vx = 0; G.ball.vy = 0;
    G.particles = [];
    pickControlled(G);
  }

  function pickControlled(G) {
    // Human drives the Azure player nearest the ball.
    var best = null, bd = Infinity;
    for (var i = 0; i < G.players.length; i++) {
      var p = G.players[i];
      if (p.team !== 'azure') continue;
      var d = (p.x - G.ball.x) * (p.x - G.ball.x) + (p.y - G.ball.y) * (p.y - G.ball.y);
      if (d < bd) { bd = d; best = p; }
    }
    G.controlled = best;
  }

  function clampPlayer(p) {
    p.x = Math.max(C.PITCH_L + C.PLAYER_R, Math.min(C.PITCH_R - C.PLAYER_R, p.x));
    p.y = Math.max(C.PITCH_T + C.PLAYER_R, Math.min(C.PITCH_B - C.PLAYER_R, p.y));
  }

  // Returns 'azure' | 'crimson' when a goal is scored, else null.
  function stepBall(G, dt) {
    var b = G.ball;
    b.x += b.vx * dt; b.y += b.vy * dt;
    var fr = Math.pow(0.35, dt); // rolling friction
    b.vx *= fr; b.vy *= fr;
    if (Math.abs(b.vx) < 4) b.vx = 0;
    if (Math.abs(b.vy) < 4) b.vy = 0;

    var inMouth = Math.abs(b.y - C.GOAL_CY) < C.GOAL_HALF - 2;
    // Left goal line (Crimson's goal): Azure scores.
    if (b.x - C.BALL_R < C.PITCH_L) {
      if (inMouth && b.x < C.PITCH_L - 4) return 'azure';
      b.x = C.PITCH_L + C.BALL_R; b.vx = Math.abs(b.vx) * 0.7;
      if (window.SSAudio) SSAudio.bounce();
    }
    // Right goal line (Azure's goal): Crimson scores.
    if (b.x + C.BALL_R > C.PITCH_R) {
      if (inMouth && b.x > C.PITCH_R + 4) return 'crimson';
      b.x = C.PITCH_R - C.BALL_R; b.vx = -Math.abs(b.vx) * 0.7;
      if (window.SSAudio) SSAudio.bounce();
    }
    if (b.y - C.BALL_R < C.PITCH_T) { b.y = C.PITCH_T + C.BALL_R; b.vy = Math.abs(b.vy) * 0.7; }
    if (b.y + C.BALL_R > C.PITCH_B) { b.y = C.PITCH_B - C.BALL_R; b.vy = -Math.abs(b.vy) * 0.7; }
    return null;
  }

  function collidePlayers(G) {
    var b = G.ball;
    for (var i = 0; i < G.players.length; i++) {
      var p = G.players[i];
      var dx = b.x - p.x, dy = b.y - p.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      var min = C.PLAYER_R + C.BALL_R;
      if (d < min && d > 0.01) {
        var nx = dx / d, ny = dy / d;
        b.x = p.x + nx * min; b.y = p.y + ny * min;
        // Push the ball along the player's motion + a soft dribble nudge.
        var push = 140;
        b.vx += nx * push * 0.35 + p.vx * 0.55;
        b.vy += ny * push * 0.35 + p.vy * 0.55;
        var sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
        var cap = 760;
        if (sp > cap) { b.vx *= cap / sp; b.vy *= cap / sp; }
      }
    }
  }

  // Shoot from player p: power kick toward the attack goal, aimed by (ax, ay).
  function shoot(G, p, ax, ay) {
    var b = G.ball;
    var dx = b.x - p.x, dy = b.y - p.y;
    if (Math.sqrt(dx * dx + dy * dy) > 64) return false;
    var dir = p.team === 'azure' ? 1 : -1;
    var tx = dir, ty = 0;
    if (ax !== undefined && ay !== undefined) {
      var m = Math.sqrt(ax * ax + ay * ay);
      if (m > 0.01) { tx = ax / m; ty = ay / m; }
    }
    // Blend attack direction with the aim so shots stay goal-bound.
    tx = tx * 0.75 + dir * 0.45; ty = ty * 0.75;
    var mm = Math.sqrt(tx * tx + ty * ty);
    tx /= mm; ty /= mm;
    b.vx = tx * C.SHOOT_POWER; b.vy = ty * C.SHOOT_POWER;
    if (window.SSAudio) SSAudio.kick();
    return true;
  }

  function spawnConfetti(G, x, y, color) {
    for (var i = 0; i < 90; i++) {
      var a = G.rng() * Math.PI * 2;
      var sp = 120 + G.rng() * 320;
      G.particles.push({
        x: x, y: y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120,
        life: 0.9 + G.rng() * 0.9, max: 1.8,
        color: ['#ffd23f', '#ffffff', color, '#ff6b9d', '#7CFC00'][i % 5],
        size: 4 + G.rng() * 5
      });
    }
  }

  function stepParticles(G, dt) {
    for (var i = G.particles.length - 1; i >= 0; i--) {
      var q = G.particles[i];
      q.x += q.vx * dt; q.y += q.vy * dt;
      q.vy += 420 * dt; q.life -= dt;
      if (q.life <= 0) G.particles.splice(i, 1);
    }
  }

  window.SSPhysics = {
    C: C, mulberry32: mulberry32, newMatch: newMatch, resetPositions: resetPositions,
    pickControlled: pickControlled, clampPlayer: clampPlayer, stepBall: stepBall,
    collidePlayers: collidePlayers, shoot: shoot, spawnConfetti: spawnConfetti,
    stepParticles: stepParticles
  };
})();
