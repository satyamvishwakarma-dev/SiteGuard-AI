(function () {
  window.SG = window.SG || {};
  SG.screens = SG.screens || {};

  SG.screens.analytics = function (state) {
    SG.dom.setHTML('metricsGrid', SG.data.metrics.map(SG.components.MetricCard.render).join(''));

    SG.dom.setHTML('trendBars', SG.data.trend.map(function (item) {
      var height = Math.round((item.value / 12) * 110);
      var cls = item.value >= 10 ? ' bar-col--warning' : item.day === 'Today' ? ' bar-col--safe' : '';
      return '<div class="bar-col' + cls + '">' +
        '<span class="bar-value">' + item.value + '</span>' +
        '<div class="bar" style="height:' + height + 'px"></div>' +
        '<span class="bar-day">' + SG.util.escapeHtml(item.day) + '</span>' +
      '</div>';
    }).join(''));

    SG.dom.setHTML('hotspotList', SG.data.hotspots.map(function (item) {
      var color = SG.dom.toneColor(item.tone);
      return '<div class="hotspot-row">' +
        '<div class="hotspot-top"><span>' + SG.util.escapeHtml(item.label) + '</span><span>' + item.width + '%</span></div>' +
        '<div class="hotspot-bar"><i style="width:' + item.width + '%;background:' + color + '"></i></div>' +
      '</div>';
    }).join(''));

    SG.dom.setHTML('logsTableBody', state.logs.map(SG.components.LogRow.render).join(''));
  };
})();
