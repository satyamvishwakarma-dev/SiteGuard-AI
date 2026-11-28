(function () {
  window.SG = window.SG || {};

  SG.util = SG.util || {};
  SG.util.clone = function (value) { return JSON.parse(JSON.stringify(value)); };

  SG.util.escapeHtml = function (value) {
    return String(value == null ? '' : value).replace(/[&<>'"]/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char];
    });
  };

  SG.util.clockIST = function (date) {
    var d = date || new Date();
    var time = d.toLocaleTimeString('en-IN', {
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'Asia/Kolkata'
    });
    return time + ' IST';
  };

  SG.util.shortTime = function (date) {
    return (date || new Date()).toLocaleTimeString('en-IN', {
      hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata'
    });
  };

  SG.api = {};

  function respond(value) {
    return new Promise(function (resolve) { setTimeout(function () { resolve(SG.util.clone(value)); }, 60); });
  }

  // Swap any of these with fetch() calls when the backend is ready.
  SG.api.getCameras = function () { return respond(SG.data.cameras); };
  SG.api.getAlerts = function () { return respond(SG.data.alerts); };
  SG.api.getPermits = function () { return respond(SG.data.permits); };
  SG.api.getLogs = function () { return respond(SG.data.logs); };
  SG.api.getCrowdReports = function () { return respond(SG.data.crowdReports); };
  SG.api.getTeam = function () { return respond(SG.data.teamScore); };
  SG.api.getMapWorkers = function () { return respond(SG.data.mapWorkers); };
  SG.api.getBriefing = function (index) { return SG.data.briefings[index % SG.data.briefings.length]; };

  SG.api.getDailyReport = function (alerts) {
    return respond({
      site: 'Site Alpha-04 • Greater Noida',
      alerts: alerts,
      totals: {
        workforce: 142,
        ppe: '98.2%',
        response: '<1.4s',
        nearMiss: 3
      }
    });
  };

  SG.api.createAlert = function (template, id) {
    var alert = SG.util.clone(template);
    alert.id = String(id);
    alert.time = SG.util.clockIST();
    alert.acknowledged = false;
    alert.badge = alert.severity === 'danger' ? 'NEW CRITICAL' : 'NEW WARNING';
    alert.detail = (SG.data.rules[alert.type] || {}).text || 'Rule check triggered.';
    alert.actionTaken = 'Supervisor notified';
    return alert;
  };

  SG.api.startAlertStream = function (onAlert, intervalMs) {
    var interval = intervalMs || 5000;
    var nextId = 100;
    return setInterval(function () {
      var template = SG.data.alertPool[nextId % SG.data.alertPool.length];
      onAlert(SG.api.createAlert(template, nextId++));
    }, interval);
  };
})();
