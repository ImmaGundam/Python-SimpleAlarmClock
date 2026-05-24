'use strict';

let _settingsLoaded = false;
let _settingsLoadingPromise = null;

const SETTINGS_FALLBACK_HTML = `<div id="settings-panel">
  <div class="settings-card">
    <div class="settings-header">
      <h2>Settings</h2>
      <button class="close-btn" onclick="closeSettings()">✕</button>
    </div>

    <div class="setting-group">
      <span class="setting-label">Display</span>
      <div class="display-settings-grid">
        <div class="display-setting-item">
          <div class="toggle-row">
            <span class="toggle-label-text">Military Time (24h)</span>
            <label class="toggle">
              <input type="checkbox" id="military" onchange="settingChanged()">
              <span class="slider-track"></span>
            </label>
          </div>
        </div>
        <div class="display-setting-item">
          <div class="toggle-row">
            <span class="toggle-label-text">Show Date</span>
            <label class="toggle">
              <input type="checkbox" id="showDate" checked onchange="settingChanged()">
              <span class="slider-track"></span>
            </label>
          </div>
        </div>
        <div class="display-setting-item">
          <div class="toggle-row">
            <span class="toggle-label-text">Hide Icon</span>
            <label class="toggle">
              <input type="checkbox" id="hideIcon" onchange="toggleIconVisibility()">
              <span class="slider-track"></span>
            </label>
          </div>
        </div>
        <div class="display-setting-item">
          <div class="toggle-row">
            <span class="toggle-label-text">Disable Animations</span>
            <label class="toggle">
              <input type="checkbox" id="disableJS" onchange="toggleAnimations()">
              <span class="slider-track"></span>
            </label>
          </div>
        </div>
        <div class="display-setting-item" id="browser-notifications-item">
          <div class="toggle-row">
            <span class="toggle-label-text">Browser Notifications</span>
            <label class="toggle">
              <input type="checkbox" id="browserNotifications" onchange="handleBrowserNotificationsToggle(this)">
              <span class="slider-track"></span>
            </label>
          </div>
        </div>
      </div>
    </div>

    <div class="setting-group">
      <span class="setting-label">Theme</span>
      <div class="theme-grid" id="themeGrid"></div>
      <div class="theme-settings-grid">
        <div class="theme-setting-item theme-setting-item--select">
          <div class="setting-group setting-group--compact setting-group--theme-select">
            <span class="setting-label">Theme Animation</span>
            <select id="themeAnimation" onchange="applyThemeAnimation(this.value)">
              <option value="soft">Soft Drift</option>
              <option value="aurora">Aurora Sweep</option>
              <option value="pulse">Glass Pulse</option>
              <option value="shimmer">Shimmer Grain</option>
            </select>
          </div>
        </div>
        <div class="theme-setting-item theme-setting-item--full">
          <div class="opacity-row">
            <span class="toggle-label-text">Animation Speed</span>
            <div class="opacity-controls">
              <input type="range" id="animationSpeed" min="0" max="200" step="1" value="100" oninput="applyAnimationSpeed(this.value)">
              <span class="opacity-value" id="animationSpeedValue">100%</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="setting-group">
      <span class="setting-label">Font</span>
      <div class="font-settings-grid">
        <div class="font-setting-item font-setting-item--select">
          <select id="font" onchange="applyFont(this.value)">
            <option value="'DM Sans', sans-serif">DM Sans (Default)</option>
            <option value="'Segoe UI', sans-serif">Segoe UI</option>
            <option value="Arial, sans-serif">Arial</option>
            <option value="Verdana, sans-serif">Verdana</option>
            <option value="Tahoma, sans-serif">Tahoma</option>
            <option value="Georgia, serif">Georgia</option>
            <option value="'Times New Roman', serif">Times New Roman</option>
            <option value="'Courier New', monospace">Courier New</option>
            <option value="'JetBrains Mono', monospace">JetBrains Mono</option>
          </select>
        </div>
        <div class="font-setting-item font-setting-item--zoom">
          <div class="opacity-row">
            <span class="toggle-label-text">Clock Zoom</span>
            <div class="opacity-controls">
              <input type="range" id="uiZoom" min="80" max="140" step="1" value="100" oninput="applyUiZoom(this.value)">
              <span class="opacity-value" id="uiZoomValue">100%</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="setting-group setting-group--alarm-sound">
      <span class="setting-label">Alarm Sound</span>
      <div class="alarm-sound-grid">
        <div class="alarm-sound-main">
          <select id="sound" onchange="settingChanged()">
            <option value="alarm1">Standard Alarm</option>
            <option value="alarm2">Digital Alarm</option>
            <option value="alarm3">Classic Alarm</option>
            <option value="gentle">Gentle Chime</option>
            <option value="beep">Simple Beep</option>
            <option value="buzzer">Buzzer</option>
            <option value="custom">📁 Custom File…</option>
          </select>
          <button class="file-btn" id="customFileBtn" onclick="browseSound()" style="display:none;">
            📂 Browse for sound file
          </button>
          <div id="custom-sound-name"></div>
        </div>
        <div class="btn-preview-row">
          <button class="btn-preview" onclick="previewSound()">▶ Preview</button>
          <button class="btn-preview" onclick="stopPreview()">■ Stop</button>
        </div>
      </div>
    </div>

    <div class="setting-group setting-group--advanced">
      <span class="setting-label">Advanced</span>
      <div class="advanced-settings-grid">
        <div class="advanced-setting-item advanced-setting-item--wide">
          <div class="opacity-row">
            <span class="toggle-label-text">Window Opacity</span>
            <div class="opacity-controls">
              <input type="range" id="windowOpacity" min="20" max="100" step="1" value="100" oninput="applyWindowOpacity(this.value)">
              <span class="opacity-value" id="opacityValue">100%</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="setting-group" id="wake-group">
      <span class="setting-label">Wake from Sleep</span>
      <button class="wake-btn" id="wake-btn" onclick="handleWakeBtn()">
        <span class="wake-btn-os" id="wake-btn-os">⏳ Detecting...</span>
        <span class="wake-btn-status" id="wake-btn-status"></span>
      </button>
    </div>

    <div class="settings-footer">
      <a href="https://SimpleAlarmClock.com" target="_blank">SimpleAlarmClock.com</a>
      <div class="settings-footer-version">Web - Version 1.3.2</div>
    </div>
  </div>
</div>
<input type="file" id="fileInput" accept="audio/*" style="display:none" onchange="handleCustomFile(this)">

`;

