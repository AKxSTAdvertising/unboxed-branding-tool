const SB_URL = 'https://deyqtendkdcfsfxpacux.supabase.co';
const SB_KEY = 'sb_publishable_E3A6A0_zO_GDWnXChTR09w_XqqOTsPm';
const sb = supabase.createClient(SB_URL, SB_KEY);
const ST = {assigned:'Awaiting photos', qc:'Pending QC', qc_rej:'With vendor · retake / reverify', client:'With client', ok:'Client approved', rej:'Client rejected · with QC'};
const CST = {assigned:'In progress', qc:'In progress', qc_rej:'In progress', client:'Ready for your review', ok:'Approved', rej:'Rejected · being checked'};
const TYPES = ['Retail shop branding','Wall painting','Van activation','OOH & hoardings','Exhibition stall','Stall & kiosk','Mixed'];
const KINDS = ['Flex board','Glow sign','ACP board','Hoarding','Wall painting','Window vinyl','Standee','Banner','In-shop branding','Other'];
const COLORS = ['#2B59C3','#C2342B','#0F7B5F','#7A3FC2','#B5651D','#1B7A8C'];
const RL = {master:'Master admin', exec:'Executive', accounts:'Accounts', client:'Client', vendor:'Vendor'};
const PCOLS = 'id,name,client_id,exec_id,vendor_id,type,city,created_at';
const SCOLS = 'id,project_id,name,address,city,vendor_id,status,lat,lng,shot_at,qc_remark,client_remark,approved_by,approved_at,updated_at,created_at,added_by_vendor,qc_note_client,vendor_note,client_rejections';
const EDITABLE = ['assigned','qc_rej'];
const BASIS = {fixed:'one time', per_shop:'per shop', per_sqft:'per sq ft', percent:'% of work value'};
const vnoteDraft = {};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&','<':'<','>':'>','"':'"',"'":'''}[c]));
const fmtT = t => { if (!t) return '—'; const d = new Date(t); return d.toLocaleDateString('en-IN',{day:'2-digit',month:'short'}) + ' · ' + d.toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'}); };
const ago = t => { const m = Math.round((Date.now() - new Date(t)) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m/60) + ' hr ago' : Math.round(m/1440) + ' d ago'; };
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const num = n => +(+n).toFixed(2);
const gps = s => s.lat != null ? (+s.lat).toFixed(5) + ', ' + (+s.lng).toFixed(5) : '—';
const $ = id => document.getElementById(id);
const mapUrl = (lat, lng) => `https://www.google.com/maps?q=${lat},${lng}`;
const phLoc = x => x.lat != null ? `<a href="${mapUrl(x.lat, x.lng)}" target="_blank" rel="noopener">${(+x.lat).toFixed(5)}, ${(+x.lng).toFixed(5)}</a>` : '<span>No location</span>';
const phInfo = x => `<span class="loc">${x.place ? `<b>${esc(x.place)}</b>` : ''}${phLoc(x)}<span>${fmtT(x.taken_at)}</span></span>`;
const phText = x => (x.place ? x.place + ' · ' : '') + (x.lat != null ? (+x.lat).toFixed(5) + ', ' + (+x.lng).toFixed(5) : 'No location') + ' · ' + fmtT(x.taken_at);
async function placeName(lat, lng){
try {
const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 5000);
const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=17&accept-language=en&lat=${lat}&lon=${lng}`, {signal: ctl.signal});
clearTimeout(t); if (!r.ok) return null;
const a = (await r.json()).address || {};
return [a.road || a.neighbourhood || a.suburb, a.suburb && a.road ? a.suburb : null, a.city || a.town || a.village || a.county].filter(Boolean).filter((v, i, arr) => arr.indexOf(v) === i).join(', ') || null;
} catch (_) { return null; }
}
let me = null, view = 'dash', projOpen = null, shopOpen = null, repProj = null;
let D = {clients:[], vendors:[], projects:[], sites:[], items:[], photos:[], activity:[], profiles:[], rates:{p:{}, s:{}, k:{}}, bill:{g:{}, c:{}}};
const urls = {};
function toast(m){ const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 3400); }
let busyN = 0;
const busy = on => { busyN = Math.max(0, busyN + (on ? 1 : -1)); $('busy').classList.toggle('on', busyN > 0); };
async function run(fnc, okMsg){ busy(true); try { const r = await fnc(); if (okMsg) toast(okMsg); return r; } catch (e) { toast(e.message || String(e)); } finally { busy(false); } }
const must = ({data, error}) => { if (error) throw new Error(error.message); return data; };
async function adminFn(action, body){
const {data, error} = await sb.functions.invoke('admin-users', {body: {action, ...body}});
if (error) { let m = error.message; try { const j = await error.context.json(); m = j.error || m; } catch (_) {} throw new Error(m); }
if (data?.error) throw new Error(data.error);
return data;
}
function showAuth(mode, msg){
$('login').style.display = 'grid'; $('app').style.display = 'none';
const f = $('lf');
f.innerHTML = mode === 'setup' ? `
<h2>Set up the master login</h2>
<p class="muted" style="margin:0">One-time step. Use the setup code you were given. This becomes the only master admin.</p>
<label>Setup code<input name="code" required="" autocomplete="off"/></label>
<label>Your name<input name="name" required=""/></label>
<label>Email<input name="email" type="email" required="" autocomplete="username"/></label>
<label>Password (8+ characters)<input name="password" type="password" minlength="8" required="" autocomplete="new-password"/></label>
<p class="err" id="lerr" role="alert">${esc(msg)}</p>
<button class="btn p" type="submit">Create master login</button>`
: `
<h2>Sign in</h2>
<label>Email<input name="email" type="email" required="" autocomplete="username"/></label>
<label>Password<input name="password" type="password" required="" autocomplete="current-password"/></label>
<p class="err" id="lerr" role="alert">${esc(msg)}</p>
<button class="btn p" type="submit">Sign in</button>
<p class="note">Logins are created by your UNBOXED THINKING admin. Forgot your password? Ask them to reset it.</p>`;
f.onsubmit = async e => {
e.preventDefault();
const v = Object.fromEntries(new FormData(f)), err = $('lerr'), btn = f.querySelector('button[type=submit]');
err.textContent = ''; btn.disabled = true; busy(true);
try {
if (mode === 'setup') await adminFn('bootstrap', v);
const {error} = await sb.auth.signInWithPassword({email: v.email.trim(), password: v.password});
if (error) throw new Error(/invalid/i.test(error.message) ? 'Email or password is wrong.' : /banned/i.test(error.message) ? 'This login has been turned off by the master admin.' : error.message);
await enter();
} catch (x) { err.textContent = x.message; }
finally { btn.disabled = false; busy(false); }
};
}
async function boot(){
busy(true);
try {
const {data: {session}} = await sb.auth.getSession();
if (session) return await enter();
const {data: needs} = await sb.rpc('needs_setup');
showAuth(needs ? 'setup' : 'login');
} catch (e) { showAuth('login', 'Could not reach the server. Check your internet and reload.'); }
finally { busy(false); }
}
async function enter(){
const {data: {user}} = await sb.auth.getUser();
if (!user) { await sb.auth.signOut({scope: 'local'}); const {data: needs} = await sb.rpc('needs_setup'); return showAuth(needs ? 'setup' : 'login'); }
const {data: p} = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
if (!p || p.disabled) { await sb.auth.signOut({scope: 'local'}); const {data: needs} = await sb.rpc('needs_setup'); return showAuth(needs ? 'setup' : 'login', needs ? '' : 'This login has no access. Ask the master admin.'); }
me = p; view = me.role === 'vendor' ? 'jobs' : 'dash'; projOpen = shopOpen = null;
await load();
$('login').style.display = 'none'; $('app').style.display = 'grid';
render();
}
async function logout(){ await sb.auth.signOut(); me = null; showAuth('login'); }
async function load(){
busy(true);
try {
const V = me.role === 'vendor', none = Promise.resolve({data: []});
const r = await Promise.all([
sb.from('clients').select('*').order('name'), sb.from('vendors').select('*').order('name'),
sb.from('projects').select(PCOLS).order('created_at', {ascending: false}), sb.from('sites').select(SCOLS).order('created_at'),
sb.from('site_items').select('*').order('created_at'), sb.from('site_photos').select('*').order('taken_at'),
V ? none : sb.from('activity').select('*').order('created_at', {ascending: false}).limit(80),
sb.from('profiles').select('*').order('name'),
V ? none : sb.rpc('rates'), V ? none : sb.from('project_rates').select('*'),
V ? none : sb.from('project_billing').select('*'), V ? none : sb.from('project_charges').select('*').order('created_at')]);
const [clients, vendors, projects, sites, items, photos, activity, profiles, rates, krates, billing, charges] = r.map(must);
const R = {p:{}, s:{}, k:{}};
(rates || []).forEach(x => { if (x.kind === 'project') R.p[x.id] = +x.rate; else R.s[x.id] = +x.rate; });
(krates || []).forEach(x => { (R.k[x.project_id] ||= {})[x.kind] = +x.rate; });
const B = {g:{}, c:{}}; (billing || []).forEach(x => { B.g[x.project_id] = +x.gst_rate; }); (charges || []).forEach(x => { (B.c[x.project_id] ||= []).push({...x, amount: +x.amount}); });
D = {clients, vendors, projects, sites, items, photos, activity, profiles, rates: R, bill: B};
const paths = photos.map(p => p.path).filter(p => p && !urls[p]);
for (let i = 0; i < paths.length; i += 100) {
const {data} = await sb.storage.from('photos').createSignedUrls(paths.slice(i, i + 100), 6 * 3600);
(data || []).forEach(d => { if (d.signedUrl) urls[d.path] = d.signedUrl; });
}
} catch (e) { toast('Could not load: ' + e.message); }
finally { busy(false); }
}
async function refresh(){ await load(); render(); }
async function logAct(project_id, site_id, text){ if (['master','exec'].includes(me.role)) await sb.from('activity').insert({project_id, site_id, text, client_visible: false, actor: me.id}); }
const proj = id => D.projects.find(p => p.id === id);
const site = id => D.sites.find(s => s.id === id);
const cname = id => D.clients.find(c => c.id === id)?.name || '—';
const uname = id => D.profiles.find(u => u.id === id)?.name || '—';
const vname = id => D.vendors.find(v => v.id === id)?.name || 'Not assigned';
const itemsOf = sid => D.items.filter(i => i.site_id === sid);
const photosOf = (sid, label) => D.photos.filter(p => p.site_id === sid && (!label || p.label === label));
const itemArea = i => i.w && i.h ? num(i.w * i.h * (i.qty || 1)) : 0;
const shopArea = sid => num(itemsOf(sid).reduce((a, i) => a + itemArea(i), 0));
const rateOf = (s, i) => D.rates.s[s.id] ?? D.rates.k[s.project_id]?.[i.kind] ?? D.rates.p[s.project_id] ?? 0;
const itemAmt = (s, i) => itemArea(i) * rateOf(s, i);
const shopAmt = s => itemsOf(s.id).reduce((a, i) => a + itemAmt(s, i), 0);
const billOf = (pid, list) => { const sub = list.reduce((a, s) => a + shopAmt(s), 0), area = num(list.reduce((a, s) => a + shopArea(s.id), 0)), g = D.bill.g[pid] ?? 18;
const ch = (D.bill.c[pid] || []).map(c => ({...c, value: !list.length ? 0 : c.basis === 'fixed' ? c.amount : c.basis === 'per_shop' ? c.amount * list.length : c.basis === 'per_sqft' ? c.amount * area : sub * c.amount / 100}));
const other = ch.reduce((a, c) => a + c.value, 0), taxable = sub + other, gst = taxable * g / 100;
return {sub, area, ch, other, taxable, g, gst, total: taxable + gst, n: list.length}; };
const rejList = ss => ss.filter(s => s.client_rejections > 0 && s.status !== 'ok');
const workText = sid => itemsOf(sid).map(i => esc(i.kind) + (i.w && i.h ? ` ${num(i.w)}×${num(i.h)}` : '') + (i.qty > 1 ? ` ×${i.qty}` : '')).join(', ');
const isClient = () => me.role === 'client';
const canEdit = s => s && (me.role === 'master' || (me.role === 'exec' && proj(s.project_id)?.exec_id === me.id && s.status !== 'ok') || (me.role === 'vendor' && s.vendor_id === me.vendor_id && EDITABLE.includes(s.status)));
const can = a => ({master:['dash','projects','qc','team','reports','shop'], exec:['dash','projects','qc','reports','shop'], accounts:['dash','reports'], client:['dash','review','reports'], vendor:['jobs','shop']}[me.role] || []).includes(a);
const chip = s => isClient()
? `<span class="chip c-${s.status === 'ok' ? 'ok' : s.status === 'client' ? 'client' : s.status === 'rej' ? 'rej' : 'assigned'}">${CST[s.status]}</span>`
: `<span class="chip c-${s.status}">${ST[s.status]}</span>`;
const img = (path, alt, cap) => path && urls[path] ? `<graphic/>` : `<p class="nophoto">No photo</p>`;
function render(){
if (!can(view)) view = me.role === 'vendor' ? 'jobs' : 'dash';
const ss = D.sites;
const items = [['dash','Dashboard'],['projects','Projects'],['qc','QC review', ss.filter(s => ['qc','rej'].includes(s.status)).length],['review','Review shops', ss.filter(s => s.status === 'client').length],['jobs','My jobs', ss.filter(s => EDITABLE.includes(s.status)).length],['team','Team & clients'],['reports', isClient() ? 'Proof decks' : 'Reports & billing']].filter(i => can(i[0]));
const cur = view === 'shop' ? (me.role === 'vendor' ? 'jobs' : 'projects') : view;
$('nav').innerHTML = items.map(([k, l, n]) => `<button data-v="${k}" class="${cur === k ? 'on' : ''}">${l}${n ? `<span class="ct">${n}</span>` : ''}</button>`).join('');
$('me').innerHTML = `<b>${esc(me.name)}</b>${RL[me.role]}<p class="links" style="margin-top:10px"><button class="btn s" id="rf" style="background:transparent;color:#C9D1DC;border-color:#333B48">Refresh</button><button class="btn s" id="out" style="background:transparent;color:#C9D1DC;border-color:#333B48">Sign out</button></p>`;
$('out').onclick = logout; $('rf').onclick = refresh;
$('main').innerHTML = ({dash: vDash, projects: vProjects, qc: vQC, review: vReview, team: vTeam, reports: vReports, jobs: vJobs, shop: vShop})[view]();
}
$('nav').addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; view = b.dataset.v; projOpen = shopOpen = null; await load(); render(); window.scrollTo(0, 0); });
const go = (v, extra = {}) => { view = v; if ('proj' in extra) projOpen = extra.proj; if ('shop' in extra) shopOpen = extra.shop; render(); window.scrollTo(0, 0); };
function vDash(){
const ps = D.projects, ss = D.sites, c = k => ss.filter(s => s.status === k).length;
const hello = {master:'Everything across every client, live.', exec:'Only the projects assigned to you.', accounts:'Approved work and billing across projects.', client:'Your campaigns, shops and proof — nothing else.'}[me.role];
const k = isClient()
? [['Total shops', ss.length], ['In progress', c('assigned') + c('qc') + c('qc_rej')], ['Ready for your review', c('client')], ['Approved', c('ok')], ['Rejected · being redone', c('rej')]]
: [['Projects', ps.length], ['Total shops', ss.length], ['Awaiting photos', c('assigned') + c('qc_rej')], ['With QC', c('qc') + c('rej')], ['With client', c('client')], ['Client approved', c('ok')]];
const pipe = isClient()
? [[['assigned','qc','qc_rej'],'#A3ACBA'],[['client'],'#5C6FE0'],[['ok'],'#1FA67A'],[['rej'],'#E0574D']]
: [[['assigned'],'#A3ACBA'],[['qc','rej'],'#E0A42B'],[['client'],'#5C6FE0'],[['ok'],'#1FA67A'],[['qc_rej'],'#E0574D']];
const prow = p => { const s = ss.filter(x => x.project_id === p.id), n = s.length || 1;
return `<div class="grid" style="gap:6px"><p class="row"><b>${esc(p.name)}</b><span class="muted">${isClient() ? esc(p.type) : esc(cname(p.client_id)) + ' · ' + esc(uname(p.exec_id)) + ' · ' + esc(vname(p.vendor_id))}</span><span class="sp"/><span class="muted">${s.filter(x => x.status === 'ok').length}/${s.length} approved</span></p><p class="bar">${pipe.map(([k, col]) => `<i style="width:${s.filter(x => k.includes(x.status)).length / n * 100}%;background:${col}"/>`).join('')}</p></div>`; };
const cta = isClient() && c('client') ? `<button class="btn p" data-go="review">Review ${c('client')} shop${c('client') > 1 ? 's' : ''}</button>` : (can('qc') && c('qc') + c('rej') ? `<button class="btn p" data-go="qc">Open QC (${c('qc') + c('rej')})</button>` : '');
const start = me.role === 'master' && !ps.length ? `<div class="card sec"><h2>Get started</h2><p class="muted">1. Add your executives, clients and vendors in <b>Team & clients</b>. 2. Create a project in <b>Projects</b>: pick the client, executive and vendor, and paste the shop names and addresses. 3. The vendor measures each shop, adds the work (flex, glow sign, hoarding…) and photos from the phone. 4. You check it in <b>QC review</b>, and the client approves.</p></div>` : '';
return `<div class="top"><div><h1>${isClient() ? 'Welcome, ' + esc(me.name) : 'Dashboard'}</h1><p>${hello}</p></div><p>${cta}</p></div>
<div class="grid k6"><p>${k.map(([l, v]) => `</p><p class="card kpi"><span>${l}</span><b>${v}</b></p><p>`).join('')}</p></div>${start}
<div class="grid two sec"><div class="card"><h2>Progress by project</h2><div class="grid" style="gap:18px"><p>${ps.map(prow).join('') || '</p><p class="muted">No projects yet.</p><p>'}</p></div>
<p class="note" style="margin-top:16px">${isClient() ? 'Grey in progress · blue ready for your review · green approved · red rejected' : 'Grey awaiting photos · amber with QC · blue with client · green approved · red sent back to vendor'}</p></div>
<div class="card"><h2>Latest activity</h2><div class="act"><p>${D.activity.slice(0, 8).map(a => `</p><p>${esc(a.text)}<small>${esc(proj(a.project_id)?.name || '')} · ${ago(a.created_at)}</small></p><p>`).join('') || '</p><p class="muted">Nothing yet.</p><p>'}</p></div></div></div>`;
}
function vProjects(){
if (projOpen && proj(projOpen)) return vProject(proj(projOpen));
const M = me.role === 'master';
return `<div class="top"><div><h1>Projects</h1><p>${M ? 'Give each project to a client, an executive and a vendor, with the list of shops.' : 'Projects assigned to you.'}</p></div><p>${M ? '</p><button class="btn p" data-a="newProj">New project</button><p>' : ''}</p></div>
<div class="grid pcards"><p>${D.projects.map(p => { const s = D.sites.filter(x => x.project_id === p.id); return `</p><button class="card pc" data-a="open" data-id="${p.id}"><span class="muted">${esc(p.type)} · ${esc(p.city || '')}</span><h3>${esc(p.name)}</h3>
<p class="facts"><span>Client</span><b>${esc(cname(p.client_id))}</b><span>Executive</span><b>${esc(uname(p.exec_id))}</b><span>Vendor</span><b>${esc(vname(p.vendor_id))}</b><span>Shops</span><b>${s.length} · ${s.filter(x => x.status === 'ok').length} approved</b></p></button><p>`; }).join('') || `</p><p class="card empty">${M ? 'No projects yet. Create the first one.' : 'No projects assigned to you yet.'}</p><p>`}</p></div>`;
}
function vProject(p){
const ss = D.sites.filter(s => s.project_id === p.id), M = me.role === 'master';
const execs = D.profiles.filter(u => u.role === 'exec' && !u.disabled);
const vopts = sel => D.vendors.map(v => `<option value="${v.id}" ${v.id="==" sel="" ?="" 'selected'="" :="" ''}="">${esc(v.name)}${v.city ? ' · ' + esc(v.city) : ''}</option>`).join('');
const kr = D.rates.k[p.id] || {};
return `<div class="top"><div><button class="btn s" data-a="back">← All projects</button><h1 style="margin-top:12px">${esc(p.name)}</h1><p>${esc(p.type)} · ${esc(p.city || '')} · client <b>${esc(cname(p.client_id))}</b></p></div>
<p class="row">${M ? `<label style="min-width:200px">Executive<select data-c="exec" data-id="${p.id}"><option value="">Not assigned</option>${execs.map(u => `<option value="${u.id}" ${u.id="==" p.exec_id="" ?="" 'selected'="" :="" ''}="">${esc(u.name)}</option>`).join('')}</select></label>
<label style="min-width:200px">Vendor<select data-c="pvend" data-id="${p.id}"><option value="">Not assigned</option>${vopts(p.vendor_id)}</select></label>` : `<span class="muted">Vendor: <b>${esc(vname(p.vendor_id))}</b></span>`}
<button class="btn p" data-a="addShops">Add shops</button></p></div>
${M ? `<div class="card" style="margin-bottom:16px"><p class="row"><b>Client rates</b><span class="muted">Default ${inr(D.rates.p[p.id] || 0)}/sq ft${Object.keys(kr).length ? ' · ' + Object.entries(kr).map(([k, r]) => esc(k) + ' ' + inr(r)).join(' · ') : ''}</span><span class="sp"/><button class="btn s" data-a="rates">Set rates</button></p>
<p class="row" style="margin-top:10px"><b>GST & other charges</b><span class="muted">GST ${num(D.bill.g[p.id] ?? 18)}%${(D.bill.c[p.id] || []).map(c => ' · ' + esc(c.label) + ' ' + (c.basis === 'percent' ? num(c.amount) + '%' : inr(c.amount) + ' ' + BASIS[c.basis])).join('')}</span><span class="sp"/><button class="btn s" data-a="billing">GST & charges</button></p><p class="note" style="margin:6px 0 0">Vendors never see rates, GST or charges.</p></div>` : ''}

<p class="note sec">The vendor measures each shop, adds the work and the photos from their phone. “Open” lets your team see a shop, or fill it in on the vendor’s behalf.</p>`;
}
function vShop(){
const s = site(shopOpen); if (!s) { view = me.role === 'vendor' ? 'jobs' : 'projects'; return vJobs(); }
const p = proj(s.project_id), E = canEdit(s), its = itemsOf(s.id), V = me.role === 'vendor';
const notesH = [s.status === 'qc_rej' && s.qc_remark ? `` : '', s.client_rejections && s.status !== 'ok' ? `` : '', !V && s.vendor_note ? `<p class="vnote">Vendor note: ${esc(s.vendor_note)}</p>` : '', !V && s.qc_note_client ? `<p class="vnote">Last note to client: ${esc(s.qc_note_client)}</p>` : ''].join('');
const itemRow = i => E ? `<p class="item"><select data-it="kind" data-id="${i.id}" aria-label="Type of work">${KINDS.map(k => `<option ${k="==" i.kind="" ?="" 'selected'="" :="" ''}="">${k}</option>`).join('')}${KINDS.includes(i.kind) ? '' : `<option selected="selected">${esc(i.kind)}</option>`}</select>
<label>Width ft<input type="number" step="0.01" min="0" inputmode="decimal" data-it="w" data-id="${i.id}" value="${i.w ?? ''}"/></label>
<label>Height ft<input type="number" step="0.01" min="0" inputmode="decimal" data-it="h" data-id="${i.id}" value="${i.h ?? ''}"/></label>
<label>Qty<input type="number" step="1" min="1" inputmode="numeric" data-it="qty" data-id="${i.id}" value="${i.qty}"/></label>
<label class="wide">Material / note<input data-it="material" data-id="${i.id}" value="${esc(i.material || '')}" placeholder="e.g. star flex, LED"/></label>
<button class="btn s bad" data-a="delItem" data-id="${i.id}" aria-label="Remove this work">Remove</button></p>`
: `<p class="row"><b>${esc(i.kind)}</b><span class="muted">${i.w && i.h ? num(i.w) + ' × ' + num(i.h) + ' ft' : 'size not set'}${i.qty > 1 ? ' × ' + i.qty : ''}${i.material ? ' · ' + esc(i.material) : ''}</span></p>`;
const ph = label => { const list = photosOf(s.id, label);
return `<div class="gal"><p>${list.map(x => `</p><figure>${img(x.path, label + ' photo of ' + s.name, (label === 'before' ? 'Before' : 'After') + ' · ' + s.name + ' · ' + phText(x))}<figcaption>${phInfo(x)}${its.length > 1 && E ? `<select data-ph="${x.id}" aria-label="Which work is this photo of"><option value="">All work</option>${its.map(i => `<option value="${i.id}" ${i.id="==" x.item_id="" ?="" 'selected'="" :="" ''}="">${esc(i.kind)}</option>`).join('')}</select>` : (x.item_id ? `<span>${esc(its.find(i => i.id === x.item_id)?.kind || '')}</span>` : '')}</figcaption>${E ? `<button class="x" data-a="delPhoto" data-id="${x.id}" aria-label="Delete photo">×</button>` : ''}</figure><p>`).join('')}
${E ? `</p><label class="addph">+ ${label === 'before' ? 'Before' : 'After'} photo<input type="file" accept="image/*" ${v="" ?="" 'capture="environment" '="" :="" 'multiple'}="" data-up="${label}"/></label><p>` : ''}${!list.length && !E ? '</p><p class="muted">None</p><p>' : ''}</p></div>`; };
const ok = its.length && its.every(i => i.w && i.h) && photosOf(s.id, 'after').length;
return `<div class="top"><div><button class="btn s" data-a="${V ? 'toJobs' : 'backProj'}" data-id="${p?.id}">← ${V ? 'My jobs' : esc(p?.name || 'Project')}</button><h1 style="margin-top:12px">${esc(s.name)}</h1><p>${esc(s.address || '')}${s.city ? ', ' + esc(s.city) : ''} · ${esc(p?.name || '')}</p></div><p>${chip(s)}</p></div>
${notesH ? `<p class="qcnotes" style="margin-bottom:16px">${notesH}</p>` : ''}
<div class="card"><p class="row" style="margin-bottom:12px"/><h2 style="font-size:20px">Work at this shop</h2><span class="sp"/>${E ? '<button class="btn p s" data-a="addItem">+ Add work</button>' : ''}
<div class="grid" style="gap:12px"><p>${its.map(itemRow).join('') || `</p><p class="muted">${E ? 'Add each thing done here — flex board, glow sign, hoarding — with its size.' : 'No work added yet.'}</p><p>`}</p></div><p>
${its.length ? `</p><p class="muted" style="margin:12px 0 0">Total area: <b>${shopArea(s.id)} sq ft</b></p><p>` : ''}</p></div>
<p class="card sec"/><h2>Before photos</h2>${ph('before')}
<p class="card sec"/><h2>After photos</h2>${ph('after')}
${E && EDITABLE.includes(s.status) ? `<div class="card sec"><p>${s.status === 'qc_rej' ? `</p><label style="margin-bottom:12px">Your note for QC (what you retook or checked)</label><p class="note" style="margin:0 0 12px">Retake: delete the old photo with × and add a new one. Reverify: keep the photos and explain in the note.</p><p>` : ''}</p><button class="btn p" style="width:100%" data-a="submitShop" ${ok="" ?="" ''="" :="" 'disabled'}="">${s.status === 'qc_rej' ? 'Send back to QC' : 'Send for QC'}</button><p class="note" style="margin:8px 0 0">${ok ? 'Everything is filled in.' : 'Needs at least one work item with width and height, and at least one after photo.'}${V ? ' Each photo is stamped with your location and the time — allow location when the phone asks.' : ''}</p></div>` : ''}`;
}
function vJobs(){
const ps = D.projects;
const card = s => `<button class="card pc" data-a="openShop" data-id="${s.id}"><p class="row"/><h3 style="font-size:19px">${esc(s.name)}</h3><span class="sp"/>${s.status === 'assigned' ? '<span class="chip c-assigned">To do</span>' : `<span class="chip c-rej">${s.client_rejections ? 'Retake / reverify' : 'Redo'}</span>`}
<span class="muted">${esc(s.address || '')}${s.city ? ', ' + esc(s.city) : ''}</span>
<span class="muted">${workText(s.id) || 'Not measured yet'} · ${photosOf(s.id).length} photo${photosOf(s.id).length === 1 ? '' : 's'}</span>
${s.status === 'qc_rej' ? `${s.client_rejections ? `<span class="muted">Client said: ${esc(s.client_remark || '')}</span>` : ''}` : ''}</button>`;
return `<div class="top"><div><h1>My jobs</h1><p>Open a shop, add the work done there with its size, take the photos and send it for checking.</p></div></div>
${ps.map(p => { const todo = D.sites.filter(s => s.project_id === p.id && EDITABLE.includes(s.status)), done = D.sites.filter(s => s.project_id === p.id && !EDITABLE.includes(s.status));
return `<div class="card sec"><div class="row"><p/><h2 style="font-size:21px;margin:0">${esc(p.name)}</h2><span class="muted">${esc(p.type)}${p.city ? ' · ' + esc(p.city) : ''} · ${todo.length} to do · ${done.length} sent</span><span class="sp"/><p>${p.vendor_id === me.vendor_id ? `</p><button class="btn s" data-a="vAddShop" data-id="${p.id}">+ Add shop</button><p>` : ''}</p></div>
<div class="grid qgrid" style="margin-top:14px"><p>${todo.map(card).join('') || '</p><p class="muted">Nothing to do here right now.</p><p>'}</p></div><p>
${done.length ? `</p><details style="margin-top:12px"><summary class="muted">Sent shops (${done.length})</summary><div class="grid" style="gap:8px;margin-top:10px"><p>${done.map(s => `</p><p class="row"><b>${esc(s.name)}</b><span class="sp"/><span class="chip c-${s.status === 'ok' ? 'ok' : 'qc'}">${s.status === 'ok' ? 'Approved' : 'Being checked'}</span></p><p>`).join('')}</p></div></details><p>` : ''}</p></div>`; }).join('') || '<p class="card empty">No projects yet. When a project is given to you, its shops show up here.</p>'}`;
}
const strip = s => { const a = photosOf(s.id, 'after'), b = photosOf(s.id, 'before'), all = [...a, ...b], show = all.slice(0, 6);
return `<div class="strip"><p>${show.map(x => `</p><figure>${img(x.path, x.label + ' photo', (x.label === 'before' ? 'Before' : 'After') + ' · ' + s.name + ' · ' + phText(x))}<figcaption><b>${x.label === 'before' ? 'Before' : 'After'}</b>${phInfo(x)}</figcaption></figure><p>`).join('') || '</p><p class="nophoto">No photo</p><p>'}${all.length > 6 ? `</p><span class="more">+${all.length - 6}</span><p>` : ''}</p></div>`; };
const facts = s => { const p = proj(s.project_id);
return `<p class="facts"><span>Project</span><b>${esc(p?.name)}</b>${isClient() ? '' : `<span>Client</span><b>${esc(cname(p?.client_id))}</b><span>Vendor</span><b>${esc(vname(s.vendor_id))}</b>`}<span>Address</span><b>${esc(s.address || '')}${s.city ? ', ' + esc(s.city) : ''}</b><span>Work</span><b>${workText(s.id) || '—'}</b><span>Area</span><b>${shopArea(s.id)} sq ft</b><span>GPS</span><b>${gps(s)}</b><span>Shot</span><b>${fmtT(s.shot_at)}</b></p>`; };
