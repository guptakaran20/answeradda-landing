// Menu and contact form open as dialogs, so Escape, focus and the backdrop come from the browser.
const byId = id => document.getElementById(id);
const menu = byId('menu');
const contact = byId('contact');
for (const button of document.querySelectorAll('[data-menu]')) button.addEventListener('click', () => menu.showModal());
for (const dialog of [menu, contact]) {
  dialog.addEventListener('click', event => { if (event.target === dialog || event.target.closest('[data-close]')) dialog.close(); });
}
// Links to the form open it. Links to a question or a plan open that one first.
function reveal(hash) {
  if (hash === '#contact') { menu.close(); if (!contact.open) contact.showModal(); return true; }
  const target = hash.length > 1 && byId(hash.slice(1));
  if (target?.matches?.('details')) target.open = true;
  if (target?.matches?.('[role=tab]')) target.click();
  return false;
}
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  if (menu.open) menu.close();
  if (reveal(link.hash)) event.preventDefault();
});
reveal(location.hash);

// Tabs: click, arrow keys, Home and End. The quotes also turn like a wheel, with the chosen person in the middle.
document.querySelectorAll('[role=tablist]').forEach(list => {
  const tabs = [...list.children];
  const place = at => tabs.forEach((tab, i) => {
    const half = Math.floor((tabs.length - 1) / 2);
    const turn = (i - at + half + tabs.length) % tabs.length - half;
    tab.classList.toggle('jump', Math.abs(turn - (tab.style.getPropertyValue('--turn') || turn)) > 2);
    tab.style.setProperty('--turn', turn);
    tab.dataset.far = Math.abs(turn) > 1;
  });
  const select = (next, focus) => {
    for (const tab of tabs) {
      tab.setAttribute('aria-selected', String(tab === next));
      tab.tabIndex = tab === next ? 0 : -1;
      byId(tab.getAttribute('aria-controls')).hidden = tab !== next;
    }
    place(tabs.indexOf(next));
    if (focus) next.focus({ preventScroll: true });
    list.scrollTo({ left: next.offsetLeft - (list.clientWidth - next.offsetWidth) / 2, behavior: 'smooth' });
  };
  place(0);
  list.addEventListener('click', event => { const tab = event.target.closest('[role=tab]'); if (tab) select(tab); });
  list.addEventListener('keydown', event => {
    const at = tabs.indexOf(document.activeElement);
    const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    select(tabs[(to + tabs.length) % tabs.length], true);
  });
  // On phones the people sit in a row: a sideways swipe turns the wheel.
  let from = null;
  list.addEventListener('touchstart', event => { from = event.touches[0].clientX; }, { passive: true });
  list.addEventListener('touchend', event => {
    const moved = event.changedTouches[0].clientX - from;
    if (!list.closest('.wheel') || Math.abs(moved) < 40) return;
    const at = tabs.findIndex(tab => tab.tabIndex === 0);
    select(tabs[(at + (moved < 0 ? 1 : -1) + tabs.length) % tabs.length]);
  });
});

// The page dims once the closing card is fully in view, until it leaves.
const closer = byId('closer');
const dim = () => {
  const box = closer.getBoundingClientRect();
  document.body.classList.toggle('dimmed', box.bottom <= innerHeight + 24 && box.bottom > 120);
};
addEventListener('scroll', dim, { passive: true });
addEventListener('resize', dim);
dim();

// Footer dots follow the swipe on phones.
const slides = document.querySelector('.slides');
const spots = [...document.querySelectorAll('.spots i')];
const follow = () => {
  const middle = slides.scrollLeft + slides.clientWidth / 2;
  const now = [...slides.children].findIndex(slide => slide.offsetLeft + slide.offsetWidth > middle);
  spots.forEach((spot, i) => spot.classList.toggle('on', i === now));
  [...slides.children].forEach((slide, i) => slide.classList.toggle('on', i === now));
};
slides.addEventListener('scroll', follow, { passive: true });
follow();

// The form checks the answers, but isn't connected yet: nothing leaves the page.
const form = document.querySelector('form');
const summary = form.querySelector('.errors');
const fields = [...form.querySelectorAll('[data-msg]')];
const valid = {
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
  tel: v => /^\+?[\d\s().-]+$/.test(v) && /^\d{7,20}$/.test(v.replace(/\D/g, '')),
};
function check(field) {
  const value = field.value.trim();
  const ok = value && (valid[field.type]?.(value) ?? true);
  field.setAttribute('aria-invalid', String(!ok));
  document.getElementById(`${field.id}-error`).textContent = ok ? '' : field.dataset.msg;
  return ok;
}
// Re-check while typing, never on blur: a message clearing on blur moves the button mid-click.
for (const field of fields) {
  field.addEventListener('input', () => { if (field.getAttribute('aria-invalid') === 'true') check(field); });
}
form.addEventListener('submit', event => {
  event.preventDefault();
  const failed = fields.filter(field => !check(field));
  summary.hidden = !failed.length;
  if (failed.length) {
    summary.innerHTML = `<p>Please fix ${failed.length === 1 ? 'this field' : `these ${failed.length} fields`}:</p>`
      + failed.map(field => `<a href="#${field.id}">${field.dataset.msg}</a>`).join('');
    summary.focus();
    return;
  }
  form.innerHTML = '<div class="done" role="status" tabindex="-1"><h3>That all checks out</h3><p>This form isn’t connected yet, so nothing was sent or saved.</p></div>';
  form.firstElementChild.focus();
});
