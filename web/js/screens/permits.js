(function () {
  window.SG = window.SG || {};
  SG.screens = SG.screens || {};

  SG.screens.permits = function (state) {
    SG.dom.setHTML('permitsListContainer', state.permits.map(SG.components.PermitCard.render).join(''));
    SG.dom.setText('permitsBadgeCount', String(state.permits.length));

    var typeSelect = SG.dom.get('ptwTypeInput');
    var zoneSelect = SG.dom.get('ptwZoneInput');
    if (typeSelect && !typeSelect.options.length) {
      SG.data.permitTypes.forEach(function (type) {
        typeSelect.add(new Option(type, type));
      });
    }
    if (zoneSelect && !zoneSelect.options.length) {
      SG.data.permitZones.forEach(function (zone) {
        zoneSelect.add(new Option(zone, zone));
      });
    }

    var briefing = SG.dom.get('tbtContentBox');
    if (briefing && !briefing.innerHTML) {
      briefing.innerHTML = SG.api.getBriefing(state.tbtIndex);
    }
  };
})();
