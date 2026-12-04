(function () {
  window.SG = window.SG || {};
  SG.components = SG.components || {};

  SG.components.CameraCard = {
    render: function (camera, index, scope) {
      var esc = SG.util.escapeHtml;
      var status = camera.status || 'safe';
      var tone = camera.badgeTone || status;
      var statusMark = tone === 'danger' ? '🛑' : (tone === 'warning' ? '⚠️' : '✅');
      var feedIndex = Number.isFinite(Number(index)) ? Number(index) : 0;
      var canvasId = (camera.canvas || ('camera-feed-' + feedIndex)) + (scope ? '-' + scope : '');
      var footerAction = '';

      if (status === 'danger') {
        footerAction = '<button data-action="dispatch-emergency" type="button">Dispatch Emergency Team</button>';
      } else if (status === 'warning') {
        footerAction = '<button data-action="view-rules" type="button">View Rule #42 →</button>';
      } else {
        footerAction = '<span class="mono">' + esc(camera.fps) + '</span>';
      }

      var snapshotUrl = camera.streamUrl || camera.snapshotUrl;
      var mjpegHtml = (SG.api && SG.api.online && snapshotUrl && camera.is_active !== false)
        ? '<img class="mjpeg-feed" data-live-snapshot="true" data-snapshot-url="' + esc(snapshotUrl) + '" data-snapshot-loading="false" data-feed-state="loading" alt="' + esc(camera.name) + ' processed live feed" onload="this.dataset.feedState=\'loaded\';this.dataset.snapshotLoading=\'false\'" onerror="this.dataset.feedState=\'error\';this.dataset.snapshotLoading=\'false\'" />' +
          '<div class="feed-placeholder" role="status">Connecting to processed feed…</div>'
        : '';
      var alertButton = status === 'danger'
        ? '<button class="camera-alert-center" data-action="open-camera" data-camera-index="' + feedIndex + '" type="button" aria-label="Urgent safety alert on ' + esc(camera.name) + '. Open camera"><span aria-hidden="true">🛑</span><strong>ALERT</strong></button>'
        : '';

      return '<article class="card camera-card camera-card--' + esc(status) + '">' +
        '<div class="camera-media">' +
          '<canvas id="' + esc(canvasId) + '" data-camera-feed-index="' + feedIndex + '" aria-label="' + esc(camera.name) + '"></canvas>' +
          mjpegHtml +
          '<div class="nv-overlay is-hidden" aria-hidden="true"></div>' +
          '<button class="camera-open-hitarea" data-action="open-camera" data-camera-index="' + feedIndex + '" type="button" aria-label="Open enlarged feed: ' + esc(camera.name) + '"><span class="camera-open-hint" aria-hidden="true">↗ Open feed</span></button>' +
          alertButton +
          '<span class="camera-tag camera-tag--left"><i></i>' + esc(camera.name) + '</span>' +
          '<span class="camera-tag camera-tag--right camera-tag--' + esc(tone) + '" title="' + esc(camera.badge) + '"><span aria-hidden="true">' + statusMark + '</span><span>' + esc(camera.badge) + '</span></span>' +
        '</div>' +
        '<div class="camera-footer">' +
          '<span>' + esc(camera.footer) + '</span>' +
          footerAction +
        '</div>' +
      '</article>';
    }
  };
})();
