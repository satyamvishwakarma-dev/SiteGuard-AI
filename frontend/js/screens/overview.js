(function () {
  window.SG = window.SG || {};
  SG.screens = SG.screens || {};

  function renderCameraActivity(state) {
    var cameras = state.cameras || [];
    var urgent = cameras.filter(function (camera) { return camera.status === 'danger'; }).length;
    var grid = SG.dom.get('overviewCameraGrid');
    if (grid) {
      SG.dom.setHTML('overviewCameraGrid', cameras.length
        ? cameras.map(function (camera, index) { return SG.components.CameraCard.render(camera, index, 'overview'); }).join('')
        : '<p class="camera-grid-empty">No camera feeds are available.</p>');
    }
    SG.dom.setText('overviewCameraSummary', cameras.length + (cameras.length === 1 ? ' camera' : ' cameras') + (urgent ? ' • ' + urgent + ' urgent' : ''));
  }

  SG.screens.overview = function (state) {
    renderCameraActivity(state);
    var top = state.alerts.find(function (alert) {
      return alert.severity === 'danger' && !alert.acknowledged;
    }) || state.alerts.find(function (alert) {
      return !alert.acknowledged;
    }) || state.alerts[0];

    var banner = SG.dom.get('standardAlertBanner');
    if (banner) {
      var show = !!top && !top.acknowledged && !state.evacuationMode;
      SG.dom.toggle(banner, 'is-hidden', !show);
    }

    if (top) {
      SG.dom.setText('priorityAlertTitle', 'Priority alert: ' + top.title + ' (#' + top.id + ')');
      SG.dom.setText('priorityAlertDetail', ((SG.data.rules[top.type] || {}).id || 'Site safety rule') + ' • Inspect the camera or review the rule.');
    }

    var score = (state.team && state.team.score) || 94;
    SG.dom.setText('teamScoreValue', score + '%');
    SG.dom.setText('teamScoreInline', score + '%');
  };
})();
