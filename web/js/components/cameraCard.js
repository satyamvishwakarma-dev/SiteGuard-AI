(function () {
  window.SG = window.SG || {};
  SG.components = SG.components || {};

  SG.components.CameraCard = {
    render: function (camera) {
      var esc = SG.util.escapeHtml;
      var status = camera.status;
      var footerAction = '';

      if (status === 'danger') {
        footerAction = '<button data-action="dispatch-emergency" type="button">Dispatch Emergency Team</button>';
      } else if (status === 'warning') {
        footerAction = '<button data-action="view-rules" type="button">View Rule #42 →</button>';
      } else {
        footerAction = '<span class="mono">' + esc(camera.fps) + '</span>';
      }

      return '<article class="card camera-card camera-card--' + esc(status) + '">' +
        '<div class="camera-media">' +
          '<canvas id="' + esc(camera.canvas) + '" aria-label="' + esc(camera.name) + '"></canvas>' +
          '<div class="nv-overlay is-hidden" aria-hidden="true"></div>' +
          '<span class="camera-tag camera-tag--left"><i></i>' + esc(camera.name) + '</span>' +
          '<span class="camera-tag camera-tag--right camera-tag--' + esc(camera.badgeTone) + '">' + esc(camera.badge) + '</span>' +
        '</div>' +
        '<div class="camera-footer">' +
          '<span>' + esc(camera.footer) + '</span>' +
          footerAction +
        '</div>' +
      '</article>';
    }
  };
})();
