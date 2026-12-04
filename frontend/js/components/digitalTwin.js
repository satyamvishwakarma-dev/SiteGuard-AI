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
      var step = 48 * dpr;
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
        ctx.font = '600 ' + (10 * dpr) + 'px "JetBrains Mono", monospace';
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
          ctx.fillStyle = cssVar('--primary');
          ctx.font = '500 ' + (8 * dpr) + 'px "JetBrains Mono", monospace';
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

      // Zone 04 Crane 3 — 15m Danger & 30m Caution Radar Rings
      var craneCfg = (state.twin && state.twin.crane) || { x: 0.52, y: 0.27, inner_ring_m: 15, outer_ring_m: 30, zone: 'Zone 04 Crane 3' };
      var cx = craneCfg.x * w, cy = craneCfg.y * h;
      var minDim = Math.min(w, h);
      var r15 = 0.085 * minDim;
      var r30 = 0.165 * minDim;
      if (state.showCraneRadius) {
        ctx.save();
        // 30m outer caution ring
        ctx.beginPath();
        ctx.arc(cx, cy, r30, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(245, 158, 11, 0.08)';
        ctx.fill();
        ctx.setLineDash([5 * dpr, 4 * dpr]);
        ctx.strokeStyle = cssVar('--warning');
        ctx.lineWidth = 1.5 * dpr;
        ctx.stroke();

        // 15m inner danger ring
        var breachPulse = (state.twin && state.twin.breach_active) ? (Math.sin(t * 0.012) * 3 * dpr) : 0;
        ctx.beginPath();
        ctx.arc(cx, cy, r15 + breachPulse, 0, Math.PI * 2);
        ctx.fillStyle = (state.twin && state.twin.breach_active) ? 'rgba(239, 68, 68, 0.24)' : 'rgba(239, 68, 68, 0.11)';
        ctx.fill();
        ctx.setLineDash([]);
        ctx.strokeStyle = cssVar('--danger');
        ctx.lineWidth = ((state.twin && state.twin.breach_active) ? 2.6 : 1.8) * dpr;
        ctx.stroke();

        ctx.fillStyle = cssVar('--danger');
        ctx.font = '600 ' + (8.5 * dpr) + 'px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('15m DANGER', cx, cy - r15 - 4 * dpr);
        ctx.fillStyle = cssVar('--warning');
        ctx.fillText('30m CAUTION • ' + (craneCfg.zone || 'Zone 04 Crane 3'), cx, cy + r30 + 11 * dpr);
        ctx.textAlign = 'left';
        ctx.restore();
      }

      // Additional Hazard rings
      var anyHighRisk = !!(state.twin && state.twin.breach_active);
      SG.data.hazardZones.forEach(function (hz) {
        if (hz.label === 'CRANE SWING') return; // Handled by 15m/30m Zone 04 Crane 3 radar above
        var hx = hz.x * w, hy = hz.y * h;
        var radius = hz.radius * minDim;
        var color = cssVar('--' + hz.tone);
        ctx.save();
        ctx.beginPath();
        ctx.arc(hx, hy, radius, 0, Math.PI * 2);
        ctx.fillStyle = cssVar('--' + hz.tone + '-soft');
        ctx.fill();
        ctx.setLineDash([5 * dpr, 4 * dpr]);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6 * dpr;
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = color;
        ctx.font = '500 ' + (8.5 * dpr) + 'px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(hz.label, hx, hy + radius + 11 * dpr);
        ctx.textAlign = 'left';
      });

      // Machinery
      SG.data.machinery.forEach(function (machine, index) {
        if (!reduced) {
          if (index === 0) machine.angle += machine.speed;
          else machine.x = machine.baseX + Math.sin(t * 0.001 + machine.phase) * machine.rangeX;
        }
        var mx = (index === 0 ? craneCfg.x : machine.x) * w;
        var my = (index === 0 ? craneCfg.y : machine.y) * h;
        var mw = machine.w * w, mh = machine.h * h;

        if (index === 0 && state.showCraneRadius) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.arc(mx, my, r30, machine.angle - 0.3, machine.angle + 0.3);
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
        ctx.fillStyle = cssVar('--muted');
        ctx.strokeStyle = cssVar('--text-soft');
        ctx.lineWidth = 1 * dpr;
        ctx.fillRect(-mw / 2, -mh / 2, mw, mh);
        ctx.strokeRect(-mw / 2, -mh / 2, mw, mh);
        ctx.restore();

        ctx.fillStyle = cssVar('--text-soft');
        ctx.font = '500 ' + (8.5 * dpr) + 'px "JetBrains Mono", monospace';
        ctx.fillText(index === 0 ? 'CRANE-03' : machine.id, mx - mw / 2, my - mh / 2 - 5 * dpr);
      });

      // Workers (driven by WebSocket twin_update when online, local physics when offline)
      var useBackendPos = !!(SG.api && SG.api.online && state.twin && state.twin.workers && state.twin.workers.length && !state.evacuationMode);
      state.mapWorkers.forEach(function (worker) {
        if (!reduced && !useBackendPos) {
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

        worker.trail = worker.trail || [];
        if (!reduced && state.frameCount % 4 === 0) {
          worker.trail.push({ x: worker.x, y: worker.y });
          if (worker.trail.length > 8) worker.trail.shift();
        }

        for (var i = 1; i < worker.trail.length; i++) {
          var a = worker.trail[i - 1], b = worker.trail[i];
          var alpha = (i / worker.trail.length) * 0.3;
          ctx.strokeStyle = worker.role === 'supervisor'
            ? 'rgba(127,178,209,' + alpha + ')' : 'rgba(111,191,148,' + alpha + ')';
          ctx.lineWidth = 1.5 * dpr;
          ctx.beginPath(); ctx.moveTo(a.x * w, a.y * h); ctx.lineTo(b.x * w, b.y * h); ctx.stroke();
        }

        var distToCrane = Math.hypot(worker.x - craneCfg.x, worker.y - craneCfg.y);
        var nearHazard = worker.status === 'breach' || distToCrane < 0.095 || SG.data.hazardZones.some(function (hz) {
          return hz.label !== 'CRANE SWING' && Math.hypot(worker.x - hz.x, worker.y - hz.y) < hz.radius + 0.03;
        });
        if (nearHazard) anyHighRisk = true;

        var wx = worker.x * w, wy = worker.y * h;
        ctx.beginPath();
        ctx.arc(wx, wy, (worker.status === 'breach' ? 5.2 : 3.8) * dpr, 0, Math.PI * 2);
        ctx.fillStyle = nearHazard
          ? cssVar('--danger')
          : (worker.role === 'supervisor' ? cssVar('--primary') : cssVar('--safe'));
        ctx.fill();
        ctx.strokeStyle = cssVar('--surface');
        ctx.lineWidth = 1 * dpr;
        ctx.stroke();

        if (worker.tag) {
          ctx.fillStyle = nearHazard ? cssVar('--danger') : cssVar('--map-text');
          ctx.font = '600 ' + (7.5 * dpr) + 'px "JetBrains Mono", monospace';
          ctx.fillText(worker.tag, wx + 6 * dpr, wy + 3 * dpr);
        }
      });

      var badge = SG.dom.get('globalRiskBadge');
      if (badge) badge.className = 'risk-badge risk-badge--' + (anyHighRisk ? 'danger' : 'safe');
      SG.dom.setText('globalRiskText', 'Near-miss risk: ' + (anyHighRisk ? 'high' : 'low'));

      if (state.evacuationMode) {
        SG.dom.setText('musterCounterText', Math.min(134 + Math.floor(state.musteredExtra || 0), 142) + ' / 142');
      }
    }
  };
})();
