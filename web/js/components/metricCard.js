(function () {
  window.SG = window.SG || {};
  SG.components = SG.components || {};

  SG.components.MetricCard = {
    render: function (metric) {
      var esc = SG.util.escapeHtml;
      var color = SG.dom.toneColor(metric.tone);
      return '<article class="metric-card">' +
        '<div class="metric-top"><span>' + esc(metric.label) + '</span><span style="color:' + color + '">' + esc(metric.value) + '</span></div>' +
        '<div class="meter"><i style="width:' + metric.width + '%;background:' + color + '"></i></div>' +
        '<p>' + esc(metric.note) + '</p>' +
      '</article>';
    }
  };
})();
