// Street Strikers — all canvas drawing: pitch, goals, players, ball,
// scoreboard, and the title / pause / goal / full-time overlays.
(function () {
  var P = window.SSPhysics;
  var C = P.C;

  function fmtClock(sec) {
    sec = Math.max(0, Math.ceil(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? '0' + m : '' + m) + ':' + (s < 10 ? '0' + s : '' + s);
  }

  function drawPitch(ctx) {
    // Striped green pitch.
    var stripes = 12;
    var w = (C.PITCH_R - C.PITCH_L) / stripes;
    for (var i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#2fae4e' : '#28a047';
      ctx.fillRect(C.PITCH_L + i * w, C.PITCH_T, w + 1, C.PITCH_B - C.PITCH_T);
    }
    // Surround.
    ctx.fillStyle = '#0e2a18';
    ctx.fillRect(0, 0, C.W, C.PITCH_T);
    ctx.fillRect(0, C.PITCH_B, C.W, C.H - C.PITCH_B);
    ctx.fillRect(0, C.PITCH_T, C.PITCH_L, C.PITCH_B - C.PITCH_T);
    ctx.fillRect(C.PITCH_R, C.PITCH_T, C.W - C.PITCH_R, C.PITCH_B - C.PITCH_T);

    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 4;
    ctx.strokeRect(C.PITCH_L, C.PITCH_T, C.PITCH_R - C.PITCH_L, C.PITCH_B - C.PITCH_T);
    // Halfway line + centre circle + spot.
    ctx.beginPath();
    ctx.moveTo(640, C.PITCH_T); ctx.lineTo(640, C.PITCH_B);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(640, 360, 92, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(640, 360, 6, 0, Math.PI * 2); ctx.fill();
    // Penalty boxes.
    ctx.strokeRect(C.PITCH_L, 360 - 130, 130, 260);
    ctx.strokeRect(C.PITCH_R - 130, 360 - 130, 130, 260);
    // Penalty spots.
    ctx.beginPath(); ctx.arc(C.PITCH_L + 92, 360, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(C.PITCH_R - 92, 360, 5, 0, Math.PI * 2); ctx.fill();
  }

  function drawGoals(ctx) {
    // Net boxes behind each goal line.
    var gy0 = C.GOAL_CY - C.GOAL_HALF, gy1 = C.GOAL_CY + C.GOAL_HALF;
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    // Left goal (Crimson).
    ctx.fillRect(C.PITCH_L - C.GOAL_DEPTH, gy0, C.GOAL_DEPTH, gy1 - gy0);
    ctx.strokeRect(C.PITCH_L - C.GOAL_DEPTH, gy0, C.GOAL_DEPTH, gy1 - gy0);
    // Right goal (Azure).
    ctx.fillRect(C.PITCH_R, gy0, C.GOAL_DEPTH, gy1 - gy0);
    ctx.strokeRect(C.PITCH_R, gy0, C.GOAL_DEPTH, gy1 - gy0);
    // Net mesh.
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    for (var y = gy0 + 12; y < gy1; y += 12) {
      ctx.beginPath(); ctx.moveTo(C.PITCH_L - C.GOAL_DEPTH, y); ctx.lineTo(C.PITCH_L, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(C.PITCH_R, y); ctx.lineTo(C.PITCH_R + C.GOAL_DEPTH, y); ctx.stroke();
    }
    for (var x = 6; x < C.GOAL_DEPTH; x += 10) {
      ctx.beginPath(); ctx.moveTo(C.PITCH_L - x, gy0); ctx.lineTo(C.PITCH_L - x, gy1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(C.PITCH_R + x, gy0); ctx.lineTo(C.PITCH_R + x, gy1); ctx.stroke();
    }
  }

  function shadow(ctx, x, y, r) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.85, r * 1.05, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
  }

  function drawPlayer(ctx, p, controlled) {
    shadow(ctx, p.x, p.y, C.PLAYER_R);
    var base = p.team === 'azure' ? '#2563eb' : '#dc2626';
    var dark = p.team === 'azure' ? '#1e40af' : '#991b1b';
    var light = p.team === 'azure' ? '#60a5fa' : '#f87171';
    // Controlled-player marker: yellow ring + arrow.
    if (controlled) {
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(p.x, p.y, C.PLAYER_R + 7, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - C.PLAYER_R - 26);
      ctx.lineTo(p.x - 9, p.y - C.PLAYER_R - 12);
      ctx.lineTo(p.x + 9, p.y - C.PLAYER_R - 12);
      ctx.closePath(); ctx.fill();
    }
    // Jersey.
    var g = ctx.createRadialGradient(p.x - 5, p.y - 6, 3, p.x, p.y, C.PLAYER_R);
    g.addColorStop(0, light); g.addColorStop(1, dark);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, C.PLAYER_R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, C.PLAYER_R, 0, Math.PI * 2); ctx.stroke();
    // Number.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), p.x, p.y + 1);
    // Role tag under keeper.
    if (p.role === 'keeper') {
      ctx.font = 'bold 10px Arial, sans-serif';
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText('GK', p.x, p.y + C.PLAYER_R + 11);
    }
  }

  function drawBall(ctx, b) {
    shadow(ctx, b.x, b.y, C.BALL_R);
    var g = ctx.createRadialGradient(b.x - 3, b.y - 4, 2, b.x, b.y, C.BALL_R);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(b.x, b.y, C.BALL_R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(b.x, b.y, C.BALL_R, 0, Math.PI * 2); ctx.stroke();
    // Patches.
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(b.x, b.y, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(b.x - 6.5, b.y - 4, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(b.x + 6, b.y + 4.5, 2, 0, Math.PI * 2); ctx.fill();
  }

  function drawScoreboard(ctx, G) {
    var cx = 640;
    ctx.fillStyle = 'rgba(5,10,25,0.88)';
    roundRect(ctx, cx - 250, 6, 500, 52, 12); ctx.fill();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2;
    roundRect(ctx, cx - 250, 6, 500, 52, 12); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 26px Arial, sans-serif';
    ctx.fillStyle = '#60a5fa';
    ctx.fillText('AZURE', cx - 168, 32);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 30px Arial, sans-serif';
    ctx.fillText(G.score.azure + '  —  ' + G.score.crimson, cx, 32);
    ctx.fillStyle = '#f87171';
    ctx.font = '900 26px Arial, sans-serif';
    ctx.fillText('CRIMSON', cx + 168, 32);
    // Clock as its own chip under the score.
    ctx.fillStyle = 'rgba(5,10,25,0.88)';
    roundRect(ctx, cx - 52, 60, 104, 30, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5;
    roundRect(ctx, cx - 52, 60, 104, 30, 9); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 20px Arial, sans-serif';
    ctx.fillText(fmtClock(G.clock), cx, 76);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function overlay(ctx, alpha) {
    ctx.fillStyle = 'rgba(4,8,20,' + alpha + ')';
    ctx.fillRect(0, 0, C.W, C.H);
  }

  function bigText(ctx, text, y, size, color, stroke) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 ' + size + 'px Arial, sans-serif';
    if (stroke) { ctx.lineWidth = 8; ctx.strokeStyle = stroke; ctx.strokeText(text, 640, y); }
    ctx.fillStyle = color;
    ctx.fillText(text, 640, y);
  }

  function smallText(ctx, text, y, size, color) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold ' + size + 'px Arial, sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(text, 640, y);
  }

  function drawTitle(ctx, G) {
    overlay(ctx, 0.62);
    bigText(ctx, 'STREET STRIKERS', 190, 84, '#ffd23f', '#0b1020');
    smallText(ctx, '3 v 3  ARCADE  SOCCER  •  AZURE vs CRIMSON', 262, 26, '#ffffff');
    smallText(ctx, 'You are AZURE. Most goals in 90 seconds wins.', 306, 22, '#bae6fd');
    smallText(ctx, 'WASD / Arrows — move     SPACE / Click — shoot', 380, 22, '#ffffff');
    smallText(ctx, 'SHIFT — sprint     P — pause', 414, 22, '#ffffff');
    smallText(ctx, 'The yellow ring marks your player — it auto-switches', 448, 20, '#cbd5e1');
    smallText(ctx, 'to the Azure player nearest the ball.', 474, 20, '#cbd5e1');
    bigText(ctx, 'PRESS ENTER TO KICK OFF', 580, 34, '#ffffff', '#0b1020');
  }

  function drawPaused(ctx) {
    overlay(ctx, 0.55);
    bigText(ctx, 'PAUSED', 330, 72, '#ffffff', '#0b1020');
    smallText(ctx, 'Press P to resume  •  Enter to restart', 420, 24, '#e2e8f0');
  }

  function drawGoal(ctx, G) {
    // Big celebration banner; particles drawn separately.
    ctx.save();
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = G.scorer === 'azure' ? '#2563eb' : '#dc2626';
    roundRect(ctx, 340, 250, 600, 130, 18); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 5;
    roundRect(ctx, 340, 250, 600, 130, 18); ctx.stroke();
    bigText(ctx, 'GOAL!', 300, 62, '#ffd23f', '#0b1020');
    var who = G.scorer === 'azure' ? 'AZURE scores!' : 'CRIMSON scores!';
    smallText(ctx, who + '   ' + G.score.azure + ' — ' + G.score.crimson, 352, 26, '#ffffff');
  }

  function drawFulltime(ctx, G) {
    overlay(ctx, 0.66);
    bigText(ctx, 'FULL TIME', 200, 76, '#ffd23f', '#0b1020');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 44px Arial, sans-serif';
    ctx.fillStyle = '#60a5fa'; ctx.fillText('AZURE', 320, 320);
    ctx.font = '900 64px Arial, sans-serif';
    ctx.fillStyle = '#ffffff'; ctx.fillText(G.score.azure + '  —  ' + G.score.crimson, 640, 320);
    ctx.font = '900 44px Arial, sans-serif';
    ctx.fillStyle = '#f87171'; ctx.fillText('CRIMSON', 960, 320);
    var res = G.score.azure > G.score.crimson ? 'AZURE WINS THE STREET!'
      : G.score.azure < G.score.crimson ? 'CRIMSON WINS THE STREET!'
      : 'DEAD HEAT — A DRAW!';
    smallText(ctx, res, 420, 30, '#ffffff');
    smallText(ctx, '90 seconds, end to end. Rematch?', 470, 22, '#bae6fd');
    bigText(ctx, 'PRESS ENTER TO PLAY AGAIN', 580, 32, '#ffffff', '#0b1020');
  }

  function drawParticles(ctx, G) {
    for (var i = 0; i < G.particles.length; i++) {
      var q = G.particles[i];
      ctx.globalAlpha = Math.max(0, Math.min(1, q.life / q.max));
      ctx.fillStyle = q.color;
      ctx.fillRect(q.x - q.size / 2, q.y - q.size / 2, q.size, q.size);
    }
    ctx.globalAlpha = 1;
  }

  function draw(ctx, G) {
    ctx.clearRect(0, 0, C.W, C.H);
    drawPitch(ctx);
    drawGoals(ctx);
    // Players (keepers last so they stay visible near the goal).
    for (var i = 0; i < G.players.length; i++) {
      var p = G.players[i];
      drawPlayer(ctx, p, G.state === 'play' && G.controlled === p);
    }
    drawBall(ctx, G.ball);
    drawParticles(ctx, G);
    drawScoreboard(ctx, G);
    if (G.state === 'title') drawTitle(ctx, G);
    else if (G.state === 'paused') drawPaused(ctx);
    else if (G.state === 'goal') drawGoal(ctx, G);
    else if (G.state === 'fulltime') drawFulltime(ctx, G);
    // Tiny hint line during play.
    if (G.state === 'play') {
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = 'bold 14px Arial, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillText('SPACE shoot  •  SHIFT sprint  •  P pause', 14, 712);
      ctx.textAlign = 'right';
      ctx.fillText('STREET STRIKERS', 1266, 712);
    }
  }

  window.SSRender = { draw: draw, fmtClock: fmtClock };
})();
