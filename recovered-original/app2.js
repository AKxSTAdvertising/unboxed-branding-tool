function vQC(){
const crej = D.sites.filter(s => s.status === 'rej'), q = D.sites.filter(s => s.status === 'qc');
const notes = s => { const h = (s.client_rejections ? `` : '') + (s.status === 'qc' && s.vendor_note ? `<p class="vnote">Vendor note: ${esc(s.vendor_note)}</p>` : ''); return h ? `<p class="qcnotes">${h}</p>` : ''; };
const card = (s, rejd) => `<div class="card qc"><p class="row"/><h3 style="font-size:19px">${esc(s.name)}</h3>${s.client_rejections ? `<span class="chip c-rej">Client rejected${s.client_rejections > 1 ? ' ' + s.client_rejections + '×' : ''}</span>` : ''}<span class="sp"/><button class="btn s" data-a="openShop" data-id="${s.id}">All photos</button><p>${strip(s)}${notes(s)}${facts(s)}
</p><p class="row">${rejd ? `<button class="btn ok s" data-a="qcOk" data-id="${s.id}">Send back to client</button><button class="btn bad s" data-a="qcNo" data-id="${s.id}">Vendor: retake / reverify</button>` : `<button class="btn ok s" data-a="qcOk" data-id="${s.id}">${s.client_rejections ? 'Send to client to reconsider' : 'Approve · send to client'}</button><button class="btn bad s" data-a="qcNo" data-id="${s.id}">Reject · send to vendor</button>`}</p></div>`;
return `<div class="top"><div><h1>QC review</h1><p>Every shop leaves QC with your note — to the client or to the vendor.</p></div></div>
<h2 class="sec">Rejected by client · decide (${crej.length})</h2><p class="muted" style="margin:4px 0 14px">Send it back to the client with your explanation, or send it to the vendor to retake or reverify.</p>
<div class="grid qgrid"><p>${crej.map(s => card(s, 1)).join('') || '</p><p class="card empty">No client rejections waiting.</p><p>'}</p></div>
<h2 class="sec">Photos to check (${q.length})</h2>
<div class="grid qgrid"><p>${q.map(s => card(s, 0)).join('') || '</p><p class="card empty">Nothing waiting for QC.</p><p>'}</p></div>`;
}
function vReview(){
const q = D.sites.filter(s => s.status === 'client');
return `<div class="top"><div><h1>Review shops</h1><p>Approve the work you are happy with. Reject with a reason and our team will check it and come back to you.</p></div><p>${q.length > 1 ? `</p><button class="btn ok" data-a="bulk">Approve selected</button><p>` : ''}</p></div>
<div class="grid qgrid"><p>${q.map(s => `</p><div class="card qc"><p class="row">${q.length > 1 ? `<input type="checkbox" data-pick="${s.id}" aria-label="Select ${esc(s.name)}" style="width:22px;min-height:22px"/>` : ''}</p><h3 style="font-size:19px">${esc(s.name)}</h3>${s.client_rejections ? '<span class="chip c-client">Sent again · please reconsider</span>' : ''}<p>${strip(s)}</p><div class="qcnotes"><p>${s.qc_note_client ? `</p><p class="vnote"><b>Note from our team:</b> ${esc(s.qc_note_client)}</p><p>` : ''}${s.client_rejections ? `</p><p class="muted">Your earlier remark: ${esc(s.client_remark || '')}</p><p>` : ''}</p></div><p>${facts(s)}
</p><p class="row"><button class="btn ok s" data-a="cOk" data-id="${s.id}">Approve</button><button class="btn bad s" data-a="cNo" data-id="${s.id}">Reject</button></p></div><p>`).join('') || '</p><p class="card empty">You are all caught up — nothing waiting for your review.</p><p>'}</p></div>`;
}
function vTeam(){
const team = D.profiles.filter(u => ['master','exec','accounts'].includes(u.role));
const tog = u => u.role === 'master' ? '<span class="muted">Owner</span>' : `<p class="links"><button class="btn s" data-a="tog" data-id="${u.id}">${u.disabled ? 'Turn on' : 'Turn off'}</button><button class="btn s" data-a="pw" data-id="${u.id}">Reset password</button><button class="btn s bad" data-a="rmUser" data-id="${u.id}">Remove</button></p>`;
return `<div class="top"><div><h1>Team & clients</h1><p>Only you can add people. Every login sees only what is assigned to it.</p></div></div>

<div class="card sec"><p class="row" style="margin-bottom:12px"/><h2 style="font-size:20px">Clients</h2><span class="sp"/><button class="btn p s" data-a="addClient">Add client</button>
<p class="note">A client login shows only that client’s projects, photos, decks and invoices. It never shows other client names, how many clients you have, vendors or vendor rates.</p></div>
<div class="card sec"><p class="row" style="margin-bottom:12px"/><h2 style="font-size:20px">Vendors</h2><span class="sp"/><button class="btn p s" data-a="addVendor">Add vendor</button>
<p class="note">Vendors see only the projects and shops given to them. They never see rates, clients’ names or other vendors.</p></div>`;
}
function vReports(){
const ps = D.projects; if (!ps.find(p => p.id === repProj)) repProj = ps[0]?.id;
const p = proj(repProj);
if (!p) return `<div class="top"><p/><h1>${isClient() ? 'Proof decks' : 'Reports & billing'}</h1></div><p class="card empty">No projects yet.</p>`;
const ss = D.sites.filter(s => s.project_id === p.id), ok = ss.filter(s => s.status === 'ok'), rej = rejList(ss), bill = ok.reduce((a, s) => a + shopAmt(s), 0);
const fin = billOf(p.id, ok), est = billOf(p.id, ss.filter(s => shopArea(s.id) > 0));
const billBox = (t, b, note) => `<div class="card"><h2 style="font-size:20px;margin-bottom:4px">${t}</h2><p class="muted" style="margin:0 0 10px">${note}</p><table class="bt"><tbody><tr><td>Work value · ${b.n} shop${b.n === 1 ? '' : 's'} · ${b.area} sq ft</td><td>${inr(b.sub)}</td></tr>${b.ch.map(c => `<tr><td>${esc(c.label)} <span class="muted">(${c.basis === 'percent' ? num(c.amount) + '% of work value' : inr(c.amount) + ' ' + BASIS[c.basis]})</span></td><td>${inr(c.value)}</td></tr>`).join('')}<tr><td>Taxable value</td><td>${inr(b.taxable)}</td></tr><tr><td>GST @ ${num(b.g)}%</td><td>${inr(b.gst)}</td></tr><tr class="tot"><td>Grand total</td><td>${inr(b.total)}</td></tr></tbody></table></div>`;
const mini = (s, good) => { const a = photosOf(s.id, 'after')[0], b = photosOf(s.id, 'before')[0];
return `<div class="sl"><p class="h"><span>${esc(s.name)}</span><span class="st" style="color:${good ? '#0F7B5F' : '#C2342B'}">${good ? 'APPROVED' : 'REJECTED'}</span></p><p class="im">${img(b?.path, 'Before', 'Before · ' + s.name)}${img(a?.path, 'After', 'After · ' + s.name)}</p><p>${good ? workText(s.id) : 'Remark: ' + esc(s.client_remark || '')}</p></div>`; };
const rows = ok.flatMap(s => itemsOf(s.id).map(i => `<tr><td>${esc(s.name)}</td><td>${esc(i.kind)}</td><td>${num(i.w)} × ${num(i.h)} ft${i.qty > 1 ? ' × ' + i.qty : ''}</td><td>${itemArea(i)} sq ft</td><td>${inr(rateOf(s, i))}/sq ft</td><td><b>${inr(itemAmt(s, i))}</b></td></tr>`)).join('');
return `<div class="top"><div><h1>${isClient() ? 'Proof decks' : 'Reports & billing'}</h1><p>Decks are built from the latest approvals every time you download.</p></div>
<label style="min-width:240px">Project<select data-c="rep">${ps.map(x => `<option value="${x.id}" ${x.id="==" p.id="" ?="" 'selected'="" :="" ''}="">${esc(x.name)}${isClient() ? '' : ' · ' + esc(cname(x.client_id))}</option>`).join('')}</select></label></div>
<div class="grid k6"><p class="card kpi"><span>Approved shops</span><b style="color:var(--ok)">${ok.length}</b></p><p class="card kpi"><span>Rejected by client (open)</span><b style="color:var(--bad)">${rej.length}</b></p><p class="card kpi"><span>Approved area</span><b>${num(ok.reduce((a, s) => a + shopArea(s.id), 0))} sq ft</b></p><p class="card kpi"><span>Final bill incl. GST</span><b>${inr(fin.total)}</b></p></div>
<div class="card sec"><p class="row"/><h2 style="font-size:20px;margin:0">Downloads</h2><span class="sp"/>
<button class="btn ok" data-a="dl" data-id="ok" ${ok.length="" ?="" ''="" :="" 'disabled'}="">Approved PPT</button><button class="btn bad" data-a="dl" data-id="rej" ${rej.length="" ?="" ''="" :="" 'disabled'}="">Rejected PPT</button><button class="btn" data-a="dl" data-id="csv">Excel (CSV)</button>
<p class="note" id="dlnote" style="margin:10px 0 0"/></div>
<p class="grid two sec">${billBox('Estimate', est, 'All measured shops, whatever their status. What the project costs if everything is approved.')}${billBox('Final bill', fin, 'Only client-approved shops. This is what gets invoiced.')}</p>
<div class="grid two sec"><div class="card"><h2>Approved deck · preview</h2><div class="grid slides"><p>${ok.map(s => mini(s, 1)).join('') || '</p><p class="muted">No approved shops yet.</p><p>'}</p></div></div>
<div class="card"><h2>Rejected deck · preview</h2><div class="grid slides"><p>${rej.map(s => mini(s, 0)).join('') || '</p><p class="muted">Nothing rejected.</p><p>'}</p></div></div></div>
`;
}
const dlg = $('dlg'), dlgf = $('dlgf');
function ask(title, fields, okLabel, cb, intro){
dlgf.innerHTML = `<h2 style="font-size:22px;margin-bottom:10px">${esc(title)}</h2>${intro ? `<p class="muted" style="margin:0 0 12px">${intro}</p>` : ''}<p class="grid" style="gap:12px">${fields.map(f => `<label>${esc(f.l)}${f.opts ? `<select name="${f.n}">${f.opts.map(o => `<option value="${esc(o[0])}" ${o[0]="==" f.v="" ?="" 'selected'="" :="" ''}="">${esc(o[1])}</option>`).join('')}</select>` : f.area ? `` : `<input name="${f.n}" type="${f.t || 'text'}" ${f.req="" ?="" 'required'="" :="" ''}="" ${f.step="" 'step="' + f.step + '" min="0" '="" ${f.min="" 'minlength="' + f.min + '" placeholder="${esc(f.ph || '')}" value="${esc(f.v ?? '')}"/>`}</label>`).join('')}</p>
<p class="err" id="derr"/><p class="row" style="justify-content:flex-end"><button class="btn" value="cancel" formnovalidate="">Cancel</button><button class="btn p" value="ok">${esc(okLabel)}</button></p>`;
dlgf.onsubmit = async e => {
if (e.submitter?.value !== 'ok') return;
e.preventDefault();
const btn = e.submitter, v = {};
for (const [k, x] of new FormData(dlgf).entries()) v[k] = typeof x === 'string' ? x.trim() : x;
btn.disabled = true; busy(true);
try { await cb(v); dlg.close(); }
catch (x) { $('derr').textContent = x.message || String(x); }
finally { btn.disabled = false; busy(false); }
};
dlg.showModal(); dlgf.querySelector('input,select,textarea')?.focus();
}
const parseShops = (txt, city) => txt.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const i = l.indexOf(','); return i < 0 ? {name: l, address: null, city} : {name: l.slice(0, i).trim(), address: l.slice(i + 1).trim() || null, city}; }).filter(x => x.name);
const SHOP_PH = 'Sharma Stores, Mall Road\nGupta Hardware, Civil Lines\nOne shop per line: name, address';
function getPos(){ return new Promise((res, rej) => {
if (!navigator.geolocation) return rej(new Error('This phone cannot share location'));
navigator.geolocation.getCurrentPosition(p => res({lat: p.coords.latitude, lng: p.coords.longitude}), () => rej(new Error('Turn on location and allow it for this site, then try again')), {enableHighAccuracy: true, timeout: 20000, maximumAge: 60000});
}); }
async function stamp(file, label){
const bmp = await createImageBitmap(file).catch(() => { throw new Error('That file is not a photo'); });
const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
const g = c.getContext('2d'); g.drawImage(bmp, 0, 0, c.width, c.height);
const fs = Math.max(14, Math.round(c.width / 48)), bh = fs * 1.9;
g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, c.height - bh, c.width, bh);
g.fillStyle = '#fff'; g.font = `${fs}px Arial`; g.textBaseline = 'middle'; g.fillText(label, fs * .6, c.height - bh / 2);
return new Promise(r => c.toBlob(r, 'image/jpeg', .82));
}
async function addPhotos(s, files, label){
let pos = null;
if (me.role === 'vendor') pos = await getPos(); else { try { pos = await getPos(); } catch (_) {} }
const when = new Date().toLocaleString('en-IN');
const place = pos ? await placeName(pos.lat, pos.lng) : null;
for (const f of files) {
const path = `${s.id}/${label}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.jpg`;
const blob = await stamp(f, `${label.toUpperCase()} · ${s.name} · ${place ? place + ' · ' : ''}${pos ? pos.lat.toFixed(5) + ', ' + pos.lng.toFixed(5) : 'no GPS'} · ${when}`);
must(await sb.storage.from('photos').upload(path, blob, {contentType: 'image/jpeg'}));
const {error} = await sb.from('site_photos').insert({site_id: s.id, label, path, lat: pos?.lat ?? null, lng: pos?.lng ?? null, place, uploaded_by: me.id});
if (error) { await sb.storage.from('photos').remove([path]); throw new Error(error.message); }
}
}
const A = {
open: id => go('projects', {proj: id}),
back: () => go('projects', {proj: null}),
backProj: id => go('projects', {proj: id, shop: null}),
toJobs: () => go('jobs', {shop: null}),
openShop: id => go('shop', {shop: id}),
newProj: () => {
if (!D.clients.length) return toast('Add a client first in Team & clients');
const execs = D.profiles.filter(u => u.role === 'exec' && !u.disabled);
ask('New project', [{l:'Project name', n:'name', req:1}, {l:'Client', n:'client_id', opts: D.clients.map(c => [c.id, c.name])}, {l:'Executive who handles it', n:'exec_id', opts: [['', 'Assign later'], ...execs.map(u => [u.id, u.name])]}, {l:'Vendor who does the work', n:'vendor_id', opts: [['', 'Assign later'], ...D.vendors.map(v => [v.id, v.name + (v.city ? ' · ' + v.city : '')])]}, {l:'Campaign type', n:'type', opts: TYPES.map(t => [t, t])}, {l:'City', n:'city', req:1}, {l:'Client rate (₹ per sq ft, default)', n:'rate', t:'number', step:'0.01', v:'0'}, {l:'Shops (one per line: name, address)', n:'shops', area:1, rows:6, ph: SHOP_PH}], 'Create project', async v => {
const shops = parseShops(v.shops || '', v.city);
const p = must(await sb.from('projects').insert({name: v.name, client_id: v.client_id, exec_id: v.exec_id || null, vendor_id: v.vendor_id || null, type: v.type, city: v.city, rate: +v.rate || 0}).select(PCOLS).single());
if (shops.length) must(await sb.from('sites').insert(shops.map(x => ({...x, project_id: p.id}))));
await logAct(p.id, null, 'Project created · ' + p.name + ' · ' + shops.length + ' shops' + (p.vendor_id ? ' · vendor ' + vname(p.vendor_id) : ''));
projOpen = p.id; await refresh(); toast('Project created with ' + shops.length + ' shop' + (shops.length === 1 ? '' : 's'));
}, 'The vendor fills in sizes, work and photos. You only need the shop names and addresses.');
},
addShops: () => { const p = proj(projOpen);
ask('Add shops · ' + p.name, [{l:'Shops (one per line: name, address)', n:'shops', area:1, rows:8, req:1, ph: SHOP_PH}], 'Add shops', async v => {
const shops = parseShops(v.shops, p.city); if (!shops.length) throw new Error('Write at least one shop');
must(await sb.from('sites').insert(shops.map(x => ({...x, project_id: p.id}))));
await logAct(p.id, null, shops.length + ' shops added'); await refresh(); toast(shops.length + ' shop' + (shops.length === 1 ? '' : 's') + ' added');
}); },
vAddShop: id => { const p = proj(id);
ask('Add a shop · ' + p.name, [{l:'Shop name', n:'name', req:1}, {l:'Address', n:'address', req:1}, {l:'City', n:'city', v: p.city || ''}], 'Add shop', async v => {
const sid = must(await sb.rpc('vendor_add_site', {p_project: p.id, p_name: v.name, p_address: v.address, p_city: v.city || null}));
await refresh(); go('shop', {shop: sid}); toast('Shop added — now add the work and photos');
}); },
rates: () => { const p = proj(projOpen), kr = D.rates.k[p.id] || {};
ask('Client rates · ' + p.name, [{l:'Default rate (₹ per sq ft)', n:'_default', t:'number', step:'0.01', v: D.rates.p[p.id] ?? 0}, ...KINDS.map(k => ({l: k + ' (₹ per sq ft, blank = default)', n: k, t:'number', step:'0.01', v: kr[k] ?? ''}))], 'Save rates', async v => {
must(await sb.from('projects').update({rate: +v._default || 0}).eq('id', p.id));
const up = KINDS.filter(k => v[k] !== '').map(k => ({project_id: p.id, kind: k, rate: +v[k]})), del = KINDS.filter(k => v[k] === '');
if (up.length) must(await sb.from('project_rates').upsert(up));
if (del.length) must(await sb.from('project_rates').delete().eq('project_id', p.id).in('kind', del));
await refresh(); toast('Rates saved');
}, 'Only you, accounts, the executive and this client see rates. Vendors never do.'); },
billing: () => { const p = proj(projOpen), cs = D.bill.c[p.id] || [], rows = [0, 1, 2, 3], bopts = [['fixed', 'One time for the project'], ['per_shop', 'Per shop'], ['per_sqft', 'Per sq ft'], ['percent', 'Percent of work value']];
ask('GST & other charges · ' + p.name, [{l:'GST %', n:'gst', t:'number', step:'0.01', v: D.bill.g[p.id] ?? 18}, ...rows.flatMap(i => [{l:'Charge ' + (i + 1) + ' · name', n:'l' + i, v: cs[i]?.label || '', ph: ['e.g. Transport', 'e.g. Installation', 'e.g. Design', ''][i]}, {l:'Charge ' + (i + 1) + ' · amount (₹ or %)', n:'a' + i, t:'number', step:'0.01', v: cs[i]?.amount ?? ''}, {l:'Charge ' + (i + 1) + ' · how it is charged', n:'b' + i, v: cs[i]?.basis || 'fixed', opts: bopts}])], 'Save', async v => {
const g = v.gst === '' ? 18 : +v.gst; if (!(g >= 0 && g <= 100)) throw new Error('GST must be between 0 and 100');
if (rows.some(i => !!v['l' + i] !== (v['a' + i] !== ''))) throw new Error('Give each charge both a name and an amount, or leave both empty');
const add = rows.filter(i => v['l' + i]).map(i => ({project_id: p.id, label: v['l' + i], amount: +v['a' + i], basis: v['b' + i]}));
if (add.some(c => !(c.amount >= 0))) throw new Error('Amounts cannot be negative');
must(await sb.from('project_billing').upsert({project_id: p.id, gst_rate: g}));
must(await sb.from('project_charges').delete().eq('project_id', p.id));
if (add.length) must(await sb.from('project_charges').insert(add));
await refresh(); toast('GST & charges saved'); }, 'Added on top of the work value (area × rate) in the Estimate and the Final bill. Leave a charge empty to remove it. Vendors never see this.'); },
delSite: id => { const s = site(id);
ask('Remove ' + s.name + '?', [], 'Remove shop', async () => { must(await sb.from('sites').delete().eq('id', id)); await refresh(); toast('Shop removed'); }, 'Its work items and photos are removed too.'); },
addItem: () => run(async () => { must(await sb.from('site_items').insert({site_id: shopOpen, kind: KINDS[0], qty: 1})); await refresh(); }),
delItem: id => run(async () => { must(await sb.from('site_items').delete().eq('id', id)); await refresh(); }),
delPhoto: id => { const x = D.photos.find(p => p.id === id);
ask('Delete this photo?', [], 'Delete', async () => { must(await sb.from('site_photos').delete().eq('id', id)); await sb.storage.from('photos').remove([x.path]); await refresh(); }); },
submitShop: () => run(async () => { must(await sb.rpc('submit_shop', {p_site: shopOpen, p_note: ($('vnote')?.value || '').trim() || null})); delete vnoteDraft[shopOpen]; await load(); go(me.role === 'vendor' ? 'jobs' : 'projects', {shop: null}); }, 'Sent for QC — the team will check it'),
qcOk: id => { const s = site(id), again = s.client_rejections > 0;
ask((again ? 'Send to client to reconsider · ' : 'Send to client · ') + s.name, [{l:'Note for the client', n:'r', area:1, req:1, ph: again ? 'e.g. We checked again: the board matches the approved size and position.' : 'e.g. Installed as per brief, photos checked.'}], 'Send to client', async v => { must(await sb.rpc('qc_decide', {p_site: id, p_ok: true, p_remark: v.r})); await refresh(); toast('Sent to the client with your note'); }, again ? 'Client said: ' + esc(s.client_remark || '') + '. The client will see your note with the photos.' : 'The client will see your note with the photos.'); },
qcNo: id => { const s = site(id), rejd = s.status === 'rej';
ask((rejd ? 'Retake / reverify · ' : 'Reject · ') + s.name, [{l:'Note for the vendor', n:'r', area:1, req:1, ph:'e.g. Retake the after photo in daylight, show the full board.'}], 'Send to vendor', async v => { must(await sb.rpc('qc_decide', {p_site: id, p_ok: false, p_remark: v.r})); await refresh(); toast('Sent to ' + vname(s.vendor_id) + ' with your note'); }, s.client_rejections ? 'Client said: ' + esc(s.client_remark || '') + '. The vendor sees this and your note, then retakes the photos or reverifies and sends it back to QC.' : 'The vendor sees your note and sends the shop back to QC.'); },
cOk: id => run(async () => { must(await sb.rpc('client_decide', {p_sites: [id], p_ok: true, p_remark: null})); await refresh(); }, 'Approved — added to the Approved PPT'),
cNo: id => { const s = site(id);
ask('Reject · ' + s.name, [{l:'What needs to change?', n:'r', area:1, req:1}], 'Reject', async v => { must(await sb.rpc('client_decide', {p_sites: [id], p_ok: false, p_remark: v.r})); await refresh(); toast('Sent to our team — they will check it and come back to you'); }); },
bulk: () => { const ids = [...document.querySelectorAll('[data-pick]:checked')].map(x => x.dataset.pick);
if (!ids.length) return toast('Tick the shops to approve first');
run(async () => { const n = must(await sb.rpc('client_decide', {p_sites: ids, p_ok: true, p_remark: null})); await refresh(); toast(n + ' shops approved'); }); },
addUser: () => ask('Add team member', [{l:'Name', n:'name', req:1}, {l:'Login email', n:'email', t:'email', req:1}, {l:'Password (8+ characters)', n:'password', min:8, req:1}, {l:'Role', n:'role', opts: [['exec', 'Executive · sees only assigned projects'], ['accounts', 'Accounts · billing and reports']]}], 'Add member', async v => {
await adminFn('create_user', v); await refresh(); toast(v.name + ' can now sign in'); }),
addClient: () => ask('Add client', [{l:'Company name', n:'name', req:1}, {l:'Client login email', n:'email', t:'email', req:1}, {l:'Password (8+ characters)', n:'password', min:8, req:1}], 'Add client', async v => {
if (D.clients.some(c => c.name.toLowerCase() === v.name.toLowerCase())) throw new Error('A client with this name already exists. Use “Add login” on it instead.');
const c = must(await sb.from('clients').insert({name: v.name, color: COLORS[D.clients.length % COLORS.length]}).select().single());
try { await adminFn('create_user', {name: v.name, email: v.email, password: v.password, role: 'client', client_id: c.id}); }
catch (x) { await refresh(); throw new Error('Client added, but the login failed: ' + x.message + '. Use “Add login” on it to try again.'); }
await refresh(); toast(v.name + ' has its own private login'); }),
addVendor: () => ask('Add vendor', [{l:'Vendor name', n:'name', req:1}, {l:'City', n:'city', req:1}, {l:'Phone', n:'phone'}, {l:'Login email (for the vendor’s phone)', n:'email', t:'email'}, {l:'Password (8+ characters, if email given)', n:'password'}], 'Add vendor', async v => {
if (v.email && (v.password || '').length < 8) throw new Error('Give a password of at least 8 characters, or leave the email empty');
const vd = must(await sb.from('vendors').insert({name: v.name, city: v.city, phone: v.phone || null}).select().single());
if (v.email) { try { await adminFn('create_user', {name: v.name, email: v.email, password: v.password, role: 'vendor', vendor_id: vd.id}); } catch (x) { await refresh(); throw new Error('Vendor added, but the login failed: ' + x.message); } }
await refresh(); toast('Vendor added'); }),
addLogin: (id, b) => { const kind = b.dataset.kind, name = kind === 'client' ? cname(id) : vname(id);
ask('New login · ' + name, [{l:'Person’s name', n:'name', v: name, req:1}, {l:'Login email', n:'email', t:'email', req:1}, {l:'Password (8+ characters)', n:'password', min:8, req:1}], 'Create login', async v => {
await adminFn('create_user', {...v, role: kind, [kind + '_id']: id}); await refresh(); toast('Login created'); }); },
tog: id => { const u = D.profiles.find(x => x.id === id);
run(async () => { await adminFn('set_disabled', {user_id: id, disabled: !u.disabled}); await refresh(); }, u.name + (u.disabled ? ' can sign in again' : ' can no longer sign in')); },
pw: id => { const u = D.profiles.find(x => x.id === id);
ask('New password · ' + u.name, [{l:'New password (8+ characters)', n:'password', min:8, req:1}], 'Set password', async v => { await adminFn('reset_password', {user_id: id, password: v.password}); toast('Password changed — share it with ' + u.name); }); },
rmUser: id => { const u = D.profiles.find(x => x.id === id), n = u.role === 'exec' ? D.projects.filter(p => p.exec_id === id).length : 0;
ask('Remove ' + u.name + '?', [], 'Remove login', async () => { await adminFn('delete_user', {user_id: id}); await refresh(); toast(u.name + ' removed'); },
esc(u.email) + ' will not be able to sign in again.' + (n ? ' Their ' + n + ' project' + (n > 1 ? 's' : '') + ' will show “Not assigned” until you pick another executive.' : '') + (u.role === 'client' ? ' The client and its projects stay; you can add a new login later.' : '') + (u.role === 'vendor' ? ' The vendor and its shops stay; you can add a new login later.' : '') + ' To stop someone for a while instead, use Turn off.'); },
dl: (kind, b) => download(kind, b)
};
$('main').addEventListener('click', e => {
const g = e.target.closest('[data-go]'); if (g) { go(g.dataset.go); return; }
const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
e.preventDefault(); A[b.dataset.a]?.(b.dataset.id, b);
});
$('main').addEventListener('change', async e => {
const el = e.target;
if (el.dataset.up) { const files = [...el.files]; el.value = ''; if (!files.length) return; const s = site(shopOpen);
return run(async () => { await addPhotos(s, files, el.dataset.up); await refresh(); }, files.length + ' photo' + (files.length > 1 ? 's' : '') + ' added'); }
if (el.dataset.it) { const f = el.dataset.it; let v = el.value.trim();
if (['w','h'].includes(f)) v = v === '' ? null : +v; if (f === 'qty') v = Math.max(1, parseInt(v) || 1); if (f === 'material') v = v || null;
if ((f === 'w' || f === 'h') && v !== null && !(v > 0)) return toast('Size must be more than zero');
return run(async () => { must(await sb.from('site_items').update({[f]: v}).eq('id', el.dataset.id)); await refresh(); }); }
if (el.dataset.ph) return run(async () => { must(await sb.from('site_photos').update({item_id: el.value || null}).eq('id', el.dataset.ph)); await refresh(); });
if (el.dataset.c === 'rep') { repProj = el.value; render(); return; }
if (el.dataset.c === 'vend') { const s = site(el.dataset.id);
return run(async () => { must(await sb.from('sites').update({vendor_id: el.value || null, updated_at: new Date().toISOString()}).eq('id', s.id)); await logAct(s.project_id, s.id, 'Vendor ' + vname(el.value) + ' assigned · ' + s.name); await refresh(); }, s.name + ' → ' + vname(el.value)); }
if (el.dataset.c === 'pvend') { const p = proj(el.dataset.id);
return run(async () => { must(await sb.from('projects').update({vendor_id: el.value || null}).eq('id', p.id)); await logAct(p.id, null, 'Project given to vendor ' + vname(el.value)); await refresh(); }, 'Project given to ' + vname(el.value)); }
if (el.dataset.c === 'exec') { const p = proj(el.dataset.id);
return run(async () => { must(await sb.from('projects').update({exec_id: el.value || null}).eq('id', p.id)); await logAct(p.id, null, 'Project assigned to ' + uname(el.value)); await refresh(); }, 'Now handled by ' + uname(el.value)); }
});
let pptLib = null;
function loadPpt(){
if (window.PptxGenJS) return Promise.resolve();
return pptLib ||= new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pptxgenjs/3.12.0/pptxgen.bundle.js'; s.onload = res;
s.onerror = () => { const t = document.createElement('script'); t.src = 'https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js'; t.onload = res; t.onerror = () => rej(new Error('Could not load the PPT builder')); document.head.appendChild(t); };
document.head.appendChild(s); });
}
async function dataUrl(path){
if (!path || !urls[path]) return null;
try { const b = await (await fetch(urls[path])).blob(); return await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); }); } catch (_) { return null; }
}
async function buildPpt(p, list, good){
await loadPpt(); const x = new PptxGenJS(); x.layout = 'LAYOUT_WIDE'; const cl = cname(p.client_id), F = 'Arial', NAVY = '12161D', ACC = good ? '0F7B5F' : 'C2342B';
const head = (sl, title) => { sl.background = {color:'F6F7F9'}; sl.addShape(x.ShapeType.rect, {x:0, y:0, w:13.33, h:.9, fill:{color:NAVY}});
sl.addText(cl + ' · ' + p.name, {x:.5, y:.15, w:7.5, h:.6, fontSize:16, color:'FFFFFF', bold:true, fontFace:F});
sl.addText(good ? 'APPROVED BY CLIENT' : 'REJECTED BY CLIENT', {x:8.3, y:.2, w:4.5, h:.5, fontSize:14, bold:true, color:'FFFFFF', fill:{color:ACC}, align:'center', fontFace:F});
sl.addText(title, {x:.5, y:1.05, w:12.3, h:.7, fontSize:28, bold:true, color:'14171C', fontFace:F}); };
const pic = (sl, d, xx, yy, w, h, cap) => { if (d) sl.addImage({data: d, x: xx, y: yy, w, h, sizing: {type: 'cover', w, h}}); else sl.addText('No photo', {x: xx, y: yy, w, h, fill: {color: 'E3E6EB'}, color: '5B6472', align: 'center', fontFace: F});
sl.addText(cap, {x: xx, y: yy + h + .02, w, h: .45, fontSize: 9, color: '5B6472', fontFace: F, valign: 'top'}); };
let s = x.addSlide(); s.background = {color: NAVY};
s.addText((good ? 'APPROVED' : 'REJECTED') + ' PROOF OF EXECUTION', {x:.7, y:1.6, w:12, h:.5, fontSize:16, color: good ? '4FD1A5' : 'FF8A80', bold:true, charSpacing:4, fontFace:F});
s.addText(p.name, {x:.7, y:2.2, w:12, h:1.2, fontSize:48, color:'FFFFFF', bold:true, fontFace:F});
s.addText(cl + ' · ' + p.type + (p.city ? ' · ' + p.city : ''), {x:.7, y:3.4, w:12, h:.6, fontSize:20, color:'A9B3C2', fontFace:F});
s.addText(list.length + ' shop' + (list.length > 1 ? 's' : '') + (good ? ' approved by client · ' + num(list.reduce((a, q) => a + shopArea(q.id), 0)) + ' sq ft' : ' to be redone') + ' · ' + new Date().toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'}), {x:.7, y:4.1, w:12, h:.5, fontSize:16, color:'A9B3C2', fontFace:F});
s.addText('UNBOXED THINKING', {x:.7, y:6.6, w:6, h:.4, fontSize:14, color:'F26B1D', bold:true, fontFace:F});
for (const q of list) {
const before = photosOf(q.id, 'before'), after = photosOf(q.id, 'after'), its = itemsOf(q.id);
const sl = x.addSlide(); head(sl, q.name);
const [bi, ai] = await Promise.all([dataUrl(before[0]?.path), dataUrl(after[0]?.path)]);
pic(sl, bi, .5, 1.95, 4.2, 3.15, 'Before' + (before[0] ? ' · ' + phText(before[0]) : '')); pic(sl, ai, 4.9, 1.95, 4.2, 3.15, 'After' + (after[0]?.item_id ? ' · ' + (its.find(i => i.id === after[0].item_id)?.kind || '') : '') + (after[0] ? ' · ' + phText(after[0]) : ''));
const rows = [['Address', (q.address || '') + (q.city ? ', ' + q.city : '')], ['GPS', gps(q)], ['Photo taken', fmtT(q.shot_at)], ...(isClient() ? [] : [['Vendor', vname(q.vendor_id)]])];
if (good) rows.push(['Approved', (q.approved_by || cl) + (q.approved_at ? ' · ' + fmtT(q.approved_at) : '')]);
sl.addTable(rows.map(r => [{text: r[0], options: {color: '5B6472'}}, {text: r[1], options: {bold: true, color: '14171C'}}]), {x: 9.35, y: 1.95, w: 3.5, colW: [1.15, 2.35], fontSize: 10, fontFace: F, border: {type: 'none'}, rowH: .36});
sl.addTable([[{text:'Work', options:{bold:true, color:'5B6472'}}, {text:'Size', options:{bold:true, color:'5B6472'}}, {text:'Qty', options:{bold:true, color:'5B6472'}}, {text:'Area', options:{bold:true, color:'5B6472'}}], ...its.map(i => [i.kind + (i.material ? ' · ' + i.material : ''), (num(i.w) || '—') + ' × ' + (num(i.h) || '—') + ' ft', String(i.qty), itemArea(i) + ' sq ft'])], {x: 9.35, y: 4.0, w: 3.5, colW: [1.5, .9, .4, .7], fontSize: 9, fontFace: F, color: '14171C', border: {type: 'solid', pt: .5, color: 'D8DCE2'}, rowH: .28});
if (!good) sl.addText('Client remark: ' + (q.client_remark || ''), {x: .5, y: 5.8, w: 12.3, h: .8, fontSize: 18, color: 'C2342B', bold: true, fill: {color: 'FBE3E1'}, fontFace: F, margin: 10});
const extra = [...after.slice(1), ...before.slice(1)];
for (let i = 0; i < extra.length; i += 6) {
const more = x.addSlide(); head(more, q.name + ' · more photos');
const chunk = extra.slice(i, i + 6), ds = await Promise.all(chunk.map(c => dataUrl(c.path)));
chunk.forEach((c, j) => pic(more, ds[j], .5 + (j % 3) * 4.15, 1.95 + Math.floor(j / 3) * 2.65, 3.95, 2.25, (c.label === 'before' ? 'Before' : 'After') + (c.item_id ? ' · ' + (its.find(it => it.id === c.item_id)?.kind || '') : '') + ' · ' + phText(c)));
}
}
return x.write({outputType: 'blob'});
}
async function download(kind, btn){
const p = proj(repProj), note = $('dlnote');
btn.disabled = true; note.textContent = 'Building the file…'; busy(true);
try {
let data, filename; const base = (p.name + ' ' + cname(p.client_id)).replace(/[^\w ]+/g, '').trim().replace(/ +/g, ' ');
await load();
const ss = D.sites.filter(s => s.project_id === p.id);
if (kind === 'csv') {
const rows = [['Shop','Address','City','GPS','Status','Work','Material','Width ft','Height ft','Qty','Area sq ft', ...(isClient() ? [] : ['Vendor']), 'Rate','Amount','Remark']];
ss.forEach(s => { const its = itemsOf(s.id); (its.length ? its : [null]).forEach(i => rows.push([s.name, s.address || '', s.city || '', gps(s), isClient() ? CST[s.status] : ST[s.status], i?.kind || '', i?.material || '', i?.w ?? '', i?.h ?? '', i?.qty ?? '', i ? itemArea(i) : '', ...(isClient() ? [] : [vname(s.vendor_id)]), i ? rateOf(s, i) : '', i && s.status === 'ok' ? itemAmt(s, i) : 0, s.client_remark || (isClient() ? '' : s.qc_remark) || ''])); });
const sumRows = (t, b) => [[], [t], ['Work value (' + b.n + ' shops, ' + b.area + ' sq ft)', num(b.sub)], ...b.ch.map(c => [c.label + ' (' + (c.basis === 'percent' ? num(c.amount) + '% of work value' : c.amount + ' ' + BASIS[c.basis]) + ')', num(c.value)]), ['Taxable value', num(b.taxable)], ['GST ' + num(b.g) + '%', num(b.gst)], ['Grand total', num(b.total)]];
rows.push(...sumRows('FINAL BILL · client-approved shops', billOf(p.id, ss.filter(s => s.status === 'ok'))), ...sumRows('ESTIMATE · all measured shops', billOf(p.id, ss.filter(s => shopArea(s.id) > 0))));
data = new Blob(['﻿' + rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\r\n')], {type: 'text/csv'}); filename = base + ' shops.csv';
} else {
const good = kind === 'ok';
data = await buildPpt(p, good ? ss.filter(s => s.status === 'ok') : rejList(ss), good);
filename = base + (good ? ' Approved' : ' Rejected') + ' PPT.pptx';
}
const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; document.body.appendChild(a); a.click(); a.remove();
setTimeout(() => URL.revokeObjectURL(a.href), 10000);
render(); $('dlnote') && ($('dlnote').textContent = 'Downloaded ' + filename);
} catch (e) { $('dlnote') && ($('dlnote').textContent = 'Could not build the file: ' + (e.message || e)); }
finally { btn.disabled = false; busy(false); }
}
$('main').addEventListener('input', e => { if (e.target.id === 'vnote') vnoteDraft[shopOpen] = e.target.value; });
const lb = document.createElement('div'); lb.id = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-label', 'Photo viewer');
lb.innerHTML = `<button class="lbnav prev" data-l="prev" aria-label="Previous photo">‹</button><button class="lbnav next" data-l="next" aria-label="Next photo">›</button>`;
document.body.appendChild(lb);
const L = {list: [], i: 0, s: 1, x: 0, y: 0}, lbImg = lb.querySelector('#lbimg'), lbSt = lb.querySelector('.lbstage');
const lbApply = () => { lbImg.style.transform = `translate(${L.x}px,${L.y}px) scale(${L.s})`; };
const lbFit = () => { L.s = 1; L.x = L.y = 0; lbApply(); };
const lbShow = i => { L.i = (i + L.list.length) % L.list.length; const it = L.list[L.i]; lbImg.src = it.src; lbImg.alt = it.cap; $('lbcap').textContent = it.cap + (L.list.length > 1 ? '  ·  ' + (L.i + 1) + ' of ' + L.list.length : ''); $('lbopen').href = it.src; lbFit(); lb.querySelectorAll('.lbnav').forEach(b => b.hidden = L.list.length < 2); };
const zoomAt = (f, cx, cy) => { const r = lbSt.getBoundingClientRect(), ox = (cx ?? r.left + r.width / 2) - r.left - r.width / 2, oy = (cy ?? r.top + r.height / 2) - r.top - r.height / 2;
const ns = Math.min(8, Math.max(1, L.s * f)), k = ns / L.s; L.x = ox - (ox - L.x) * k; L.y = oy - (oy - L.y) * k; L.s = ns; if (L.s === 1) L.x = L.y = 0; lbApply(); };
const lbClose = () => { lb.classList.remove('on'); document.body.style.overflow = ''; lbImg.removeAttribute('src'); };
$('main').addEventListener('click', e => { const im = e.target.closest('img[data-zoom]'); if (!im) return; e.preventDefault(); e.stopPropagation();
const box = im.closest('.gal, .strip, .im') || im.parentElement, all = [...box.querySelectorAll('img[data-zoom]')];
L.list = all.map(x => ({src: x.src, cap: x.dataset.cap || x.alt})); lb.classList.add('on'); document.body.style.overflow = 'hidden'; lbShow(all.indexOf(im)); lb.querySelector('[data-l="x"]').focus(); }, true);
lb.addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (!b) return; const a = b.dataset.l;
if (a === 'x') lbClose(); else if (a === 'in') zoomAt(1.5); else if (a === 'out') zoomAt(1 / 1.5); else if (a === 'fit') lbFit(); else if (a === 'prev') lbShow(L.i - 1); else if (a === 'next') lbShow(L.i + 1); });
document.addEventListener('keydown', e => { if (!lb.classList.contains('on')) return; if (e.key === 'Escape') lbClose(); else if (e.key === 'ArrowLeft') lbShow(L.i - 1); else if (e.key === 'ArrowRight') lbShow(L.i + 1); else if (e.key === '+' || e.key === '=') zoomAt(1.5); else if (e.key === '-') zoomAt(1 / 1.5); });
const P = new Map(); let pinch = null, drag = null;
lbSt.addEventListener('pointerdown', e => { lbSt.setPointerCapture(e.pointerId); P.set(e.pointerId, {x: e.clientX, y: e.clientY});
if (P.size === 2) { const [a, b] = [...P.values()]; pinch = {d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: L.s}; drag = null; } else drag = {x: e.clientX, y: e.clientY, lx: L.x, ly: L.y}; });
lbSt.addEventListener('pointermove', e => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, {x: e.clientX, y: e.clientY});
if (pinch && P.size === 2) { const [a, b] = [...P.values()]; zoomAt(pinch.s * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d / L.s, (a.x + b.x) / 2, (a.y + b.y) / 2); }
else if (drag && L.s > 1) { L.x = drag.lx + e.clientX - drag.x; L.y = drag.ly + e.clientY - drag.y; lbApply(); } });
const lbUp = e => { if (drag && !pinch && L.s === 1 && P.size === 1 && L.list.length > 1) { const dx = e.clientX - drag.x; if (Math.abs(dx) > 60) lbShow(L.i + (dx < 0 ? 1 : -1)); }
P.delete(e.pointerId); if (P.size < 2) pinch = null; if (!P.size) drag = null; };
lbSt.addEventListener('pointerup', lbUp); lbSt.addEventListener('pointercancel', lbUp);
lbSt.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.25 : 0.8, e.clientX, e.clientY); }, {passive: false});
lbSt.addEventListener('dblclick', e => { if (L.s > 1) lbFit(); else zoomAt(2.5, e.clientX, e.clientY); });
sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT' && me) { me = null; showAuth('login'); } });
boot();
