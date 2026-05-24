(function () {
  'use strict';

  const hostParams = new URLSearchParams(window.location.search);
  const hostMode = (hostParams.get('host') || '').toLowerCase();
  const parentPywebview = (() => {
    try {
      return window.parent && window.parent !== window ? window.parent.pywebview : null;
    } catch (e) {
      return null;
    }
  })();
  const pywebviewBridge = window.pywebview || parentPywebview || null;
  const isElectron = !!window.electronAPI;
  const isCapacitor = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const isPywebview = !!pywebviewBridge || hostMode === 'pywebview';
  const isPywebviewShellHost = hostMode === 'pywebview';
  const isNativeApp = isElectron || isCapacitor || isPywebview;
  const isPythonDesktopApp = isElectron || isPywebview;
  const Plugins = window.Capacitor?.Plugins || {};
  const LocalNotifications = Plugins.LocalNotifications;
  const Preferences = Plugins.Preferences;

  Object.assign(window, {
    hostParams,
    hostMode,
    parentPywebview,
    pywebviewBridge,
    isElectron,
    isCapacitor,
    isPywebview,
    isPywebviewShellHost,
    isNativeApp,
    isPythonDesktopApp,
    Plugins,
    LocalNotifications,
    Preferences
  });

  function injectDesktopCss() {
    if (!isPythonDesktopApp || isPywebviewShellHost) return;
    const href = 'dist/electron/titlebar.css';
    const existing = document.querySelector('link[data-wg-desktop-css]');
    if (existing) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.setAttribute('data-wg-desktop-css', '1');
    document.head.appendChild(link);
  }

  function applyEnvClasses() {
    if (!document.body) return;
    document.body.classList.toggle('in-browser', !isNativeApp);
    document.body.classList.toggle('native-app', isNativeApp);
    if (isElectron) document.body.classList.add('in-electron');
    injectDesktopCss();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyEnvClasses, { once: true });
  } else {
    applyEnvClasses();
  }

  function getHostImpl() {
    return window.WGHostImpl && typeof window.WGHostImpl === 'object' ? window.WGHostImpl : null;
  }

  async function loadPlatformInfoFromPython() {
    const hostImpl = getHostImpl();
    if (hostImpl?.getPlatformInfo) {
      try { return await hostImpl.getPlatformInfo(); } catch (e) { console.warn('WGHostImpl.getPlatformInfo failed', e); }
    }
    if (!isPythonDesktopApp) return null;
    const getInfo = async () => {
      try {
        if (pywebviewBridge?.api?.get_platform_info) return await pywebviewBridge.api.get_platform_info();
      } catch (e) {
        console.warn('Failed to load Python platform info', e);
      }
      return null;
    };
    if (pywebviewBridge?.api?.get_platform_info) return getInfo();
    return new Promise((resolve) => {
      let done = false;
      const finish = async () => {
        if (done) return;
        done = true;
        window.removeEventListener('pywebviewready', onReady);
        resolve(await getInfo());
      };
      const onReady = () => finish();
      window.addEventListener('pywebviewready', onReady, { once: true });
      setTimeout(() => finish(), 1200);
    });
  }

  async function scheduleNativeAlarm(timeString, getNextOccurrence) {
    const hostImpl = getHostImpl();
    if (hostImpl?.scheduleAlarm) {
      try { return await hostImpl.scheduleAlarm(timeString, getNextOccurrence); } catch (e) { console.warn('WGHostImpl.scheduleAlarm failed', e); }
    }
    if (!isNativeApp || !LocalNotifications || typeof getNextOccurrence !== 'function') return null;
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
    const id = Date.now() % 2147483000;
    try {
      await LocalNotifications.schedule({
        notifications: [{
          id,
          title: 'Alarm Clock',
          body: 'Your alarm is going off.',
          schedule: { at: fireAt, allowWhileIdle: true },
          sound: 'beep.wav',
          smallIcon: 'ic_stat_icon_config_sample',
          channelId: 'alarm-clock',
          extra: { alarmTime: timeString }
        }]
      });
      return id;
    } catch (e) {
      console.warn('Failed to schedule native alarm', e);
      return null;
    }
  }

  async function cancelNativeAlarm(notificationId) {
    const hostImpl = getHostImpl();
    if (hostImpl?.cancelAlarm) {
      try { return await hostImpl.cancelAlarm(notificationId); } catch (e) { console.warn('WGHostImpl.cancelAlarm failed', e); }
    }
    if (!isNativeApp || !LocalNotifications || !notificationId) return;
    try {
      await LocalNotifications.cancel({ notifications: [{ id: notificationId }] });
    } catch (e) {}
  }

  function setWakeLock(active, timeStr) {
    const hostImpl = getHostImpl();
    if (hostImpl?.setWakeLock) {
      try { return hostImpl.setWakeLock(active, timeStr); } catch (e) { console.warn('WGHostImpl.setWakeLock failed', e); }
    }
    if (window.electronAPI?.alarmActive) {
      window.electronAPI.alarmActive(active, timeStr || null);
    }
  }

  function initSchedulerAlarm(callback) {
    const hostImpl = getHostImpl();
    if (hostImpl?.onSchedulerAlarm) {
      try { return hostImpl.onSchedulerAlarm(callback); } catch (e) { console.warn('WGHostImpl.onSchedulerAlarm failed', e); }
    }
    if (window.electronAPI?.onSchedulerAlarm) {
      window.electronAPI.onSchedulerAlarm(callback);
    }
  }

  function windowAction(action) {
    const hostImpl = getHostImpl();
    if (hostImpl?.windowAction) {
      try { return hostImpl.windowAction(action); } catch (e) { console.warn('WGHostImpl.windowAction failed', e); }
    }
    if (isElectron) {
      if (action === 'minimize') return window.electronAPI?.minimize?.();
      if (action === 'toggle_maximize') return window.electronAPI?.toggleMaximize?.();
      if (action === 'close') return window.electronAPI?.close?.();
      return;
    }
    if (!isPythonDesktopApp) return;
    try { pywebviewBridge?.api?.window_action(action); } catch (e) {}
  }

  function winMinimize() { return windowAction('minimize'); }
  function winMaximize() { return windowAction('toggle_maximize'); }
  function winClose() { return windowAction('close'); }

  function applyWindowOpacity(opacity) {
    const hostImpl = getHostImpl();
    if (hostImpl?.applyWindowOpacity) {
      try { return hostImpl.applyWindowOpacity(opacity); } catch (e) { console.warn('WGHostImpl.applyWindowOpacity failed', e); }
    }
    if (isElectron && window.electronAPI?.setWindowOpacity) {
      window.electronAPI.setWindowOpacity(opacity);
    } else if (document.body) {
      document.body.style.opacity = opacity;
    }
  }

  async function saveState(stateToSave) {
    const hostImpl = getHostImpl();
    if (hostImpl?.saveState) {
      try { return await hostImpl.saveState(stateToSave); } catch (e) { console.warn('WGHostImpl.saveState failed', e); }
    }
    if (Preferences) {
      try { await Preferences.set({ key: 'alarmState', value: JSON.stringify(stateToSave) }); } catch (e) {}
    }
  }

  async function loadState() {
    const hostImpl = getHostImpl();
    if (hostImpl?.loadState) {
      try { return await hostImpl.loadState(); } catch (e) { console.warn('WGHostImpl.loadState failed', e); }
    }
    if (Preferences) {
      try {
        const pref = await Preferences.get({ key: 'alarmState' });
        return pref?.value ? JSON.parse(pref.value) : null;
      } catch (e) {}
    }
    return null;
  }

  async function initNativeBits(options) {
    const hostImpl = getHostImpl();
    if (hostImpl?.initNativeBits) {
      try { return await hostImpl.initNativeBits(options); } catch (e) { console.warn('WGHostImpl.initNativeBits failed', e); }
    }
    const opts = options || {};
    if (!opts.isNativeApp) return;
    try {
      if (Plugins.StatusBar?.setStyle) {
        await Plugins.StatusBar.setStyle({ style: opts.isDarkTheme ? 'DARK' : 'LIGHT' });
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

    if (LocalNotifications?.addListener && typeof opts.triggerAlarm === 'function') {
      LocalNotifications.addListener('localNotificationReceived', () => {
        if (!document.getElementById('main-card')?.classList.contains('ringing')) opts.triggerAlarm();
      });
      LocalNotifications.addListener('localNotificationActionPerformed', () => {
        if (!document.getElementById('main-card')?.classList.contains('ringing')) opts.triggerAlarm();
      });
    }
  }

  window.WGHostHooks = {
    loadPlatformInfoFromPython,
    scheduleNativeAlarm,
    cancelNativeAlarm,
    setWakeLock,
    initSchedulerAlarm,
    windowAction,
    winMinimize,
    winMaximize,
    winClose,
    applyWindowOpacity,
    saveState,
    loadState,
    initNativeBits
  };

  Object.assign(window, {
    loadPlatformInfoFromPython,
    scheduleNativeAlarm,
    cancelNativeAlarm,
    setWakeLock,
    winMinimize,
    winMaximize,
    winClose
  });
})();
