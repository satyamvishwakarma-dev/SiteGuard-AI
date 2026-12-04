(function () {
  window.SG = window.SG || {};

  SG.config = {
    apiBase: window.SITEGUARD_API_URL || 'http://localhost:8000',
    wsUrl: window.SITEGUARD_WS_URL || 'ws://localhost:8000/ws/events'
  };

  SG.util = SG.util || {};
  SG.util.clone = function (value) { return JSON.parse(JSON.stringify(value)); };

  SG.util.escapeHtml = function (value) {
    return String(value == null ? '' : value).replace(/[&<>'"]/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char];
    });
  };

  SG.util.clockIST = function (date) {
    var d = date ? new Date(date) : new Date();
    var time = d.toLocaleTimeString('en-IN', {
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'Asia/Kolkata'
    });
    return time + ' IST';
  };

  SG.util.shortTime = function (date) {
    return (date ? new Date(date) : new Date()).toLocaleTimeString('en-IN', {
      hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata'
    });
  };

  SG.api = {
    online: false,
    _ws: null,
    _wsRetryTimer: null
  };

  function respond(value) {
    return new Promise(function (resolve) { setTimeout(function () { resolve(SG.util.clone(value)); }, 30); });
  }

  async function request(path, options) {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 4500);
    try {
      var res = await fetch(SG.config.apiBase + path, Object.assign({ signal: controller.signal }, options || {}));
      clearTimeout(timer);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      SG.api.online = true;
      return await res.json();
    } catch (err) {
      clearTimeout(timer);
      throw err;
    }
  }

  function mapBackendCamera(cam, idx) {
    var local = (SG.data.cameras && SG.data.cameras[idx]) || {};
    var status = cam.status || 'safe';
    var isVideo = cam.source_type === 'video' || String(cam.source || '').indexOf('upload://') === 0;
    var badgeTone = status === 'danger' ? 'danger' : (status === 'warning' ? 'warning' : 'safe');
    var badge = isVideo
      ? (status === 'danger' ? 'SAFETY ALERT' : (status === 'warning' ? 'REVIEW REQUIRED' : 'VIDEO • PPE UNVERIFIED'))
      : (status === 'danger' ? 'CRITICAL ALARM' : (status === 'warning' ? 'HEIGHT WARNING' : 'PPE: COMPLIANT'));
    return {
      id: cam.code || String(cam.id),
      backendId: cam.id,
      sourceType: cam.source_type || 'camera',
      isVideo: isVideo,
      name: cam.name,
      short: (cam.code || ('CAM-0' + (idx + 1))).toUpperCase(),
      zone: cam.zone,
      status: status,
      is_active: cam.is_active,
      night_mode: cam.night_mode,
      mode: cam.night_mode ? 'Night' : 'Day',
      badge: isVideo ? badge : (local.badge || badge),
      badgeTone: isVideo ? (status === 'safe' ? 'warning' : badgeTone) : (local.badgeTone || badgeTone),
      footer: isVideo ? ('Uploaded video • ' + cam.zone) : (local.footer || ('Live Fast Lane stream • ' + cam.zone)),
      fps: Math.round(cam.fps || 30) + ' FPS • Live',
      canvas: local.canvas || ('camCanvas' + (idx + 1)),
      streamUrl: SG.config.apiBase + '/api/snapshot/' + cam.id,
      mjpegUrl: SG.config.apiBase + '/api/stream/' + cam.id
    };
  }

  function mapBackendAlert(a) {
    return {
      id: String(a.id),
      cameraId: a.camera_id || null,
      type: a.alert_type || 'PPE violation',
      severity: a.severity || 'warning',
      title: a.title,
      zone: a.zone || 'Site',
      time: a.created_at ? SG.util.clockIST(a.created_at) : SG.util.clockIST(),
      acknowledged: !!a.acknowledged,
      badge: a.severity === 'danger' ? 'CRITICAL VIOLATION' : 'WARNING • LIVE',
      detail: a.detail || 'Fast Lane detection verified.',
      legalClause: a.legal_clause || null,
      legalExplanation: a.legal_explanation || null,
      recommendedAction: a.recommended_action || null,
      actionTaken: a.action_taken || 'Supervisor notified',
      audioUrl: a.audio_url ? (a.audio_url.indexOf('http') === 0 ? a.audio_url : SG.config.apiBase + a.audio_url) : null
    };
  }

  function mapBackendHazard(h) {
    return {
      id: String(h.id),
      source: h.source || 'Field Bot',
      tone: h.severity === 'danger' ? 'danger' : (h.severity === 'warning' ? 'warning' : 'primary'),
      time: h.created_at ? SG.util.shortTime(h.created_at) : SG.util.shortTime(),
      title: h.title,
      note: h.description || '',
      reporter: h.reporter_tag || 'Anonymous',
      zone: h.zone || 'AREA C',
      status: h.status || (h.verified ? 'Crew Dispatched' : ''),
      photoUrl: h.photo_url ? (SG.config.apiBase + h.photo_url) : null
    };
  }

  SG.api.mapBackendCamera = mapBackendCamera;
  SG.api.mapBackendAlert = mapBackendAlert;
  SG.api.mapBackendHazard = mapBackendHazard;

  SG.api.checkHealth = async function () {
    try {
      var data = await request('/api/health');
      SG.api.online = true;
      return data;
    } catch (e) {
      SG.api.online = false;
      return null;
    }
  };

  SG.api.getCameras = async function () {
    try {
      var cams = await request('/api/cameras');
      return cams.map(mapBackendCamera);
    } catch (e) {
      return respond(SG.data.cameras);
    }
  };

  SG.api.patchCamera = async function (cameraId, payload) {
    try {
      return await request('/api/cameras/' + encodeURIComponent(cameraId), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch (e) { return null; }
  };

  SG.api.toggleCameraStream = async function (cameraId, start) {
    try {
      return await request('/api/cameras/' + encodeURIComponent(cameraId) + (start ? '/start' : '/stop'), { method: 'POST' });
    } catch (e) { return null; }
  };

  SG.api.uploadVideo = function (file, zone, onProgress) {
    return new Promise(function (resolve, reject) {
      var form = new FormData();
      form.append('file', file);
      form.append('zone', zone || 'Uploaded video');
      var xhr = new XMLHttpRequest();
      xhr.open('POST', SG.config.apiBase + '/api/cameras/upload');
      xhr.upload.onprogress = function (event) {
        if (event.lengthComputable && onProgress) onProgress(Math.round(event.loaded / event.total * 100));
      };
      xhr.onload = function () {
        var body = null;
        try { body = JSON.parse(xhr.responseText); } catch (e) {}
        if (xhr.status >= 200 && xhr.status < 300 && body) {
          SG.api.online = true;
          resolve(body);
        } else {
          reject(new Error((body && body.detail) || ('Upload failed (HTTP ' + xhr.status + ')')));
        }
      };
      xhr.onerror = function () { reject(new Error('Could not reach the SiteGuard backend.')); };
      xhr.onabort = function () { reject(new Error('Video upload was cancelled.')); };
      xhr.send(form);
    });
  };

  SG.api.getAlerts = async function () {
    try {
      var list = await request('/api/alerts?limit=25');
      return list.map(mapBackendAlert);
    } catch (e) {
      return respond(SG.data.alerts);
    }
  };

  SG.api.ackAlert = async function (alertId) {
    try {
      return await request('/api/alerts/' + encodeURIComponent(alertId) + '/ack', { method: 'POST' });
    } catch (e) { return null; }
  };

  SG.api.getNearMisses = async function () {
    try { return await request('/api/near-misses?limit=15'); }
    catch (e) { return []; }
  };

  SG.api.getTwinLive = async function () {
    try { return await request('/api/twin/live'); }
    catch (e) { return null; }
  };

  SG.api.simulateTwin = async function (scenario, zone) {
    try {
      return await request('/api/twin/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenario: scenario, zone: zone || 'Zone 04 Crane 3' })
      });
    } catch (e) { return null; }
  };

  SG.api.getLeaderboard = async function () {
    try { return await request('/api/teams/leaderboard'); }
    catch (e) { return null; }
  };

  SG.api.sendNudge = async function (payload) {
    try {
      return await request('/api/nudges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch (e) { return null; }
  };

  SG.api.getCrowdReports = async function () {
    try {
      var list = await request('/api/hazards');
      return list.map(mapBackendHazard);
    } catch (e) {
      return respond(SG.data.crowdReports);
    }
  };

  SG.api.createHazard = async function (formData) {
    try {
      var h = await request('/api/hazards', { method: 'POST', body: formData });
      return mapBackendHazard(h);
    } catch (e) { return null; }
  };

  SG.api.verifyHazard = async function (hazardId) {
    try {
      var h = await request('/api/hazards/' + encodeURIComponent(hazardId) + '/verify', { method: 'POST' });
      return mapBackendHazard(h);
    } catch (e) { return null; }
  };

  SG.api.askRules = async function (question, zone) {
    try {
      return await request('/api/rules/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: question, zone: zone || null })
      });
    } catch (e) {
      // Offline fallback using local SG.data.rules
      var q = (question || '').toLowerCase();
      var matchKey = Object.keys(SG.data.rules).find(function (k) {
        return q.indexOf(k.toLowerCase().split(' ')[0]) !== -1;
      }) || 'Work at height';
      var r = SG.data.rules[matchKey];
      return {
        question: question,
        provider: 'offline-cache',
        answer: r.id + ': ' + r.text + ' Recommended Action: ' + r.action,
        citations: [{ id: matchKey, code: r.id, title: matchKey, summary: r.text, action: r.action, score: 0.9 }]
      };
    }
  };

  SG.api.getVoiceTest = async function (lang, text) {
    try {
      var qs = '?lang=' + encodeURIComponent(lang || 'hi') + (text ? '&text=' + encodeURIComponent(text) : '');
      var res = await request('/api/voice/test' + qs);
      return res && res.audio_url ? (SG.config.apiBase + res.audio_url) : null;
    } catch (e) { return null; }
  };

  SG.api.getAnalyticsSummary = async function () {
    try { return await request('/api/analytics/summary'); }
    catch (e) { return null; }
  };

  SG.api.generatePdfReport = async function (siteName) {
    try {
      var qs = siteName ? ('?site_name=' + encodeURIComponent(siteName)) : '';
      var res = await request('/api/reports/generate' + qs, { method: 'POST' });
      if (res && res.download_url) {
        res.full_download_url = SG.config.apiBase + res.download_url;
      }
      return res;
    } catch (e) { return null; }
  };

  SG.api.getPermits = function () { return respond(SG.data.permits); };
  SG.api.getLogs = function () { return respond(SG.data.logs); };
  SG.api.getTeam = function () { return respond(SG.data.teamScore); };
  SG.api.getMapWorkers = function () { return respond(SG.data.mapWorkers); };
  SG.api.getBriefing = function (index) { return SG.data.briefings[index % SG.data.briefings.length]; };

  SG.api.startLiveSnapshotRefresh = function (intervalMs) {
    if (SG.api._snapshotRefreshTimer) return;
    SG.api._snapshotRefreshTimer = window.setInterval(function () {
      if (document.visibilityState === 'hidden') return;
      document.querySelectorAll('img[data-live-snapshot="true"][data-snapshot-url]').forEach(function (image) {
        if (image.dataset.snapshotLoading === 'true') return;
        var bounds = image.getBoundingClientRect();
        if (bounds.bottom <= 0 || bounds.top >= window.innerHeight || bounds.right <= 0 || bounds.left >= window.innerWidth) return;
        var url = image.dataset.snapshotUrl;
        if (!url) return;
        image.dataset.snapshotLoading = 'true';
        var separator = url.indexOf('?') === -1 ? '?' : '&';
        image.src = url + separator + 't=' + Date.now();
      });
    }, intervalMs || 900);
  };

  SG.api.connectWebSocket = function (onEvent, onStatusChange) {
    if (SG.api._ws) {
      try { SG.api._ws.close(); } catch (e) {}
    }
    try {
      var ws = new WebSocket(SG.config.wsUrl);
      SG.api._ws = ws;
      ws.onopen = function () {
        SG.api.online = true;
        if (onStatusChange) onStatusChange(true);
      };
      ws.onmessage = function (ev) {
        try {
          var parsed = JSON.parse(ev.data);
          if (onEvent) onEvent(parsed.event, parsed.data);
        } catch (e) {}
      };
      ws.onclose = function () {
        if (onStatusChange) onStatusChange(false);
        clearTimeout(SG.api._wsRetryTimer);
        SG.api._wsRetryTimer = setTimeout(function () {
          SG.api.connectWebSocket(onEvent, onStatusChange);
        }, 6000);
      };
      ws.onerror = function () {
        try { ws.close(); } catch (e) {}
      };
    } catch (e) {
      if (onStatusChange) onStatusChange(false);
    }
  };

  SG.api.createAlert = function (template, id) {
    var alert = SG.util.clone(template);
    alert.id = String(id);
    alert.time = SG.util.clockIST();
    alert.acknowledged = false;
    alert.badge = alert.severity === 'danger' ? 'NEW CRITICAL' : 'NEW WARNING';
    alert.detail = (SG.data.rules[alert.type] || {}).text || 'Rule check triggered.';
    alert.actionTaken = 'Supervisor notified';
    return alert;
  };

  SG.api.startAlertStream = function (onAlert, intervalMs) {
    var interval = intervalMs || 15000;
    var nextId = 100;
    return setInterval(function () {
      if (SG.api.online) return; // When backend WebSocket is live, skip offline mock generator
      var template = SG.data.alertPool[nextId % SG.data.alertPool.length];
      onAlert(SG.api.createAlert(template, nextId++));
    }, interval);
  };
})();
