(function () {
  window.SG = window.SG || {};
  SG.data = SG.data || {};

  SG.data.permits = [
    { id: 'PTW-108', title: 'Hot Work — Sector 1 Welding', detail: 'Fire watch & ABC extinguisher verified • Valid until 17:00 IST', status: 'ACTIVE', tone: 'teal' },
    { id: 'PTW-109', title: 'Confined Space — Pump Pit B (Sector 2)', detail: 'O2 level 20.9% • Continuous gas monitor & standby attendant active', status: 'ACTIVE', tone: 'primary' },
    { id: 'PTW-110', title: 'Height Work — Scaffolding Tower B', detail: 'Alert #42 triggered: double-lanyard harness check required', status: 'AUDIT HOLD', tone: 'warning' }
  ];

  SG.data.permitTypes = [
    'Hot Work (Welding / Cutting)', 'Confined Space Entry', 'Working at Height (>2m)', 'Heavy Crane Lifting'
  ];
  SG.data.permitZones = ['Sector 1', 'Sector 2', 'Sector 3', 'Area C'];
})();
