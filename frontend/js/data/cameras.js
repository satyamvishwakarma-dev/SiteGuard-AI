(function () {
  window.SG = window.SG || {};
  SG.data = SG.data || {};

  SG.data.cameras = [
    {
      id: 'cam-01', name: 'CAM-01 • Sector 1 North', short: 'CAM-01', zone: 'Sector 1',
      status: 'safe', mode: 'Day', badge: 'PPE: 100% COMPLIANT', badgeTone: 'safe',
      footer: 'AI Detection: Hardhats & high-vis vests verified', fps: '30 FPS • 11ms', canvas: 'camCanvas1'
    },
    {
      id: 'cam-02', name: 'CAM-02 • Scaffolding Tower B', short: 'CAM-02', zone: 'Scaffolding B',
      status: 'warning', mode: 'Day', badge: 'HEIGHT WARNING: 15.2m', badgeTone: 'warning',
      footer: 'Warning: elevated work detected without lifeline attachment', fps: '30 FPS • Active', canvas: 'camCanvas2'
    },
    {
      id: 'cam-03', name: 'CAM-03 • Sector 3 Pit', short: 'CAM-03', zone: 'Sector 3',
      status: 'danger', mode: 'Night', badge: 'CRITICAL ALARM', badgeTone: 'danger',
      footer: 'MAN-DOWN DETECTED: Sector 3', fps: '24 FPS • Alert', canvas: 'camCanvas3'
    },
    {
      id: 'cam-04', name: 'CAM-04 • Area C Crane Bay', short: 'CAM-04', zone: 'Area C',
      status: 'safe', mode: 'Day', badge: 'PERIMETER GUARD', badgeTone: 'safe',
      footer: 'AI Detection: trench perimeter & crane swing radius', fps: '30 FPS • Active', canvas: 'camCanvas4'
    }
  ];
})();
