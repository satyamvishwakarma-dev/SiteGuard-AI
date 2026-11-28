(function () {
  window.SG = window.SG || {};
  SG.screens = SG.screens || {};

  SG.screens.overview = function (state) {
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