function _attachSettingsListeners() {
  const panel = document.getElementById('settings-panel');
  if (panel && !panel.__wgBound) {
    panel.__wgBound = true;
    panel.addEventListener('click', function (e) {
      if (e.target === this) closeSettings();
    });
  }

  if (!document.__wgSettingsEscBound) {
    document.__wgSettingsEscBound = true;
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        const p = document.getElementById('settings-panel');
        if (p && p.classList.contains('open')) closeSettings();
      }
    });
  }

  const soundSel = document.getElementById('sound');
  if (soundSel && !soundSel.__wgBound) {
    soundSel.__wgBound = true;
    soundSel.addEventListener('change', function () {
      const btn = document.getElementById('customFileBtn');
      if (btn) btn.style.display = this.value === 'custom' ? 'flex' : 'none';
      state.sound = this.value;
      saveState();
    });
  }
}

function _injectSettingsMarkup(html) {
  const existing = document.getElementById('settings-panel');
  if (existing) {
    _settingsLoaded = true;
    _attachSettingsListeners();
    return;
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const panel = doc.getElementById('settings-panel');
  const fileInput = doc.getElementById('fileInput');

  if (!panel) {
    throw new Error('settings markup missing #settings-panel');
  }

  document.body.appendChild(document.importNode(panel, true));

  if (fileInput && !document.getElementById('fileInput')) {
    document.body.appendChild(document.importNode(fileInput, true));
  }

  _settingsLoaded = true;
  _attachSettingsListeners();
}

function _injectFallbackSettingsMarkupDirect() {
  if (document.getElementById('settings-panel')) {
    _settingsLoaded = true;
    _attachSettingsListeners();
    return;
  }

  const host = document.createElement('div');
  host.innerHTML = SETTINGS_FALLBACK_HTML.trim();
  const panel = host.querySelector('#settings-panel');
  const fileInput = host.querySelector('#fileInput');

  if (!panel) {
    throw new Error('fallback settings markup missing #settings-panel');
  }

  document.body.appendChild(panel);
  if (fileInput && !document.getElementById('fileInput')) {
    document.body.appendChild(fileInput);
  }

  _settingsLoaded = true;
  _attachSettingsListeners();
}

function _loadViaFetch(url) {
  if (!window.fetch) return Promise.reject(new Error('fetch unavailable'));
  return fetch(url).then(function (res) {
    if (!res.ok) throw new Error('fetch failed');
    return res.text();
  });
}

function _loadViaXHR(url) {
  return new Promise(function (resolve, reject) {
    try {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', url, true);
      xhr.onreadystatechange = function () {
        if (xhr.readyState !== 4) return;
        if ((xhr.status >= 200 && xhr.status < 300) || xhr.status === 0) {
          resolve(xhr.responseText);
        } else {
          reject(new Error('xhr failed'));
        }
      };
      xhr.onerror = function () { reject(new Error('xhr error')); };
      xhr.send();
    } catch (e) {
      reject(e);
    }
  });
}

function _loadViaIframe(url) {
  return new Promise(function (resolve, reject) {
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.src = url;

    iframe.onload = function () {
      try {
        const doc = iframe.contentDocument;
        const html = doc && doc.body ? doc.body.innerHTML : '';
        iframe.remove();
        if (!html) throw new Error('iframe returned empty document');
        resolve(html);
      } catch (e) {
        try { iframe.remove(); } catch (_) {}
        reject(e);
      }
    };

    iframe.onerror = function () {
      try { iframe.remove(); } catch (_) {}
      reject(new Error('iframe failed'));
    };

    document.body.appendChild(iframe);
  });
}

function ensureSettingsLoaded() {
  if (_settingsLoaded) return Promise.resolve();
  if (_settingsLoadingPromise) return _settingsLoadingPromise;

  const url = 'ui/pages/settings.html';
  _settingsLoadingPromise = _loadViaFetch(url)
    .catch(function () { return _loadViaXHR(url); })
    .catch(function () { return _loadViaIframe(url); })
    .catch(function () { return SETTINGS_FALLBACK_HTML; })
    .then(function (html) {
      try {
        _injectSettingsMarkup(html);
      } catch (err) {
        _injectFallbackSettingsMarkupDirect();
      }
    })
    .catch(function () {
      _settingsLoadingPromise = null;
      _injectFallbackSettingsMarkupDirect();
    });

  return _settingsLoadingPromise;
}

async function openSettings() {
  let panel = document.getElementById('settings-panel');

  try {
    await ensureSettingsLoaded();
  } catch (e) {
    console.error('Unable to load settings markup', e);
  }

  panel = document.getElementById('settings-panel');
  if (!panel) {
    try {
      _injectFallbackSettingsMarkupDirect();
      panel = document.getElementById('settings-panel');
    } catch (e) {
      console.error('Unable to build fallback settings markup', e);
    }
  }

  if (!panel) {
    if (typeof showToast === 'function') showToast('Unable to open settings');
    return;
  }

  try {
    buildThemeGrid();
  } catch (e) {
    console.error('Unable to build theme grid', e);
  }

  try {
    loadSettingsUI();
  } catch (e) {
    console.error('Unable to load settings state', e);
  }

  panel.classList.add('open');
}

function closeSettings() {
  const panel = document.getElementById('settings-panel');
  if (panel) panel.classList.remove('open');
  stopPreview();
}

function buildThemeGrid() {
  const grid = document.getElementById('themeGrid');
  if (!grid) return;
  grid.innerHTML = '';
  const activeKey = resolveThemeKey(state.theme);
  Object.entries(THEMES).forEach(function (entry) {
    const key = entry[0];
    const t = entry[1];
    const el = document.createElement('div');
    el.className = 'theme-swatch' + (key === activeKey ? ' active' : '');
    el.setAttribute('data-label', t.label);
    el.setAttribute('data-theme-key', key);
    el.style.background = 'linear-gradient(135deg, ' + t.swatch[0] + ', ' + t.swatch[1] + ')';
    el.onclick = function () { applyTheme(key); };
    grid.appendChild(el);
  });
}

function settingChanged() {
  const military = document.getElementById('military');
  const showDate = document.getElementById('showDate');
  const sound = document.getElementById('sound');
  state.military = !!(military && military.checked);
  state.showDate = !!(showDate && showDate.checked);
  if (sound) state.sound = sound.value;
  saveState();
}

function loadSettingsUI() {
  const setChecked = function (id, value) {
    const el = document.getElementById(id);
    if (el) el.checked = !!value;
  };
  setChecked('military', state.military);
  setChecked('showDate', state.showDate);
  setChecked('disableJS', state.disableJS);
  setChecked('hideIcon', !!state.hideIcon);
  setChecked('browserNotifications', !!state.browserNotifications);

  const fontSel = document.getElementById('font');
  if (fontSel) {
    Array.from(fontSel.options).forEach(function (opt) {
      if (opt.value === state.font) fontSel.value = opt.value;
    });
  }

  const uiZoomSlider = document.getElementById('uiZoom');
  const uiZoomLabel = document.getElementById('uiZoomValue');
  if (uiZoomSlider) uiZoomSlider.value = state.uiZoom ?? 100;
  if (uiZoomLabel) uiZoomLabel.textContent = (state.uiZoom ?? 100) + '%';

  const sound = document.getElementById('sound');
  if (sound) sound.value = state.sound;
  const customBtn = document.getElementById('customFileBtn');
  if (customBtn) customBtn.style.display = state.sound === 'custom' ? 'flex' : 'none';

  const themeAnim = document.getElementById('themeAnimation');
  if (themeAnim) themeAnim.value = state.themeAnimation || 'soft';

  const winOpacity = Math.round((state.windowOpacity ?? 1) * 100);
  const winSlider = document.getElementById('windowOpacity');
  const winLabel = document.getElementById('opacityValue');
  if (winSlider) winSlider.value = winOpacity;
  if (winLabel) winLabel.textContent = winOpacity + '%';

  const animSlider = document.getElementById('animationSpeed');
  const animLabel = document.getElementById('animationSpeedValue');
  if (animSlider) animSlider.value = state.animationSpeed ?? 100;
  if (animLabel) animLabel.textContent = (state.animationSpeed ?? 100) + '%';

  if (state.customSoundName) {
    const customName = document.getElementById('custom-sound-name');
    if (customName) customName.textContent = '📄 ' + state.customSoundName;
  }

  if (window.WGBrowserNotifications?.syncSettingsUI) window.WGBrowserNotifications.syncSettingsUI();
  if (typeof initWakeGroup === 'function') initWakeGroup();
  _attachSettingsListeners();
}

function browseSound() {
  const fileInput = document.getElementById('fileInput');
  if (fileInput) fileInput.click();
}

function handleCustomFile(input) {
  const file = input && input.files ? input.files[0] : null;
  if (!file) return;
  state.customSoundURL = URL.createObjectURL(file);
  state.customSoundName = file.name;
  const customName = document.getElementById('custom-sound-name');
  if (customName) customName.textContent = '📄 ' + file.name;
  state.sound = 'custom';
  saveState();
}

function previewSound() {
  stopPreview();
  const sound = document.getElementById('sound');
  const s = sound ? sound.value : state.sound;

  if (s === 'custom' && state.customSoundURL) {
    previewAudio.src = state.customSoundURL;
    previewAudio.loop = true;
    previewAudio.play().catch(function () {});
    return;
  }

  if (['alarm1','alarm2','alarm3','gentle','beep','buzzer'].includes(s)) {
    previewAudio.src = 'assets/sounds/' + s + '.mp3';
    previewAudio.loop = true;
    previewAudio.play().catch(function () {
      previewAudio.loop = false;
      playSynthSound(s);
    });
    return;
  }

  playSynthSound(s);
}

function stopPreview() {
  previewAudio.pause();
  previewAudio.currentTime = 0;
  previewAudio.loop = false;
  stopSound();
}

async function initWakeGroup() {
  const wakeGroup = document.getElementById('wake-group');
  if (!window.electronAPI) {
    if (wakeGroup) wakeGroup.style.display = 'none';
    return;
  }
  _wakePlatform = await window.electronAPI.getPlatform();
  _renderWakeBtn(true);
  const status = await window.electronAPI.checkWakeScheduler();
  _wakeInstalled = status.installed;
  _renderWakeBtn(false);
}

async function handleWakeBtn() {
  if (!window.electronAPI) return;
  if (!_wakeInstalled) {
    _renderWakeBtn(true);
    try {
      const result = await window.electronAPI.setupWakeScheduler();
      if (result.ok) {
        _wakeInstalled = true;
        showToast('Wake scheduler installed');
      } else {
        showToast('Setup failed: ' + result.message);
        _renderWakeBtn(false);
        return;
      }
    } catch (e) {
      showToast('Error: ' + e.message);
      _renderWakeBtn(false);
      return;
    }
  }

  try {
    await window.electronAPI.openWakeDocs();
  } catch (e) {
    showToast('Could not open docs');
  }
}

function _renderWakeBtn(loading) {
  const btn = document.getElementById('wake-btn');
  const osSpan = document.getElementById('wake-btn-os');
  const statusSpan = document.getElementById('wake-btn-status');
  if (!btn || !osSpan || !statusSpan) return;

  if (loading) {
    btn.disabled = true;
    osSpan.textContent = '⏳ Detecting...';
    statusSpan.textContent = 'Checking scheduler status';
    return;
  }

  const map = WAKE_OS_LABELS[_wakePlatform] || { icon: '💻', label: 'Desktop OS' };
  osSpan.textContent = map.icon + ' ' + map.label;
  statusSpan.textContent = _wakeInstalled ? 'Installed — open power settings' : 'Install helper and open power settings';
  btn.disabled = false;
}
