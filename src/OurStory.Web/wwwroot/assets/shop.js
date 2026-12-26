(function () {
  'use strict';

  const stage = document.querySelector('[data-shop-focus]');
  if (stage) {
    const target = document.getElementById('wish-' + stage.dataset.shopFocus);
    if (target) {
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      window.requestAnimationFrame(() => {
        target.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
        target.classList.add('is-focused');
        window.setTimeout(() => target.classList.remove('is-focused'), 2600);
      });
    }
  }

  function bindDialog(dialog) {
    dialog.querySelectorAll('[data-dialog-close]').forEach(button => {
      button.addEventListener('click', () => dialog.close());
    });
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
  }

  const help = document.getElementById('shop-help');
  if (help) {
    bindDialog(help);
    document.querySelector('[data-help-open]').addEventListener('click', () => help.showModal());
  }

  const descBoxes = Array.from(document.querySelectorAll('.shop-desc-box'));
  if (descBoxes.length > 0) {
    const measure = () => {
      const changes = [];
      descBoxes.forEach((box) => {
        const text = box.querySelector('.shop-desc');
        const toggle = box.querySelector('[data-desc-toggle]');
        if (!text || !toggle || box.classList.contains('is-open')) return;

        const hidden = text.scrollHeight <= text.clientHeight + 1;
        if (toggle.hidden !== hidden) changes.push({ toggle, hidden });
      });
      changes.forEach(({ toggle, hidden }) => { toggle.hidden = hidden; });
    };

    measure();
    if (document.fonts?.status === 'loading') document.fonts.ready.then(measure);

    let timer = 0;
    window.addEventListener('resize', () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(measure, 150);
    });

    descBoxes.forEach((box) => {
      const toggle = box.querySelector('[data-desc-toggle]');
      if (!toggle) return;

      const label = toggle.querySelector('[data-desc-label]');
      toggle.addEventListener('click', () => {
        const open = box.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (label) label.textContent = open ? '收起' : '展开';
      });
    });
  }

  const forms = document.querySelectorAll('form[data-confirm], form[data-confirm-title]');
  if (forms.length === 0) return;

  const confirm = document.createElement('dialog');
  confirm.className = 'shop-dialog';
  confirm.setAttribute('aria-labelledby', 'shop-dialog-title');
  confirm.setAttribute('aria-describedby', 'shop-dialog-text');
  confirm.innerHTML = `
    <div>
      <h2 id="shop-dialog-title"></h2>
      <p id="shop-dialog-text"></p>
      <div class="shop-dialog-actions">
        <button class="shop-ghost" type="button" data-dialog-close autofocus>取消</button>
        <button class="shop-buy" type="button" data-dialog-ok></button>
      </div>
    </div>`;
  document.body.append(confirm);
  bindDialog(confirm);
  const okay = confirm.querySelector('[data-dialog-ok]');
  let pending;

  forms.forEach(form => {
    form.addEventListener('submit', event => {
      event.preventDefault();
      pending = form;
      confirm.querySelector('h2').textContent = form.dataset.confirmTitle;
      confirm.querySelector('p').textContent = form.dataset.confirm;
      okay.textContent = form.dataset.confirmOk;
      confirm.showModal();
    });
  });

  okay.addEventListener('click', () => {
    confirm.close();
    if (pending) pending.submit();
    pending = null;
  });
}());
