// Small, finite effects only. No drawing loop, polling or scroll handlers.
(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const light = () => reduced.matches || navigator.connection?.saveData ||
    (navigator.deviceMemory && navigator.deviceMemory <= 2);
  let switching;
  let transition;

  // Decode the incoming scene before taking a snapshot. Slow connections never
  // hold the rest of the page or keep a transition open while downloading.
  window.shoreTheme = async (button, apply) => {
    if (switching) {
      switching.removeAttribute('data-turning');
      switching = null;
      return;
    }
    if (light() || !document.startViewTransition) return apply();
    transition?.skipTransition();
    const scene = document.querySelector('.shore-scene');
    const original = root.dataset.theme;
    if (scene) {
      switching = button;
      button.setAttribute('data-turning', '');
      const portrait = getComputedStyle(scene).getPropertyValue('--shore-art').includes('-portrait');
      const name = (original === 'dark' ? 'summer' : 'night') + (portrait ? '-portrait' : '');
      const image = new Image();
      image.src = '/spa/coast/' + name + (CSS.supports('background-image', 'image-set(url(x) type("image/avif"))') ? '.avif' : '.webp') + '?v=2';
      await Promise.race([image.decode().catch(() => {}), new Promise(done => setTimeout(done, 750))]);
      if (switching !== button) return;
      switching = null;
      button.removeAttribute('data-turning');
      if (!button.isConnected || root.dataset.theme !== original) return;
    }
    const box = button.getBoundingClientRect();
    root.style.setProperty('--tide-x', box.left + box.width / 2 + 'px');
    root.style.setProperty('--tide-y', box.top + box.height / 2 + 'px');
    root.classList.add('changing-light');
    const change = transition = document.startViewTransition(apply);
    // On rotation the captured viewport is invalid. The browser still runs
    // apply() and settles finished, but rejects the visual step separately.
    change.ready.catch(() => {});
    change.finished.finally(() => {
      if (transition !== change) return;
      root.classList.remove('changing-light');
      transition = null;
    });
  };

  class ShoreLights extends HTMLElement {
    connectedCallback() {
      if (light() || this.childElementCount) return;
      const host = this.parentElement;
      // Place highlights only on open water, keeping the couple and text clear.
      for (const [x,y,size,delay] of [[9,7,8,.4],[21,3,5,1.3],[30,9,11,0],[37,5,7,.8],
          [42,2,9,2.2],[15,13,6,1.9],[85,5,8,.3],[91,7,10,1.8],[94,3,6,1.1]]) {
        const star = document.createElement('i');
        star.style.cssText = 'left:'+x+'%;--wave:'+y+'%;width:'+size+'px;animation-delay:'+delay+'s';
        this.append(star);
      }
      const observer = new IntersectionObserver(([entry]) => {
        this.toggleAttribute('data-visible', entry.isIntersecting);
      });
      observer.observe(this);
      // Tap glints are decorative. A scroll gesture never generates a click.
      const glint = event => {
        if (light() || !event.detail || event.target.closest('button,a,form,main,dialog,.shore-tools')?.matches(':not(.app-main)')) return;
        const bounds = this.getBoundingClientRect();
        const x = event.clientX - bounds.left;
        const y = event.clientY - bounds.top;
        if (y > bounds.height || this.querySelectorAll('b').length >= 3) return;
        const spark = document.createElement('b');
        spark.style.left = x+'px';
        spark.style.top = y+'px';
        this.append(spark);
        setTimeout(() => spark.remove(), 850);
      };
      host.addEventListener('click', glint);
      this.teardown = () => {
        observer.disconnect();
        host.removeEventListener('click', glint);
        this.replaceChildren();
      };
    }
    disconnectedCallback() { this.teardown?.(); }
  }
  customElements.define('shore-lights', ShoreLights);
})();
