// Environment flags supplied by the active host hook.
const _env = window.WG_ENV || {};
const hostMode = (_env.hostMode || 'web').toLowerCase();
const pywebviewBridge = _env.pywebviewBridge || null;
const isElectron = !!_env.isElectron;
const isCapacitor = !!_env.isCapacitor;
const isPywebview = !!_env.isPywebview;
const isPywebviewShellHost = !!_env.isPywebviewShellHost;
const isNativeApp = !!_env.isNativeApp;
const isPythonDesktopApp = !!_env.isPythonDesktopApp;
const Plugins = _env.Plugins || {};
const LocalNotifications = _env.LocalNotifications || null;
const Preferences = _env.Preferences || null;

function handleBrowserNotificationsToggle(input) {
  if (window.WGBrowserNotifications?.handleToggle) {
    return window.WGBrowserNotifications.handleToggle(input);
  }
  if (input) input.checked = false;
}

// State
let state = {
  military: false,
  showDate: true,
  theme: 'light',
  font: "'DM Sans', sans-serif",
  sound: 'alarm1',
  disableJS: false,
  customSoundURL: null,
  customSoundName: null,
  windowOpacity: 1.0,
  hideIcon: false,
  browserNotifications: false,
  animationSpeed: 100,
  themeAnimation: 'soft',
  uiZoom: 100
};

window.WGAppState = {
  get() {
    return state;
  },
  save() {
    return saveState();
  }
};

let alarmSet = false;
let alarmTime = null;
let scheduledNotificationId = null;
let audio = new Audio();
let previewAudio = new Audio();
let animationsDisabled = false;
let backendPlatformInfo = null;

// Theme map
const THEMES = {
  "Light": { file: "ui/css/themes/light.css", dark: false, label: "Light", swatch: ["#e9eef5", "#cfd9e6"] },
  "Dark": { file: "ui/css/themes/dark.css", dark: true, label: "Dark", swatch: ["#2c2c2e", "#1c1c1e"] },
  "dark": { file: "ui/css/themes/blue-glass.css", dark: true, label: "Blue Glass", swatch: ["#0f2027", "#2c5364"] },
  "red": { file: "ui/css/themes/crimson.css", dark: true, label: "Crimson", swatch: ["#2b0000", "#220022"] },
  "pinklight": { file: "ui/css/themes/pink.css", dark: false, label: "Pink", swatch: ["#ffd6ec", "#ffeaf6"] },
  "pinkdark": { file: "ui/css/themes/rose-dark.css", dark: true, label: "Rose Dark", swatch: ["#5c0030", "#1f0010"] },
  "rainbowlight": { file: "ui/css/themes/rainbow.css", dark: false, label: "Rainbow", swatch: ["#ffadad", "#9bf6ff"] },
  "rainbowdark": { file: "ui/css/themes/neon-dark.css", dark: true, label: "Neon Dark", swatch: ["#2a0050", "#003d4a"] },
  "forest": { file: "ui/css/themes/forest.css", dark: true, label: "Forest", swatch: ["#1a3a1a", "#2d5a2d"] },
  "ocean": { file: "ui/css/themes/ocean.css", dark: true, label: "Ocean", swatch: ["#00172f", "#00a0dd"] },
  "sand": { file: "ui/css/themes/sand.css", dark: false, label: "Sand", swatch: ["#f5e6c8", "#e8d5a0"] },
  "midnight": { file: "ui/css/themes/midnight.css", dark: true, label: "Midnight", swatch: ["#080820", "#0d0d2e"] },
};

function resolveThemeKey(key) {
  return THEMES[key] ? key : 'dark';
}


function applyTheme(key) {
  key = resolveThemeKey(key);
  const t = THEMES[key];
  state.theme = key;
  saveState();
  const link = document.getElementById('theme-css');
  if (link && link.getAttribute('href') !== t.file) link.setAttribute('href', t.file);
  document.body.style.removeProperty('background');
  document.body.setAttribute('data-theme-key', key);
  document.querySelectorAll('.theme-swatch').forEach(el => el.classList.remove('active'));
  const active = document.querySelector(`.theme-swatch[data-theme-key="${key}"]`);
  if (active) active.classList.add('active');
  setMotionVars();
}

