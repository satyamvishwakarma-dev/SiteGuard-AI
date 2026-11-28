(function () {
  window.SG = window.SG || {};
  SG.dom = SG.dom || {};

  SG.dom.get = function (id) { return document.getElementById(id); };

  SG.dom.setHTML = function (id, html) {
    var node = SG.dom.get(id);
    if (node) node.innerHTML = html;
  };

  SG.dom.setText = function (id, text) {
    var node = SG.dom.get(id);
    if (node) node.textContent = text;
  };

  SG.dom.toggle = function (node, className, force) {
    if (!node) return;
    if (force) node.classList.add(className);
    else node.classList.remove(className);
  };

  SG.dom.toneColor = function (tone) {
    var styles = getComputedStyle(document.documentElement);
    var map = {
      primary: styles.getPropertyValue('--primary').trim(),
      safe: styles.getPropertyValue('--safe').trim(),
      warning: styles.getPropertyValue('--warning').trim(),
      danger: styles.getPropertyValue('--danger').trim(),
      teal: styles.getPropertyValue('--teal').trim(),
      slate: '#64748b'
    };
    return map[tone] || map.primary;
  };
})();
