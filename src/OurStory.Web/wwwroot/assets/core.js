(function () {
  'use strict';

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 配色切换：header 里的内联脚本已经定好初始值，这里负责手动切换和跟随系统 */
  const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const themeColors = {};
  document.querySelectorAll('meta[data-theme-color]').forEach((meta) => {
    themeColors[meta.dataset.themeColor] = meta.getAttribute('content');
  });

  const selector = document.getElementById('theme-mode');

  function applyMode(mode) {
    const resolved = mode === 'auto' ? (darkQuery.matches ? 'dark' : 'light') : mode;
    root.dataset.themeMode = mode;
    root.dataset.theme = resolved;
    selector.value = mode;
    document.querySelectorAll('meta[data-theme-color]').forEach((meta) => {
      meta.content = themeColors[resolved];
    });
  }

  function changeMode(mode) {
    applyMode(mode);
    try { localStorage.setItem('cc-color-mode', mode); } catch {}
  }

  applyMode(root.dataset.themeMode);
  const themeButton = document.querySelector('.theme-button');
  themeButton.addEventListener('click', () => {
    const apply = () => changeMode(root.dataset.theme === 'dark' ? 'light' : 'dark');
    if (window.shoreTheme) window.shoreTheme(themeButton, apply);
    else apply();
  });
  selector.addEventListener('change', () => changeMode(selector.value));
  darkQuery.addEventListener('change', () => {
    if (root.dataset.themeMode === 'auto') applyMode('auto');
  });

  const header = document.querySelector('.site-header');
  const toggle = header.querySelector('.menu-toggle');
  const menu = header.querySelector('.site-menu');

  function showMenu(open) {
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '收起菜单' : '更多功能');
  }

  function dismissMenu(event) {
    if (!menu.hidden && !header.contains(event.target)) showMenu(false);
  }

  toggle.addEventListener('click', () => showMenu(menu.hidden));
  document.addEventListener('pointerdown', dismissMenu);
  document.addEventListener('focusin', dismissMenu);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) {
      showMenu(false);
      toggle.focus();
    }
  });
  window.addEventListener('pageshow', () => showMenu(false));
  document.querySelector('.to-top').addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });

  const watchCovers = (scope) => {
    (scope || document).querySelectorAll('[data-cover]:not([data-cover-ready])').forEach((cover) => {
      cover.dataset.coverReady = '1';

      const image = cover.querySelector('img');
      if (!image) {
        cover.classList.add('is-ready');
        return;
      }

      const mark = (state) => cover.classList.add(state);

      if (image.complete) {
        mark(image.naturalWidth > 0 ? 'is-ready' : 'is-failed');
        return;
      }

      image.addEventListener('load', () => mark('is-ready'));
      image.addEventListener('error', () => mark('is-failed'));
    });
  };

  window.ccWatchCovers = watchCovers;
  watchCovers(document);

}());