function setMotionVars() {
  const speed = Math.max(0, Math.min(200, Number(state.animationSpeed ?? 100)));
  const speedFactor = speed <= 0 ? 0.001 : speed / 100;
  const durationFactor = speed <= 0 ? 999999 : 1 / speedFactor;
  const intensity = 0.72 + Math.min(speed, 200) / 200 * 0.58;
  document.documentElement.style.setProperty('--anim-speed-factor', speedFactor.toFixed(3));
  document.documentElement.style.setProperty('--anim-duration-factor', durationFactor.toFixed(3));
  document.documentElement.style.setProperty('--anim-intensity', intensity.toFixed(3));
}

function setThemeAnimationProfile(mode) {
  const profiles = {
    soft:    { before: 0.90, after: 0.18 },
    aurora:  { before: 0.95, after: 0.28 },
    pulse:   { before: 0.75, after: 0.75 },
    shimmer: { before: 0.82, after: 0.45 }
  };
  const profile = profiles[mode] || profiles.soft;
  document.documentElement.style.setProperty('--fx-before-static-opacity', String(profile.before));
  document.documentElement.style.setProperty('--fx-after-static-opacity', String(profile.after));
}

function applyThemeAnimation(mode) {
  state.themeAnimation = mode || 'soft';
  document.body.setAttribute('data-theme-animation', state.themeAnimation);
  setThemeAnimationProfile(state.themeAnimation);
  setMotionVars();
  saveState();
}


function applyAnimationSpeed(val) {
  const v = Math.max(0, Math.min(200, Number(val)));
  state.animationSpeed = v;
  const label = document.getElementById('animationSpeedValue');
  if (label) label.textContent = v + '%';
  const slider = document.getElementById('animationSpeed');
  if (slider && String(slider.value) !== String(v)) slider.value = v;
  setMotionVars();
  if (!state.disableJS) {
    document.body.classList.toggle('anim-speed-zero', v === 0);
  }
  saveState();
}

function toggleIconVisibility() {
  const chk = document.getElementById('hideIcon');
  if (chk) state.hideIcon = !!chk.checked;
  document.querySelectorAll('[data-app-icon]').forEach((icon) => {
    icon.classList.toggle('is-hidden', !!state.hideIcon);
    icon.setAttribute('aria-hidden', state.hideIcon ? 'true' : 'false');
  });
  saveState();
}

function applyFont(font) {
  state.font = font;
  document.body.style.fontFamily = font;
  saveState();
}

function applyUiZoom(val) {
  const v = Math.max(80, Math.min(140, Number(val)));
  state.uiZoom = v;
  document.documentElement.style.setProperty('--ui-zoom-factor', (v / 100).toFixed(3));
  const label = document.getElementById('uiZoomValue');
  if (label) label.textContent = v + '%';
  const slider = document.getElementById('uiZoom');
  if (slider && String(slider.value) !== String(v)) slider.value = v;
  saveState();
}

const DAYS   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function updateClock() {
  const now = new Date();
  let h = now.getHours();
  const m = String(now.getMinutes()).padStart(2,'0');
  const s = String(now.getSeconds()).padStart(2,'0');
  let timeStr;
  if (state.military) {
    timeStr = String(h).padStart(2,'0') + ':' + m + ':' + s;
  } else {
    const suffix = h >= 12 ? ' PM' : ' AM';
    h = h % 12 || 12;
    timeStr = h + ':' + m + ':' + s + suffix;
  }
  document.getElementById('clock').textContent = timeStr;
  if (state.showDate) {
    const dateEl = document.getElementById('date-display');
    dateEl.textContent = DAYS[now.getDay()] + ', ' + MONTHS[now.getMonth()] + ' ' + now.getDate();
    dateEl.style.display = '';
  } else {
    document.getElementById('date-display').style.display = 'none';
  }

  if (alarmSet && alarmTime) {
    const nowStr = String(now.getHours()).padStart(2,'0') + ':' +
                   String(now.getMinutes()).padStart(2,'0') + ':' +
                   String(now.getSeconds()).padStart(2,'0');
    if (nowStr === alarmTime) triggerAlarm();
  }
}
setInterval(updateClock, 1000);
updateClock();

function getNextOccurrence(timeString) {
  const [hh, mm, ss] = timeString.split(':').map(Number);
  const now = new Date();
  const fire = new Date();
  fire.setHours(hh, mm, ss || 0, 0);
  if (fire <= now) fire.setDate(fire.getDate() + 1);
  return fire;
}

