// Street Strikers — game loop, input, state machine, and reproducible shots.
// Loads after audio.js, physics.js, ai.js, render.js.
(function () {
  var P = window.SSPhysics;
  var C = P.C;
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');

  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');
  var seed = parseInt(params.get('seed') || '1', 10) || 1;

  var G = P.newMatch(seed);
  G.shot = shot;
  var keys = {};
  var last = performance.now();

  function startMatch() {
    G.score.azure = 0; G.score.crimson = 0;
    G.clock = 90;
    G.scorer = null;
    P.resetPositions(G);
    G.state = 'play';
    if (window.SSAudio) SSAudio.whistle();
  }

  function onGoal(scorer) {
    if (scorer === 'azure') G.score.azure++;
    else G.score.crimson++;
    G.scorer = scorer;
    G.state = 'goal';
    G.goalTimer = 2.2;
    var gx = scorer === 'azure' ? C.PITCH_L + 30 : C.PITCH_R - 30;
    P.spawnConfetti(G, gx, C.GOAL_CY, scorer === 'azure' ? '#2563eb' : '#dc2626');
    P.spawnConfetti(G, 640, 300, '#ffd23f');
    if (window.SSAudio) SSAudio.goal();
  }

  function humanStep(dt) {
    var p = G.controlled;
    if (!p) return;
    var dx = 0, dy = 0;
    if (keys['arrowleft'] || keys['a']) dx -= 1;
    if (keys['arrowright'] || keys['d']) dx += 1;
    if (keys['arrowup'] || keys['w']) dy -= 1;
    if (keys['arrowdown'] || keys['s']) dy += 1;
    var m = Math.sqrt(dx * dx + dy * dy);
    var sprint = !!(keys['shift']);
    var speed = sprint ? C.SPRINT : C.WALK;
    p.sprinting = sprint;
    if (m > 0) {
      p.vx = (dx / m) * speed; p.vy = (dy / m) * speed;
      p.x += p.vx * dt; p.y += p.vy * dt;
    } else { p.vx = 0; p.vy = 0; }
    P.clampPlayer(p);
  }

  function update(dt) {
    if (G.state === 'play') {
      humanStep(dt);
      window.SSAI.aiStep(G, dt);
      // Re-clamp everyone (AI can push players around).
      for (var i = 0; i < G.players.length; i++) P.clampPlayer(G.players[i]);
      var scorer = P.stepBall(G, dt);
      P.collidePlayers(G);
      P.pickControlled(G);
      G.clock -= dt;
      if (scorer) {
        onGoal(scorer);
      } else if (G.clock <= 0) {
        G.clock = 0;
        G.state = 'fulltime';
        if (window.SSAudio) SSAudio.whistle();
      }
    } else if (G.state === 'goal') {
      P.stepParticles(G, dt);
      G.goalTimer -= dt;
      if (G.goalTimer <= 0) {
        if (G.clock <= 0) { G.state = 'fulltime'; }
        else { P.resetPositions(G); G.state = 'play'; }
      }
    }
  }

  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    window.SSRender.draw(ctx, G);
    if (!G.shot) requestAnimationFrame(frame);
  }

  function shootToward(mx, my) {
    if (G.state !== 'play' || !G.controlled) return;
    var p = G.controlled;
    var b = G.ball;
    var aimX = (mx === undefined) ? (p.team === 'azure' ? 1 : -1) : (mx - b.x);
    var aimY = (my === undefined) ? 0 : (my - b.y);
    P.shoot(G, p, aimX, aimY);
  }

  window.addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    keys[k] = true;
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].indexOf(k) >= 0) e.preventDefault();
    if (k === 'enter') {
      if (G.state === 'title' || G.state === 'fulltime') { startMatch(); }
      else if (G.state === 'paused') { G.state = G.prevState; }
    } else if (k === 'p') {
      if (G.state === 'play') { G.prevState = 'play'; G.state = 'paused'; }
      else if (G.state === 'paused') { G.state = G.prevState; }
    } else if (k === ' ') {
      if (G.state === 'play') shootToward();
    }
    if (window.SSAudio) SSAudio.unlock();
  });
  window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
  canvas.addEventListener('mousedown', function (e) {
    if (window.SSAudio) SSAudio.unlock();
    var r = canvas.getBoundingClientRect();
    var mx = (e.clientX - r.left) * (canvas.width / r.width);
    var my = (e.clientY - r.top) * (canvas.height / r.height);
    shootToward(mx, my);
  });

  // ---- Reproducible posed shots (?shot=start|play|end&seed=N) ----
  // Each shot is a single deterministic render of the game's own code:
  // no animation loop runs, no wall-clock time is read, positions come from
  // the seeded RNG only. Two runs of the same URL are byte-identical.
  function posePlay() {
    G.state = 'play';
    G.score.azure = 2; G.score.crimson = 1;
    G.clock = 47;
    // Azure striker dribbles in on Crimson's goal; both teams visible.
    var az = G.players, cr = G.players;
    var striker = az[2], defender = az[1], keeperA = az[0];
    var keeperC = cr[3], defenderC = cr[4], strikerC = cr[5];
    striker.x = 980; striker.y = 330;
    defender.x = 760; defender.y = 470;
    keeperA.x = 130; keeperA.y = 380;
    keeperC.x = 1150; keeperC.y = 330;
    defenderC.x = 1030; defenderC.y = 420;
    strikerC.x = 700; strikerC.y = 250;
    G.ball.x = 1010; G.ball.y = 345; G.ball.vx = 60; G.ball.vy = -20;
    G.controlled = striker;
    G.particles = [];
  }
  function poseEnd() {
    G.state = 'fulltime';
    G.score.azure = 3; G.score.crimson = 2;
    G.clock = 0;
    P.resetPositions(G);
    G.particles = [];
  }
  function poseTitle() {
    G.state = 'title';
    G.score.azure = 0; G.score.crimson = 0;
    G.clock = 90;
    P.resetPositions(G);
    G.ball.x = 640; G.ball.y = 360;
    G.particles = [];
  }

  // Expose a small handle for automated play-testing.
  window.__game = {
    get state() { return G.state; },
    get score() { return { azure: G.score.azure, crimson: G.score.crimson }; },
    get clock() { return G.clock; },
    get ball() { return { x: G.ball.x, y: G.ball.y }; },
    get controlled() { return G.controlled ? G.controlled.role : null; },
    start: startMatch,
    _G: G
  };

  if (shot === 'play') { posePlay(); window.SSRender.draw(ctx, G); }
  else if (shot === 'end') { poseEnd(); window.SSRender.draw(ctx, G); }
  else if (shot === 'start') { poseTitle(); window.SSRender.draw(ctx, G); }
  else {
    P.resetPositions(G);
    requestAnimationFrame(frame);
  }
})();
