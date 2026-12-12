const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e };

const ICON = {
  term: 'M4 17l6-5-6-5M12 19h8',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-4M16 3a4 4 0 0 1 0 8',
  plug: 'M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4', box: 'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',
  hammer: 'M14 4l6 6-3 3-6-6zM12.5 10.5L3 20l1 1 9.5-9.5', file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6',
  archive: 'M21 8v13H3V8M1 3h22v5H1zM10 12h4', gear: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
  copy: 'M9 9h11v11H9zM5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9', chevL: 'M15 18l-6-6 6-6',
  play: 'M6 4l14 8-14 8z', restart: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5', stop: 'M6 6h12v12H6z',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6', menu: 'M3 6h18M3 12h18M3 18h18',
};
const ico = n => { const t = document.createElement('template'); t.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`; return t.content.firstChild };
$$('[data-ico]').forEach(e => e.prepend(ico(e.dataset.ico)));

const app = $('#app'), scrim = $('#scrim');
const VIEWS = [
  ['console', 'Console', 'term'], ['players', 'Players', 'users'],
  ['plugins', 'Plugins', 'plug'], ['packs', 'Resource packs', 'box'], ['build', 'Build', 'hammer'],
  ['files', 'Files', 'file'], ['backups', 'Backups', 'archive'], ['settings', 'Settings', 'gear'],
];
const INFO = {
  'pnx.yml': 'Main server settings', 'ops.txt': 'Operators, one name per line',
  'white-list.txt': 'Allowed players, one name per line', 'banned-players.json': 'Banned players',
  'banned-ips.json': 'Banned IP addresses', 'baslat.bat': 'RAM and Java settings', 'server.properties': 'Server properties',
};
const GAMEMODES = ['survival', 'creative', 'adventure', 'spectator'];
const COMMANDS = ['help', 'list', 'say', 'tell', 'op', 'deop', 'kick', 'ban', 'pardon', 'whitelist add', 'whitelist remove',
  'gamemode survival', 'gamemode creative', 'gamemode adventure', 'gamemode spectator', 'give', 'clear', 'time set day',
  'time set night', 'weather clear', 'save-all', 'stop'];

const pref = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v } catch { return d } };
const setPref = (k, v) => { try { localStorage.setItem(k, v) } catch {} };
const ask = msg => pref('confirm', 'true') !== 'true' || confirm(msg);

let st = {}, pl = null, view = 'console', ptab = 'online', expanded = null, pkey = '';
let opened = null, meta = {}, dirty = false, easy = true;
let hist = JSON.parse(pref('cmdhist', '[]')), hi = hist.length, logKey = '', blistKey = '', fileKey = '', tt;

function toast(msg, kind = '') {
  const t = $('#toast'); t.textContent = msg; t.className = kind; t.hidden = !msg;
  clearTimeout(tt); if (msg) tt = setTimeout(() => t.hidden = true, 4000);
}
async function api(url, opt) {
  const r = await fetch(url, opt), d = await r.json();
  if (r.status === 401) { location = '/login'; throw 'session' }
  if (!r.ok) { toast(d.msg, 'err'); throw d.msg }
  return d;
}
const jsonPost = (url, body = {}) => api(url, { method: 'POST', headers: { 'X-Panel': '1', 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
async function call(action, body = {}, quiet = false) {
  const form = body instanceof FormData;
  const d = await api('/api/' + action, {
    method: 'POST', headers: form ? { 'X-Panel': '1' } : { 'X-Panel': '1', 'Content-Type': 'application/json' },
    body: form ? body : JSON.stringify(body),
  });
  if (!quiet && d.msg) toast(d.msg);
  refresh().catch(() => {});
  return d;
}
const send = text => call('command', { text }, true).then(d => { if (d.msg !== 'Command sent') toast(d.msg) }).catch(() => {});
function run(cmds) { cmds.forEach(send); setTimeout(() => { loadPlayers(); send('list') }, 1200) }

for (const [id, label, ic] of VIEWS) {
  const b = el('button', { type: 'button', title: label });
  b.dataset.view = id;
  b.append(ico(ic), el('span', { className: 'lbl', textContent: label }));
  b.onclick = () => setView(id);
  $('#nav').append(b);
}
function setView(id) {
  view = id;
  $$('.view').forEach(s => s.classList.toggle('on', s.id === id));
  $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.view === id));
  if (id === 'players') loadPlayers();
  if (id === 'backups') loadBackups();
  if (id === 'files' && !opened) openFile(st.files?.[0]);
  if (id === 'plugins' || id === 'packs') loadLists();
  closeMenu();
}
const openMenu = () => { app.classList.add('menu-open'); scrim.hidden = false };
const closeMenu = () => { app.classList.remove('menu-open'); scrim.hidden = true };
$('#menu').onclick = () => app.classList.contains('menu-open') ? closeMenu() : openMenu();
scrim.onclick = closeMenu;
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu() });
if (pref('collapsed', '0') === '1') app.classList.add('collapsed');
$('#collapse').onclick = () => { app.classList.toggle('collapsed'); setPref('collapsed', app.classList.contains('collapsed') ? '1' : '0') };
setView('console');

$$('[data-do]').forEach(b => b.onclick = () => {
  if (b.dataset.do === 'stop' && !ask('Stop the server?')) return;
  call(b.dataset.do).catch(() => {});
});
$$('[data-cmd]').forEach(b => b.onclick = () => send(b.dataset.cmd));
$('#logout').onclick = () => api('/api/logout', { method: 'POST', headers: { 'X-Panel': '1' } }).finally(() => location = '/login');

const fmtUptime = s => `${s / 3600 | 0}h ${s % 3600 / 60 | 0}m`;
const fmtSize = b => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(1) + ' MB';
const fmtTime = t => t ? new Date(t * 1000).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '-';

const LEVEL = /\b(FATAL|ERROR|WARN|WARNING|INFO|DEBUG)\b/;
function lineClass(l) {
  if (l.startsWith('> ')) return 'cmd';
  if (l.startsWith('[panel]')) return 'panel';
  const m = l.match(LEVEL); if (!m) return '';
  const v = m[1];
  return v === 'FATAL' || v === 'ERROR' ? 'error' : v.startsWith('WARN') ? 'warn' : 'info';
}
function renderLog() {
  const log = $('#log'), f = $('#filter').value.toLowerCase(), lv = $('#level').value;
  const key = [st.log.length, st.log.at(-1), f, lv].join('|');
  if (key === logKey) return;
  logKey = key;
  const bottom = log.scrollTop + log.clientHeight >= log.scrollHeight - 30;
  const rows = st.log.filter(l => {
    const c = lineClass(l);
    if (lv === 'warn' && c !== 'warn' && c !== 'error') return false;
    if (lv === 'error' && c !== 'error') return false;
    return !f || l.toLowerCase().includes(f);
  });
  log.replaceChildren(...rows.map(l => el('div', { className: lineClass(l), textContent: l })));
  if (bottom && pref('follow', 'true') === 'true') log.scrollTop = log.scrollHeight;
}
$('#filter').oninput = () => renderLog();
$('#level').onchange = () => renderLog();
$('#cmds').replaceChildren(...COMMANDS.map(c => el('option', { value: c })));

$('#form').onsubmit = e => {
  e.preventDefault();
  const t = $('#cmd').value.trim(); if (!t) return;
  hist = [...hist.filter(h => h !== t), t].slice(-50);
  setPref('cmdhist', JSON.stringify(hist));
  hi = hist.length; send(t); $('#cmd').value = '';
};
$('#cmd').onkeydown = e => {
  if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
  e.preventDefault();
  hi = Math.max(0, Math.min(hist.length, hi + (e.key === 'ArrowUp' ? -1 : 1)));
  $('#cmd').value = hist[hi] || '';
};

function renderAlerts() {
  const a = [];
  if (st.disk < 5) a.push(['bad', `Only ${st.disk} GB of free disk space left.`]);
  $('#alerts').replaceChildren(...a.map(([k, t]) => el('div', { className: 'alert ' + k, textContent: t })));
}

async function loadPlayers() { try { pl = await api('/api/players'); pkey = ''; renderPlayers() } catch {} }
const initial = n => (n[0] || '?').toUpperCase();
const q = n => `"${n.replace(/"/g, '')}"`;
const empty = t => el('div', { className: 'empty', textContent: t });

