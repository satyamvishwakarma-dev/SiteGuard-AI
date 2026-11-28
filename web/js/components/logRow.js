(function () {
  window.SG = window.SG || {};
  SG.components = SG.components || {};

  SG.components.LogRow = {
    render: function (log) {
      var esc = SG.util.escapeHtml;
      var laneTone = log.lane === 'Fast Lane' ? 'safe' : log.lane === 'Smart Lane' ? 'primary' : 'teal';
      return '<tr>' +
        '<td class="mono">' + esc(log.time) + '</td>' +
        '<td><span class="status-tag" style="color:var(--' + laneTone + ');background:var(--' + laneTone + '-soft)">' + esc(log.lane) + '</span></td>' +
        '<td><strong>' + esc(log.zone) + '</strong></td>' +
        '<td>' + esc(log.event) + '</td>' +
        '<td><span class="pill pill--' + esc(log.tone) + '">' + esc(log.status) + '</span></td>' +
      '</tr>';
    }
  };
})();
