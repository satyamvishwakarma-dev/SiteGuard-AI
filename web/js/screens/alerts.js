(function () {
  window.SG = window.SG || {};
  SG.screens = SG.screens || {};

  SG.screens.alerts = function (state) {
    SG.dom.setHTML('ragAlertsList', state.alerts.map(SG.components.AlertCard.render).join(''));
    SG.dom.setHTML('crowdAlertsList', state.crowdReports.map(SG.components.CrowdReportCard.render).join(''));

    var open = state.alerts.filter(function (alert) { return !alert.acknowledged; }).length;
    SG.dom.setText('alertsBadgeCount', String(open));
  };
})();