function renderPlayers() {
  if (!pl) return;
  const key = [ptab, expanded, st.running, st.online.join(), pl.ops.join(), pl.whitelist.join(), pl.banned.join()].join('|');
  if (key === pkey) return;
  pkey = key;
  const tabs = [['online', 'Online', st.online.length], ['ops', 'Operators', pl.ops.length],
    ['whitelist', 'Whitelist', pl.whitelist.length], ['banned', 'Banned', pl.banned.length]];
  $('#ptabs').replaceChildren(...tabs.map(([id, label, n]) => el('button', {
    className: ptab === id ? 'on' : '',
    onclick: () => { ptab = id; expanded = null; pkey = ''; renderPlayers() },
  }, label, el('span', { className: 'count', textContent: n }))));
  $('#pbody').replaceChildren(ptab === 'online' ? onlineView() : listView(ptab));
}

function onlineView() {
  if (!st.running) return empty('The server is offline.');
  if (!st.online.length) return empty('No players online right now. The list updates every few seconds.');
  return el('div', { className: 'rows' }, ...st.online.map(playerRow));
}

function playerRow(n) {
  const isOp = pl.ops.includes(n), wl = pl.whitelist.includes(n), open = expanded === n;
  return el('div', { className: 'prow' },
    el('div', { className: 'phead' },
      el('span', { className: 'avatar', textContent: initial(n) }),
      el('span', { className: 'name', textContent: n }),
      isOp ? el('span', { className: 'tag brand', textContent: 'OP' }) : '',
      wl ? el('span', { className: 'tag', textContent: 'Whitelisted' }) : '',
      el('button', { textContent: open ? 'Close' : 'Manage', onclick: () => { expanded = open ? null : n; pkey = ''; renderPlayers() } })),
    open ? playerActions(n, isOp) : '');
}

