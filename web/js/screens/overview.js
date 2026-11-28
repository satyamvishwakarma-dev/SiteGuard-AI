(function () {
  window.SG = window.SG || {};
  SG.screens = SG.screens || {};

  SG.screens.overview = function (state) {
    var top = state.alerts.find(function (alert) {
      return alert.severity === 'danger' && !alert.acknowledged;
    }) || state.alerts[0];

    if (top) {
      SG.dom.setText('priorityAlertTitle', 'Active Priority Alert: ' + top.title + ' (Alert #' + top.id + ')');
      SG.dom.setText('priorityAlertDetail', (SG.data.rules[top.type] || {}).id + ' • Inspect live cameras or statutory rules.');
    }

    var score = (state.team && state.team.score) || 94;
    SG.dom.setText('teamScoreValue', score + '%');
    SG.dom.setText('teamScoreInline', score + '%');
  };
})();
