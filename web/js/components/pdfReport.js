(function () {
  window.SG = window.SG || {};
  SG.components = SG.components || {};

  SG.components.PdfReport = {
    open: function (state) {
      this.populate(state);
      var modal = SG.dom.get('pdfReportModal');
      SG.dom.toggle(modal, 'is-hidden', false);
      document.body.classList.add('modal-open');
    },

    close: function () {
      var modal = SG.dom.get('pdfReportModal');
      SG.dom.toggle(modal, 'is-hidden', true);
      document.body.classList.remove('modal-open');
    },

    isOpen: function () {
      var modal = SG.dom.get('pdfReportModal');
      return !!modal && !modal.classList.contains('is-hidden');
    },

    print: function () { window.print(); },

    populate: function (state) {
      if (state && state.site) {
        SG.dom.setText('pdfSiteSubtitle', state.site + ' • ' + new Date().toLocaleDateString('en-IN', {
          day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata'
        }));
      }
      var alerts = (state && state.alerts) || [];
      var rows = alerts.slice(0, 8).map(function (alert) {
        var rule = (SG.data.rules[alert.type] || {}).id || 'Site Safety Rule';
        return '<tr>' +
          '<td>#' + SG.util.escapeHtml(alert.id) + '</td>' +
          '<td>' + SG.util.escapeHtml(alert.title) + ' (' + SG.util.escapeHtml(rule) + ')</td>' +
          '<td>' + SG.util.escapeHtml(alert.actionTaken || 'Supervisor notified') + '</td>' +
        '</tr>';
      }).join('');
      SG.dom.setHTML('pdfAlertsBody', rows || '<tr><td colspan="3">No statutory alerts recorded.</td></tr>');
    }
  };
})();
