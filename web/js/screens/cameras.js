(function () {
  window.SG = window.SG || {};
  SG.screens = SG.screens || {};

  SG.screens.cameras = function (state) {
    SG.dom.setHTML('cameraGrid', state.cameras.map(SG.components.CameraCard.render).join(''));
    SG.dom.setText('cctvStatusLabel', state.cctvEnabled ? 'Active • 4 Cameras Streaming' : 'Paused • Streams Standby');
    SG.dom.setText('nightStatusLabel', state.nightMode ? 'Green Night-Vision Active' : 'Standard RGB Daylight');
  };
})();
