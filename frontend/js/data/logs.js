(function () {
  window.SG = window.SG || {};
  SG.data = SG.data || {};

  SG.data.logs = [
    { time: '09:35:02', lane: 'Fast Lane', zone: 'Sector 3', event: 'MAN-DOWN posture detected on CAM-03 • Medic dispatch triggered', status: 'Critical', tone: 'danger' },
    { time: '09:34:18', lane: 'Smart Lane', zone: 'Scaffolding B', event: 'Alert #42: Worker at 15m height without harness (BOCW Act 1996 - Sec 20)', status: 'Voice Sent', tone: 'danger' },
    { time: '09:33:10', lane: 'Crowd Bot', zone: 'Area C', event: 'WhatsApp report: uncapped rebar & unguarded trench verified by CV', status: 'Warning', tone: 'warning' },
    { time: '09:29:04', lane: 'Fast Lane', zone: 'Area C', event: 'Excavator EX-02 proximity nudge sent via UWB wristband (<1.2s)', status: 'Resolved', tone: 'safe' }
  ];

  SG.data.tickerMessages = [
    'Edge AI PPE & height detection running smoothly • 142 workers active',
    'RAG rule engine synced with BOCW Act, 1996 & OSHA 1926 standards',
    'Fast Lane (<2s) proximity guard active across all machinery zones',
    'Anonymous team safety score holding steady at 94% (100% nudge rate)'
  ];
})();