function updateAlarmModeNote() {
  const note = document.getElementById('alarm-mode-note');
  if (!note) return;

  note.classList.remove('warning', 'ok');

  if (backendPlatformInfo) {
    const bits = [backendPlatformInfo.display_name || 'Python backend'];
    if (backendPlatformInfo.distro_name && backendPlatformInfo.distro_name !== backendPlatformInfo.display_name) {
      bits.push(backendPlatformInfo.distro_name);
    }
    note.textContent = `Python backend detected: ${bits.join(' · ')}.`;
    note.classList.add('ok');
    return;
  }

  if (isNativeApp) {
    note.textContent = 'Capacitor/native runtime detected.';
    note.classList.add('ok');
    return;
  }

  note.textContent = 'Browser mode detected.';
  note.classList.add('warning');
}

async function loadPlatformInfoFromPython() {
  if (!isPythonDesktopApp) return;
  try {
    if (pywebviewBridge?.api?.get_platform_info) backendPlatformInfo = await pywebviewBridge.api.get_platform_info();
    updateAlarmModeNote();
  } catch (e) {
    console.warn('Failed to load Python platform info', e);
  }
}

window.addEventListener('pywebviewready', loadPlatformInfoFromPython);

async function scheduleNativeAlarm(timeString) {
  if (!isNativeApp || !LocalNotifications) return;
  try {
    await LocalNotifications.requestPermissions();
    if (LocalNotifications.checkExactNotificationSetting) {
      const exact = await LocalNotifications.checkExactNotificationSetting();
      if (exact?.value !== 'granted' && LocalNotifications.changeExactNotificationSetting) {
        await LocalNotifications.changeExactNotificationSetting();
      }
    }
  } catch (e) {}

  const fireAt = getNextOccurrence(timeString);
  scheduledNotificationId = Date.now() % 2147483000;
  try {
    await LocalNotifications.schedule({
      notifications: [{
        id: scheduledNotificationId,
        title: 'Alarm Clock',
        body: 'Your alarm is going off.',
        schedule: { at: fireAt, allowWhileIdle: true },
        sound: 'beep.wav',
        smallIcon: 'ic_stat_icon_config_sample',
        channelId: 'alarm-clock',
        extra: { alarmTime: timeString }
      }]
    });
  } catch (e) {
    console.warn('Failed to schedule native alarm', e);
  }
}

async function cancelNativeAlarm() {
  if (!isNativeApp || !LocalNotifications || !scheduledNotificationId) return;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: scheduledNotificationId }] });
  } catch (e) {}
  scheduledNotificationId = null;
}


// Host wake lock bridge
function setWakeLock(active, timeStr) {
  if (window.electronAPI && window.electronAPI.alarmActive) {
    window.electronAPI.alarmActive(active, timeStr || null);
  }
}

// Scheduler launch listener
if (window.electronAPI && window.electronAPI.onSchedulerAlarm) {
  window.electronAPI.onSchedulerAlarm(() => {
    console.log('[scheduler] Wake event received');
    setTimeout(() => {
      if (!document.getElementById('main-card').classList.contains('ringing')) {
        triggerAlarm();
      }
    }, 800);
  });
}
function alarmAction() {
  const btn = document.getElementById('alarmButton');
  if (!alarmSet) {
    const timeInput = document.getElementById('alarmTime').value;
    if (!timeInput) { showToast('Please select a time first'); return; }
    const parts = timeInput.split(':');
    alarmTime = parts[0].padStart(2,'0') + ':' + (parts[1]||'00').padStart(2,'0') + ':' + (parts[2]||'00').padStart(2,'0');
    alarmSet = true;
    btn.textContent = '🔔 Cancel Alarm';
    btn.classList.add('armed');
    document.getElementById('alarm-status').textContent = '⏰ Alarm set for ' + formatAlarmDisplay(alarmTime);
    scheduleNativeAlarm(alarmTime);
    setWakeLock(true, alarmTime);
  } else {
    cancelAlarm();
  }
}

function formatAlarmDisplay(t) {
  const [h, m] = t.split(':').map(Number);
  if (state.military) return String(h).padStart(2,'0') + ':' + String(m).padStart(2,'0');
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return h12 + ':' + String(m).padStart(2,'0') + ' ' + suffix;
}

