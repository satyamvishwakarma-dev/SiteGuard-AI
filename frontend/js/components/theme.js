(function () {
  window.SG = window.SG || {};
  SG.components = SG.components || {};

  SG.components.Theme = {
    init: function () {
      this.apply(this.current(), false);
      this.syncIcon();
    },

    current: function () {
      return document.documentElement.classList.contains('light') ? 'light' : 'dark';
    },

    apply: function (theme, notify) {
      document.documentElement.classList.toggle('dark', theme === 'dark');
      document.documentElement.classList.toggle('light', theme === 'light');
      this.syncIcon();
      if (notify !== false) {
        SG.components.Toast.show(
          theme === 'light' ? 'Light mode enabled' : 'Dark mode enabled',
          'Theme preference saved on this device.',
          'info'
        );
      }
    },

    syncIcon: function () {
      var button = SG.dom.get('themeToggle');
      if (button) button.setAttribute('aria-label', 'Switch to ' + (this.current() === 'dark' ? 'light' : 'dark') + ' mode');
    },

    toggle: function () {
      var next = this.current() === 'dark' ? 'light' : 'dark';
      this.apply(next, true);
      localStorage.setItem('siteguard-theme', next);
    }
  };
})();
