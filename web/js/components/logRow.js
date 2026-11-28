(function () {
  window.SG = window.SG || {};
  SG.components = SG.components || {};

  SG.components.LogRow = {
    render: function (log) {
      var esc = SG.util.escapeHtml;
      return '<tr>' +
        '<td class="mono">' + esc(log.time) + '</td>' +
        '<td><span class="status-tag">' + esc(log.lane) + '</span></td>' +
        '<td><strong>' + esc(log.zone) + '</strong></td>' +
        '<td>' + esc(log.event) + '</td>' +
        '<td><span class="pill pill--' + esc(log.tone) + '">' + esc(log.status) + '</span></td>' +
      '</tr>';
    }
  };
})();
