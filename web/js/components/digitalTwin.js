(function () {
  window.SG = window.SG || {};
  SG.components = SG.components || {};

  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function resize(canvas) {
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.floor(rect.width * dpr);
    var h = Math.floor(rect.height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    return { w: w, h: h, dpr: dpr };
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

  SG.components.DigitalTwin = {
    draw: function (state, time) {
      var canvas = SG.dom.get('digitalTwinCanvas');
      if (!canvas) return;
      var dims = resize(canvas);
      if (!dims) return;
      var ctx = canvas.getContext('2d');
      var w = dims.w, h = dims.h, dpr = dims.dpr;
      var t = time || 0;

      ctx.fillStyle = cssVar('--map-bg');
      ctx.fillRect(0, 0, w, h);

      // Grid
      ctx.strokeStyle = cssVar('--map-grid');
      ctx.lineWidth = 1;
      var step = 32 * dpr;
      for (var gx = 0; gx < w; gx += step) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (var gy = 0; gy < h; gy += step) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }

      // Site zones
      SG.data.mapZones.forEach(function (zone) {
        var highlighted = state.highlightedZone === zone.name;
        ctx.fillStyle = highlighted ? 'rgba(245,158,11,0.2)' : zone.fill;
        ctx.strokeStyle = highlighted ? cssVar('--warning') : zone.stroke;
        ctx.lineWidth = (highlighted ? 2.5 : 1.2) * dpr;
        ctx.fillRect(zone.x * w, zone.y * h, zone.w * w, zone.h * h);
        ctx.strokeRect(zone.x * w, zone.y * h, zone.w * w, zone.h * h);
        ctx.fillStyle = highlighted ? cssVar('--warning') : cssVar('--map-text');
        ctx.font = 'bold ' + (10 * dpr) + 'px "JetBrains Mono", monospace';
        ctx.fillText(zone.name, zone.x * w + 10 * dpr, zone.y * h + 18 * dpr);
      });

      // Permit geofences
      if (state.showPermitsOverlay) {
        var permits = [
          { label: 'PTW-108: HOT WORK', x: 0.08, y: 0.24, w: 0.17, h: 0.15 },
          { label: 'PTW-109: CONFINED SPACE', x: 0.38, y: 0.26, w: 0.21, h: 0.14 }
        ];
        ctx.save();
        ctx.fillStyle = cssVar('--teal-soft');
        ctx.strokeStyle = cssVar('--teal');
        ctx.lineWidth = 1.4 * dpr;
        ctx.setLineDash([4 * dpr, 3 * dpr]);
        permits.forEach(function (p) {
          ctx.fillRect(p.x * w, p.y * h, p.w * w, p.h * h);
          ctx.strokeRect(p.x * w, p.y * h, p.w * w, p.h * h);
          ctx.fillStyle = cssVar('--teal');
          ctx.font = 'bold ' + (8 * dpr) + 'px "JetBrains Mono", monospace';
          ctx.fillText(p.label, p.x * w + 6 * dpr, p.y * h + 13 * dpr);
        });
        ctx.restore();
      }

      // Evacuation assembly points
      if (state.evacuationMode) {
        SG.data.musterPoints.forEach(function (point) {
          var px = point.x * w, py = point.y * h;
          ctx.beginPath();
          ctx.arc(px, py, 24 * dpr, 0, Math.PI * 2);
          ctx.fillStyle = cssVar('--safe-soft');
          ctx.fill();
          ctx.strokeStyle = cssVar('--safe');
          ctx.lineWidth = 2 * dpr;
          ctx.stroke();
          ctx.fillStyle = cssVar('--safe');
          ctx.font = 'bold ' + (8.5 * dpr) + 'px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(point.label, px, py - 28 * dpr);
          ctx.textAlign = 'left';
        });
      }

      // Hazard rings
      var pulse = reduced ? 0 : Math.sin(t * 0.004) * 0.007;
      var anyHighRisk = false;
      SG.data.hazardZones.forEach(function (hz) {
        var hx = hz.x * w, hy = hz.y * h;
        var radius = (hz.radius + pulse) * Math.min(w, h);
        var color = cssVar('--' + hz.tone);
        ctx.save();
        ctx.beginPath();
        ctx.arc(hx, hy, radius, 0, Math.PI * 2);
        ctx.fillStyle = cssVar('--' + hz.tone + '-soft');
        ctx.fill();
        ctx.setLineDash([5 * dpr, 4 * dpr]);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.8 * dpr;
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = color;
        ctx.font = 'bold ' + (9 * dpr) + 'px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(hz.label, hx, hy + radius + 12 * dpr);
        ctx.textAlign = 'left';
      });

      // Machinery
      SG.data.machinery.forEach(function (machine, index) {
        if (!reduced) {
          if (index === 0) machine.angle += machine.speed;
          else machine.x = machine.baseX + Math.sin(t * 0.001 + machine.phase) * machine.rangeX;
        }
        var mx = machine.x * w, my = machine.y * h;
        var mw = machine.w * w, mh = machine.h * h;

        if (index === 0 && state.showCraneRadius) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.arc(mx, my, mw * 1.45, machine.angle - 0.35, machine.angle + 0.35);
          ctx.closePath();
          ctx.fillStyle = cssVar('--primary-soft');
          ctx.fill();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(mx, my);
        if (index === 0) {
          ctx.rotate(machine.angle);
          ctx.strokeStyle = cssVar('--text-soft');
          ctx.lineWidth = 2.5 * dpr;
          ctx.beginPath(); ctx.moveTo(-mw * 0.4, 0); ctx.lineTo(mw * 1.4, 0); ctx.stroke();
        }
        ctx.fillStyle = '#64748b';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.2 * dpr;
        ctx.fillRect(-mw / 2, -mh / 2, mw, mh);
        ctx.strokeRect(-mw / 2, -mh / 2, mw, mh);
        ctx.restore();

        ctx.fillStyle = cssVar('--text-soft');
        ctx.font = '600 ' + (8.5 * dpr) + 'px "JetBrains Mono", monospace';
        ctx.fillText(machine.id, mx - mw / 2, my - mh / 2 - 5 * dpr);
      });

      // Workers and movement trails
      state.mapWorkers.forEach(function (worker, index) {
        if (!reduced) {
          if (state.evacuationMode) {
            var target = worker.x < 0.5 ? SG.data.musterPoints[0] : SG.data.musterPoints[1];
            var dx = target.x - worker.x, dy = target.y - worker.y;
            var distance = Math.hypot(dx, dy);
            if (distance > 0.025) {
              worker.x += (dx / distance) * 0.0022;
              worker.y += (dy / distance) * 0.0022;
            } else {
              state.musteredExtra = Math.min((state.musteredExtra || 0) + 0.35, 8);
            }
          } else {
            worker.x += worker.vx;
            worker.y += worker.vy;
            if (worker.x < 0.06 || worker.x > 0.94) worker.vx *= -1;
            if (worker.y < 0.10 || worker.y > 0.90) worker.vy *= -1;
          }
        }

        if (!reduced && state.frameCount % 3 === 0) {
          worker.trail.push({ x: worker.x, y: worker.y });
          if (worker.trail.length > 16) worker.trail.shift();
        }

        for (var i = 1; i < worker.trail.length; i++) {
          var a = worker.trail[i - 1], b = worker.trail[i];
          var alpha = (i / worker.trail.length) * 0.55;
          ctx.strokeStyle = worker.role === 'supervisor'
            ? 'rgba(56,189,248,' + alpha + ')' : 'rgba(16,185,129,' + alpha + ')';
          ctx.lineWidth = 2 * dpr;
          ctx.beginPath(); ctx.moveTo(a.x * w, a.y * h); ctx.lineTo(b.x * w, b.y * h); ctx.stroke();
        }

        var nearHazard = SG.data.hazardZones.some(function (hz) {
          return Math.hypot(worker.x - hz.x, worker.y - hz.y) < hz.radius + 0.045;
        });
        if (nearHazard) anyHighRisk = true;

        var wx = worker.x * w, wy = worker.y * h;
        ctx.beginPath();
        ctx.arc(wx, wy, 4.2 * dpr, 0, Math.PI * 2);
        ctx.fillStyle = nearHazard ? cssVar('--danger') : worker.color;
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.2 * dpr;
        ctx.stroke();

        if ((index === 0 || index === 3) && !state.evacuationMode) {
          var label = nearHazard ? 'Near-Miss Risk: High' : 'Near-Miss Risk: Low';
          var pillW = 124 * dpr, pillH = 18 * dpr;
          var px = Math.min(Math.max(wx + 8 * dpr, 8 * dpr), w - pillW - 8 * dpr);
          var py = Math.max(wy - 24 * dpr, 8 * dpr);
          roundRect(ctx, px, py, pillW, pillH, 5 * dpr);
          ctx.fillStyle = nearHazard ? 'rgba(127,29,29,0.92)' : 'rgba(15,23,42,0.92)';
          ctx.fill();
          ctx.strokeStyle = nearHazard ? cssVar('--danger') : cssVar('--teal');
          ctx.lineWidth = 1.2 * dpr;
          ctx.stroke();
          ctx.fillStyle = nearHazard ? '#fecaca' : '#5eead4';
          ctx.font = 'bold ' + (8.5 * dpr) + 'px "JetBrains Mono", monospace';
          ctx.fillText(label, px + 7 * dpr, py + 12 * dpr);
        }
      });

      // Live badges
      var badge = SG.dom.get('globalRiskBadge');
      if (badge) badge.className = 'risk-badge risk-badge--' + (anyHighRisk ? 'danger' : 'safe');
      SG.dom.setText('globalRiskText', 'Near-Miss Risk: ' + (anyHighRisk ? 'HIGH' : 'LOW'));

      if (state.evacuationMode) {
        SG.dom.setText('musterCounterText', Math.min(134 + Math.floor(state.musteredExtra || 0), 142) + ' / 142');
      }
    }
  };
})();
