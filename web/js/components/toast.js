(function () {
  window.SG = window.SG || {};
  SG.components = SG.components || {};

  SG.components.Toast = {
    show: function (title, message, tone) {
      var container = SG.dom.get('toastContainer');
      if (!container) return;
      var kind = tone || 'info';
      var toast = document.createElement('div');
      toast.className = 'toast toast--' + kind;
      toast.innerHTML = '<strong>' + SG.util.escapeHtml(title) + '</strong>' +
        (message ? '<span>' + SG.util.escapeHtml(message) + '</span>' : '');
      container.appendChild(toast);

      setTimeout(function () {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(6px)';
        setTimeout(function () { toast.remove(); }, 250);
      }, 3200);
    }
  };
})();
