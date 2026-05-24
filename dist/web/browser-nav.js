(function () {
  'use strict';

  const isElectron = !!window.electronAPI;
  const isCapacitor = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const isPywebview = !!window.pywebview;
  const isNativeApp = isElectron || isCapacitor || isPywebview;
  const STORAGE_KEY = 'wgBrowserNavCollapsed';

  function safeReadCollapsed() {
    try { return localStorage.getItem(STORAGE_KEY) === '1'; } catch (_) { return false; }
  }

  function safeWriteCollapsed(collapsed) {
    try { localStorage.setItem(STORAGE_KEY, collapsed ? '1' : '0'); } catch (_) {}
  }

  const api = {
    mounted: false,
    ensure() {
      if (isNativeApp || this.mounted) return;
      if (!document.body) return;

      let nav = document.getElementById('browser-nav');
      if (!nav) {
        nav = document.createElement('nav');
        nav.id = 'browser-nav';
        nav.innerHTML = `
  <a class="nav-brand" href="https://simplealarmclock.com" target="_blank">
    <img class="nav-logo-image" id="browser-nav-icon" data-app-icon src="assets/clock.png" alt="Simple Alarm Clock icon">
    <span class="nav-title">Simple Alarm Clock</span>
  </a>
  <div class="nav-links">
    <a class="nav-link" href="https://webgeeks.dev" target="_blank">WebGeeks Labs</a>
    <a class="nav-link nav-link--icon" href="https://github.com/ImmaGundam/SimpleAlarmClock" target="_blank" aria-label="GitHub" title="GitHub">
      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82A7.53 7.53 0 0 1 8 3.8c.68 0 1.37.09 2.01.27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>
    </a>
    <button class="nav-toggle" id="browser-nav-toggle" type="button" aria-label="Hide navigation" title="Hide navigation">
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="M2.2 7.4 6 3.6l3.8 3.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </button>
  </div>`;
        document.body.insertBefore(nav, document.body.firstChild);
      }

      let peek = document.getElementById('browser-nav-peek');
      if (!peek) {
        peek = document.createElement('button');
        peek.id = 'browser-nav-peek';
        peek.type = 'button';
        peek.setAttribute('aria-label', 'Show navigation');
        peek.setAttribute('title', 'Show navigation');
        peek.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="M2.2 4.6 6 8.4l3.8-3.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        document.body.appendChild(peek);
      }

      this.mounted = true;
      this.bind();
      this.setCollapsed(safeReadCollapsed(), { persist: false });
      this.updateOffset();
      if (typeof window.toggleIconVisibility === 'function') {
        window.toggleIconVisibility();
      }
    },

    bind() {
      if (this._bound) return;
      this._bound = true;

      document.addEventListener('click', (event) => {
        const btn = event.target.closest('#browser-nav-toggle');
        if (!btn) return;
        event.preventDefault();
        this.toggle();
      });

      document.addEventListener('click', (event) => {
        const btn = event.target.closest('#browser-nav-peek');
        if (!btn) return;
        event.preventDefault();
        this.setCollapsed(false);
      });

      const bindHover = () => {
        const nav = document.getElementById('browser-nav');
        const peek = document.getElementById('browser-nav-peek');
        if (peek && !peek.__wgBound) {
          peek.__wgBound = true;
          peek.addEventListener('mouseenter', () => {
            if (document.body.classList.contains('nav-collapsed')) this.setPreviewOpen(true);
          });
          peek.addEventListener('focus', () => {
            if (document.body.classList.contains('nav-collapsed')) this.setPreviewOpen(true);
          });
        }
        if (nav && !nav.__wgBound) {
          nav.__wgBound = true;
          nav.addEventListener('mouseleave', () => {
            if (document.body.classList.contains('nav-collapsed')) this.setPreviewOpen(false);
          });
        }
      };
      bindHover();

      window.addEventListener('resize', () => this.updateOffset());
      window.addEventListener('orientationchange', () => this.updateOffset());
      window.addEventListener('load', () => this.updateOffset());
      document.addEventListener('fullscreenchange', () => setTimeout(() => this.updateOffset(), 60));
      document.addEventListener('webkitfullscreenchange', () => setTimeout(() => this.updateOffset(), 60));
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && document.body.classList.contains('nav-preview-open')) {
          this.setPreviewOpen(false);
        }
      });
    },

    setPreviewOpen(open) {
      const collapsed = document.body.classList.contains('nav-collapsed');
      document.body.classList.toggle('nav-preview-open', !!open && collapsed);
    },

    setCollapsed(collapsed, options) {
      const opts = options || {};
      document.body.classList.toggle('nav-collapsed', !!collapsed);
      if (!collapsed) {
        document.body.classList.remove('nav-preview-open');
      }
      const btn = document.getElementById('browser-nav-toggle');
      if (btn) {
        btn.setAttribute('aria-label', collapsed ? 'Show navigation' : 'Hide navigation');
        btn.setAttribute('title', collapsed ? 'Show navigation' : 'Hide navigation');
      }
      const peek = document.getElementById('browser-nav-peek');
      if (peek) {
        peek.setAttribute('aria-hidden', collapsed ? 'false' : 'true');
      }
      if (opts.persist !== false) safeWriteCollapsed(!!collapsed);
      this.updateOffset();
    },

    toggle() {
      this.setCollapsed(!document.body.classList.contains('nav-collapsed'));
    },

    updateOffset() {
      if (!document.body || !document.body.classList.contains('in-browser')) return;
      const nav = document.getElementById('browser-nav');
      if (!nav) return;
      const navHeight = Math.max(46, Math.ceil(nav.getBoundingClientRect().height || nav.offsetHeight || 46));
      document.documentElement.style.setProperty('--browser-nav-offset', navHeight + 'px');
    }
  };

  window.WGBrowserNav = api;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => api.ensure(), { once: true });
  } else {
    api.ensure();
  }
})();