function playerActions(n, isOp) {
  const name = q(n);
  const mode = el('select', {}, ...GAMEMODES.map(m => el('option', { value: m, textContent: m })));
  const msg = el('input', { placeholder: 'Message', autocomplete: 'off' });
  const tell = () => { const t = msg.value.trim(); if (!t) return; run([`tell ${name} ${t}`]); msg.value = '' };
  msg.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); tell() } };
  return el('div', { className: 'pactions' },
    el('div', { className: 'row' },
      el('button', { textContent: isOp ? 'Remove operator' : 'Make operator', onclick: () => run([`${isOp ? 'deop' : 'op'} ${name}`]) }),
      el('button', { textContent: 'Kick', onclick: () => ask(`Kick ${n}?`) && run([`kick ${name}`]) }),
      el('button', { className: 'danger', textContent: 'Ban', onclick: () => ask(`Ban ${n}?`) && run([`ban ${name}`]) })),
    el('div', { className: 'row' }, mode,
      el('button', { textContent: 'Set gamemode', onclick: () => run([`gamemode ${mode.value} ${name}`]) })),
    el('div', { className: 'row' }, msg, el('button', { textContent: 'Send', onclick: tell })));
}

const LISTS = {
  ops: { add: n => `op ${q(n)}`, remove: n => `deop ${q(n)}`, addLabel: 'Add operator', rmLabel: 'Remove', empty: 'No operators.' },
  whitelist: { add: n => `whitelist add ${q(n)}`, remove: n => `whitelist remove ${q(n)}`, addLabel: 'Add to whitelist', rmLabel: 'Remove', empty: 'The whitelist is empty.' },
  banned: { add: n => `ban ${q(n)}`, remove: n => `pardon ${q(n)}`, addLabel: 'Ban player', rmLabel: 'Unban', empty: 'No banned players.' },
};
function listView(kind) {
  const cfg = LISTS[kind], items = pl[kind];
  const input = el('input', { placeholder: 'Player name', autocomplete: 'off', className: 'wide' });
  const submit = () => {
    const n = input.value.trim().replace(/"/g, '');
    if (!n) return toast('Enter a player name', 'err');
    if (kind === 'banned' && !ask(`Ban ${n}?`)) return;
    run([cfg.add(n)]); input.value = '';
  };
  input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); submit() } };
  return el('div', {},
    el('div', { className: 'row addrow' }, input, el('button', { className: 'ok', textContent: cfg.addLabel, onclick: submit })),
    items.length ? el('div', { className: 'rows' }, ...items.map(n => el('div', { className: 'prow' }, el('div', { className: 'phead' },
      el('span', { className: 'avatar', textContent: initial(n) }),
      el('span', { className: 'name', textContent: n }),
      el('button', { textContent: cfg.rmLabel, onclick: () => run([cfg.remove(n)]) }))))) : empty(cfg.empty));
}
$('#refreshp').onclick = () => { loadPlayers(); send('list') };

