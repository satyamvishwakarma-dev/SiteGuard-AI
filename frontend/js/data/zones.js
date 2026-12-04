(function () {
  window.SG = window.SG || {};
  SG.data = SG.data || {};

  // Normalised coordinates drive both the canvas map and the risk highlights.
  SG.data.mapZones = [
    { name: 'SECTOR 1', x: 0.04, y: 0.07, w: 0.28, h: 0.38, fill: 'rgba(107,114,128,0.05)', stroke: 'rgba(107,114,128,0.22)' },
    { name: 'SECTOR 2', x: 0.35, y: 0.07, w: 0.30, h: 0.38, fill: 'rgba(107,114,128,0.05)', stroke: 'rgba(107,114,128,0.22)' },
    { name: 'AREA C', x: 0.68, y: 0.07, w: 0.28, h: 0.44, fill: 'rgba(107,114,128,0.05)', stroke: 'rgba(107,114,128,0.22)' },
    { name: 'SECTOR 3', x: 0.04, y: 0.52, w: 0.42, h: 0.41, fill: 'rgba(107,114,128,0.05)', stroke: 'rgba(107,114,128,0.22)' },
    { name: 'MATERIAL BAY', x: 0.50, y: 0.56, w: 0.46, h: 0.37, fill: 'rgba(107,114,128,0.05)', stroke: 'rgba(107,114,128,0.22)' }
  ];

  SG.data.hazardZones = [
    { label: 'TRENCH HAZARD', x: 0.81, y: 0.28, radius: 0.085, tone: 'warning' },
    { label: 'PIT FALL ZONE', x: 0.23, y: 0.72, radius: 0.095, tone: 'danger' },
    { label: 'CRANE SWING', x: 0.52, y: 0.27, radius: 0.08, tone: 'warning' }
  ];

  SG.data.machinery = [
    { id: 'CRANE-01', x: 0.52, y: 0.27, w: 0.055, h: 0.032, angle: 0, speed: 0.0035 },
    { id: 'EXCAV-02', x: 0.74, y: 0.35, w: 0.048, h: 0.028, baseX: 0.74, rangeX: 0.09, phase: 0 },
    { id: 'LOADER-04', x: 0.62, y: 0.74, w: 0.045, h: 0.026, baseX: 0.62, rangeX: 0.14, phase: 1.7 }
  ];

  SG.data.mapWorkers = [
    { role: 'worker', color: '#6fbf94', x: 0.14, y: 0.22, vx: 0.0007, vy: 0.0005, trail: [] },
    { role: 'worker', color: '#6fbf94', x: 0.22, y: 0.31, vx: -0.0006, vy: 0.0005, trail: [] },
    { role: 'supervisor', color: '#7fb2d1', x: 0.44, y: 0.20, vx: 0.0005, vy: -0.0005, trail: [] },
    { role: 'worker', color: '#6fbf94', x: 0.77, y: 0.22, vx: 0.0007, vy: 0.0006, trail: [] },
    { role: 'worker', color: '#6fbf94', x: 0.26, y: 0.69, vx: -0.0005, vy: 0.0006, trail: [] },
    { role: 'supervisor', color: '#7fb2d1', x: 0.68, y: 0.68, vx: 0.0006, vy: -0.0004, trail: [] }
  ];

  SG.data.musterPoints = [
    { label: 'ASSEMBLY POINT A', x: 0.09, y: 0.86 },
    { label: 'ASSEMBLY POINT B', x: 0.88, y: 0.86 }
  ];
})();