function triggerAlarm() {
  const ringingDisplayTime = alarmTime ? formatAlarmDisplay(alarmTime) : '';
  alarmSet = false;
  alarmTime = null;
  scheduledNotificationId = null;
  document.getElementById('alarmButton').textContent = '■ Stop Alarm';
  document.getElementById('alarmButton').classList.add('armed');
  document.getElementById('alarmButton').onclick = stopAlarm;
  document.getElementById('alarm-status').textContent = '🔔 ALARM!';
  document.getElementById('main-card').classList.add('ringing');
  playSound();
  if (!isNativeApp && window.WGBrowserNotifications?.notifyAlarm) {
    window.WGBrowserNotifications.notifyAlarm({ alarmTime: ringingDisplayTime });
  }
}

function stopAlarm() {
  stopSound();
  document.getElementById('main-card').classList.remove('ringing');
  document.getElementById('alarmButton').textContent = 'Set Alarm';
  document.getElementById('alarmButton').classList.remove('armed');
  document.getElementById('alarmButton').onclick = alarmAction;
  document.getElementById('alarm-status').textContent = '';
  setWakeLock(false);
  if (window.WGBrowserNotifications?.closeNotification) window.WGBrowserNotifications.closeNotification();
}

function cancelAlarm() {
  alarmSet = false;
  alarmTime = null;
  cancelNativeAlarm();
  document.getElementById('alarmButton').textContent = 'Set Alarm';
  document.getElementById('alarmButton').classList.remove('armed');
  document.getElementById('alarm-status').textContent = '';
  setWakeLock(false);
  if (window.WGBrowserNotifications?.closeNotification) window.WGBrowserNotifications.closeNotification();
}

const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;
let alarmInterval = null;

function getAudioCtx() {
  if (!audioCtx) audioCtx = new AudioCtx();
  return audioCtx;
}

function beepPattern(frequencies, duration, gap) {
  stopSound();
  const ctx = getAudioCtx();
  let t = ctx.currentTime;
  let i = 0;
  function doBeep() {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.connect(g); g.connect(ctx.destination);
    osc.frequency.value = frequencies[i % frequencies.length];
    g.gain.setValueAtTime(0.4, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.start(t); osc.stop(t + duration);
    t += duration + gap; i++;
  }
  doBeep();
  alarmInterval = setInterval(doBeep, (duration + gap) * 1000);
}

function playSound() {
  const s = state.sound;
  const soundFiles = {
    alarm1: 'assets/sounds/alarm1.mp3',
    alarm2: 'assets/sounds/alarm2.mp3',
    alarm3: 'assets/sounds/alarm3.mp3',
    gentle: 'assets/sounds/gentle.mp3',
    beep:   'assets/sounds/beep.mp3',
    buzzer: 'assets/sounds/buzzer.mp3',
  };
  if (s === 'custom' && state.customSoundURL) {
    audio.src = state.customSoundURL; audio.loop = true; audio.play().catch(()=>{});
    return;
  }
  if (soundFiles[s]) {
    audio.src = soundFiles[s];
    audio.loop = true;
    audio.play().catch(() => playSynthSound(s));
    return;
  }
  playSynthSound(s);
}

function playSynthSound(s) {
  stopSound();
  if      (s === 'alarm1')  beepPattern([880, 660],           0.15, 0.05);
  else if (s === 'alarm2')  beepPattern([1200, 1200, 1200],   0.08, 0.08);
  else if (s === 'alarm3')  beepPattern([440, 550, 660, 550], 0.2,  0.05);
  else if (s === 'gentle')  beepPattern([523, 659, 784],      0.4,  0.2);
  else if (s === 'beep')    beepPattern([1000],               0.1,  0.4);
  else if (s === 'buzzer')  beepPattern([120, 100],           0.3,  0.05);
}

function stopSound() {
  audio.pause(); audio.currentTime = 0;
  if (alarmInterval) { clearInterval(alarmInterval); alarmInterval = null; }
}

function winMinimize() {
  if (window.electronAPI) { window.electronAPI.minimize(); return; }
  if (!isPythonDesktopApp) return;
  try { pywebviewBridge?.api?.window_action('minimize'); } catch (e) {}
}

function winMaximize() {
  if (window.electronAPI) { window.electronAPI.toggleMaximize(); return; }
  if (!isPythonDesktopApp) return;
  try { pywebviewBridge?.api?.window_action('toggle_maximize'); } catch (e) {}
}

function winClose() {
  if (window.electronAPI) { window.electronAPI.close(); return; }
  if (!isPythonDesktopApp) return;
  try { pywebviewBridge?.api?.window_action('close'); } catch (e) {}
}

function applyWindowOpacity(val) {
  const v = Math.max(20, Math.min(100, Number(val)));
  state.windowOpacity = v / 100;
  document.documentElement.style.setProperty('--window-opacity', state.windowOpacity);
  const label = document.getElementById('opacityValue');
  if (label) label.textContent = v + '%';

  if (isElectron && window.electronAPI?.setWindowOpacity) {
    window.electronAPI.setWindowOpacity(state.windowOpacity);
  } else {
    document.body.style.opacity = state.windowOpacity;
  }
  saveState();
}

function toggleAnimations(forceValue) {
  const el = document.getElementById('disableJS');
  const next = (typeof forceValue === 'boolean') ? forceValue : (el ? !!el.checked : !!state.disableJS);
  animationsDisabled = next;
  state.disableJS = next;

  document.body.classList.toggle('animations-disabled', animationsDisabled);
  document.body.classList.toggle('anim-speed-zero', !animationsDisabled && (state.animationSpeed ?? 100) === 0);

  if (animationsDisabled) {
    let style = document.getElementById('no-motion-style');
    if (!style) {
      style = document.createElement('style');
      style.id = 'no-motion-style';
      style.textContent = `
        * {
          animation: none !important;
          transition: none !important;
        }
      `;
      document.head.appendChild(style);
    }
  } else {
    const style = document.getElementById('no-motion-style');
    if (style) style.remove();
  }

  saveState();
}

async function saveState() {
  const toSave = {...state, customSoundURL: null};
  localStorage.setItem('alarmState', JSON.stringify(toSave));
  if (Preferences) {
    try { await Preferences.set({ key: 'alarmState', value: JSON.stringify(toSave) }); } catch (e) {}
  }
}

async function loadState() {
  try {
    if (Preferences) {
      const pref = await Preferences.get({ key: 'alarmState' });
      if (pref.value) Object.assign(state, JSON.parse(pref.value));
      else {
        const raw = localStorage.getItem('alarmState');
        if (raw) Object.assign(state, JSON.parse(raw));
      }
    } else {
      const raw = localStorage.getItem('alarmState');
      if (raw) Object.assign(state, JSON.parse(raw));
    }
  } catch(e) {}
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2200);
}