function loadLists() { renderLists() }
function renderLists() {
  renderSimpleList('plugins', '#pluglist', st.plugins || []);
  renderSimpleList('packs', '#packlist', st.packs || []);
}
function renderSimpleList(kind, sel, data) {
  const key = JSON.stringify(data);
  if (keyCache[kind] === key) return;
  keyCache[kind] = key;
  const ul = $(sel);
  if (!data.length) return ul.replaceChildren(el('li', {}, el('span', { className: 'empty', textContent: 'Nothing here yet' })));
  ul.replaceChildren(...data.map(name => {
    const on = !name.endsWith('.kapali');
    return el('li', {},
      el('span', { className: 'name', textContent: name }),
      el('span', { className: 'tag ' + (on ? 'ok' : 'off'), textContent: on ? 'Enabled' : 'Disabled' }),
      el('button', { textContent: on ? 'Disable' : 'Enable', onclick: () => call(kind + '-toggle', { name }) }),
      el('button', { className: 'icon danger', title: 'Delete', onclick: () => ask(`Delete ${name}?`) && call(kind + '-delete', { name }) }, ico('trash')));
  }));
}
const keyCache = {};

$$('.drop').forEach(z => {
  const i = z.querySelector('input');
  i.onchange = () => upload(i, i.files[0]);
  z.ondragover = e => { e.preventDefault(); z.classList.add('over') };
  z.ondragleave = () => z.classList.remove('over');
  z.ondrop = e => { e.preventDefault(); z.classList.remove('over'); upload(i, e.dataTransfer.files[0]) };
});
async function upload(input, file) {
  if (!file) return;
  const fd = new FormData(); fd.append('file', file);
  const build = input.dataset.up === 'build', out = $('#out');
  if (build) { out.textContent = 'Building...'; out.classList.remove('err') }
  try {
    const d = await call(input.dataset.up, fd, build);
    if (build) { out.textContent = d.msg; out.classList.toggle('err', d.msg.startsWith('BUILD ERROR')) }
  } catch (e) { if (build) { out.textContent = e; out.classList.add('err') } }
  input.value = '';
}

