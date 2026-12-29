const KIND = {qc:['QC','#B7791F'], client:['Client','#4655C8'], vendor:['Vendor','#7A3FC2'], photo:['Photo','#1B7A8C'], work:['Work & size','#1B7A8C'], team:['Team','#5B6472'], billing:['Rates & billing','#0F7B5F']};
const KGROUP = [['','All steps'],['qc','QC'],['client','Client'],['vendor','Vendor'],['pw','Photos & work'],['team','Team'],['billing','Rates & billing']];
const LOGF = {proj:'', who:'', kind:'', q:'', days:'7'};
let logRows = [], shopLog = {id: null, rows: null};
const canLog = () => !!me && ['master','exec','accounts'].includes(me.role);
logAct = async () => {};
const _load = load;
load = async function(){ shopLog.id = null; await _load(); if (view === 'log' && canLog()) await loadLog(); };
async function loadLog(){
busy(true);
try {
let q = sb.from('activity').select('*').order('created_at', {ascending: false}).limit(2000);
if (LOGF.days !== 'all') { const d = new Date(); if (LOGF.days === 'today') d.setHours(0, 0, 0, 0); else d.setTime(Date.now() - (+LOGF.days) * 864e5); q = q.gte('created_at', d.toISOString()); }
logRows = must(await q);
} catch (e) { toast('Could not load the work log: ' + e.message); }
finally { busy(false); }
}
render = function(){
if (!(can(view) || (view === 'log' && canLog()))) view = me.role === 'vendor' ? 'jobs' : 'dash';
const ss = D.sites;
const items = [['dash','Dashboard'],['projects','Projects'],['qc','QC review', ss.filter(s => ['qc','rej'].includes(s.status)).length],['review','Review shops', ss.filter(s => s.status === 'client').length],['jobs','My jobs', ss.filter(s => EDITABLE.includes(s.status)).length],['log','Work log'],['team','Team & clients'],['reports', isClient() ? 'Proof decks' : 'Reports & billing']].filter(i => can(i[0]) || (i[0] === 'log' && canLog()));
const cur = view === 'shop' ? (me.role === 'vendor' ? 'jobs' : 'projects') : view;
$('nav').innerHTML = items.map(([k, l, n]) => `<button data-v="${k}" class="${cur === k ? 'on' : ''}">${l}${n ? `<span class="ct">${n}</span>` : ''}</button>`).join('');
$('me').innerHTML = `<b>${esc(me.name)}</b>${RL[me.role]}<p class="links" style="margin-top:10px"><button class="btn s" id="rf" style="background:transparent;color:#C9D1DC;border-color:#333B48">Refresh</button><button class="btn s" id="out" style="background:transparent;color:#C9D1DC;border-color:#333B48">Sign out</button></p>`;
$('out').onclick = logout; $('rf').onclick = refresh;
$('main').innerHTML = ({dash: vDash, projects: vProjects, qc: vQC, review: vReview, team: vTeam, reports: vReports, jobs: vJobs, shop: vShop, log: vLog})[view]();
};
const dayLabel = d => { const t = new Date(); t.setHours(0, 0, 0, 0); const x = new Date(d); x.setHours(0, 0, 0, 0); const n = Math.round((t - x) / 864e5);
return n === 0 ? 'Today' : n === 1 ? 'Yesterday' : d.toLocaleDateString('en-IN', {weekday: 'short', day: '2-digit', month: 'short', year: 'numeric'}); };
const tm = d => d.toLocaleTimeString('en-IN', {hour: 'numeric', minute: '2-digit'});
const inGroup = (a, k) => !k || (k === 'pw' ? ['photo','work'].includes(a.kind) : a.kind === k);
function logFiltered(){
const q = LOGF.q.trim().toLowerCase();
return logRows.filter(a => (!LOGF.proj || a.project_id === LOGF.proj) && (!LOGF.who || (a.actor_name || '') === LOGF.who) && inGroup(a, LOGF.kind)
&& (!q || [a.text, a.site_name, a.actor_name, proj(a.project_id)?.name].join(' ').toLowerCase().includes(q)));
}
const logRow = (a, where) => { const d = new Date(a.created_at), k = KIND[a.kind] || KIND.team, p = proj(a.project_id), s = a.site_id && site(a.site_id);
return `<div class="logrow"><time>${where ? tm(d) : dayLabel(d) + '<br/>' + tm(d)}</time><i style="background:${k[1]}"/><div class="logtx">
<p><b>${esc(a.actor_name || 'Team')}</b>${a.actor_role ? ` <span class="muted">${RL[a.actor_role] || ''}</span>` : ''} <span class="kchip" style="color:${k[1]};border-color:${k[1]}">${k[0]}</span></p>
<p>${esc(a.text)}</p><p>${where ? `</p><p class="muted">${esc(p?.name || '')}${a.site_name ? ' · ' + (s ? `<button class="lnk" data-a="openShop" data-id="${s.id}">${esc(a.site_name)}</button>` : esc(a.site_name)) : ''}${a.client_visible ? ' · client sees this' : ''}</p><p>` : (a.client_visible ? '</p><p class="muted">Client sees this</p><p>' : '')}</p></div></div>`; };
function logListHTML(){
const rows = logFiltered(); if (!rows.length) return '<p class="card empty">No steps match these filters.</p>';
let day = '', h = '';
for (const a of rows.slice(0, 800)) { const d = new Date(a.created_at);
if (d.toDateString() !== day) { if (day) h += ''; day = d.toDateString(); h += `<h3 class="logday">${dayLabel(d)}</h3><p class="card logbox">`; }
h += logRow(a, 1); }
return h + '</p>' + (rows.length > 800 ? `<p class="note">Showing the latest 800 of ${rows.length} steps. Narrow the filters or download the CSV for all of them.</p>` : '');
}
function logSumHTML(){
const rows = logFiltered(), n = k => rows.filter(a => inGroup(a, k)).length;
return [['Steps', rows.length], ['QC', n('qc')], ['Client', n('client')], ['Vendor', n('vendor')], ['Photos & work', n('pw')], ['Rates & billing', n('billing')]].map(([l, v]) => `<p class="card kpi"><span>${l}</span><b>${v}</b></p>`).join('');
}
function vLog(){
const people = [...new Set(logRows.map(a => a.actor_name).filter(Boolean))].sort();
if (LOGF.who && !people.includes(LOGF.who)) people.unshift(LOGF.who);
const sel = (k, opts, label) => `<label>${label}<select data-lf="${k}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${logf[k]="==" v="" ?="" 'selected'="" :="" ''}="">${esc(l)}</option>`).join('')}</select></label>`;
return `<div class="top"><div><h1>Work log</h1><p>Every step on every shop: who did it, when, and the note they left.</p></div><button class="btn" data-a="logCsv">Excel (CSV)</button></div>
<p class="card logf">${sel('days', [['today','Today'],['7','Last 7 days'],['30','Last 30 days'],['all','All time']], 'Period')}${sel('proj', [['','All projects'], ...D.projects.map(p => [p.id, p.name])], 'Project')}${sel('who', [['','Everyone'], ...people.map(x => [x, x])], 'Person')}${sel('kind', KGROUP, 'Type of step')}<label>Search<input data-lf="q" value="${esc(LOGF.q)}" placeholder="Shop, note, name…"/></label></p>
<p id="logsum" class="grid k6 sec">${logSumHTML()}</p>
<p id="logList" class="sec">${logListHTML()}</p>`;
}
const logParts = () => { const a = $('logsum'), b = $('logList'); if (a) a.innerHTML = logSumHTML(); if (b) b.innerHTML = logListHTML(); };
$('main').addEventListener('change', async e => { const k = e.target.dataset.lf; if (!k || k === 'q') return; LOGF[k] = e.target.value; if (k === 'days') { await loadLog(); render(); } else logParts(); });
$('main').addEventListener('input', e => { if (e.target.dataset.lf === 'q') { LOGF.q = e.target.value; logParts(); } });
const shopLogHTML = () => shopLog.rows === null ? '<p class="muted">Loading the history…</p>' : shopLog.rows.length ? `<p class="logbox">${shopLog.rows.map(a => logRow(a, 0)).join('')}</p>` : '<p class="muted">Nothing recorded for this shop yet.</p>';
const _vShop = vShop;
vShop = function(){
const h = _vShop();
if (!me || me.role === 'vendor' || view !== 'shop' || !site(shopOpen)) return h;
if (shopLog.id !== shopOpen) { const id = shopOpen; shopLog = {id, rows: null};
sb.from('activity').select('*').eq('site_id', id).order('created_at', {ascending: false}).limit(300).then(({data}) => { if (shopLog.id !== id) return; shopLog.rows = data || []; const el = $('shopLog'); if (el) el.innerHTML = shopLogHTML(); }); }
return h + `<div class="card sec"><h2>History of this shop</h2><p id="shopLog">${shopLogHTML()}</p></div>`;
};
A.logCsv = () => {
const rows = [['Date','Time','Person','Role','Type','Project','Shop','Step','Client sees it']].concat(logFiltered().map(a => { const d = new Date(a.created_at);
return [d.toLocaleDateString('en-IN'), tm(d), a.actor_name || '', RL[a.actor_role] || '', (KIND[a.kind] || KIND.team)[0], proj(a.project_id)?.name || '', a.site_name || '', a.text, a.client_visible ? 'Yes' : 'No']; }));
const blob = new Blob(['﻿' + rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\r\n')], {type: 'text/csv'});
const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Work log ' + new Date().toISOString().slice(0, 10) + '.csv'; document.body.appendChild(a); a.click(); a.remove();
setTimeout(() => URL.revokeObjectURL(a.href), 10000);
};
A.billing = () => { const p = proj(projOpen), cs = D.bill.c[p.id] || [], rows = [0, 1, 2, 3], bopts = [['fixed', 'One time for the project'], ['per_shop', 'Per shop'], ['per_sqft', 'Per sq ft'], ['percent', 'Percent of work value']];
ask('GST & other charges · ' + p.name, [{l:'GST %', n:'gst', t:'number', step:'0.01', v: D.bill.g[p.id] ?? 18}, ...rows.flatMap(i => [{l:'Charge ' + (i + 1) + ' · name', n:'l' + i, v: cs[i]?.label || '', ph: ['e.g. Transport', 'e.g. Installation', 'e.g. Design', ''][i]}, {l:'Charge ' + (i + 1) + ' · amount (₹ or %)', n:'a' + i, t:'number', step:'0.01', v: cs[i]?.amount ?? ''}, {l:'Charge ' + (i + 1) + ' · how it is charged', n:'b' + i, v: cs[i]?.basis || 'fixed', opts: bopts}])], 'Save', async v => {
const g = v.gst === '' ? 18 : +v.gst; if (!(g >= 0 && g <= 100)) throw new Error('GST must be between 0 and 100');
if (rows.some(i => !!v['l' + i] !== (v['a' + i] !== ''))) throw new Error('Give each charge both a name and an amount, or leave both empty');
const add = rows.filter(i => v['l' + i]).map(i => ({project_id: p.id, label: v['l' + i], amount: +v['a' + i], basis: v['b' + i]}));
if (add.some(c => !(c.amount >= 0))) throw new Error('Amounts cannot be negative');
const key = c => c.label + '|' + c.basis + '|' + (+c.amount), had = new Set(cs.map(key)), keep = new Set(add.map(key));
const del = cs.filter(c => !keep.has(key(c))).map(c => c.id), ins = add.filter(c => !had.has(key(c)));
const old = D.bill.g[p.id];
if (old !== g && !(old === undefined && g === 18)) must(await sb.from('project_billing').upsert({project_id: p.id, gst_rate: g}));
if (del.length) must(await sb.from('project_charges').delete().in('id', del));
if (ins.length) must(await sb.from('project_charges').insert(ins));
await refresh(); toast('GST & charges saved'); }, 'Added on top of the work value (area × rate) in the Estimate and the Final bill. Leave a charge empty to remove it. Vendors never see this.'); };
if (me && $('app').style.display === 'grid') render();
