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

    print: async function (siteName) {
      if (SG.api && SG.api.online) {
        SG.components.Toast.show('Generating Audit PDF', 'Building ReportLab statutory report...', 'info');
        var res = await SG.api.generatePdfReport(siteName);
        if (res && res.full_download_url) {
          window.open(res.full_download_url, '_blank');
          SG.components.Toast.show('PDF Ready', 'Downloaded SiteGuard Daily Safety Audit PDF.', 'success');
          return;
        }
      }
      window.print();
    },

    populate: function (state) {
      if (state && state.site) {
        SG.dom.setText('pdfSiteSubtitle', state.site + ' • ' + new Date().toLocaleDateString('en-IN', {
          day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata'
        }));
      }
      var alerts = (state && state.alerts) || [];
      var rows = alerts.slice(0, 8).map(function (alert) {
        var rule = alert.legalClause || ((SG.data.rules[alert.type] || {}).id) || 'BOCW Act 1996';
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
