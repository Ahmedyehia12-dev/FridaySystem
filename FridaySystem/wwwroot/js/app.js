'use strict';

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = v => 'EGP ' + Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtDT = v => v ? new Date(v).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '—';
const fmtD = v => v ? new Date(v).toLocaleDateString([], { dateStyle: 'medium' }) : '—';

function toast(msg, bad) {
  const t = document.createElement('div');
  t.className = 'toast' + (bad ? ' bad' : '');
  t.textContent = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

async function api(path, opts = {}) {
  const res = await fetch('/api/' + path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  if (!res.ok) {
    let msg = 'Something went wrong (' + res.status + ')';
    try {
      const j = await res.json();
      msg = j.message || j.title || msg;
      if (j.errors) msg = Object.values(j.errors).flat().join(' ');
    } catch { /* no body */ }
    throw new Error(msg);
  }
  return res.status === 204 ? null : res.json();
}

/* ---------- entity definitions (what the ERD looks like in the UI) ---------- */
const ORDER_STATUS = ['Pending', 'Preparing', 'Out for delivery', 'Delivered', 'Cancelled'];
const DELIVERY_STATUS = ['Scheduled', 'On the way', 'Delivered', 'Failed'];
const PAY_METHODS = ['Cash', 'Card', 'Wallet', 'InstaPay'];

const byId = (ref, id) => (cache[ref] || []).find(r => r.id === id);
const nameOf = (ref, id) => { const r = byId(ref, id); return r ? ENT[ref].label(r) : '—'; };

const ENT = {
  customers: {
    title: 'Customers', icon: '👤', group: 'People', sub: 'People who place orders',
    label: r => r.fullName,
    fields: [
      { n: 'fullName', l: 'Full name', t: 'text', req: 1 },
      { n: 'email', l: 'Email', t: 'email' },
      { n: 'address', l: 'Address', t: 'text' },
      { n: 'createdAt', l: 'Joined', t: 'datetime', ro: 1 }
    ]
  },
  customerPhones: {
    api: 'customerphones', title: 'Customer phones', icon: '📞', group: 'People', sub: 'A customer can have several numbers',
    label: r => r.phoneNumber,
    fields: [
      { n: 'customerId', l: 'Customer', t: 'ref', ref: 'customers', req: 1 },
      { n: 'phoneNumber', l: 'Phone number', t: 'text', req: 1 }
    ]
  },
  employees: {
    title: 'Employees', icon: '🧑‍💼', group: 'People', sub: 'Staff who handle orders',
    label: r => r.fullName,
    fields: [
      { n: 'fullName', l: 'Full name', t: 'text', req: 1 },
      { n: 'position', l: 'Position', t: 'text' },
      { n: 'email', l: 'Email', t: 'email' },
      { n: 'hireDate', l: 'Hire date', t: 'date' },
      { n: 'salary', l: 'Salary', t: 'money' }
    ]
  },
  employeePhones: {
    api: 'employeephones', title: 'Employee phones', icon: '📱', group: 'People', sub: 'An employee can have several numbers',
    label: r => r.phoneNumber,
    fields: [
      { n: 'employeeId', l: 'Employee', t: 'ref', ref: 'employees', req: 1 },
      { n: 'phoneNumber', l: 'Phone number', t: 'text', req: 1 }
    ]
  },
  categories: {
    title: 'Categories', icon: '🗂️', group: 'Catalog', sub: 'Group your products',
    label: r => r.name,
    fields: [
      { n: 'name', l: 'Name', t: 'text', req: 1 },
      { n: 'description', l: 'Description', t: 'text' }
    ]
  },
  flavors: {
    title: 'Flavors', icon: '🍓', group: 'Catalog', sub: 'A product can come in many flavors',
    label: r => r.name,
    fields: [{ n: 'name', l: 'Name', t: 'text', req: 1 }]
  },
  products: {
    title: 'Products', icon: '📦', group: 'Catalog', sub: 'Products, their category and flavors',
    label: r => r.name,
    fields: [
      { n: 'name', l: 'Name', t: 'text', req: 1 },
      { n: 'categoryId', l: 'Category', t: 'ref', ref: 'categories', req: 1 },
      { n: 'flavorIds', l: 'Flavors', t: 'multi', ref: 'flavors', hint: 'Hold Ctrl (or Cmd) to pick more than one' },
      { n: 'description', l: 'Description', t: 'textarea' },
      { n: 'isActive', l: 'Active', t: 'check', def: true }
    ]
  },
  productVariants: {
    api: 'productvariants', title: 'Product variants', icon: '🏷️', group: 'Catalog', sub: 'Sizes and prices for each product',
    label: r => nameOf('products', r.productId) + ' – ' + r.size,
    fields: [
      { n: 'productId', l: 'Product', t: 'ref', ref: 'products', req: 1 },
      { n: 'size', l: 'Size', t: 'text', req: 1 },
      { n: 'price', l: 'Price', t: 'money', req: 1 },
      { n: 'stock', l: 'Stock', t: 'number', def: 0 }
    ]
  },
  productImages: {
    api: 'productimages', title: 'Product images', icon: '🖼️', group: 'Catalog', sub: 'Image links for each product',
    label: r => r.imageUrl,
    fields: [
      { n: 'productId', l: 'Product', t: 'ref', ref: 'products', req: 1 },
      { n: 'imageUrl', l: 'Image URL', t: 'text', req: 1 }
    ]
  },
  deliveries: {
    title: 'Deliveries', icon: '🚚', group: 'Sales', sub: 'One delivery can carry many orders',
    label: r => '#' + r.id + ' · ' + r.courierName,
    fields: [
      { n: 'courierName', l: 'Courier', t: 'text', req: 1 },
      { n: 'courierPhone', l: 'Courier phone', t: 'text' },
      { n: 'status', l: 'Status', t: 'select', options: DELIVERY_STATUS, def: 'Scheduled' },
      { n: 'deliveryDate', l: 'Delivery date', t: 'datetime' }
    ]
  },
  orders: {
    title: 'Orders', icon: '🧾', group: 'Sales', sub: 'The total is calculated from the order items',
    label: r => '#' + r.id + ' · ' + nameOf('customers', r.customerId),
    fields: [
      { n: 'customerId', l: 'Customer', t: 'ref', ref: 'customers', req: 1 },
      { n: 'employeeId', l: 'Handled by', t: 'ref', ref: 'employees', req: 1 },
      { n: 'deliveryId', l: 'Delivery', t: 'ref', ref: 'deliveries', hint: 'Optional' },
      { n: 'orderDate', l: 'Order date', t: 'datetime' },
      { n: 'status', l: 'Status', t: 'select', options: ORDER_STATUS, def: 'Pending' },
      { n: 'totalAmount', l: 'Total', t: 'money', ro: 1 }
    ]
  },
  orderItems: {
    api: 'orderitems', title: 'Order items', icon: '🛒', group: 'Sales', sub: 'What each order contains',
    label: r => '#' + r.id,
    fields: [
      { n: 'orderId', l: 'Order', t: 'ref', ref: 'orders', req: 1 },
      { n: 'productVariantId', l: 'Product variant', t: 'ref', ref: 'productVariants', req: 1 },
      { n: 'quantity', l: 'Quantity', t: 'number', req: 1, def: 1 },
      { n: 'unitPrice', l: 'Unit price', t: 'money', hint: 'Leave empty (0) to use the variant price' }
    ],
    extra: [{ l: 'Line total', f: r => money(r.quantity * r.unitPrice) }]
  },
  payments: {
    title: 'Payments', icon: '💳', group: 'Sales', sub: 'An order can be paid in several payments',
    label: r => '#' + r.id,
    fields: [
      { n: 'orderId', l: 'Order', t: 'ref', ref: 'orders', req: 1 },
      { n: 'amount', l: 'Amount', t: 'money', req: 1 },
      { n: 'method', l: 'Method', t: 'select', options: PAY_METHODS, def: 'Cash' },
      { n: 'paidAt', l: 'Paid at', t: 'datetime' }
    ]
  }
};
Object.entries(ENT).forEach(([k, e]) => { e.key = k; e.api = e.api || k; });

const NAV = [
  ['Overview', ['dashboard']],
  ['Sales', ['orders', 'orderItems', 'payments', 'deliveries']],
  ['Catalog', ['products', 'productVariants', 'categories', 'flavors', 'productImages']],
  ['People', ['customers', 'customerPhones', 'employees', 'employeePhones']]
];

/* ---------- state ---------- */
const cache = {};
let current = null;          // entity key being shown
let editing = null;          // row being edited (null = creating)
let pendingDelete = null;

async function load(key) { cache[key] = await api(ENT[key].api); }
async function loadAll() { await Promise.all(Object.keys(ENT).map(load)); }

/* ---------- rendering ---------- */
function renderNav() {
  const active = location.hash.replace('#/', '') || 'dashboard';
  $('#nav').innerHTML = NAV.map(([group, keys]) => `
    <div class="nav-group">${group}</div>
    ${keys.map(k => {
      const e = ENT[k] || { title: 'Dashboard', icon: '📊' };
      return `<a class="nav-link ${active === k ? 'active' : ''}" href="#/${k}"><span class="ico">${e.icon}</span>${e.title}</a>`;
    }).join('')}`).join('');
}

function statusClass(v) {
  const s = String(v).toLowerCase();
  if (['delivered', 'paid', 'cash'].includes(s)) return 'ok';
  if (['pending', 'scheduled', 'preparing'].includes(s)) return 'warn';
  if (['out for delivery', 'on the way'].includes(s)) return 'info';
  if (['cancelled', 'failed'].includes(s)) return 'bad';
  return '';
}

function cell(f, row) {
  const v = row[f.n];
  switch (f.t) {
    case 'ref': return v == null ? '<span class="muted">—</span>' : esc(nameOf(f.ref, v));
    case 'multi': return (v || []).length ? v.map(id => `<span class="chip">${esc(nameOf(f.ref, id))}</span>`).join('') : '<span class="muted">—</span>';
    case 'money': return money(v);
    case 'date': return fmtD(v);
    case 'datetime': return fmtDT(v);
    case 'check': return `<span class="badge ${v ? 'ok' : ''}">${v ? 'Active' : 'Inactive'}</span>`;
    case 'select': return `<span class="badge ${statusClass(v)}">${esc(v)}</span>`;
    default: return v ? esc(v) : '<span class="muted">—</span>';
  }
}

function renderTable() {
  const e = ENT[current];
  const rows = cache[current] || [];
  const q = $('#search').value.trim().toLowerCase();
  const shown = rows.filter(r => !q || JSON.stringify(rowText(e, r)).toLowerCase().includes(q));

  if (!shown.length) {
    $('#view').innerHTML = `<div class="card empty"><div class="big">${e.icon}</div>
      <b>${rows.length ? 'No matches' : 'Nothing here yet'}</b>
      <p>${rows.length ? 'Try a different search.' : 'Click “Add new” to create the first record.'}</p></div>`;
    return;
  }
  const head = e.fields.map(f => `<th>${f.l}</th>`).join('') + (e.extra || []).map(x => `<th>${x.l}</th>`).join('');
  const body = shown.map(r => `<tr>
      <td class="id">#${r.id}</td>
      ${e.fields.map(f => `<td>${cell(f, r)}</td>`).join('')}
      ${(e.extra || []).map(x => `<td>${x.f(r)}</td>`).join('')}
      <td class="row-actions">
        <button class="btn sm" data-edit="${r.id}">Edit</button>
        <button class="btn sm" data-del="${r.id}">Delete</button>
      </td></tr>`).join('');
  $('#view').innerHTML = `<div class="card table-wrap"><table>
      <thead><tr><th>ID</th>${head}<th></th></tr></thead><tbody>${body}</tbody></table></div>`;
}

function rowText(e, r) {
  return e.fields.map(f => {
    const v = r[f.n];
    if (f.t === 'ref') return v == null ? '' : nameOf(f.ref, v);
    if (f.t === 'multi') return (v || []).map(id => nameOf(f.ref, id)).join(' ');
    return v ?? '';
  }).concat(r.id);
}

async function renderDashboard() {
  $('#view').innerHTML = '<div class="empty">Loading…</div>';
  const d = await api('dashboard');
  const max = Math.max(1, ...d.ordersByStatus.map(s => s.count));
  const stat = (href, ico, label, num) => `<a class="card stat" href="#/${href}">
      <div class="top"><span>${label}</span><span class="ico-box">${ico}</span></div><div class="num">${num}</div></a>`;
  $('#view').innerHTML = `
    <div class="stats">
      ${stat('payments', '💰', 'Revenue (paid)', money(d.revenue))}
      ${stat('orders', '🧾', 'Orders', d.counts.orders)}
      ${stat('customers', '👤', 'Customers', d.counts.customers)}
      ${stat('products', '📦', 'Products', d.counts.products)}
      ${stat('deliveries', '🚚', 'Deliveries', d.counts.deliveries)}
      ${stat('employees', '🧑‍💼', 'Employees', d.counts.employees)}
    </div>
    <div class="grid-2">
      <div class="card panel"><h3>Orders by status</h3>
        ${d.ordersByStatus.length ? d.ordersByStatus.map(s => `
          <div class="bar-row"><div class="lbl"><span>${esc(s.status)}</span><span>${s.count}</span></div>
          <div class="bar"><i style="width:${(s.count / max) * 100}%"></i></div></div>`).join('')
          : '<p class="muted">No orders yet.</p>'}
      </div>
      <div class="card panel"><h3>Recent orders</h3>
        ${d.recentOrders.length ? `<table><thead><tr><th>Order</th><th>Customer</th><th>Status</th><th>Total</th></tr></thead><tbody>
          ${d.recentOrders.map(o => `<tr><td class="id">#${o.id}</td><td>${esc(o.customer)}</td>
            <td><span class="badge ${statusClass(o.status)}">${esc(o.status)}</span></td><td>${money(o.totalAmount)}</td></tr>`).join('')}
          </tbody></table>` : '<p class="muted">No orders yet.</p>'}
      </div>
    </div>`;
}

/* ---------- routing ---------- */
async function route() {
  const key = location.hash.replace('#/', '') || 'dashboard';
  renderNav();
  $('#sidebar').classList.remove('open'); $('#scrim').classList.remove('show');
  $('#search').value = '';

  if (key === 'dashboard' || !ENT[key]) {
    current = null;
    $('#title').textContent = 'Dashboard';
    $('#subtitle').textContent = 'A quick look at how the shop is doing';
    $('#search').hidden = true; $('#addBtn').hidden = true;
    try { await renderDashboard(); } catch (err) { showLoadError(err); }
    return;
  }
  current = key;
  const e = ENT[key];
  $('#title').textContent = e.title;
  $('#subtitle').textContent = e.sub;
  $('#search').hidden = false; $('#addBtn').hidden = false;
  try { await load(key); renderTable(); } catch (err) { showLoadError(err); }
}

function showLoadError(err) {
  $('#view').innerHTML = `<div class="card empty"><div class="big">⚠️</div><b>Couldn't load data</b>
    <p>${esc(err.message)}</p><p class="muted">Check that the API is running and the connection string in appsettings.json is correct.</p></div>`;
}

/* ---------- form modal ---------- */
function fieldHtml(f, value) {
  const id = 'f_' + f.n;
  const req = f.req ? ' <span class="req">*</span>' : '';
  let input;
  switch (f.t) {
    case 'textarea': input = `<textarea id="${id}">${esc(value ?? '')}</textarea>`; break;
    case 'check': return `<div class="field"><label class="check-row"><input type="checkbox" id="${id}" ${value ? 'checked' : ''}> ${f.l}</label></div>`;
    case 'select':
      input = `<select id="${id}">${f.options.map(o => `<option ${o === value ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`; break;
    case 'ref': {
      const opts = (cache[f.ref] || []).map(r => `<option value="${r.id}" ${r.id === value ? 'selected' : ''}>${esc(ENT[f.ref].label(r))}</option>`).join('');
      input = `<select id="${id}"><option value="">${f.req ? 'Choose…' : 'None'}</option>${opts}</select>`; break;
    }
    case 'multi': {
      const opts = (cache[f.ref] || []).map(r => `<option value="${r.id}" ${(value || []).includes(r.id) ? 'selected' : ''}>${esc(ENT[f.ref].label(r))}</option>`).join('');
      input = `<select id="${id}" multiple>${opts}</select>`; break;
    }
    case 'number': input = `<input id="${id}" type="number" step="1" value="${esc(value ?? '')}">`; break;
    case 'money': input = `<input id="${id}" type="number" step="0.01" min="0" value="${esc(value ?? '')}">`; break;
    case 'date': input = `<input id="${id}" type="date" value="${value ? String(value).slice(0, 10) : ''}">`; break;
    case 'datetime': input = `<input id="${id}" type="datetime-local" value="${value ? String(value).slice(0, 16) : ''}">`; break;
    case 'email': input = `<input id="${id}" type="email" value="${esc(value ?? '')}">`; break;
    default: input = `<input id="${id}" type="text" value="${esc(value ?? '')}">`;
  }
  return `<div class="field" id="w_${f.n}"><label for="${id}">${f.l}${req}</label>${input}${f.hint ? `<div class="hint">${f.hint}</div>` : ''}</div>`;
}

function openForm(row) {
  const e = ENT[current];
  editing = row || null;
  $('#modalTitle').textContent = (row ? 'Edit ' : 'New ') + e.title.toLowerCase().replace(/s$/, '');
  $('#formFields').innerHTML = e.fields.filter(f => !f.ro).map(f => {
    let v = row ? row[f.n] : f.def;
    if (!row && f.t === 'datetime') v = nowLocal();
    if (!row && f.t === 'date') v = nowLocal().slice(0, 10);
    return fieldHtml(f, v);
  }).join('');
  $('#modal').showModal();
  const first = $('#formFields input, #formFields select, #formFields textarea');
  if (first) first.focus();
}

function nowLocal() {
  const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function readForm() {
  const e = ENT[current];
  const out = {}; let ok = true;
  e.fields.filter(f => !f.ro).forEach(f => {
    const el = $('#f_' + f.n); const wrap = $('#w_' + f.n);
    let v;
    switch (f.t) {
      case 'check': v = el.checked; break;
      case 'multi': v = [...el.selectedOptions].map(o => Number(o.value)); break;
      case 'ref': v = el.value === '' ? null : Number(el.value); break;
      case 'number': v = el.value === '' ? 0 : parseInt(el.value, 10); break;
      case 'money': v = el.value === '' ? 0 : Number(el.value); break;
      case 'date': case 'datetime': v = el.value || null; break;
      default: v = el.value.trim();
    }
    const empty = v === null || v === '' || (f.t === 'ref' && v == null);
    if (wrap) {
      wrap.classList.toggle('error', !!(f.req && empty));
      wrap.querySelector('.err')?.remove();
      if (f.req && empty) { wrap.insertAdjacentHTML('beforeend', '<div class="err">This field is required</div>'); ok = false; }
    }
    out[f.n] = v;
  });
  return ok ? out : null;
}

async function save(ev) {
  ev.preventDefault();
  const vals = readForm();
  if (!vals) return;
  const e = ENT[current];
  const body = { ...(editing || {}), ...vals };
  $('#saveBtn').disabled = true;
  try {
    if (editing) await api(`${e.api}/${editing.id}`, { method: 'PUT', body });
    else await api(e.api, { method: 'POST', body });
    $('#modal').close();
    toast(editing ? 'Changes saved' : 'Created successfully');
    await refreshAfterChange();
  } catch (err) { toast(err.message, true); }
  finally { $('#saveBtn').disabled = false; }
}

// Order items change the order total, so refresh orders as well.
async function refreshAfterChange() {
  await Promise.all([load(current), current === 'orderItems' ? load('orders') : null].filter(Boolean));
  // Lists used in dropdowns/labels may depend on this entity; keep them fresh.
  renderTable();
}

/* ---------- delete ---------- */
async function doDelete() {
  const e = ENT[current];
  try {
    await api(`${e.api}/${pendingDelete}`, { method: 'DELETE' });
    toast('Deleted');
    await refreshAfterChange();
  } catch (err) { toast(err.message, true); }
  $('#confirm').close();
}

/* ---------- wiring ---------- */
$('#addBtn').addEventListener('click', () => openForm(null));
$('#search').addEventListener('input', () => current && renderTable());
$('#form').addEventListener('submit', save);
$('#closeModal').addEventListener('click', () => $('#modal').close());
$('#cancelBtn').addEventListener('click', () => $('#modal').close());
$('#confirmNo').addEventListener('click', () => $('#confirm').close());
$('#confirmYes').addEventListener('click', doDelete);
$('#menuBtn').addEventListener('click', () => { $('#sidebar').classList.add('open'); $('#scrim').classList.add('show'); });
$('#scrim').addEventListener('click', () => { $('#sidebar').classList.remove('open'); $('#scrim').classList.remove('show'); });
$('#view').addEventListener('click', ev => {
  const edit = ev.target.closest('[data-edit]'); const del = ev.target.closest('[data-del]');
  if (edit) openForm((cache[current] || []).find(r => r.id === Number(edit.dataset.edit)));
  if (del) { pendingDelete = Number(del.dataset.del); $('#confirm').showModal(); }
});
window.addEventListener('hashchange', route);

(async function init() {
  try { await loadAll(); } catch { /* the route will show the error */ }
  route();
})();
