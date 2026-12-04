(function () {
  window.SG = window.SG || {};
  SG.components = SG.components || {};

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

  function drawBox(ctx, x, y, w, h, color, label, dpr) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2 * dpr;
    ctx.strokeRect(x, y, w, h);
    ctx.font = 'bold ' + (9 * dpr) + 'px "JetBrains Mono", monospace';
    var tagW = ctx.measureText(label).width + 10 * dpr;
    var tagH = 15 * dpr;
    var tagY = Math.max(y - tagH, 4 * dpr);
    ctx.fillStyle = color;
    ctx.fillRect(x, tagY, tagW, tagH);
    ctx.fillStyle = '#090d16';
    ctx.fillText(label, x + 5 * dpr, tagY + 11 * dpr);
  }

  function drawWorker(ctx, cx, cy, scale, dpr, fallen) {
    ctx.save();
    ctx.translate(cx, cy);
    if (fallen) ctx.rotate(Math.PI / 2.1);
    ctx.fillStyle = '#3a424d';
    ctx.fillRect(-7 * scale * dpr, 8 * scale * dpr, 5 * scale * dpr, 18 * scale * dpr);
    ctx.fillRect(2 * scale * dpr, 8 * scale * dpr, 5 * scale * dpr, 18 * scale * dpr);
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(-9 * scale * dpr, -10 * scale * dpr, 18 * scale * dpr, 19 * scale * dpr);
    ctx.fillStyle = '#d5d9de';
    ctx.beginPath(); ctx.arc(0, -16 * scale * dpr, 5.5 * scale * dpr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8e8e6';
    ctx.beginPath(); ctx.arc(0, -18 * scale * dpr, 6.2 * scale * dpr, Math.PI, 0); ctx.fill();
    ctx.restore();
  }

  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function drawFeed(canvas, index, state, time) {
    var dims = resize(canvas);
    if (!dims) return;
    var ctx = canvas.getContext('2d');
    var w = dims.w, h = dims.h, dpr = dims.dpr;
    var t = reduced ? 0 : (time || 0);

    if (!state.cctvEnabled) {
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold ' + (12 * dpr) + 'px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CCTV FEED PAUSED', w / 2, h / 2);
      ctx.textAlign = 'left';
      return;
    }

    if (index === 0) {
      ctx.fillStyle = '#0e1218'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#161d27'; ctx.fillRect(0, h * 0.65, w, h * 0.35);
      var shift = Math.sin(t * 0.0008) * 14 * dpr;
      var x1 = w * 0.38 + shift, y1 = h * 0.62;
      var x2 = w * 0.64 - shift * 0.7, y2 = h * 0.64;
      drawWorker(ctx, x1, y1, 1.15, dpr, false);
      drawWorker(ctx, x2, y2, 1.05, dpr, false);
      drawBox(ctx, x1 - 16 * dpr, y1 - 30 * dpr, 32 * dpr, 16 * dpr, '#6fbf94', 'HELMET OK', dpr);
      drawBox(ctx, x1 - 16 * dpr, y1 - 12 * dpr, 32 * dpr, 28 * dpr, '#6fbf94', 'VEST OK', dpr);
      drawBox(ctx, x2 - 16 * dpr, y2 - 28 * dpr, 32 * dpr, 56 * dpr, '#6fbf94', 'PPE VERIFIED', dpr);
    } else if (index === 1) {
      ctx.fillStyle = '#0d1117'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#2a313b'; ctx.lineWidth = 2 * dpr;
      for (var sx = w * 0.2; sx <= w * 0.8; sx += w * 0.15) {
        ctx.beginPath(); ctx.moveTo(sx, h * 0.18); ctx.lineTo(sx, h * 0.92); ctx.stroke();
      }
      ctx.fillStyle = '#3a424d'; ctx.fillRect(w * 0.22, h * 0.46, w * 0.56, 6 * dpr);
      var wx = w * 0.48 + Math.sin(t * 0.001) * 10 * dpr, wy = h * 0.35;
      drawWorker(ctx, wx, wy, 1, dpr, false);
      drawBox(ctx, wx - 24 * dpr, wy - 28 * dpr, 48 * dpr, 58 * dpr, '#d6a45a', 'HEIGHT 15.2m • NO HARNESS', dpr);
    } else if (index === 2) {
      ctx.fillStyle = '#120f13'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1c1a24'; ctx.fillRect(0, h * 0.58, w, h * 0.42);
      var fx = w * 0.48, fy = h * 0.68;
      drawWorker(ctx, fx, fy, 1.15, dpr, true);
      drawBox(ctx, fx - 36 * dpr, fy - 18 * dpr, 72 * dpr, 34 * dpr, '#c05252', 'MAN-DOWN: Sector 3', dpr);
    } else {
      ctx.fillStyle = '#0d1219'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#161d27'; ctx.fillRect(0, h * 0.62, w, h * 0.38);
      ctx.strokeStyle = '#4b545f'; ctx.lineWidth = 3 * dpr;
      ctx.beginPath(); ctx.moveTo(w * 0.15, h * 0.62); ctx.lineTo(w * 0.55, h * 0.24); ctx.lineTo(w * 0.85, h * 0.24); ctx.stroke();
      drawBox(ctx, w * 0.44, h * 0.5, w * 0.38, h * 0.3, '#d6a45a', 'AREA C TRENCH GUARD', dpr);
    }
  }

  SG.components.CameraFeeds = {
    draw: function (state, time) {
      (state.cameras || []).forEach(function (camera, index) {
        var canvases = document.querySelectorAll('canvas[data-camera-feed-index="' + index + '"]');
        Array.prototype.forEach.call(canvases, function (canvas) {
          if (canvas.isConnected) drawFeed(canvas, index, state, time);
        });
      });
    }
  };
})();
