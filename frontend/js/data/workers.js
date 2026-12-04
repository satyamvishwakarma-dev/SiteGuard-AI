(function () {
  window.SG = window.SG || {};
  SG.data = SG.data || {};

  SG.data.teamScore = { score: 94, nudgeRate: 100, workforce: 142, ltiFreeDays: 14 };

  SG.data.metrics = [
    { label: 'PPE Compliance Index', value: '98.2%', width: 98.2, tone: 'safe', note: 'Helmets, high-vis vests & boots verified across 142 active workers.' },
    { label: 'Haptic & Voice Nudge Response', value: '100%', width: 100, tone: 'teal', note: 'All proximity and height nudges acknowledged within 5 seconds.' },
    { label: 'Geofence Adherence', value: '91.5%', width: 91.5, tone: 'primary', note: '14 consecutive Lost-Time Injury (LTI) free operational days.' }
  ];

  SG.data.hotspots = [
    { label: 'Area C — Excavator & trench intersection', width: 46, tone: 'warning' },
    { label: 'Sector 3 — Excavation pit perimeter', width: 31, tone: 'danger' },
    { label: 'Sector 2 — Concrete mixer loading bay', width: 23, tone: 'primary' }
  ];

  SG.data.trend = [
    { day: 'Tue', value: 9 }, { day: 'Wed', value: 12 }, { day: 'Thu', value: 7 },
    { day: 'Fri', value: 8 }, { day: 'Sat', value: 5 }, { day: 'Sun', value: 4 }, { day: 'Today', value: 3 }
  ];
})();
