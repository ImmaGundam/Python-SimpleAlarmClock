(function () {
  'use strict';

  const supported = typeof window.Notification === 'function';
  let activeNotification = null;

  function getState() {
    if (window.WGAppState && typeof window.WGAppState.get === 'function') {
      return window.WGAppState.get();
    }
    return typeof window.state === 'object' && window.state ? window.state : null;
  }

  function saveSharedState() {
    if (window.WGAppState && typeof window.WGAppState.save === 'function') {
      return window.WGAppState.save();
    }
    if (typeof window.saveState === 'function') {
      return window.saveState();
    }
    return null;
  }

  function getToggle() {
    return document.getElementById('browserNotifications');
  }

  function getRow() {
    return document.getElementById('browser-notifications-item');
  }

  function isEnabled() {
    const state = getState();
    return !!(state && state.browserNotifications);
  }

  function isBackgroundContext() {
    const docHidden = typeof document.hidden === 'boolean' ? document.hidden : false;
    const noFocus = typeof document.hasFocus === 'function' ? !document.hasFocus() : false;
    return docHidden || noFocus;
  }

  function syncSettingsUI() {
    const row = getRow();
    const inBrowserHost = typeof window.isNativeApp === 'boolean' ? !window.isNativeApp : !(document.body && document.body.classList.contains('native-app'));
    const canShow = supported && inBrowserHost;
    if (row) row.style.display = canShow ? '' : 'none';

    const toggle = getToggle();
    if (toggle) {
      toggle.checked = canShow && isEnabled();
      toggle.disabled = !canShow;
    }
  }

  async function setEnabled(enabled) {
    const state = getState();
    if (!supported || !state) {
      if (window.showToast) window.showToast('Browser notifications are unavailable');
      if (state) state.browserNotifications = false;
      syncSettingsUI();
      return false;
    }

    if (enabled) {
      let permission = Notification.permission;
      if (permission === 'default') {
        try {
          permission = await Notification.requestPermission();
        } catch (e) {}
      }
      if (permission !== 'granted') {
        state.browserNotifications = false;
        saveSharedState();
        syncSettingsUI();
        if (window.showToast) window.showToast('Browser notifications were not granted');
        return false;
      }
    }

    state.browserNotifications = !!enabled;
    saveSharedState();
    syncSettingsUI();
    return !!enabled;
  }

  async function handleToggle(input) {
    const desired = !!(input && input.checked);
    const result = await setEnabled(desired);
    if (input) input.checked = result;
    return result;
  }

  function closeNotification() {
    if (!activeNotification) return;
    try { activeNotification.close(); } catch (e) {}
    activeNotification = null;
  }

  function notifyAlarm(details) {
    if (!supported || !isEnabled()) return;
    if (Notification.permission !== 'granted') return;
    if (!isBackgroundContext()) return;

    closeNotification();
    try {
      const notification = new Notification('Simple Alarm Clock', {
        body: details && details.alarmTime ? 'Alarm is ringing — ' + details.alarmTime : 'Alarm is ringing',
        icon: 'assets/clock.png',
        tag: 'simple-alarm-clock-web-alarm',
        renotify: true,
        requireInteraction: true,
        silent: true
      });
      notification.onclick = function () {
        try { window.focus(); } catch (e) {}
        try { notification.close(); } catch (e) {}
      };
      activeNotification = notification;
    } catch (e) {}
  }

  window.WGBrowserNotifications = {
    isSupported: function () { return supported; },
    syncSettingsUI: syncSettingsUI,
    handleToggle: handleToggle,
    setEnabled: setEnabled,
    notifyAlarm: notifyAlarm,
    closeNotification: closeNotification
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncSettingsUI, { once: true });
  } else {
    syncSettingsUI();
  }
})();
