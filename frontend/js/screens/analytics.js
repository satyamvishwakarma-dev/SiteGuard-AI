(function () {
  window.SG = window.SG || {};
  SG.screens = SG.screens || {};

  SG.screens.analytics = function (state) {
    var metrics = SG.data.metrics;
    var trend = (state.analytics && state.analytics.trend) || SG.data.trend;
    var hotspots = (state.analytics && state.analytics.hotspots && state.analytics.hotspots.length)
      ? state.analytics.hotspots : SG.data.hotspots;

    if (state.analytics) {
      var scoreEl = document.querySelector('#panel-analytics .card-head h2 span');
      if (scoreEl) scoreEl.textContent = state.analytics.team_safety_score + '%';
    }

    SG.dom.setHTML('metricsGrid', metrics.map(SG.components.MetricCard.render).join(''));

    var maxVal = Math.max.apply(null, trend.map(function (t) { return t.value || 1; }).concat([12]));
    SG.dom.setHTML('trendBars', trend.map(function (item) {
      var height = Math.round((item.value / maxVal) * 110);
      var cls = item.day === 'Today' ? ' bar-col--today' : '';
      return '<div class="bar-col' + cls + '">' +
        '<span class="bar-value">' + item.value + '</span>' +
        '<div class="bar" style="height:' + height + 'px"></div>' +
        '<span class="bar-day">' + SG.util.escapeHtml(item.day) + '</span>' +
      '</div>';
    }).join(''));

    SG.dom.setHTML('hotspotList', hotspots.map(function (item) {
      var color = SG.dom.toneColor(item.tone);
      return '<div class="hotspot-row">' +
        '<div class="hotspot-top"><span>' + SG.util.escapeHtml(item.label) + '</span><span>' + item.width + '%</span></div>' +
        '<div class="hotspot-bar"><i style="width:' + item.width + '%;background:' + color + '"></i></div>' +
      '</div>';
    }).join(''));

    var lbBody = SG.dom.get('leaderboardBody');
    if (lbBody && state.leaderboard && state.leaderboard.length) {
      lbBody.innerHTML = state.leaderboard.map(function (t, i) {
        return '<tr>' +
          '<td><b>#' + (i + 1) + '</b></td>' +
          '<td>' + SG.util.escapeHtml(t.name) + '</td>' +
          '<td>' + SG.util.escapeHtml(t.zone) + '</td>' +
          '<td><strong class="text-safe">' + Number(t.safety_score).toFixed(1) + '%</strong></td>' +
          '<td>' + t.streak_days + ' days</td>' +
        '</tr>';
      }).join('');
    }

    SG.dom.setHTML('logsTableBody', state.logs.map(SG.components.LogRow.render).join(''));
  };
})();
