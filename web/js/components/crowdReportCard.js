(function () {
  window.SG = window.SG || {};
  SG.components = SG.components || {};

  SG.components.CrowdReportCard = {
    render: function (report) {
      var esc = SG.util.escapeHtml;
      var tone = report.tone || 'primary';
      var accent = tone === 'warning' ? '#f59e0b' : tone === 'danger' ? '#ef4444' : '#38bdf8';

      var photo = '<svg viewBox="0 0 80 80" aria-hidden="true">' +
        '<rect width="80" height="80" fill="#1e293b" />' +
        '<polygon points="8,48 72,40 76,76 4,76" fill="#0f172a" stroke="' + accent + '" stroke-width="2" stroke-dasharray="4,2" />' +
        '<line x1="24" y1="56" x2="29" y2="24" stroke="#ef4444" stroke-width="3" />' +
        '<line x1="40" y1="58" x2="43" y2="20" stroke="#ef4444" stroke-width="3" />' +
        '<line x1="55" y1="54" x2="59" y2="26" stroke="#ef4444" stroke-width="3" />' +
        '<rect x="6" y="6" width="40" height="13" rx="3" fill="' + accent + '" />' +
        '<text x="26" y="15" font-size="8" font-family="monospace" font-weight="bold" fill="#090d16" text-anchor="middle">' + esc(report.zone) + '</text>' +
      '</svg>';

      var status = report.status
        ? '<span class="pill pill--safe">' + esc(report.status) + '</span>'
        : '<button class="btn btn-teal btn-sm" data-action="verify-report" data-id="' + esc(report.id) + '" type="button">Verify &amp; Dispatch</button>';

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
            '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">' +
              status +
              '<button data-action="map-zone" data-zone="' + esc(report.zone) + '" type="button">Map →</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>';
    }
  };
})();
