(function () {
  window.SG = window.SG || {};
  SG.components = SG.components || {};

  SG.components.AlertCard = {
    render: function (alert) {
      var esc = SG.util.escapeHtml;
      var tone = alert.severity === 'danger' ? 'danger' : 'warning';
      var rule = SG.data.rules[alert.type] || {
        id: 'Site Safety Rule', text: 'Rule reference pending.', action: 'Supervisor review required.'
      };
      var ack = alert.acknowledged;

      return '<article class="alert-card alert-card--' + tone + (ack ? ' is-ack' : '') + '" data-alert-id="' + esc(alert.id) + '">' +
        '<div class="alert-top">' +
          '<span class="pill pill--' + tone + '">' + esc(alert.badge || alert.type) + '</span>' +
          '<span class="mono">' + esc(alert.time) + '</span>' +
        '</div>' +
        '<h3><span class="alert-id">Alert #' + esc(alert.id) + ':</span> ' + esc(alert.title) + '</h3>' +
        '<p>' + esc(alert.detail) + '</p>' +
        '<details class="alert-rule"><summary>Why this rule?</summary>' +
          '<p><b>' + esc(rule.id) + '</b> — ' + esc(rule.text) + '</p>' +
        '</details>' +
        '<div class="alert-actions">' +
          '<button class="btn btn-ghost btn-sm" data-action="voice-alert" data-alert-id="' + esc(alert.id) + '" type="button">' +
            '<span class="voice-label">Broadcast voice alert</span>' +
          '</button>' +
          '<button class="btn btn-ghost btn-sm' + (ack ? ' is-active' : '') + '" data-action="ack-alert" data-alert-id="' + esc(alert.id) + '" type="button">' +
            (ack ? 'Acknowledged' : 'Acknowledge') +
          '</button>' +
        '</div>' +
      '</article>';
    }
  };
})();
