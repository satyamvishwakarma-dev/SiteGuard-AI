(function () {
  window.SG = window.SG || {};
  SG.components = SG.components || {};

  SG.components.PermitCard = {
    render: function (permit) {
      var esc = SG.util.escapeHtml;
      var hold = permit.status !== 'ACTIVE';
      return '<article class="permit-card permit-card--' + esc(permit.tone) + '">' +
        '<div>' +
          '<div style="display:flex;align-items:center;gap:9px;flex-wrap:wrap">' +
            '<span class="permit-id">' + esc(permit.id) + '</span>' +
            '<h3>' + esc(permit.title) + '</h3>' +
          '</div>' +
          '<p>' + esc(permit.detail) + '</p>' +
        '</div>' +
        '<span class="pill pill--' + (hold ? 'warning' : 'safe') + '">' + esc(permit.status) + '</span>' +
      '</article>';
    }
  };
})();
