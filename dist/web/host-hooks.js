// Web host flags and body classes.
(function () {
  'use strict';
  window.WG_ENV = {
    hostMode: 'web',
    pywebviewBridge: null,
    isElectron: false,
    isCapacitor: false,
    isPywebview: false,
    isPywebviewShellHost: false,
    isNativeApp: false,
    isPythonDesktopApp: false,
    Plugins: {},
    LocalNotifications: null,
    Preferences: null
  };
  function applyClasses() {
    if (!document.body) return;
    document.body.classList.add('in-browser');
    document.body.classList.remove('native-app');
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyClasses, { once: true });
  } else {
    applyClasses();
  }
})();