async function initNativeBits() {
  if (!isNativeApp) return;
  try {
    if (Plugins.StatusBar?.setStyle) {
      await Plugins.StatusBar.setStyle({ style: THEMES[state.theme]?.dark ? 'DARK' : 'LIGHT' });
    }
  } catch (e) {}

  if (LocalNotifications?.createChannel) {
    try {
      await LocalNotifications.createChannel({
        id: 'alarm-clock',
        name: 'Alarm Clock',
        description: 'Alarm notifications',
        importance: 5,
        visibility: 1,
        sound: 'beep.wav',
        vibration: true,
        lights: true
      });
    } catch (e) {}
  }

  if (LocalNotifications?.addListener) {
    LocalNotifications.addListener('localNotificationReceived', () => {
      if (!document.getElementById('main-card').classList.contains('ringing')) triggerAlarm();
    });
    LocalNotifications.addListener('localNotificationActionPerformed', () => {
      if (!document.getElementById('main-card').classList.contains('ringing')) triggerAlarm();
    });
  }
}

async function init() {
  await loadState();
  applyTheme(state.theme);
  applyThemeAnimation(state.themeAnimation || 'soft');
  setMotionVars();

  if (isElectron && window.electronAPI?.setWindowOpacity) {
    window.electronAPI.setWindowOpacity(state.windowOpacity ?? 1.0);
  } else {
    document.body.style.opacity = state.windowOpacity ?? 1.0;
  }

  toggleIconVisibility();
  if (window.WGBrowserNotifications?.syncSettingsUI) window.WGBrowserNotifications.syncSettingsUI();
  applyAnimationSpeed(state.animationSpeed ?? 100);
  applyFont(state.font);
  applyUiZoom(state.uiZoom ?? 100);

  if (state.disableJS) {
    toggleAnimations(true);
  }

  await initNativeBits();
  await loadPlatformInfoFromPython();
  updateAlarmModeNote();

}


init();

