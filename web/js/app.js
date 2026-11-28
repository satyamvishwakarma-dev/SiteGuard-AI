(function () {
  window.SG = window.SG || {};

  var state = {
    activeTab: 'overview',
    site: 'Site Alpha-04 • Greater Noida',
    cameras: [],
    alerts: [],
    permits: [],
    logs: [],
    crowdReports: [],
    mapWorkers: [],
    team: { score: 94 },
    cctvEnabled: true,
    nightMode: false,
    showPermitsOverlay: true,
    showCraneRadius: true,
    evacuationMode: false,
    highlightedZone: null,
    highlightTimer: null,
    frameCount: 0,
    musteredExtra: 0,
    tbtIndex: 0,
    nextPermit: 111
  };

  function renderScreen(name) {
    if (SG.screens[name]) SG.screens[name](state);
  }

  function renderAll() {
    Object.keys(SG.screens).forEach(renderScreen);
  }

  function switchTab(tab) {
    state.activeTab = tab;

    document.querySelectorAll('.tab-btn').forEach(function (button) {
      var active = button.dataset.tab === tab;
      button.classList.toggle('is-active', active);
      if (active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });

    document.querySelectorAll('.tab-panel').forEach(function (panel) {
      SG.dom.toggle(panel, 'is-hidden', panel.dataset.panel !== tab);
      SG.dom.toggle(panel, 'is-active', panel.dataset.panel === tab);
    });

    renderScreen(tab);
    if (tab === 'cameras') applyNightMode(false);
  }

  function syncCctvToggle(enabled, notify) {
    state.cctvEnabled = enabled;
    document.querySelectorAll('.cctv-sync-toggle').forEach(function (input) { input.checked = enabled; });
    SG.dom.setText('cctvStatusLabel', enabled ? 'Active • 4 cameras' : 'Paused');
    var cctvLabel = SG.dom.get('cctvStatusLabel');
    if (cctvLabel) cctvLabel.className = enabled ? 'text-safe' : 'text-warning';
    if (notify !== false) {
      SG.components.Toast.show(
        enabled ? 'CCTV Feeds Active' : 'CCTV Feeds Paused',
        enabled ? 'All 4 camera feeds are streaming.' : 'Video decoding paused.',
        enabled ? 'success' : 'warn'
      );
    }
  }

  function applyNightMode(notify) {
    var grid = SG.dom.get('cameraGrid');
    if (grid) grid.classList.toggle('night-vision-active', state.nightMode);
    document.querySelectorAll('.nv-overlay').forEach(function (overlay) {
      SG.dom.toggle(overlay, 'is-hidden', !state.nightMode);
    });
    SG.dom.setText('nightStatusLabel', state.nightMode ? 'Night vision on' : 'Daylight mode');
    var nvLabel = SG.dom.get('nightStatusLabel');
    if (nvLabel) nvLabel.className = state.nightMode ? 'text-safe' : '';
    if (notify !== false) {
      SG.components.Toast.show(
        state.nightMode ? 'Night vision enabled' : 'Daylight mode restored',
        state.nightMode ? 'Green phosphor filter applied to camera feeds.' : 'Cameras are back to standard colour.',
        'info'
      );
    }
  }

  function syncNightToggle(enabled) {
    state.nightMode = enabled;
    document.querySelectorAll('.night-sync-toggle').forEach(function (input) { input.checked = enabled; });
    applyNightMode(true);
  }

  function toggleEvacuationMode(force) {
    state.evacuationMode = typeof force === 'boolean' ? force : !state.evacuationMode;
    if (state.evacuationMode) state.musteredExtra = 0;

    var checkbox = SG.dom.get('overlayEvacToggle');
    if (checkbox) checkbox.checked = state.evacuationMode;
    SG.dom.toggle(SG.dom.get('evacuationBanner'), 'is-hidden', !state.evacuationMode);
    SG.dom.toggle(SG.dom.get('standardAlertBanner'), 'is-hidden', state.evacuationMode);

    var topButton = SG.dom.get('evacuateTopBtn');
    if (topButton) {
      topButton.className = state.evacuationMode
        ? 'btn btn-danger'
        : 'btn btn-danger-outline';
    }
    SG.dom.setText('evacuateTopBtnText', state.evacuationMode ? 'Evacuation active' : 'Evacuation / muster');

    if (state.evacuationMode) switchTab('overview');
    renderScreen('overview');
    SG.components.Toast.show(
      state.evacuationMode ? 'Site evacuation initiated' : 'Evacuation stand down',
      state.evacuationMode ? 'Workers are routing to Assembly Points A & B.' : 'Normal monitoring resumed.',
      state.evacuationMode ? 'danger' : 'success'
    );
  }

  function playRegionalVoiceAlert(alertId) {
    var language = (SG.dom.get('paLanguageSelect') || {}).value || 'Hindi';
    var messages = {
      English: 'Alert 42. Worker at 15 meters height without safety harness. Attach your lifeline immediately.',
      Hindi: 'Chetavni 42. 15 meter unchai par bina safety harness ke kaam mana hai. Turant lifeline lagayein.',
      Bhojpuri: 'Savdhan 42. 15 meter unchai par bina belt ke kaam mat karin. Turant safety bandh laagin.',
      Bengali: 'Sotorkobarta 42. 15 meter uchchotay safety harness chara kaj korben na. Ekhuni lifeline lagan.'
    };

    var eqHtml = '<span class="eq"><span class="eq-bar"></span><span class="eq-bar"></span><span class="eq-bar"></span><span class="eq-bar"></span></span>';

    document.querySelectorAll('[data-action="voice-alert"]').forEach(function (button) {
      if (button.dataset.alertId === String(alertId)) {
        button.innerHTML = '<span class="voice-label">Broadcasting (' + SG.util.escapeHtml(language) + ')...</span> ' + eqHtml;
      }
    });

    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(messages[language] || messages.Hindi));
      } catch (error) { /* Speech is optional; visual confirmation still shows. */ }
    }

    SG.components.Toast.show('Regional PA broadcast (' + language + ')', 'Voice warning sent to site speakers.', 'danger');
    setTimeout(function () {
      document.querySelectorAll('[data-action="voice-alert"]').forEach(function (button) {
        if (button.dataset.alertId === String(alertId)) button.innerHTML = '<span class="voice-label">Broadcast voice alert</span>';
      });
    }, 3000);
  }

  function acknowledgeAlert(alertId) {
    var alert = state.alerts.find(function (item) { return String(item.id) === String(alertId); });
    if (!alert) return;
    alert.acknowledged = true;
    renderScreen('alerts');
    renderScreen('overview');
    SG.components.Toast.show('Alert acknowledged', 'Supervisor sign-off saved to the daily log.', 'success');
  }

  function createNewPermit() {
    var type = (SG.dom.get('ptwTypeInput') || {}).value || SG.data.permitTypes[0];
    var zone = (SG.dom.get('ptwZoneInput') || {}).value || SG.data.permitZones[0];
    state.permits.unshift({
      id: 'PTW-' + state.nextPermit++,
      title: type + ' — ' + zone,
      detail: 'Authorized by Site Supervisor • Geofence active on Digital Twin',
      status: 'ACTIVE',
      tone: 'teal'
    });
    renderScreen('permits');
    SG.dom.toggle(SG.dom.get('newPermitForm'), 'is-hidden', true);
    SG.components.Toast.show('Permit issued & synced', type + ' authorized for ' + zone + '.', 'success');
  }

  function regenerateTbtBriefing() {
    state.tbtIndex += 1;
    SG.dom.setHTML('tbtContentBox', SG.api.getBriefing(state.tbtIndex));
    SG.components.Toast.show('Toolbox Talk updated', 'Fresh 5-minute briefing generated from live telemetry.', 'info');
  }

  function copyTbtBriefing() {
    var text = (SG.dom.get('tbtContentBox') || {}).innerText || '';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function () {});
    } else {
      var temp = document.createElement('textarea');
      temp.value = text;
      document.body.appendChild(temp);
      temp.select();
      try { document.execCommand('copy'); } catch (error) { /* no-op */ }
      temp.remove();
    }
    SG.components.Toast.show('Briefing copied', 'Toolbox Talk copied to the clipboard.', 'success');
  }

  function addCrowdReport() {
    state.crowdReports.unshift({
      id: 'cr-' + Date.now(),
      source: 'Telegram Safety Bot',
      tone: 'primary',
      time: SG.util.shortTime(),
      title: 'Worker reported hazard at Area C',
      note: 'Exposed electrical junction cover near the north trench walkway.',
      reporter: 'Anonymous (#842)',
      zone: 'AREA C',
      status: ''
    });
    renderScreen('alerts');
    SG.components.Toast.show('Field report logged', 'New worker hazard report added from Area C.', 'warn');
  }

  function verifyReport(reportId) {
    var report = state.crowdReports.find(function (item) { return item.id === reportId; });
    if (!report) return;
    report.status = 'Crew Dispatched';
    renderScreen('alerts');
    SG.components.Toast.show('Hazard verified', 'Safety crew dispatched to ' + report.zone + '.', 'success');
  }

  function focusZone(zone) {
    switchTab('overview');
    state.highlightedZone = zone;
    clearTimeout(state.highlightTimer);
    state.highlightTimer = setTimeout(function () { state.highlightedZone = null; }, 6000);
    SG.components.Toast.show('Focused on ' + zone, 'Highlighting the zone on the Digital Twin map.', 'info');
  }

  function submitVoiceNote() {
    var input = SG.dom.get('voiceNoteInput');
    var text = input ? input.value.trim() : '';
    if (!text) return;
    var log = {
      time: SG.util.shortTime(), lane: 'Voice Note', zone: 'Supervisor',
      event: text, status: 'Logged', tone: 'safe'
    };
    state.logs.unshift(log);
    var tbody = SG.dom.get('logsTableBody');
    if (tbody) tbody.insertAdjacentHTML('afterbegin', SG.components.LogRow.render(log));
    input.value = '';
    SG.components.Toast.show('Field note logged', 'Added to Analytics & Logs and the Daily Report.', 'success');
  }

  function simulateVoiceDictation() {
    var input = SG.dom.get('voiceNoteInput');
    if (input) input.value = 'Inspected Area C trench barricades and briefed the crane signalman.';
    SG.dom.setText('micSimText', 'Dictate');
    SG.components.Toast.show('Voice transcribed', 'Review the note and click Log to save it.', 'info');
  }

  function filterLogsTable() {
    var input = SG.dom.get('logSearchInput');
    var query = input ? input.value.toLowerCase() : '';
    document.querySelectorAll('#logsTableBody tr').forEach(function (row) {
      row.style.display = row.textContent.toLowerCase().indexOf(query) !== -1 ? '' : 'none';
    });
  }

  function updateClock() {
    SG.dom.setText('liveIstClock', SG.util.clockIST());
  }

  function startTicker() {
    function setLine() {
      var feeds = state.cctvEnabled ? 'All feeds streaming' : 'Feeds paused';
      SG.dom.setText('liveLogStream', '142 workers on site • ' + feeds + ' • ' + SG.util.shortTime() + ' IST');
    }
    setLine();
    setInterval(setLine, 60000);
  }

  function bindEvents() {
    document.addEventListener('click', function (event) {
      if (event.target.id === 'pdfReportModal') {
        SG.components.PdfReport.close();
        return;
      }

      var tab = event.target.closest('.tab-btn');
      if (tab) {
        switchTab(tab.dataset.tab);
        return;
      }

      var control = event.target.closest('[data-action]');
      if (!control) return;
      var action = control.dataset.action;

      if (action === 'toggle-theme') SG.components.Theme.toggle();
      else if (action === 'toggle-evac') toggleEvacuationMode();
      else if (action === 'open-pdf') SG.components.PdfReport.open(state);
      else if (action === 'close-pdf') SG.components.PdfReport.close();
      else if (action === 'print-pdf') SG.components.PdfReport.print();
      else if (action === 'reset-map') {
        state.highlightedZone = null;
        SG.components.Toast.show('Map reset', 'Showing the full site view.', 'info');
      } else if (action === 'inspect-camera') switchTab('cameras');
      else if (action === 'view-rules') switchTab('alerts');
      else if (action === 'ack-alert') acknowledgeAlert(control.dataset.alertId);
      else if (action === 'voice-alert') playRegionalVoiceAlert(control.dataset.alertId);
      else if (action === 'verify-report') verifyReport(control.dataset.id);
      else if (action === 'map-zone') focusZone(control.dataset.zone);
      else if (action === 'add-report') addCrowdReport();
      else if (action === 'toggle-permit-form') SG.dom.toggle(SG.dom.get('newPermitForm'), 'is-hidden');
      else if (action === 'create-permit') createNewPermit();
      else if (action === 'regenerate-tbt') regenerateTbtBriefing();
      else if (action === 'copy-tbt') copyTbtBriefing();
      else if (action === 'broadcast-tbt') SG.components.Toast.show('Briefing sent', 'Delivered to 8 sector foremen via WhatsApp and Telegram.', 'success');
      else if (action === 'simulate-dictation') simulateVoiceDictation();
      else if (action === 'log-note') submitVoiceNote();
      else if (action === 'dispatch-emergency') {
        control.textContent = 'Emergency Team Dispatched ✓';
        control.className = 'btn btn-success btn-sm';
        SG.components.Toast.show('Emergency team en route', 'Site medic dispatched to Sector 3.', 'danger');
      }
    });

    document.addEventListener('change', function (event) {
      var target = event.target;
      if (target.classList.contains('cctv-sync-toggle')) syncCctvToggle(target.checked);
      else if (target.classList.contains('night-sync-toggle')) syncNightToggle(target.checked);
      else if (target.id === 'overlayPermitsToggle') state.showPermitsOverlay = target.checked;
      else if (target.id === 'overlayCraneToggle') state.showCraneRadius = target.checked;
      else if (target.id === 'overlayEvacToggle') toggleEvacuationMode(target.checked);
      else if (target.id === 'siteSelector') {
        state.site = target.value;
        SG.components.Toast.show('Site switched', 'Loaded telemetry for ' + target.value + '.', 'info');
      }
    });

    document.addEventListener('keyup', function (event) {
      if (event.target.id === 'logSearchInput') filterLogsTable();
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && SG.components.PdfReport.isOpen()) SG.components.PdfReport.close();
    });
  }

  function animate(timestamp) {
    state.frameCount += 1;
    if (state.activeTab === 'overview') SG.components.DigitalTwin.draw(state, timestamp);
    if (state.activeTab === 'cameras') SG.components.CameraFeeds.draw(state, timestamp);
    requestAnimationFrame(animate);
  }

  async function init() {
    var results = await Promise.all([
      SG.api.getCameras(), SG.api.getAlerts(), SG.api.getPermits(), SG.api.getLogs(),
      SG.api.getCrowdReports(), SG.api.getTeam(), SG.api.getMapWorkers()
    ]);
    state.cameras = results[0];
    state.alerts = results[1];
    state.permits = results[2];
    state.logs = results[3];
    state.crowdReports = results[4];
    state.team = results[5];
    state.mapWorkers = results[6];

    renderAll();
    SG.components.Theme.init();
    bindEvents();
    updateClock();
    setInterval(updateClock, 1000);
    startTicker();
    applyNightMode(false);

    SG.api.startAlertStream(function (alert) {
      state.alerts.unshift(alert);
      if (state.alerts.length > 12) state.alerts.pop();
      renderScreen('overview');
      renderScreen('alerts');
      renderScreen('analytics');
    }, 15000);

    requestAnimationFrame(animate);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