function renderFileList() {
  if (!st.files) return;
  const key = st.files.join() + opened;
  if (fileKey === key) return;
  fileKey = key;
  $('#flist').replaceChildren(...st.files.map(f => el('button', { className: opened === f ? 'on' : '', onclick: () => openFile(f) },
    el('b', { textContent: f }), el('small', { textContent: INFO[f] || '' }))));
}
async function openFile(f) {
  if (!f || (dirty && !ask('Discard unsaved changes?'))) return;
  const d = await api('/api/file?f=' + encodeURIComponent(f));
  opened = f; meta = d; $('#code').value = d.content; setDirty(false); fileKey = '';
  $('#fname').textContent = f;
  $('#fmeta').textContent = `${fmtSize(meta.size || 0)} | modified ${fmtTime(meta.modified)}`;
  $('#restore').hidden = !meta.backup;
  renderFileMode(); renderFileList(); updateStatusBar();
}
const easyable = f => f && (f.endsWith('.yml') || f.endsWith('.yaml'));
function renderFileMode() {
  if (!opened) return;
  const can = easyable(opened), show = can && easy;
  $('#mode').hidden = !can;
  $('#mode').textContent = show ? 'Text editor' : 'Easy editor';
  $('#easy').hidden = !show;
  $('#code').hidden = show;
  if (show) buildOpts();
}
function buildOpts() {
  const lines = $('#code').value.split('\n'), stack = [], rows = [];
  lines.forEach((line, i) => {
    const m = line.match(/^( *)([\w.-]+):(?: +(.*?))?( +#.*)?$/); if (!m) return;
    const [, pad, key, val = '', note = ''] = m;
    while (stack.length && stack.at(-1).n >= pad.length) stack.pop();
    const group = stack.map(x => x.key).join(' / '); stack.push({ n: pad.length, key });
    if (!val || /^[\[{|>&*#]/.test(val)) return;
    const bool = /^(true|false)$/i.test(val);
    const input = el('input', bool ? { type: 'checkbox', checked: val.toLowerCase() === 'true', className: 'switch' } : { value: val });
    input.oninput = () => {
      lines[i] = `${pad}${key}: ${bool ? input.checked : input.value}${note}`;
      $('#code').value = lines.join('\n'); setDirty(true); updateStatusBar();
    };
    rows.push(el('label', { className: 'opt' }, el('span', { textContent: key }, el('small', { textContent: group })), input));
  });
  $('#opts').replaceChildren(...rows);
  filterOpts();
}
function filterOpts() {
  const q = $('#search').value.toLowerCase();
  $$('.opt', $('#opts')).forEach(r => r.hidden = !r.textContent.toLowerCase().includes(q));
}
function updateStatusBar() {
  const text = $('#code').value;
  $('#flines').textContent = (text ? text.split('\n').length : 0) + ' lines';
  $('#fchars').textContent = text.length + ' chars';
}
function setDirty(v) {
  dirty = v;
  $('#save').disabled = !v;
  $('#save').textContent = v ? 'Save changes' : 'Saved';
  $('#dirty').hidden = !v;
}
$('#search').oninput = filterOpts;
$('#mode').onclick = () => { easy = !easy; renderFileMode() };
$('#code').oninput = () => { setDirty(true); updateStatusBar() };
$('#restore').onclick = () => { if (opened && ask(`Replace ${opened} with its backup?`)) call('restore', { f: opened }).then(() => openFile(opened)).catch(() => {}) };
async function save() {
  if (!dirty) return;
  await call('save', { f: opened, content: $('#code').value });
  openFile(opened);
}
$('#save').onclick = () => save().catch(() => {});
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); save().catch(() => {}) } });

async function loadBackups() { blistKey = ''; renderBackups() }
function renderBackups() {
  const data = st.backups || [];
  const key = data.join();
  if (key === blistKey) return;
  blistKey = key;
  const ul = $('#blist');
  if (!data.length) return ul.replaceChildren(el('li', {}, el('span', { className: 'empty', textContent: 'No backups yet' })));
  ul.replaceChildren(...data.map(name => el('li', {},
    el('span', { className: 'name', textContent: name }),
    el('a', { className: 'tag', href: '/backups/' + encodeURIComponent(name), textContent: 'Download', style: 'text-decoration:none' }),
    el('button', { textContent: 'Restore', onclick: () => ask(`Replace the current worlds folder with ${name}? The current worlds are kept in a worlds.before-restore folder.`) && call('backups-restore', { name }) }),
    el('button', { className: 'icon danger', title: 'Delete', onclick: () => ask(`Delete ${name}?`) && call('backups-delete', { name }) }, ico('trash')))));
}
$('#bCreate').onclick = () => call('backups-create').catch(() => {});

let settings = {};
async function loadSettings() {
  settings = await api('/api/settings');
  $('#address').value = settings.address;
  $('#crash').checked = settings.crash;
  $('#hours').value = settings.hours;
  $('#minram').value = settings.java.min_ram;
  $('#maxram').value = settings.java.max_ram;
  $('#jextra').value = settings.java.extra;
}
const saveSettings = patch => call('settings', patch).then(() => { settings = { ...settings, ...patch } }).catch(() => {});
$('#address').onchange = () => saveSettings({ address: $('#address').value.trim() });
$('#crash').onchange = () => saveSettings({ crash: $('#crash').checked });
$('#hours').onchange = () => saveSettings({ hours: +$('#hours').value || 0 });
$('#minram').onchange = () => saveSettings({ java: { min_ram: $('#minram').value.trim() } });
$('#maxram').onchange = () => saveSettings({ java: { max_ram: $('#maxram').value.trim() } });
$('#jextra').onchange = () => saveSettings({ java: { extra: $('#jextra').value.trim() } });
$('#size').value = pref('fontSize', '13');
const applyFont = () => $('#log').style.fontSize = $('#size').value + 'px';
$('#size').onchange = () => { setPref('fontSize', $('#size').value); applyFont() };
applyFont();
$('#follow').checked = pref('follow', 'true') === 'true';
$('#follow').onchange = () => setPref('follow', $('#follow').checked);
$('#confirm').checked = pref('confirm', 'true') === 'true';
$('#confirm').onchange = () => setPref('confirm', $('#confirm').checked);

async function refresh() {
  st = await api('/api/state');
  const s = !st.running ? 'offline' : st.starting ? 'starting' : 'online';
  $('#status').dataset.s = s;
  $('#status b').textContent = { online: 'Online', starting: 'Starting', offline: 'Offline' }[s];
  $('#up').textContent = st.running ? fmtUptime(st.uptime) : '-';
  $('#online').textContent = st.online.length;
  $('#disk').textContent = st.disk + ' GB';
  $('#plugcount').textContent = st.plugins.filter(p => p.endsWith('.jar')).length;
  $('[data-do=start]').disabled = st.running;
  $('[data-do=stop]').disabled = !st.running;
  renderLog();
  renderAlerts();
  renderFileList();
  if (view === 'players') { if (!pl || !pkey) loadPlayers(); else renderPlayers() }
  if (view === 'plugins' || view === 'packs') renderLists();
  if (view === 'backups') renderBackups();
}
loadSettings().catch(() => {});
refresh().catch(() => {});
setInterval(() => document.hidden || refresh().catch(() => {}), 1500);
setInterval(() => { if (!document.hidden && view === 'players') loadPlayers() }, 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh().catch(() => {}) });

const vv = window.visualViewport;
const isField = t => t && t.matches && t.matches('input:not([type=checkbox]):not([type=number]),textarea,select');
function placeFocused() {
  const t = document.activeElement;
  if (!isField(t)) return;
  window.scrollBy(0, t.getBoundingClientRect().top - ((vv ? vv.offsetTop : 0) + 5));
}
document.addEventListener('focusin', e => { if (isField(e.target)) { setTimeout(placeFocused, 60); setTimeout(placeFocused, 350) } });
if (vv) vv.addEventListener('resize', placeFocused);
