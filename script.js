// Phone menu: close after a choice, on Escape, or on a click elsewhere.
const menu = document.querySelector('.menu');
menu.addEventListener('click', event => { if (event.target.closest('a')) menu.open = false; });
document.addEventListener('click', event => { if (!menu.contains(event.target)) menu.open = false; });
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !menu.open) return;
  menu.open = false;
  menu.querySelector('summary').focus();
});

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

// Tabs: click, arrow keys, Home and End.
document.querySelectorAll('[role=tablist]').forEach(list => {
  const tabs = [...list.children];
  const select = next => {
    for (const tab of tabs) {
      tab.setAttribute('aria-selected', String(tab === next));
      tab.tabIndex = tab === next ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = tab !== next;
    }
    next.focus();
  };
  list.addEventListener('click', event => { const tab = event.target.closest('[role=tab]'); if (tab) select(tab); });
  list.addEventListener('keydown', event => {
    const at = tabs.indexOf(document.activeElement);
    const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    select(tabs[(to + tabs.length) % tabs.length]);
  });
});
