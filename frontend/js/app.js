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
    leaderboard: [],
    analytics: null,
    twin: null,
    team: { score: 94 },
    cctvEnabled: true,
    voiceGuideEnabled: false,
    nightMode: false,
    showPermitsOverlay: true,
    showCraneRadius: true,
    evacuationMode: false,
    highlightedZone: null,
    cameraViewerCameraId: null,
    highlightTimer: null,
    frameCount: 0,
    musteredExtra: 0,
    tbtIndex: 0,
    nextPermit: 111
  };

  var screenGuides = {
    hi: {
      overview: 'आप मुख्य स्क्रीन पर हैं। यहाँ लाइव कैमरा और साइट की स्थिति दिखती है। पीला निशान जांच के लिए है। सभी कैमरे देखने के लिए कैमरा खोलें। चेतावनी देखने के लिए अलर्ट खोलें।',
      cameras: 'यहाँ कैमरों की लाइव तस्वीरें हैं। नया वीडियो जोड़ने के लिए बड़ा नीला वीडियो बटन दबाएँ। पीला निशान दिखे तो सुपरवाइजर से जांच कराएँ।',
      alerts: 'यहाँ सुरक्षा चेतावनियाँ हैं। लाल निशान का मतलब तुरंत खतरा है। पीला निशान का मतलब जांच करें। चेतावनी सुनने के लिए आवाज़ वाला बटन दबाएँ।',
      permits: 'यहाँ काम शुरू करने की अनुमति देखें। काम शुरू करने से पहले अनुमति की स्थिति जाँचें।',
      analytics: 'यहाँ साइट की सुरक्षा रिपोर्ट दिखती हैं। रोज़ की रिपोर्ट बनाने के लिए पीडीएफ बटन दबाएँ।'
    },
    en: {
      overview: 'This is Home. The live camera and site status are here. Yellow means someone should check. Choose Cameras to see every feed, or Alerts to review a warning.',
      cameras: 'This screen shows the live camera pictures. To add a saved video, press the large blue Choose a video button. Ask a supervisor to check yellow warnings.',
      alerts: 'This screen shows safety warnings. Red means urgent danger. Yellow means check. Press the speaker button on a warning to hear it.',
      permits: 'This screen shows work approvals. Check that a permit is active before work begins.',
      analytics: 'This screen shows site safety reports. Press the PDF button to make a daily report.'
    }
  };

  function renderScreen(name) {
    if (SG.screens[name]) SG.screens[name](state);
  }

  function renderAll() {
    Object.keys(SG.screens).forEach(renderScreen);
  }

  function updateBackendBadge(online) {
    var pill = SG.dom.get('backendStatusPill');
    if (pill) {
      pill.innerHTML = '<span class="status-dot"></span>' + (online ? 'FastAPI live' : 'Offline demo');
    }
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
    if (state.voiceGuideEnabled) speakScreenGuide(tab);
    if (tab === 'cameras') applyNightMode(false);
  }

  function currentViewerCameraIndex() {
    return state.cameras.findIndex(function (camera) {
      return String(camera.id) === String(state.cameraViewerCameraId);
    });
  }

  function renderCameraViewer() {
    var viewer = SG.dom.get('cameraViewer');
    if (!viewer || !state.cameraViewerCameraId) return;
    var index = currentViewerCameraIndex();
    var camera = state.cameras[index];
    if (!camera) return closeCameraViewer();

    var canvas = SG.dom.get('cameraViewerCanvas');
    var image = SG.dom.get('cameraViewerImage');
    var hasLiveImage = !!(SG.api.online && camera.streamUrl && camera.is_active !== false);
    if (canvas) {
      canvas.dataset.cameraFeedIndex = String(index);
      canvas.setAttribute('aria-label', camera.name + ' enlarged live feed');
      SG.dom.toggle(canvas, 'is-hidden', hasLiveImage);
    }
    if (image) {
      if (hasLiveImage) {
        SG.dom.toggle(image, 'is-hidden', false);
        image.alt = camera.name + ' enlarged processed live feed';
        image.dataset.snapshotUrl = camera.streamUrl;
        image.dataset.liveSnapshot = 'true';
        image.dataset.feedState = 'loading';
        image.dataset.snapshotLoading = 'true';
        SG.dom.toggle(SG.dom.get('cameraViewerPlaceholder'), 'is-hidden', false);
        image.src = camera.streamUrl + '?t=' + Date.now();
      } else {
        SG.dom.toggle(image, 'is-hidden', true);
        image.removeAttribute('src');
        delete image.dataset.snapshotUrl;
        delete image.dataset.liveSnapshot;
        image.dataset.snapshotLoading = 'false';
        SG.dom.toggle(SG.dom.get('cameraViewerPlaceholder'), 'is-hidden', true);
      }
    }

    var status = camera.status || 'safe';
    var statusText = status === 'danger' ? '🛑 Urgent safety alert' : (status === 'warning' ? '⚠️ Supervisor review needed' : '✅ Monitoring');
    SG.dom.setText('cameraViewerTitle', camera.name || 'Camera feed');
    SG.dom.setText('cameraViewerStatus', statusText);
    SG.dom.setText('cameraViewerDescription', camera.footer || camera.zone || 'Live processed feed');
    SG.dom.setText('cameraViewerPosition', (index + 1) + ' / ' + state.cameras.length);
    SG.dom.toggle(SG.dom.get('cameraViewerAlert'), 'is-hidden', status !== 'danger');
    SG.dom.get('cameraViewerPrevious').disabled = state.cameras.length < 2;
    SG.dom.get('cameraViewerNext').disabled = state.cameras.length < 2;
  }

  function openCameraViewer(cameraIndex) {
    var index = Number(cameraIndex);
    if (!Number.isInteger(index) || index < 0 || index >= state.cameras.length) return;
    if (state.activeTab !== 'cameras') switchTab('cameras');
    state.cameraViewerCameraId = String(state.cameras[index].id);
    renderCameraViewer();
    SG.dom.toggle(SG.dom.get('cameraViewer'), 'is-hidden', false);
    document.body.classList.add('camera-viewer-open');
    SG.dom.get('cameraViewerClose').focus();
  }

  function closeCameraViewer() {
    var viewer = SG.dom.get('cameraViewer');
    if (!viewer) return;
    var index = currentViewerCameraIndex();
    SG.dom.toggle(viewer, 'is-hidden', true);
    document.body.classList.remove('camera-viewer-open');
    state.cameraViewerCameraId = null;
    if (index >= 0 && state.activeTab === 'cameras') {
      var button = document.querySelector('#cameraGrid [data-action="open-camera"][data-camera-index="' + index + '"]');
      if (button) button.focus();
    }
  }

  function stepCameraViewer(direction) {
    if (!state.cameraViewerCameraId || !state.cameras.length) return;
    var index = currentViewerCameraIndex();
    var next = (index + direction + state.cameras.length) % state.cameras.length;
    state.cameraViewerCameraId = String(state.cameras[next].id);
    renderCameraViewer();
  }

  function selectedGuideLanguage() {
    var select = SG.dom.get('voiceGuideLanguage');
    return select && select.value === 'en' ? 'en' : 'hi';
  }

  function speakScreenGuide(tab) {
    if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance !== 'function') return false;
    var lang = selectedGuideLanguage();
    var text = (screenGuides[lang] || screenGuides.hi)[tab] || screenGuides[lang].overview;
    window.speechSynthesis.cancel();
    var message = new SpeechSynthesisUtterance(text);
    message.lang = lang === 'en' ? 'en-IN' : 'hi-IN';
    message.rate = 0.9;
    window.speechSynthesis.speak(message);
    return true;
  }

  function toggleVoiceGuide() {
    var button = SG.dom.get('voiceGuideToggle');
    var label = SG.dom.get('voiceGuideToggleLabel');
    if (!state.voiceGuideEnabled && !speakScreenGuide(state.activeTab)) {
      SG.components.Toast.show('Voice help unavailable', 'This browser does not provide spoken help.', 'warn');
      return;
    }
    state.voiceGuideEnabled = !state.voiceGuideEnabled;
    if (!state.voiceGuideEnabled && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    if (button) {
      button.setAttribute('aria-pressed', String(state.voiceGuideEnabled));
      button.classList.toggle('is-active', state.voiceGuideEnabled);
      button.title = state.voiceGuideEnabled ? 'Tap to stop spoken help' : 'Hear simple instructions for this screen';
    }
    if (label) label.textContent = state.voiceGuideEnabled
      ? (selectedGuideLanguage() === 'hi' ? 'मदद चालू' : 'Help on')
      : 'सुनें / Listen';
  }

  async function syncCctvToggle(enabled, notify) {
    state.cctvEnabled = enabled;
    document.querySelectorAll('.cctv-sync-toggle').forEach(function (input) { input.checked = enabled; });
    SG.dom.setText('cctvStatusLabel', enabled ? ('Active • ' + (state.cameras.length || 4) + ' cameras') : 'Paused');
    var cctvLabel = SG.dom.get('cctvStatusLabel');
    if (cctvLabel) cctvLabel.className = enabled ? 'text-safe' : 'text-warning';

    if (SG.api.online && state.cameras.length) {
      await Promise.all(state.cameras.map(function (c) {
        c.is_active = enabled;
        return SG.api.toggleCameraStream(c.backendId || c.id, enabled);
      }));
      if (state.activeTab === 'cameras') renderScreen('cameras');
      if (state.activeTab === 'overview') renderScreen('overview');
    }

    if (notify !== false) {
      SG.components.Toast.show(
        enabled ? 'CCTV Feeds Active' : 'CCTV Feeds Paused',
        enabled ? 'Camera feeds are streaming.' : 'Video decoding paused.',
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
    SG.dom.setText('nightStatusLabel', state.nightMode ? 'Night vision on (CLAHE)' : 'Daylight mode');
    var nvLabel = SG.dom.get('nightStatusLabel');
    if (nvLabel) nvLabel.className = state.nightMode ? 'text-safe' : '';
    if (notify !== false) {
      SG.components.Toast.show(
        state.nightMode ? 'Night vision enabled' : 'Daylight mode restored',
        state.nightMode ? 'CLAHE + gamma night enhancement active.' : 'Cameras restored to daylight colour.',
        'info'
      );
    }
  }

  async function syncNightToggle(enabled) {
    state.nightMode = enabled;
    document.querySelectorAll('.night-sync-toggle').forEach(function (input) { input.checked = enabled; });
    applyNightMode(true);
    if (SG.api.online && state.cameras.length) {
      await Promise.all(state.cameras.map(function (c) {
        c.night_mode = enabled;
        return SG.api.patchCamera(c.backendId || c.id, { night_mode: enabled });
      }));
    }
  }

  function toggleEvacuationMode(force) {
    state.evacuationMode = typeof force === 'boolean' ? force : !state.evacuationMode;
    if (state.evacuationMode) state.musteredExtra = 0;

    var checkbox = SG.dom.get('overlayEvacToggle');
    if (checkbox) checkbox.checked = state.evacuationMode;
    SG.dom.toggle(SG.dom.get('evacuationBanner'), 'is-hidden', !state.evacuationMode);
    SG.dom.toggle(SG.dom.get('standardAlertBanner'), 'is-hidden', state.evacuationMode);

    var topButton = SG.dom.get('evacuateTopBtn');
    if (topButton) topButton.className = state.evacuationMode ? 'btn btn-danger' : 'btn btn-danger-outline';
    SG.dom.setText('evacuateTopBtnText', state.evacuationMode ? 'Evacuation active' : 'Evacuation / muster');

    if (state.evacuationMode) switchTab('overview');
    renderScreen('overview');
    SG.components.Toast.show(
      state.evacuationMode ? 'Site evacuation initiated' : 'Evacuation stand down',
      state.evacuationMode ? 'Workers are routing to Assembly Points A & B.' : 'Normal monitoring resumed.',
      state.evacuationMode ? 'danger' : 'success'
    );
  }

  async function playRegionalVoiceAlert(alertId) {
    var language = (SG.dom.get('paLanguageSelect') || {}).value || 'Hindi';
    var langMap = { English: 'en', Hindi: 'hi', Bhojpuri: 'bho', Bengali: 'bn' };
    var langCode = langMap[language] || 'hi';
    var alertObj = state.alerts.find(function (a) { return String(a.id) === String(alertId); });

    var messages = {
      English: 'Alert ' + alertId + '. Safety violation detected. Attach lifeline and step clear immediately.',
      Hindi: 'Chetavni ' + alertId + '. Suraksha niyam ka ullanghan hua hai. Turant safety harness lagayein aur danger zone se bahar niklein.',
      Bhojpuri: 'Savdhan ' + alertId + '. Bina safety belt ke kaam mat karin. Turant safety bandh laagin.',
      Bengali: 'Sotorkobarta ' + alertId + '. Safety harness chara kaj korben na. Ekhuni lifeline lagan.'
    };
    var text = messages[language] || messages.Hindi;
    var eqHtml = '<span class="eq"><span class="eq-bar"></span><span class="eq-bar"></span><span class="eq-bar"></span><span class="eq-bar"></span></span>';

    document.querySelectorAll('[data-action="voice-alert"]').forEach(function (button) {
      if (button.dataset.alertId === String(alertId)) {
        button.innerHTML = '<span class="voice-label">Broadcasting (' + SG.util.escapeHtml(language) + ')...</span> ' + eqHtml;
      }
    });

    var playedAudio = false;
    try {
      var audioUrl = (alertObj && alertObj.audioUrl) || (SG.api.online ? await SG.api.getVoiceTest(langCode, text) : null);
      if (audioUrl) {
        var audio = new Audio(audioUrl);
        await audio.play();
        playedAudio = true;
      }
    } catch (e) { /* fallback to speechSynthesis */ }

    if (!playedAudio && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
      } catch (error) {}
    }

    SG.components.Toast.show('Regional PA broadcast (' + language + ')', 'Voice warning sent to site speakers.', 'danger');
    setTimeout(function () {
      document.querySelectorAll('[data-action="voice-alert"]').forEach(function (button) {
        if (button.dataset.alertId === String(alertId)) button.innerHTML = '<span aria-hidden="true">🔊</span><span class="voice-label">Listen to alert</span>';
      });
    }, 3000);
  }

  async function acknowledgeAlert(alertId) {
    var alert = state.alerts.find(function (item) { return String(item.id) === String(alertId); });
    if (!alert) return;
    alert.acknowledged = true;
    if (SG.api.online) await SG.api.ackAlert(alertId);
    renderScreen('alerts');
    renderScreen('overview');
    SG.components.Toast.show('Marked as checked', 'This alert is saved as reviewed.', 'success');
  }

  async function triggerDemoBreach() {
    if (SG.api.online) {
      var res = await SG.api.simulateTwin('breach', 'Zone 04 Crane 3');
      if (res && res.audio_url) {
        try { new Audio(SG.config.apiBase + res.audio_url).play(); } catch (e) {}
      }
      SG.components.Toast.show('Crane 3 Breach Triggered', 'W-04 entered 15m danger ring (TTC 3.4s). Hindi PA & Smart Lane RAG triggered.', 'danger');
    } else {
      state.twin = state.twin || { breach_active: true, crane: { x: 0.52, y: 0.27, zone: 'Zone 04 Crane 3' } };
      state.twin.breach_active = true;
      if (state.mapWorkers[3]) {
        state.mapWorkers[3].x = 0.55; state.mapWorkers[3].y = 0.29; state.mapWorkers[3].status = 'breach';
      }
      SG.components.Toast.show('Offline Breach Simulated', 'W-04 moved into 15m Crane 3 danger ring.', 'danger');
    }
  }

  async function simulateStepBack() {
    if (SG.api.online) {
      await SG.api.simulateTwin('step_back', 'Zone 04 Crane 3');
    }
    if (state.twin) state.twin.breach_active = false;
    if (state.mapWorkers[3]) {
      state.mapWorkers[3].x = 0.78; state.mapWorkers[3].y = 0.24; state.mapWorkers[3].status = 'safe';
    }
    SG.components.Toast.show('Safe Step-Back Verified', 'Worker W-04 exited 30m Crane 3 swing zone.', 'success');
  }

  async function sendHydrationNudge() {
    var payload = {
      zone: 'Zone 04 Crane 3',
      category: 'hydration',
      message: 'Heat Index 31°C — 10-minute shaded hydration break dispatched to Zone 04 crew.'
    };
    if (SG.api.online) await SG.api.sendNudge(payload);
    state.logs.unshift({
      time: SG.util.shortTime(), lane: 'Positive Nudge', zone: payload.zone,
      event: payload.message, status: 'Delivered', tone: 'safe'
    });
    renderScreen('analytics');
    SG.components.Toast.show('Hydration Nudge Sent', payload.message, 'success');
  }

  async function askRagAssistant() {
    var input = SG.dom.get('ragQueryInput');
    var box = SG.dom.get('ragAnswerBox');
    var question = input ? input.value.trim() : '';
    if (!question || !box) return;

    SG.dom.toggle(box, 'is-hidden', false);
    box.innerHTML = '<em>Querying BOCW Act 1996 &amp; OSHA 1926 rulebooks...</em>';
    var res = await SG.api.askRules(question, state.highlightedZone || 'Zone 04 Crane 3');
    var cites = (res.citations || []).map(function (c) {
      return '<span class="pill pill--primary" style="margin-right:6px;margin-top:6px;display:inline-block;">' + SG.util.escapeHtml(c.code) + '</span>';
    }).join('');
    box.innerHTML =
      '<div><strong>Answer (' + SG.util.escapeHtml(res.provider || 'mock') + '):</strong> ' + SG.util.escapeHtml(res.answer) + '</div>' +
      (cites ? '<div style="margin-top:6px;">' + cites + '</div>' : '');
  }

  function createNewPermit() {
    var type = (SG.dom.get('ptwTypeInput') || {}).value || SG.data.permitTypes[0];
    var zone = (SG.dom.get('ptwZoneInput') || {}).value || SG.data.permitZones[0];
    state.permits.unshift({
      id: 'PTW-' + state.nextPermit++,
      title: type + ' — ' + zone,
      detail: 'Authorized by Site Supervisor • Geofence active on Digital Twin',
      status: 'ACTIVE', tone: 'teal'
    });
    renderScreen('permits');
    SG.dom.toggle(SG.dom.get('newPermitForm'), 'is-hidden', true);
    SG.components.Toast.show('Permit issued & synced', type + ' authorized for ' + zone + '.', 'success');
  }

  function regenerateTbtBriefing() {
    state.tbtIndex += 1;
    SG.dom.setHTML('tbtContentBox', SG.api.getBriefing(state.tbtIndex));
    SG.components.Toast.show('Toolbox Talk updated', 'Fresh 5-minute briefing generated.', 'info');
  }

  function copyTbtBriefing() {
    var text = (SG.dom.get('tbtContentBox') || {}).innerText || '';
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(function () {});
    SG.components.Toast.show('Briefing copied', 'Toolbox Talk copied to clipboard.', 'success');
  }

  async function addCrowdReport() {
    if (SG.api.online) {
      var fd = new FormData();
      fd.append('title', 'Worker reported hazard at Area C');
      fd.append('description', 'Exposed electrical junction cover near the north trench walkway.');
      fd.append('zone', 'AREA C');
      fd.append('source', 'Telegram Safety Bot');
      fd.append('reporter_tag', 'Anonymous (#842)');
      fd.append('severity', 'warning');
      var created = await SG.api.createHazard(fd);
      if (created) {
        if (!state.crowdReports.some(function (r) { return String(r.id) === String(created.id); })) {
          state.crowdReports.unshift(created);
        }
        renderScreen('alerts');
        SG.components.Toast.show('Field report synced', 'Saved to backend & broadcast live.', 'warn');
        return;
      }
    }
    state.crowdReports.unshift({
      id: 'cr-' + Date.now(), source: 'Telegram Safety Bot', tone: 'primary',
      time: SG.util.shortTime(), title: 'Worker reported hazard at Area C',
      note: 'Exposed electrical junction cover near the north trench walkway.',
      reporter: 'Anonymous (#842)', zone: 'AREA C', status: ''
    });
    renderScreen('alerts');
    SG.components.Toast.show('Field report logged', 'New worker hazard report added from Area C.', 'warn');
  }

  async function verifyReport(reportId) {
    var report = state.crowdReports.find(function (item) { return String(item.id) === String(reportId); });
    if (!report) return;
    report.status = 'Crew Dispatched';
    if (SG.api.online && /^\d+$/.test(String(reportId))) {
      await SG.api.verifyHazard(reportId);
    }
    renderScreen('alerts');
    SG.components.Toast.show('Hazard verified', 'Safety crew dispatched to ' + report.zone + '.', 'success');
  }

  function focusZone(zone) {
    switchTab('overview');
    state.highlightedZone = zone;
    clearTimeout(state.highlightTimer);
    state.highlightTimer = setTimeout(function () { state.highlightedZone = null; }, 6000);
    SG.components.Toast.show('Focused on ' + zone, 'Highlighting zone on Digital Twin.', 'info');
  }

  function submitVoiceNote() {
    var input = SG.dom.get('voiceNoteInput');
    var text = input ? input.value.trim() : '';
    if (!text) return;
    var log = { time: SG.util.shortTime(), lane: 'Voice Note', zone: 'Supervisor', event: text, status: 'Logged', tone: 'safe' };
    state.logs.unshift(log);
    var tbody = SG.dom.get('logsTableBody');
    if (tbody) tbody.insertAdjacentHTML('afterbegin', SG.components.LogRow.render(log));
    input.value = '';
    SG.components.Toast.show('Field note logged', 'Added to Analytics & Logs.', 'success');
  }

  function simulateVoiceDictation() {
    var input = SG.dom.get('voiceNoteInput');
    if (input) input.value = 'Inspected Area C trench barricades and briefed the crane signalman.';
    SG.components.Toast.show('Voice transcribed', 'Review the note and click Log.', 'info');
  }

  function filterLogsTable() {
    var input = SG.dom.get('logSearchInput');
    var query = input ? input.value.toLowerCase() : '';
    document.querySelectorAll('#logsTableBody tr').forEach(function (row) {
      row.style.display = row.textContent.toLowerCase().indexOf(query) !== -1 ? '' : 'none';
    });
  }

  async function uploadConstructionVideo(file) {
    if (!file) return;
    var input = SG.dom.get('videoUploadInput');
    var zone = SG.dom.get('videoZoneInput');
    if (file.size > 500 * 1024 * 1024) {
      SG.dom.setText('videoUploadStatus', 'That video exceeds the 500 MB upload limit.');
      if (input) input.value = '';
      return;
    }
    if (input) input.disabled = true;
    SG.dom.setText('videoUploadStatus', 'Uploading 0%…');
    try {
      var camera = await SG.api.uploadVideo(file, zone ? zone.value : '', function (percent) {
        SG.dom.setText('videoUploadStatus', 'Uploading ' + percent + '%…');
      });
      var mapped = SG.api.mapBackendCamera(camera, state.cameras.length);
      state.cameras.unshift(mapped);
      renderScreen('cameras');
      SG.dom.setText('videoUploadStatus', 'Video analysis running in ' + mapped.zone + '.');
      SG.components.Toast.show('Video added to camera feeds', 'The processed stream is available in the Cameras tab.', 'success');
      switchTab('cameras');
    } catch (error) {
      SG.dom.setText('videoUploadStatus', error && error.message ? error.message : 'Video upload failed.');
      SG.components.Toast.show('Video upload failed', error && error.message ? error.message : 'Could not start video analysis.', 'danger');
    } finally {
      if (input) { input.disabled = false; input.value = ''; }
    }
  }

  function handleWsEvent(eventType, data) {
    if (!data) return;
    if (eventType === 'twin_update') {
      state.twin = data;
      if (data.workers && data.workers.length) {
        state.mapWorkers = data.workers.map(function (w, i) {
          var prev = state.mapWorkers[i] || {};
          return {
            tag: w.tag, role: w.role || 'worker', x: w.x, y: w.y,
            vx: w.vx || 0, vy: w.vy || 0, status: w.status || 'safe',
            trail: prev.trail || []
          };
        });
      }
    } else if (eventType === 'alert') {
      var mapped = SG.api.mapBackendAlert(data);
      if (!state.alerts.some(function (a) { return String(a.id) === String(mapped.id); })) {
        state.alerts.unshift(mapped);
        if (state.alerts.length > 25) state.alerts.pop();
        renderScreen('overview');
        renderScreen('alerts');
      }
      if (mapped.cameraId) {
        var camera = state.cameras.find(function (item) { return Number(item.backendId) === Number(mapped.cameraId); });
        if (camera) {
          camera.status = mapped.severity;
          camera.badgeTone = mapped.severity === 'danger' ? 'danger' : 'warning';
          camera.badge = mapped.severity === 'danger' ? 'SAFETY ALERT' : 'REVIEW REQUIRED';
          camera.footer = 'Alert detected • ' + camera.zone;
          renderScreen('cameras');
        }
      }
    } else if (eventType === 'alert_updated') {
      var target = state.alerts.find(function (a) { return String(a.id) === String(data.id); });
      if (target) {
        if (data.legal_clause) target.legalClause = data.legal_clause;
        if (data.legal_explanation) target.legalExplanation = data.legal_explanation;
        if (typeof data.acknowledged === 'boolean') target.acknowledged = data.acknowledged;
        renderScreen('alerts');
        renderScreen('overview');
      }
    } else if (eventType === 'near_miss') {
      state.logs.unshift({
        time: SG.util.shortTime(), lane: 'Fast Lane', zone: data.zone || 'Zone 04',
        event: 'Near-miss: ' + data.worker_tag + ' within ' + data.distance_m + 'm of ' + data.machinery_id + ' (TTC ' + data.ttc_seconds + 's)',
        status: 'Alerted', tone: 'danger'
      });
      renderScreen('analytics');
    } else if (eventType === 'hazard') {
      var h = SG.api.mapBackendHazard(data);
      var existing = state.crowdReports.find(function (r) { return String(r.id) === String(h.id); });
      if (existing) {
        existing.status = h.status || existing.status;
      } else if (h.title) {
        state.crowdReports.unshift(h);
      }
      renderScreen('alerts');
    }
  }

  function updateClock() { SG.dom.setText('liveIstClock', SG.util.clockIST()); }

  function startTicker() {
    function setLine() {
      var feeds = state.cctvEnabled ? 'All feeds streaming' : 'Feeds paused';
      var mode = SG.api.online ? 'Backend Connected (:8000)' : 'Offline Demo Mode';
      SG.dom.setText('liveLogStream', (state.team.workforce || 142) + ' workers on site • ' + feeds + ' • ' + mode);
    }
    setLine();
    setInterval(setLine, 15000);
  }

  function bindEvents() {
    document.addEventListener('click', function (event) {
      if (event.target.id === 'pdfReportModal') { SG.components.PdfReport.close(); return; }
      var tab = event.target.closest('.tab-btn');
      if (tab) { switchTab(tab.dataset.tab); return; }

      var control = event.target.closest('[data-action]');
      if (!control) return;
      var action = control.dataset.action;

      if (action === 'toggle-voice-guide') toggleVoiceGuide();
      else if (action === 'toggle-theme') SG.components.Theme.toggle();
      else if (action === 'open-camera') openCameraViewer(control.dataset.cameraIndex);
      else if (action === 'close-camera-viewer') closeCameraViewer();
      else if (action === 'camera-previous') stepCameraViewer(-1);
      else if (action === 'camera-next') stepCameraViewer(1);
      else if (action === 'toggle-evac') toggleEvacuationMode();
      else if (action === 'open-pdf') SG.components.PdfReport.open(state);
      else if (action === 'close-pdf') SG.components.PdfReport.close();
      else if (action === 'print-pdf') SG.components.PdfReport.print(state.site);
      else if (action === 'reset-map') { state.highlightedZone = null; SG.components.Toast.show('Map reset', 'Showing full site view.', 'info'); }
      else if (action === 'inspect-camera') switchTab('cameras');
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
      else if (action === 'broadcast-tbt') SG.components.Toast.show('Briefing sent', 'Delivered to sector foremen.', 'success');
      else if (action === 'simulate-dictation') simulateVoiceDictation();
      else if (action === 'log-note') submitVoiceNote();
      else if (action === 'trigger-breach') triggerDemoBreach();
      else if (action === 'simulate-step-back') simulateStepBack();
      else if (action === 'send-hydration-nudge') sendHydrationNudge();
      else if (action === 'ask-rag') askRagAssistant();
      else if (action === 'dispatch-emergency') {
        control.textContent = 'Emergency Team Dispatched ✓';
        control.className = 'btn btn-success btn-sm';
        SG.components.Toast.show('Emergency team en route', 'Site medic dispatched to Sector 3.', 'danger');
      }
    });

    document.addEventListener('change', function (event) {
      var target = event.target;
      if (target.id === 'videoUploadInput' && target.files && target.files[0]) uploadConstructionVideo(target.files[0]);
      else if (target.classList.contains('cctv-sync-toggle')) syncCctvToggle(target.checked);
      else if (target.classList.contains('night-sync-toggle')) syncNightToggle(target.checked);
      else if (target.id === 'overlayPermitsToggle') state.showPermitsOverlay = target.checked;
      else if (target.id === 'overlayCraneToggle') state.showCraneRadius = target.checked;
      else if (target.id === 'overlayEvacToggle') toggleEvacuationMode(target.checked);
      else if (target.id === 'siteSelector') {
        state.site = target.value;
        SG.components.Toast.show('Site switched', 'Loaded telemetry for ' + target.value + '.', 'info');
      } else if (target.id === 'voiceGuideLanguage') {
        document.documentElement.lang = target.value === 'en' ? 'en' : 'hi';
        if (state.voiceGuideEnabled) speakScreenGuide(state.activeTab);
      }
    });

    document.addEventListener('keyup', function (event) {
      if (event.target.id === 'logSearchInput') filterLogsTable();
      if (event.target.id === 'ragQueryInput' && event.key === 'Enter') askRagAssistant();
    });

    document.addEventListener('keydown', function (event) {
      var viewer = SG.dom.get('cameraViewer');
      var viewerOpen = viewer && !viewer.classList.contains('is-hidden');
      if (viewerOpen && event.key === 'Escape') { closeCameraViewer(); return; }
      if (viewerOpen && event.key === 'ArrowLeft') { event.preventDefault(); stepCameraViewer(-1); return; }
      if (viewerOpen && event.key === 'ArrowRight') { event.preventDefault(); stepCameraViewer(1); return; }
      if (event.key === 'Escape' && SG.components.PdfReport.isOpen()) SG.components.PdfReport.close();
    });

    var viewerImage = SG.dom.get('cameraViewerImage');
    var viewerPlaceholder = SG.dom.get('cameraViewerPlaceholder');
    if (viewerImage && viewerPlaceholder) {
      viewerImage.addEventListener('load', function () {
        viewerImage.dataset.feedState = 'loaded';
        viewerImage.dataset.snapshotLoading = 'false';
        viewerPlaceholder.textContent = 'Connecting to processed feed…';
        SG.dom.toggle(viewerPlaceholder, 'is-hidden', true);
      });
      viewerImage.addEventListener('error', function () {
        viewerImage.dataset.feedState = 'error';
        viewerImage.dataset.snapshotLoading = 'false';
        viewerPlaceholder.textContent = 'Feed not available yet. Retrying…';
        SG.dom.toggle(viewerPlaceholder, 'is-hidden', false);
      });
    }
  }

  function animate(timestamp) {
    state.frameCount += 1;
    if (state.activeTab === 'overview') SG.components.DigitalTwin.draw(state, timestamp);
    if (state.activeTab === 'overview' || state.activeTab === 'cameras') SG.components.CameraFeeds.draw(state, timestamp);
    requestAnimationFrame(animate);
  }

  async function init() {
    var health = await SG.api.checkHealth();
    updateBackendBadge(!!health);

    var results = await Promise.all([
      SG.api.getCameras(), SG.api.getAlerts(), SG.api.getPermits(), SG.api.getLogs(),
      SG.api.getCrowdReports(), SG.api.getTeam(), SG.api.getMapWorkers(),
      SG.api.getTwinLive(), SG.api.getLeaderboard(), SG.api.getAnalyticsSummary()
    ]);
    state.cameras = results[0];
    state.alerts = results[1];
    state.permits = results[2];
    state.logs = results[3];
    state.crowdReports = results[4];
    state.team = results[5];
    state.mapWorkers = results[6];
    state.twin = results[7];
    state.leaderboard = results[8] || [];
    state.analytics = results[9];

    if (state.analytics && state.analytics.team_safety_score) {
      state.team.score = state.analytics.team_safety_score;
      state.team.workforce = state.analytics.workforce || 142;
    }

    renderAll();
    SG.api.startLiveSnapshotRefresh();
    SG.components.Theme.init();
    bindEvents();
    updateClock();
    setInterval(updateClock, 1000);
    startTicker();
    applyNightMode(false);

    SG.api.connectWebSocket(handleWsEvent, updateBackendBadge);

    SG.api.startAlertStream(function (alert) {
      state.alerts.unshift(alert);
      if (state.alerts.length > 15) state.alerts.pop();
      renderScreen('overview');
      renderScreen('alerts');
      renderScreen('analytics');
    }, 15000);

    requestAnimationFrame(animate);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
