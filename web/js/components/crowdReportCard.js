(function () {
  window.SG = window.SG || {};
  SG.components = SG.components || {};

  SG.components.CrowdReportCard = {
    render: function (report) {
      var esc = SG.util.escapeHtml;
      var tone = report.tone || 'primary';
      var accent = tone === 'warning' ? 'var(--warning)' : tone === 'danger' ? 'var(--danger)' : 'var(--primary)';

      var photo = '<svg viewBox="0 0 80 80" aria-hidden="true">' +
        '<rect width="80" height="80" fill="var(--surface-3)" />' +
        '<polygon points="8,48 72,40 76,76 4,76" fill="var(--surface-2)" stroke="var(--border-strong)" stroke-width="1.5" />' +
        '<line x1="24" y1="56" x2="29" y2="24" stroke="var(--danger)" stroke-width="2" />' +
        '<line x1="40" y1="58" x2="43" y2="20" stroke="var(--danger)" stroke-width="2" />' +
        '<line x1="55" y1="54" x2="59" y2="26" stroke="var(--danger)" stroke-width="2" />' +
        '<rect x="6" y="6" width="40" height="13" rx="3" fill="' + accent + '" />' +
        '<text x="26" y="15" font-size="8" font-family="monospace" font-weight="bold" fill="var(--surface)" text-anchor="middle">' + esc(report.zone) + '</text>' +
      '</svg>';

      var status = report.status
        ? '<span class="status-done">● ' + esc(report.status) + '</span>'
        : '<button class="btn btn-sm" data-action="verify-report" data-id="' + esc(report.id) + '" type="button">Verify</button>';

      return '<article class="crowd-card crowd-card--' + tone + '" data-report-id="' + esc(report.id) + '">' +
        '<div class="crowd-photo">' + photo + '</div>' +
        '<div class="crowd-body">' +
          '<div class="crowd-top">' +
            '<span class="pill pill--' + tone + '">' + esc(report.source) + '</span>' +
            '<span class="mono">' + esc(report.time) + '</span>' +
          '</div>' +
          '<h3>' + esc(report.title) + '</h3>' +
          '<p>' + esc(report.note) + '</p>' +
          '<div class="crowd-actions">' +
            '<small>Reporter: ' + esc(report.reporter) + '</small>' +
            '<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">' +
              status +
              '<button data-action="map-zone" data-zone="' + esc(report.zone) + '" type="button">Map →</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>';
    }
  };
})();
