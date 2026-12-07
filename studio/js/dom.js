// Redraws a panel by changing only what is different, so focus, scrolling,
// open menus and running animations survive a redraw.

const same = (x, y) => x.nodeType === y.nodeType && x.nodeName === y.nodeName && (x.nodeType !== 1 ||
  (x.id === y.id && x.getAttribute('data-key') === y.getAttribute('data-key') && x.getAttribute('type') === y.getAttribute('type')));

function patch(x, y) {
  if (x.nodeType !== 1) {
    if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue;
    return;
  }
  for (const a of [...x.attributes]) if (!y.hasAttribute(a.name)) x.removeAttribute(a.name);
  for (const a of [...y.attributes]) if (x.getAttribute(a.name) !== a.value) x.setAttribute(a.name, a.value);
  const tag = x.nodeName;
  if (tag === 'INPUT') {
    if (x.type === 'checkbox' || x.type === 'radio') x.checked = y.hasAttribute('checked');
    else if (y.hasAttribute('value') && (x.type === 'range' || document.activeElement !== x)) x.value = y.getAttribute('value');
    return;
  }
  kids(x, y);
  if (tag === 'SELECT') {
    const i = [...x.options].findIndex(o => o.hasAttribute('selected'));
    if (x.selectedIndex !== (i < 0 ? 0 : i)) x.selectedIndex = i < 0 ? 0 : i;
  }
}

function kids(a, b) {
  let x = a.firstChild, y = b.firstChild;
  while (y) {
    const next = y.nextSibling;
    if (x && same(x, y)) { patch(x, y); x = x.nextSibling; }
    else if (x) { const after = x.nextSibling; a.replaceChild(y, x); x = after; }
    else a.appendChild(y);
    y = next;
  }
  while (x) { const after = x.nextSibling; x.remove(); x = after; }
}

export function morph(root, html) {
  const t = document.createElement('template');
  t.innerHTML = html;
  kids(root, t.content);
}

// The coloured part of a slider's track follows its value.
export function fillRange(el) {
  const min = +el.min || 0, max = el.max === '' ? 100 : +el.max;
  const p = max > min ? ((+el.value - min) / (max - min)) * 100 : 0;
  const v = Math.max(0, Math.min(100, p)).toFixed(1) + '%';
  if (el.style.getPropertyValue('--p') !== v) el.style.setProperty('--p', v);
}
export const fillPct = (value, min, max) => (max > min ? Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100)) : 0).toFixed(1) + '%';
