(function () {
  window.SG = window.SG || {};
  SG.components = SG.components || {};

  SG.components.Theme = {
    init: function () {
      this.syncIcon();
    },

    current: function () {
      return document.documentElement.dataset.theme || 'dark';
    },

    syncIcon: function () {
      var button = SG.dom.get('themeToggle');
      if (button) button.setAttribute('aria-label', 'Switch to ' + (this.current() === 'dark' ? 'light' : 'dark') + ' mode');
    },

    toggle: function () {
      var next = this.current() === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      localStorage.setItem('siteguard-theme', next);
      this.syncIcon();
      SG.components.Toast.show(next === 'light' ? 'Light mode enabled' : 'Dark mode enabled', 'Theme preference saved on this device.', 'info');
    }
  };
})();
