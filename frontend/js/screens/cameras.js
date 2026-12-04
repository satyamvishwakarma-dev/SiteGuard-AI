(function () {
  window.SG = window.SG || {};
  SG.screens = SG.screens || {};

  SG.screens.cameras = function (state) {
    SG.dom.setHTML('cameraGrid', state.cameras.map(function (camera, index) {
      return SG.components.CameraCard.render(camera, index, 'camera');
    }).join(''));
    SG.dom.setText('cctvStatusLabel', state.cctvEnabled ? ('Active • ' + state.cameras.length + ' Cameras Streaming') : 'Paused • Streams Standby');
    SG.dom.setText('nightStatusLabel', state.nightMode ? 'Green Night-Vision Active' : 'Standard RGB Daylight');
  };
})();
