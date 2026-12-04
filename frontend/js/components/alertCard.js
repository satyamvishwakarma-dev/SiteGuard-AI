(function () {
  window.SG = window.SG || {};
  SG.components = SG.components || {};

  SG.components.AlertCard = {
    render: function (alert) {
      var esc = SG.util.escapeHtml;
      var tone = alert.severity === 'danger' ? 'danger' : 'warning';
      var statusMark = tone === 'danger' ? '🛑' : '⚠️';
      var fallbackRule = SG.data.rules[alert.type] || {
        id: 'Site Safety Rule', text: 'Rule reference pending.', action: 'Supervisor review required.'
      };
      var ruleId = alert.legalClause || fallbackRule.id;
      var ruleText = alert.legalExplanation || fallbackRule.text;
      var ack = alert.acknowledged;

      return '<article class="alert-card alert-card--' + tone + (ack ? ' is-ack' : '') + '" data-alert-id="' + esc(alert.id) + '">' +
        '<div class="alert-top">' +
          '<span class="pill pill--' + tone + '"><span aria-hidden="true">' + statusMark + '</span> ' + esc(alert.badge || alert.type) + '</span>' +
          '<span class="mono">' + esc(alert.time) + '</span>' +
        '</div>' +
        '<h3><span class="alert-id">Alert #' + esc(alert.id) + ':</span> ' + esc(alert.title) + '</h3>' +
        '<p>' + esc(alert.detail) + '</p>' +
        '<details class="alert-rule"><summary>Why this rule? (' + esc(ruleId) + ')</summary>' +
          '<p><b>' + esc(ruleId) + '</b> — ' + esc(ruleText) + '</p>' +
        '</details>' +
        '<div class="alert-actions">' +
          '<button class="btn btn-ghost btn-sm" data-action="voice-alert" data-alert-id="' + esc(alert.id) + '" type="button">' +
            '<span aria-hidden="true">🔊</span><span class="voice-label">Listen to alert</span>' +
          '</button>' +
          '<button class="btn btn-ghost btn-sm' + (ack ? ' is-active' : '') + '" data-action="ack-alert" data-alert-id="' + esc(alert.id) + '" type="button">' +
            (ack ? '✓ Checked' : '✓ Mark checked') +
          '</button>' +
        '</div>' +
      '</article>';
    }
  };
})();
