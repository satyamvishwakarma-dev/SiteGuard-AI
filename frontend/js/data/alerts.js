(function () {
  window.SG = window.SG || {};
  SG.data = SG.data || {};

  // Statutory references power the rule-aware "Why?" panel.
  SG.data.rules = {
    'Work at height': {
      id: 'BOCW Act 1996 • Sec 20',
      text: 'Any work above 2.0 metres requires safety belts, lifelines and guardrails. An unhooked worker at 15 metres is a critical violation.',
      action: 'Stop work, attach a double-lanyard harness and broadcast a regional voice alert.'
    },
    'Man-down': {
      id: 'BOCW Rule 41',
      text: 'A stationary ground-level posture in an active zone is treated as a possible fall. Rule 41 requires immediate first-aid and ambulance response.',
      action: 'Dispatch the site medic and emergency team to the detected zone.'
    },
    'Near-miss': {
      id: 'IS 3696 (Part 2) / OSHA 1926.602',
      text: 'Workers must stay outside a 3 metre machinery blind spot. Entering an excavator swing zone is a reportable near-miss.',
      action: 'Send a wristband haptic nudge and review the exclusion zone marking.'
    },
    'PPE violation': {
      id: 'BOCW Act 1996 • Sec 20',
      text: 'Helmets, hi-visibility vests and boots are mandatory in all active work zones.',
      action: 'Stop the task and issue the missing PPE before re-entry.'
    },
    'Fire risk': {
      id: 'BOCW Rule 25',
      text: 'Hot work requires a valid permit, fire watch and an ABC extinguisher within reach.',
      action: 'Pause hot work and verify the fire watch before restarting.'
    },
    'Falling object': {
      id: 'BOCW Act 1996 • Sec 20',
      text: 'Objects must not be dropped or stored where they can fall into a walkway below.',
      action: 'Cordon the drop zone and inspect the load.'
    },
    'Electrical hazard': {
      id: 'BOCW Rule 31',
      text: 'Electrical installations must be protected and inspected; exposed junctions are prohibited.',
      action: 'Isolate the circuit and call a qualified electrician.'
    }
  };

  SG.data.alertTypes = Object.keys(SG.data.rules);

  SG.data.alerts = [
    {
      id: '42', type: 'Work at height', severity: 'danger', title: 'Worker at 15m height without harness',
      zone: 'Scaffolding Tower B', time: '09:34 AM IST', acknowledged: false, badge: 'CRITICAL VIOLATION',
      detail: 'Notification & regional voice alert broadcasted.', actionTaken: 'Regional Voice PA Broadcasted'
    },
    {
      id: '43', type: 'Man-down', severity: 'danger', title: 'Man-Down detected in Sector 3 Pit',
      zone: 'Sector 3', time: '09:35 AM IST', acknowledged: false, badge: 'EMERGENCY RESPONSE',
      detail: 'BOCW Rule 41 emergency protocol triggered.', actionTaken: 'Site Medic Notified Automatically'
    },
    {
      id: '41', type: 'Near-miss', severity: 'warning', title: 'Worker entered 3m blind-spot of Excavator EX-02',
      zone: 'Area C', time: '09:29 AM IST', acknowledged: false, badge: 'WARNING • PROXIMITY',
      detail: 'IS 3696 (Part 2) & OSHA 1926.602 proximity rule breached.', actionTaken: 'Wristband Haptic Nudge Delivered'
    }
  ];

  SG.data.alertPool = [
    { type: 'PPE violation', severity: 'warning', title: 'Missing helmet detected at Sector 1 gate', zone: 'Sector 1' },
    { type: 'Fire risk', severity: 'danger', title: 'Hot work without fire watch in Sector 1', zone: 'Sector 1' },
    { type: 'Man-down', severity: 'danger', title: 'Possible fall detected near Sector 3 pit', zone: 'Sector 3' },
    { type: 'Near-miss', severity: 'warning', title: 'Worker inside crane swing radius', zone: 'Area C' },
    { type: 'Electrical hazard', severity: 'danger', title: 'Exposed junction box near north walkway', zone: 'Area C' },
    { type: 'Falling object', severity: 'warning', title: 'Unsecured tool at scaffold edge', zone: 'Scaffolding B' }
  ];
})();
