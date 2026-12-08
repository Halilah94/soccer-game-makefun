// Street Strikers — team AI: keeper, chaser and support roles.
// Each team: keeper guards the goal line, the nearest outfield player chases
// the ball, the other holds a useful off-ball spot. Crimson runs fully on AI;
// Azure's non-controlled players run the same logic.
(function () {
  var P = window.SSPhysics;
  var C = P.C;

  function moveToward(p, tx, ty, speed, dt) {
    var dx = tx - p.x, dy = ty - p.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d < 4) { p.vx = 0; p.vy = 0; return; }
    var s = Math.min(speed, d / Math.max(dt, 0.001));
    p.vx = (dx / d) * s; p.vy = (dy / d) * s;
    p.x += p.vx * dt; p.y += p.vy * dt;
  }

  function ownGoalX(team) { return team === 'azure' ? C.PITCH_L : C.PITCH_R; }
  function attackDir(team) { return team === 'azure' ? 1 : -1; }

  function keeperAI(G, p, dt) {
    var b = G.ball;
    var gx = ownGoalX(p.team) + (p.team === 'azure' ? 34 : -34);
    var ballClose = Math.abs(b.x - ownGoalX(p.team)) < 260;
    var speed = ballClose ? C.AI_SPEED + 90 : C.AI_SPEED * 0.7; // dive when danger is near
    var ty = Math.max(C.GOAL_CY - C.GOAL_HALF + 14,
              Math.min(C.GOAL_CY + C.GOAL_HALF - 14, b.y));
    // Step out a little when the ball is close and central.
    var tx = gx + (ballClose ? attackDir(p.team) * 26 : 0);
    moveToward(p, tx, ty, speed, dt);
  }

  function chaserAI(G, p, dt) {
    var b = G.ball;
    var dir = attackDir(p.team);
    // Run at the ball; once close, push it toward the enemy goal.
    moveToward(p, b.x - dir * 6, b.y, C.AI_SPEED + 25, dt);
    var d = Math.sqrt((b.x - p.x) * (b.x - p.x) + (b.y - p.y) * (b.y - p.y));
    if (d < 56) {
      var gx = dir > 0 ? C.PITCH_R : C.PITCH_L;
      var distGoal = Math.abs(b.x - gx);
      if (distGoal < 320) {
        // In range: shoot at the far corner.
        var aimY = C.GOAL_CY + (b.y < C.GOAL_CY ? -34 : 34);
        P.shoot(G, p, gx - b.x, aimY - b.y);
      } else {
        // Dribble: nudge the ball forward.
        b.vx += dir * 260 * dt; b.vy += (p.vy * 0.4) * dt;
      }
    }
  }

  function supportAI(G, p, dt) {
    var b = G.ball;
    var dir = attackDir(p.team);
    var midX = (ownGoalX(p.team) + b.x) / 2;
    var tx = midX + dir * 130;
    var ty = b.y < C.GOAL_CY ? C.GOAL_CY + 150 : C.GOAL_CY - 150;
    tx = Math.max(C.PITCH_L + 60, Math.min(C.PITCH_R - 60, tx));
    ty = Math.max(C.PITCH_T + 50, Math.min(C.PITCH_B - 50, ty));
    moveToward(p, tx, ty, C.AI_SPEED * 0.8, dt);
  }

  function aiStep(G, dt) {
    for (var t = 0; t < 2; t++) {
      var team = t === 0 ? 'azure' : 'crimson';
      var members = G.players.filter(function (p) { return p.team === team; });
      var keeper = members.find(function (p) { return p.role === 'keeper'; });
      var outfield = members.filter(function (p) { return p.role !== 'keeper'; });
      var humanKeeper = (team === 'azure' && G.controlled === keeper);
      if (!humanKeeper) keeperAI(G, keeper, dt);
      // Nearest outfield player chases; the other supports.
      var b = G.ball;
      outfield.sort(function (a, c) {
        var da = (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y);
        var dc = (c.x - b.x) * (c.x - b.x) + (c.y - b.y) * (c.y - b.y);
        return da - dc;
      });
      var humanDriven = (team === 'azure' && G.controlled && G.controlled.role !== 'keeper');
      if (humanDriven && outfield.indexOf(G.controlled) >= 0) {
        // The human drives one outfield player; the other one chases/supports.
        var other = outfield.find(function (p) { return p !== G.controlled; });
        var dOther = Math.sqrt((other.x - b.x) * (other.x - b.x) + (other.y - b.y) * (other.y - b.y));
        var dHuman = Math.sqrt((G.controlled.x - b.x) * (G.controlled.x - b.x) + (G.controlled.y - b.y) * (G.controlled.y - b.y));
        if (dOther < dHuman + 40) chaserAI(G, other, dt); else supportAI(G, other, dt);
      } else {
        chaserAI(G, outfield[0], dt);
        supportAI(G, outfield[1], dt);
      }
    }
  }

  window.SSAI = { aiStep: aiStep, moveToward: moveToward };
})();
