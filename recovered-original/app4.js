RL.coord = 'Coordinator'; RL.designer = 'Designer';
KIND.backend = ['Coordinator','#2250C8']; KIND.design = ['Designer','#7A3FC2']; KIND.qc = KIND.backend;
KGROUP.splice(0, KGROUP.length, ['','All steps'], ['backend','Coordinator'], ['design','Designer'], ['client','Client'], ['vendor','Field team'], ['pw','Photos & work'], ['team','Team'], ['billing','Rates & billing']);
logSumHTML = function(){ const rows = logFiltered(), n = k => rows.filter(a => inGroup(a, k)).length;
return [['Steps', rows.length], ['Coordinator', n('backend')], ['Designer', n('design')], ['Client', n('client')], ['Field team', n('vendor')], ['Photos & work', n('pw')]].map(([l, v]) => `<p class="card kpi"><span>${l}</span><b>${v}</b></p>`).join(''); };
const SCOLS2 = SCOLS + ',stage,note_vendor,note_client,note_designer,designer_note,sent_back,noc_name,noc_phone,noc_address,tent_sqft,done_at,client_returned';
const WHO = {field:['Field team','#0F8B8D'], backend:['Coordinator','#2250C8'], design:['Designer','#7A3FC2'], client:['Client','#C2620B'], prod:['Production','#C8322B'], done:['Done','#0F7B5F']};
const STEPS = [['Recce & NOC','field'], ['Group & PPT','backend'], ['Initial approval','client'], ['Backend verification','backend'], ['Creative design','design'], ['Client approval','client'], ['Sq. ft. calculation','backend'], ['Printing & installation','prod'], ['Post-install PPT','backend'], ['Final OK & billing','client']];
const STG = {recce:[1,'field'], recce_check:[2,'backend'], client_recce:[3,'client'], verify:[4,'backend'], design:[5,'design'], creative_check:[5,'backend'], client_creative:[6,'client'], sqft:[7,'backend'], install:[8,'prod'], install_check:[9,'backend'], client_final:[10,'client'], done:[11,'done']};
const LBL = {recce:'Recce', noc:'NOC', creative:'Creative', before:'Before', after:'Installed'};
const PH_BY = {recce:['recce','before','noc'], recce_check:['recce','before','noc'], client_recce:['recce','before','noc'], verify:['recce','before'], design:['recce','before'], creative_check:['creative'], client_creative:['creative'], sqft:['creative'], install:['creative','after'], install_check:['after'], client_final:['after'], done:['after']};
const stepN = s => (STG[s.stage] || STG.recce)[0];
const waitOn = s => (STG[s.stage] || STG.recce)[1];
const isBack = s => !!me && (me.role === 'master' || me.role === 'coord' || (me.role === 'exec' && proj(s.project_id)?.exec_id === me.id));
const stLabel = s => s.stage === 'done' ? 'Done · billed' : `Step ${stepN(s)} · ${STEPS[stepN(s) - 1][0]}${s.stage === 'creative_check' ? ' (check)' : ''}`;
const stChip = s => { const w = WHO[waitOn(s)];
return `<span class="schip" style="--c:${w[1]}">${esc(stLabel(s))}${s.stage === 'done' ? '' : ` · <b>${isClient() && waitOn(s) === 'client' ? 'your approval' : w[0]}</b>`}${s.sent_back ? ' · sent back' : ''}</span>`; };
const tracker = s => { const n = stepN(s);
return `<ol class="trk">${STEPS.map(([t, w], i) => { const k = i + 1, c = k < n ? 'd' : k === n ? 'c' : ''; return `<li class="${c}" style="--c:${WHO[w][1]}"><i>${k < n ? '✓' : k}</i><span>${t}</span><small>${WHO[w][0]}</small></li>`; }).join('')}</ol>`; };
const apItems = sid => itemsOf(sid).filter(i => i.approved !== false);
const apArea = sid => num(apItems(sid).reduce((a, i) => a + itemArea(i), 0));
const apAmt = s => apItems(s.id).reduce((a, i) => a + itemAmt(s, i), 0);
const apText = sid => apItems(sid).map(i => esc(i.kind) + (i.w && i.h ? ` ${num(i.w)}×${num(i.h)}` : '') + (i.qty > 1 ? ` ×${i.qty}` : '')).join(', ');
const rej2 = ss => ss.filter(s => s.client_rejections > 0 && s.stage !== 'done');
const bill2 = (pid, list) => { const sub = list.reduce((a, s) => a + apAmt(s), 0), area = num(list.reduce((a, s) => a + apArea(s.id), 0)), g = D.bill.g[pid] ?? 18;
const ch = (D.bill.c[pid] || []).map(c => ({...c, value: !list.length ? 0 : c.basis === 'fixed' ? c.amount : c.basis === 'per_shop' ? c.amount * list.length : c.basis === 'per_sqft' ? c.amount * area : sub * c.amount / 100}));
const other = ch.reduce((a, c) => a + c.value, 0), taxable = sub + other, gst = taxable * g / 100;
return {sub, area, ch, other, taxable, g, gst, total: taxable + gst, n: list.length}; };
const isPdf = p => /\.pdf$/i.test(p || '');
const fig = (x, del) => { const nm = site(x.site_id)?.name || '', cap = LBL[x.label] + ' · ' + nm + ' · ' + (x.label === 'creative' ? fmtT(x.taken_at) : phText(x));
const body = isPdf(x.path) ? `<a class="pdfbox" href="${esc(urls[x.path] || '#')}" target="_blank" rel="noopener">PDF<small>Open file</small></a>` : img(x.path, LBL[x.label] + ' photo of ' + nm, cap);
return `<figure>${body}<figcaption><b>${LBL[x.label]}</b>${x.label === 'creative' ? `<span class="loc"><span>${fmtT(x.taken_at)}</span></span>` : phInfo(x)}</figcaption>${del ? `<button class="x" data-a="delPhoto" data-id="${x.id}" aria-label="Delete">×</button>` : ''}</figure>`; };
const thumbs = s => { const list = photosOf(s.id).filter(x => (PH_BY[s.stage] || []).includes(x.label));
return list.length ? `<p class="strip">${list.slice(0, 6).map(x => fig(x)).join('')}${list.length > 6 ? `<span class="more">+${list.length - 6}</span>` : ''}</p>` : '<p class="nophoto" style="aspect-ratio:auto;padding:14px">No photo yet</p>'; };
const pipeHTML = list => `<div class="pipe"><p>${STEPS.map(([t, w], i) => `</p><p style="--c:${WHO[w][1]}"><b>${list.filter(s => stepN(s) === i + 1).length}</b><span>${i + 1}. ${t}</span><small>${WHO[w][0]}</small></p><p>`).join('')}</p><p style="--c:${WHO.done[1]}"><b>${list.filter(s => s.stage === 'done').length}</b><span>Done</span><small>Billed</small></p></div>`;
const shopTable = list => ``;
let shopFrom = null;
load = async function(){
shopLog.id = null; busy(true);
try {
const R0 = me.role, noMoney = R0 === 'vendor' || R0 === 'designer', none = Promise.resolve({data: []});
const r = await Promise.all([
sb.from('clients').select('*').order('name'), R0 === 'designer' ? none : sb.from('vendors').select('*').order('name'),
sb.from('projects').select(PCOLS).order('created_at', {ascending: false}), sb.from('sites').select(SCOLS2).order('created_at'),
sb.from('site_items').select('*').order('created_at'), sb.from('site_photos').select('*').order('taken_at'),
noMoney ? none : sb.from('activity').select('*').order('created_at', {ascending: false}).limit(80),
sb.from('profiles').select('*').order('name'),
noMoney ? none : sb.rpc('rates'), noMoney ? none : sb.from('project_rates').select('*'),
noMoney ? none : sb.from('project_billing').select('*'), noMoney ? none : sb.from('project_charges').select('*').order('created_at')]);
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
if (view === 'log' && (NAV[me.role] || []).includes('log')) await loadLog();
} catch (e) { toast('Could not load: ' + e.message); }
finally { busy(false); }
};
const NAV = {master:['dash','projects','flow','log','team','reports'], coord:['dash','projects','flow','log','reports'], exec:['dash','projects','flow','log','reports'], accounts:['dash','log','reports'], designer:['design'], client:['dash','approve','reports'], vendor:['jobs']};
const NAVL = {dash:'Dashboard', projects:'Projects', flow:'Workflow', log:'Work log', team:'Team & clients', design:'Creatives', approve:'Approvals', jobs:'My jobs'};
const home = () => (NAV[me.role] || ['dash'])[0];
render = function(){
if (!(view === 'shop' ? site(shopOpen) : (NAV[me.role] || []).includes(view))) view = home();
const ss = D.sites, cnt = {flow: ss.filter(s => isBack(s) && waitOn(s) === 'backend').length, approve: ss.filter(s => waitOn(s) === 'client').length, jobs: ss.filter(s => ['recce','install'].includes(s.stage)).length, design: ss.filter(s => s.stage === 'design').length};
const cur = view === 'shop' ? (shopFrom && (NAV[me.role] || []).includes(shopFrom) ? shopFrom : home()) : view;
$('nav').innerHTML = (NAV[me.role] || []).map(k => `<button data-v="${k}" class="${cur === k ? 'on' : ''}">${k === 'reports' ? (isClient() ? 'Proof decks' : 'Reports & billing') : NAVL[k]}${cnt[k] ? `<span class="ct">${cnt[k]}</span>` : ''}</button>`).join('');
$('me').innerHTML = `<b>${esc(me.name)}</b>${RL[me.role] || ''}<p class="links" style="margin-top:10px"><button class="btn s" id="rf" style="background:transparent;color:#C9D1DC;border-color:#333B48">Refresh</button><button class="btn s" id="out" style="background:transparent;color:#C9D1DC;border-color:#333B48">Sign out</button></p>`;
$('out').onclick = logout; $('rf').onclick = refresh;
$('main').innerHTML = ({dash: vDash, projects: vProjects, flow: vFlow, log: vLog, team: vTeam, reports: vReports, design: vDesign, approve: vApprove, jobs: vJobs, shop: vShop})[view]();
};
vDash = function(){
const ps = D.projects, ss = D.sites, C = isClient(), g = k => ss.filter(s => waitOn(s) === k).length;
const k = C ? [['Total shops', ss.length], ['Waiting for your approval', g('client')], ['In progress', ss.filter(s => s.stage !== 'done' && waitOn(s) !== 'client').length], ['Done', g('done')]]
: [['Total shops', ss.length], ['Field team', g('field') + g('prod')], ['Coordinator', g('backend')], ['Designer', g('design')], ['Client', g('client')], ['Done', g('done')]];
const bar = p => { const s = ss.filter(x => x.project_id === p.id), n = s.length || 1;
return `<div class="grid" style="gap:6px"><p class="row"><b>${esc(p.name)}</b><span class="muted">${C ? esc(p.type) : esc(cname(p.client_id)) + ' · ' + esc(vname(p.vendor_id))}</span><span class="sp"/><span class="muted">${s.filter(x => x.stage === 'done').length}/${s.length} done</span></p><p class="bar">${Object.keys(WHO).map(w => `<i style="width:${s.filter(x => waitOn(x) === w).length / n * 100}%;background:${WHO[w][1]}"/>`).join('')}</p></div>`; };
const cta = C && g('client') ? `<button class="btn p" data-go="approve">Approve ${g('client')} shop${g('client') > 1 ? 's' : ''}</button>` : (!C && ['master','coord','exec'].includes(me.role) && ss.filter(s => isBack(s) && waitOn(s) === 'backend').length ? `<button class="btn p" data-go="flow">Open workflow (${ss.filter(s => isBack(s) && waitOn(s) === 'backend').length})</button>` : '');
return `<div class="top"><div><h1>${C ? 'Welcome, ' + esc(me.name) : 'Dashboard'}</h1><p>${C ? 'Every shop from recce to billing. You approve the recce, the creative and the final installation.' : 'Recce to billing, live, across every project you can see.'}</p></div><p>${cta}</p></div>
<div class="grid k6"><p>${k.map(([l, v]) => `</p><p class="card kpi"><span>${l}</span><b>${v}</b></p><p>`).join('')}</p></div>
<h2 class="sec">Shops at each step</h2>${pipeHTML(ss)}
<div class="grid two sec"><div class="card"><h2>Progress by project</h2><div class="grid" style="gap:18px"><p>${ps.map(bar).join('') || '</p><p class="muted">No projects yet.</p><p>'}</p></div>
<p class="note" style="margin-top:16px">${Object.values(WHO).map(w => `<span style="color:${w[1]}">■</span> ${w[0]}`).join(' · ')}</p></div>
<div class="card"><h2>Latest activity</h2><div class="act"><p>${D.activity.slice(0, 8).map(a => `</p><p>${esc(a.text)}<small>${esc(proj(a.project_id)?.name || '')} · ${ago(a.created_at)}</small></p><p>`).join('') || '</p><p class="muted">Nothing yet.</p><p>'}</p></div></div></div>
<h2 class="sec">All shops</h2>${shopTable(ss)}`;
};
vProjects = function(){
if (projOpen && proj(projOpen)) return vProject(proj(projOpen));
const M = me.role === 'master';
return `<div class="top"><div><h1>Projects</h1><p>${M ? 'Give each project to a client, an executive and a vendor, with the list of shops.' : 'Projects you can see.'}</p></div><p>${M ? '</p><button class="btn p" data-a="newProj">New project</button><p>' : ''}</p></div>
<div class="grid pcards"><p>${D.projects.map(p => { const s = D.sites.filter(x => x.project_id === p.id); return `</p><button class="card pc" data-a="open" data-id="${p.id}"><span class="muted">${esc(p.type)} · ${esc(p.city || '')}</span><h3>${esc(p.name)}</h3>
<p class="facts"><span>Client</span><b>${esc(cname(p.client_id))}</b><span>Executive</span><b>${esc(uname(p.exec_id))}</b><span>Vendor</span><b>${esc(vname(p.vendor_id))}</b><span>Shops</span><b>${s.length} · ${s.filter(x => x.stage === 'done').length} done</b></p></button><p>`; }).join('') || `</p><p class="card empty">${M ? 'No projects yet. Create the first one.' : 'No projects yet.'}</p><p>`}</p></div>`;
};
vProject = function(p){
const ss = D.sites.filter(s => s.project_id === p.id), M = me.role === 'master', canAdd = ['master','coord'].includes(me.role) || (me.role === 'exec' && p.exec_id === me.id);
const execs = D.profiles.filter(u => u.role === 'exec' && !u.disabled);
const vopts = sel => D.vendors.map(v => `<option value="${v.id}" ${v.id="==" sel="" ?="" 'selected'="" :="" ''}="">${esc(v.name)}${v.city ? ' · ' + esc(v.city) : ''}</option>`).join('');
const kr = D.rates.k[p.id] || {};
return `<div class="top"><div><button class="btn s" data-a="back">← All projects</button><h1 style="margin-top:12px">${esc(p.name)}</h1><p>${esc(p.type)} · ${esc(p.city || '')} · client <b>${esc(cname(p.client_id))}</b></p></div>
<p class="row">${M ? `<label style="min-width:200px">Executive<select data-c="exec" data-id="${p.id}"><option value="">Not assigned</option>${execs.map(u => `<option value="${u.id}" ${u.id="==" p.exec_id="" ?="" 'selected'="" :="" ''}="">${esc(u.name)}</option>`).join('')}</select></label>
<label style="min-width:200px">Vendor<select data-c="pvend" data-id="${p.id}"><option value="">Not assigned</option>${vopts(p.vendor_id)}</select></label>` : `<span class="muted">Vendor: <b>${esc(vname(p.vendor_id))}</b></span>`}
${canAdd ? '<button class="btn p" data-a="addShops">Add shops</button>' : ''}</p></div>
${M ? `<div class="card" style="margin-bottom:16px"><p class="row"><b>Client rates</b><span class="muted">Default ${inr(D.rates.p[p.id] || 0)}/sq ft${Object.keys(kr).length ? ' · ' + Object.entries(kr).map(([k, r]) => esc(k) + ' ' + inr(r)).join(' · ') : ''}</span><span class="sp"/><button class="btn s" data-a="rates">Set rates</button></p>
<p class="row" style="margin-top:10px"><b>GST & other charges</b><span class="muted">GST ${num(D.bill.g[p.id] ?? 18)}%${(D.bill.c[p.id] || []).map(c => ' · ' + esc(c.label) + ' ' + (c.basis === 'percent' ? num(c.amount) + '%' : inr(c.amount) + ' ' + BASIS[c.basis])).join('')}</span><span class="sp"/><button class="btn s" data-a="billing">GST & charges</button></p><p class="note" style="margin:6px 0 0">Vendors and designers never see rates, GST or charges.</p></div>` : ''}
${pipeHTML(ss)}
`;
};
const flowBtns = s => { const b = (act, l, c) => `<button class="btn ${c} s" data-a="adv" data-act="${act}" data-id="${s.id}">${l}</button>`;
return ({recce_check: b('to_client', 'Send recce to client', 'ok') + b('to_vendor', 'Back to field team', 'bad'), verify: `<button class="btn p s" data-a="openShop" data-id="${s.id}">Verify sizes</button>`,
creative_check: b('to_client', 'Send creative to client', 'ok') + b('to_designer', 'Back to designer', 'bad'), sqft: b('to_print', 'Send for printing', 'ok'),
install_check: b('to_client', 'Send for final OK', 'ok') + b('to_vendor', 'Back to field team', 'bad')})[s.stage] || ''; };
const flowCard = s => { const p = proj(s.project_id);
const notes = (s.client_returned ? `` : '') + (['recce_check','install_check'].includes(s.stage) && s.vendor_note ? `<p class="vnote">Field team: ${esc(s.vendor_note)}</p>` : '') + (s.stage === 'creative_check' && s.designer_note && !s.client_returned ? `<p class="vnote">Designer: ${esc(s.designer_note)}</p>` : '');
return `<div class="card qc"><p class="row"/><h3 style="font-size:19px">${esc(s.name)}</h3><span class="sp"/><button class="btn s" data-a="openShop" data-id="${s.id}">Open shop</button>
<p class="muted">${esc(p?.name || '')} · ${esc(cname(p?.client_id))}${s.address ? ' · ' + esc(s.address) : ''}</p><p>${thumbs(s)}${notes ? `</p><p class="qcnotes">${notes}</p><p>` : ''}
</p><p class="facts"><span>Sizes</span><b>${apText(s.id) || '—'}</b><span>Area</span><b>${apArea(s.id)} sq ft</b>${s.noc_name ? `<span>NOC</span><b>${esc(s.noc_name)} · ${esc(s.noc_phone || '')}</b>` : ''}<span>Vendor</span><b>${esc(vname(s.vendor_id))}</b></p>
<p class="row">${flowBtns(s)}</p></div>`; };
function vFlow(){
const mine = D.sites.filter(isBack);
const sec = (st, title, hint) => { const l = mine.filter(s => s.stage === st); return `<h2 class="sec">${title} (${l.length})</h2><p class="muted" style="margin:4px 0 14px">${hint}</p><div class="grid qgrid"><p>${l.map(flowCard).join('') || '</p><p class="card empty">Nothing here.</p><p>'}</p></div>`; };
return `<div class="top"><div><h1>Workflow</h1><p>Recce to billing. Every shop that needs you is here, and every step goes out with your note.</p></div></div>
${pipeHTML(mine)}
${sec('recce_check', 'Step 2 · Check recce & send to client', 'Recce photos, sizes and NOC from the field team. Send the recce to the client, or back to the field team with a note.')}
${sec('verify', 'Step 4 · Verify sizes', 'The client approved the recce. Approve or reject each size, then send it to the designer.')}
${sec('creative_check', 'Step 5 · Check creative', 'The designer uploaded a creative, or the client rejected one. Send it to the client, or back to the designer.')}
${sec('sqft', 'Step 7 · Sq. ft. & send for printing', 'The client approved the creative. Confirm the tentative sq. ft. and send it for printing & installation.')}
${sec('install_check', 'Step 9 · Check installation', 'Installation photos from the field team. Send them to the client for the final OK, or back with a note.')}
<h2 class="sec">Waiting on others</h2><div class="card"><div class="grid" style="gap:8px"><p>${mine.filter(s => !['backend','done'].includes(waitOn(s))).map(s => `</p><p class="row"><button class="lnk" data-a="openShop" data-id="${s.id}">${esc(s.name)}</button><span class="muted">${esc(proj(s.project_id)?.name || '')}</span><span class="sp"/>${stChip(s)}</p><p>`).join('') || '</p><p class="muted">Nobody else is holding a shop right now.</p><p>'}</p></div></div>`;
}
const apCard = s => `<div class="card qc"><p class="row"/><h3 style="font-size:19px">${esc(s.name)}</h3>${s.client_rejections ? '<span class="chip c-client">Sent again</span>' : ''}<span class="sp"/><button class="btn s" data-a="openShop" data-id="${s.id}">Open</button>
<p class="muted">${esc(proj(s.project_id)?.name || '')}${s.address ? ' · ' + esc(s.address) : ''}</p><p>${thumbs(s)}
${s.note_client ? `</p><p class="vnote"><b>Note from our team:</b> ${esc(s.note_client)}</p><p>` : ''}${s.client_rejections && s.client_remark ? `</p><p class="muted">Your earlier remark: ${esc(s.client_remark)}</p><p>` : ''}
</p><p class="facts"><span>Sizes</span><b>${apText(s.id) || '—'}</b><span>Area</span><b>${apArea(s.id)} sq ft</b>${s.stage === 'client_recce' && s.noc_name ? `<span>NOC</span><b>${esc(s.noc_name)}</b>` : ''}</p>
<p class="row"><button class="btn ok s" data-a="adv" data-act="approve" data-id="${s.id}">Approve</button><button class="btn bad s" data-a="adv" data-act="reject" data-id="${s.id}">Reject</button></p></div>`;
function vApprove(){
const sec = (st, title, hint) => { const l = D.sites.filter(s => s.stage === st); return `<h2 class="sec">${title} (${l.length})</h2><p class="muted" style="margin:4px 0 14px">${hint}</p><div class="grid qgrid"><p>${l.map(apCard).join('') || '</p><p class="card empty">Nothing waiting.</p><p>'}</p></div>`; };
return `<div class="top"><div><h1>Approvals</h1><p>Approve what you are happy with. Reject with a reason and our team will come back to you.</p></div></div>
${sec('client_recce', 'Step 3 · Recce to approve', 'Photos and sizes of the shop, and the shop owner’s NOC.')}
${sec('client_creative', 'Step 6 · Creative to approve', 'The artwork that will be printed for this shop.')}
${sec('client_final', 'Step 10 · Installation for final OK', 'Photos after installation. Your OK closes the shop for billing.')}`;
}
vJobs = function(){
const card = s => `<button class="card pc" data-a="openShop" data-id="${s.id}"><p class="row"/><h3 style="font-size:19px">${esc(s.name)}</h3><span class="sp"/><span class="chip ${s.sent_back ? 'c-rej' : 'c-assigned'}">${s.stage === 'recce' ? (s.sent_back ? 'Recce · redo' : 'Recce to do') : (s.sent_back ? 'Install · redo' : 'Install')}</span>
<span class="muted">${esc(s.address || '')}${s.city ? ', ' + esc(s.city) : ''} · ${esc(proj(s.project_id)?.name || '')}</span><span class="muted">${apText(s.id) || 'Not measured yet'}</span>
${s.note_vendor ? `` : ''}</button>`;
const sec = (st, title, hint) => { const l = D.sites.filter(s => s.stage === st); return `<div class="card sec"><h2 style="font-size:21px;margin:0">${title} (${l.length})</h2><p class="muted" style="margin:4px 0 14px">${hint}</p><div class="grid qgrid"><p>${l.map(card).join('') || '</p><p class="muted">Nothing right now.</p><p>'}</p></div></div>`; };
const other = D.sites.filter(s => !['recce','install'].includes(s.stage)), mineP = D.projects.filter(p => p.vendor_id === me.vendor_id);
return `<div class="top"><div><h1>My jobs</h1><p>Step 1: measure the shop, take photos and fill the NOC. Step 8: install the approved creative and send photos.</p></div></div>
${sec('recce', 'Step 1 · Recce & NOC', 'Take the shop sizes, photos and the owner’s NOC, then send it.')}
${sec('install', 'Step 8 · Printing & installation', 'Install the approved creative, correct any size that changed, and send photos.')}
${mineP.length ? `<div class="card sec"><p class="row"><b>Add a shop</b><span class="sp"/>${mineP.map(p => `<button class="btn s" data-a="vAddShop" data-id="${p.id}">+ ${esc(p.name)}</button>`).join('')}</p></div>` : ''}
${other.length ? `<details class="sec"><summary class="muted">Other shops (${other.length})</summary><div class="grid" style="gap:8px;margin-top:10px"><p>${other.map(s => `</p><p class="row"><b>${esc(s.name)}</b><span class="sp"/>${stChip(s)}</p><p>`).join('')}</p></div></details>` : ''}`;
};
function vDesign(){
const l = D.sites.filter(s => s.stage === 'design'), w = D.sites.filter(s => s.stage !== 'design');
const card = s => `<button class="card pc" data-a="openShop" data-id="${s.id}"><p class="row"/><h3 style="font-size:19px">${esc(s.name)}</h3><span class="sp"/><span class="chip ${s.sent_back ? 'c-rej' : 'c-assigned'}">${s.sent_back ? 'Redo' : 'To design'}</span>
<span class="muted">${esc(proj(s.project_id)?.name || '')} · ${esc(cname(proj(s.project_id)?.client_id))}</span><span class="muted">Approved sizes: ${apText(s.id) || '—'}</span>
${s.note_designer ? `` : ''}</button>`;
return `<div class="top"><div><h1>Creatives</h1><p>Open a shop, upload the creative and send it. It goes straight to the coordinator.</p></div></div>
<div class="grid qgrid"><p>${l.map(card).join('') || '</p><p class="card empty">No creatives to make right now.</p><p>'}</p></div>
${w.length ? `<h2 class="sec">Sent (${w.length})</h2><div class="card"><div class="grid" style="gap:8px"><p>${w.map(s => `</p><p class="row"><b>${esc(s.name)}</b><span class="muted">${esc(proj(s.project_id)?.name || '')}</span><span class="sp"/>${stChip(s)}</p><p>`).join('')}</p></div></div>` : ''}`;
}
const actPanel = s => { const B = isBack(s), R0 = me.role; let h = '', hint = '';
const b = (act, l, c) => `<button class="btn ${c || 'p'}" data-a="adv" data-act="${act}" data-id="${s.id}">${l}</button>`;
if (R0 === 'vendor' && s.stage === 'recce') { h = b('submit', s.sent_back ? 'Send recce again' : 'Send recce to coordinator'); hint = 'Needs every size filled, at least one recce photo, and the NOC owner’s name and phone.'; }
else if (R0 === 'vendor' && s.stage === 'install') { h = b('submit', s.sent_back ? 'Send installation again' : 'Send installation photos'); hint = 'Needs at least one installation photo. Correct any size that changed on site.'; }
else if (R0 === 'designer' && s.stage === 'design') { h = b('submit', s.sent_back ? 'Send creative again' : 'Send creative to coordinator'); hint = 'Upload the creative first (image or PDF). It goes to the coordinator, who sends it to the client.'; }
else if (isClient() && waitOn(s) === 'client') { h = b('approve', 'Approve', 'ok') + b('reject', 'Reject', 'bad'); hint = {client_recce: 'Check the recce photos, sizes and NOC.', client_creative: 'Check the creative.', client_final: 'Check the installation photos. Your OK closes the shop for billing.'}[s.stage]; }
else if (B) {
h = ({recce_check: b('to_client', 'Send recce to client', 'ok') + b('to_vendor', 'Back to field team', 'bad'), verify: b('verified', 'Sizes verified · send to designer', 'ok'), design: b('to_client', 'Send creative to client', 'ok'),
creative_check: b('to_client', 'Send creative to client', 'ok') + b('to_designer', 'Back to designer', 'bad'), sqft: b('to_print', 'Confirm sq. ft. · send for printing', 'ok'),
install_check: b('to_client', 'Send to client for final OK', 'ok') + b('to_vendor', 'Back to field team', 'bad')})[s.stage] || '';
hint = ({verify: 'Approve or reject every size above first.', design: 'Waiting for the designer. You can also upload the creative yourself and send it.', sqft: `Tentative sq. ft. from approved sizes: <b>${apArea(s.id)} sq ft</b>.`})[s.stage] || '';
}
const mv = me.role === 'master' ? `<div class="card sec"><p class="row"><b>Move to a step</b><select id="mvst" aria-label="Step">${Object.keys(STG).map(k => `<option value="${k}" ${k="==" s.stage="" ?="" 'selected'="" :="" ''}="">${k === 'done' ? 'Done' : 'Step ' + STG[k][0] + ' · ' + STEPS[STG[k][0] - 1][0] + (k === 'creative_check' ? ' (check)' : '')}</option>`).join('')}</select><button class="btn s" data-a="mvStage" data-id="${s.id}">Move</button></p><p class="note" style="margin:6px 0 0">Only for corrections. It is recorded in the work log.</p></div>` : '';
if (!h) return (s.stage === 'done' ? `<p class="card sec"><b>Done.</b> <span class="muted">Final OK${s.approved_by ? ' by ' + esc(s.approved_by) : ''} · ${fmtT(s.done_at)} · billed on ${apArea(s.id)} sq ft</span></p>` : `<p class="card sec"><span class="muted">Waiting for <b>${WHO[waitOn(s)][0]}</b> · ${esc(stLabel(s))}</span></p>`) + mv;
return `<div class="card sec act"><p class="row">${h}</p><p>${hint ? `</p><p class="note" style="margin:8px 0 0">${hint}</p><p>` : ''}</p></div>` + mv; };
vShop = function(){
const s = site(shopOpen); if (!s) return '';
const p = proj(s.project_id), R0 = me.role, V = R0 === 'vendor', DG = R0 === 'designer', C = isClient(), B = isBack(s), n = stepN(s);
const vEdit = V && ['recce','install'].includes(s.stage), bEdit = B && (s.stage !== 'done' || R0 === 'master'), sizeEdit = vEdit || bEdit;
const its = DG || (C && n > 4) || (V && n >= 8) ? apItems(s.id) : itemsOf(s.id), showAp = n >= 4 && !DG;
const apSel = i => bEdit && n >= 4 ? `<select data-ap="${i.id}" aria-label="Approve this size" class="ap ${i.approved === true ? 'y' : i.approved === false ? 'n' : ''}"><option value="" ${i.approved="=" null="" ?="" 'selected'="" :="" ''}="">Not checked</option><option value="y" ${i.approved="==" true="" ?="" 'selected'="" :="" ''}="">Approved</option><option value="n" ${i.approved="==" false="" ?="" 'selected'="" :="" ''}="">Rejected</option></select>`
: showAp ? `<span class="apb ${i.approved === true ? 'y' : i.approved === false ? 'n' : ''}">${i.approved === true ? 'Approved' : i.approved === false ? 'Rejected' : 'Not checked'}</span>` : '';
const itemRow = i => sizeEdit ? `<p class="item item2"><select data-it="kind" data-id="${i.id}" aria-label="Type of work">${KINDS.map(k => `<option ${k="==" i.kind="" ?="" 'selected'="" :="" ''}="">${k}</option>`).join('')}${KINDS.includes(i.kind) ? '' : `<option selected="selected">${esc(i.kind)}</option>`}</select>
<label>Width ft<input type="number" step="0.01" min="0" inputmode="decimal" data-it="w" data-id="${i.id}" value="${i.w ?? ''}"/></label>
<label>Height ft<input type="number" step="0.01" min="0" inputmode="decimal" data-it="h" data-id="${i.id}" value="${i.h ?? ''}"/></label>
<label>Qty<input type="number" step="1" min="1" inputmode="numeric" data-it="qty" data-id="${i.id}" value="${i.qty}"/></label>
<label class="wide">Material / note<input data-it="material" data-id="${i.id}" value="${esc(i.material || '')}" placeholder="e.g. star flex, LED"/></label>
${apSel(i) || '<span/>'}<button class="btn s bad" data-a="delItem" data-id="${i.id}" aria-label="Remove this size">Remove</button></p>`
: `<p class="row"><b>${esc(i.kind)}</b><span class="muted">${i.w && i.h ? num(i.w) + ' × ' + num(i.h) + ' ft' : 'size not set'}${i.qty > 1 ? ' × ' + i.qty : ''}${i.material ? ' · ' + esc(i.material) : ''} · ${itemArea(i)} sq ft</span><span class="sp"/>${apSel(i)}</p>`;
const canDel = x => R0 === 'master' || (bEdit) || (vEdit && (s.stage === 'recce' ? ['recce','noc'] : ['after','before']).includes(x.label)) || (DG && s.stage === 'design' && x.label === 'creative');
const gal = (labels, up, title, accept, capture) => { const l = photosOf(s.id).filter(x => labels.includes(x.label));
return `<div class="gal"><p>${l.map(x => fig(x, canDel(x))).join('')}${up ? `</p><label class="addph">+ ${title}<input type="file" accept="${accept}" ${capture="" ?="" 'capture="environment" '="" :="" 'multiple'}="" data-up="${up}"/></label><p>` : ''}${!l.length && !up ? '</p><p class="muted">None yet</p><p>' : ''}</p></div>`; };
const recceUp = (V && s.stage === 'recce') || bEdit, instUp = (V && s.stage === 'install') || bEdit, crUp = (DG && s.stage === 'design') || (B && ['design','creative_check'].includes(s.stage)) || R0 === 'master';
const nocEdit = (V && s.stage === 'recce') || bEdit;
const notes = [];
if (B) { if (s.client_returned) notes.push(['remark', 'Client rejected: ' + (s.client_remark || '')]); if (s.vendor_note) notes.push(['vnote', 'Field team: ' + s.vendor_note]); if (s.designer_note) notes.push(['vnote', 'Designer: ' + s.designer_note]);
if (s.note_vendor) notes.push(['muted', 'Last note to field team: ' + s.note_vendor]); if (s.note_designer) notes.push(['muted', 'Last note to designer: ' + s.note_designer]); if (s.note_client) notes.push(['muted', 'Last note to client: ' + s.note_client]); }
else if (V && s.note_vendor && ['recce','install'].includes(s.stage)) notes.push([s.sent_back ? 'remark' : 'vnote', (s.sent_back ? 'Sent back by coordinator: ' : 'From coordinator: ') + s.note_vendor]);
else if (DG && s.note_designer) notes.push([s.sent_back ? 'remark' : 'vnote', (s.sent_back ? 'Sent back by coordinator: ' : 'Brief from coordinator: ') + s.note_designer]);
else if (C) { if (s.note_client && waitOn(s) === 'client') notes.push(['vnote', 'Note from our team: ' + s.note_client]); if (s.client_rejections && s.client_remark) notes.push(['muted', 'Your last remark: ' + s.client_remark]); }
const back = {vendor: 'My jobs', designer: 'Creatives', client: shopFrom === 'dash' ? 'Dashboard' : 'Approvals'}[R0] || (shopFrom === 'projects' && p ? esc(p.name) : shopFrom === 'log' ? 'Work log' : shopFrom === 'dash' ? 'Dashboard' : 'Workflow');
const total = apArea(s.id);
let h = `<div class="top"><div><button class="btn s" data-a="shopBack">← ${back}</button><h1 style="margin-top:12px">${esc(s.name)}</h1><p>${esc(s.address || '')}${s.city ? ', ' + esc(s.city) : ''} · ${esc(p?.name || '')}${C ? '' : ' · ' + esc(cname(p?.client_id))}</p></div><p>${stChip(s)}</p></div>
<p class="card">${tracker(s)}</p>
${notes.length ? `<div class="qcnotes sec"><p>${notes.map(([c, t]) => `</p><p class="${c}">${esc(t)}</p><p>`).join('')}</p></div>` : ''}
${actPanel(s)}`;
h += `<p class="card sec"/><h2>Step 1 · Recce photos</h2>${gal(['recce','before'], recceUp ? 'recce' : '', 'Recce photo', 'image/*', V)}`;
if (!DG) h += ``;
h += `<div class="card sec"><p class="row" style="margin-bottom:12px"/><h2 style="font-size:20px">Sizes${DG || (C && n > 4) ? ' (approved)' : ''}</h2><span class="sp"/>${sizeEdit ? '<button class="btn p s" data-a="addItem">+ Add size</button>' : ''}
<div class="grid" style="gap:12px"><p>${its.map(itemRow).join('') || '</p><p class="muted">No sizes yet. Add each board, glow sign or hoarding with its size.</p><p>'}</p></div>
<p class="muted" style="margin:12px 0 0">${n >= 4 ? 'Approved area' : 'Total area'}: <b>${total} sq ft</b>${s.tent_sqft != null && n >= 8 ? ` · tentative at step 7: <b>${num(s.tent_sqft)} sq ft</b>` : ''}</p><p>
${bEdit && s.stage === 'verify' ? '</p><p class="note" style="margin:6px 0 0">Mark every size as Approved or Rejected. Only approved sizes go to the designer and into the bill.</p><p>' : ''}</p></div>`;
if (n >= 5 || photosOf(s.id, 'creative').length) h += `<p class="card sec"/><h2>Step 5 · Creative</h2>${gal(['creative'], crUp ? 'creative' : '', 'Creative (image or PDF)', 'image/*,application/pdf', false)}`;
if (n >= 8 || photosOf(s.id, 'after').length) h += `<p class="card sec"/><h2>Step 8 · Installation photos</h2>${gal(['after'], instUp ? 'after' : '', 'Installation photo', 'image/*', V)}`;
if (B || R0 === 'accounts') {
if (shopLog.id !== s.id) { const id = s.id; shopLog = {id, rows: null};
sb.from('activity').select('*').eq('site_id', id).order('created_at', {ascending: false}).limit(300).then(({data}) => { if (shopLog.id !== id) return; shopLog.rows = data || []; const el = $('shopLog'); if (el) el.innerHTML = shopLogHTML(); }); }
h += `<div class="card sec"><h2>History of this shop</h2><p id="shopLog">${shopLogHTML()}</p></div>`; }
return h;
};
const ACTS = {submit: ['Send', 'Note for the coordinator'], to_client: ['Send to client', 'Note for the client'], to_vendor: ['Send back to field team', 'Note for the field team'], to_designer: ['Send back to designer', 'Note for the designer'], verified: ['Send to designer', 'Brief for the designer'], to_print: ['Send for printing & installation', 'Note for the field team (printing & installation)'], approve: ['Approve', ''], reject: ['Reject', 'What needs to change?']};
A.adv = (id, b) => { const s = site(id), act = b.dataset.act, a = ACTS[act]; if (!s || !a) return;
const go2 = async v => { const nx = must(await sb.rpc('advance', {p_site: id, p_action: act, p_note: (v.r || '').trim() || null})); await refresh(); toast(s.name + ' → ' + (nx === 'done' ? 'Done' : 'Step ' + STG[nx][0] + ' · ' + WHO[STG[nx][1]][0])); };
if (act === 'approve') return ask('Approve · ' + s.name + '?', [], 'Approve', go2, esc(stLabel(s)) + '. It moves to the next step.');
const need = !(act === 'submit' && !s.sent_back);
const intro = act === 'to_print' ? `Tentative sq. ft. from approved sizes: <b>${apArea(id)} sq ft</b>. The field team sees your note.` : act === 'to_client' ? 'The client sees your note with this shop.' : act === 'reject' ? 'Our team sees your reason and comes back to you.' : act === 'submit' ? (s.sent_back ? 'It was sent back to you, so say what you changed.' : '') : '';
ask(a[0] + ' · ' + s.name, [{l: a[1] + (need ? '' : ' (optional)'), n: 'r', area: 1, req: need ? 1 : 0}], a[0], go2, intro); };
A.openShop = id => { if (view !== 'shop') shopFrom = view; go('shop', {shop: id}); };
A.shopBack = () => { const t = shopFrom && (NAV[me.role] || []).includes(shopFrom) ? shopFrom : home(); go(t, {shop: null}); };
A.mvStage = id => { const s = site(id), st = $('mvst')?.value; if (!st || st === s.stage) return toast('Pick a different step first');
ask('Move ' + s.name + '?', [{l: 'Why are you moving it?', n: 'r', area: 1, req: 1}], 'Move', async v => { must(await sb.rpc('set_stage', {p_site: id, p_stage: st, p_note: v.r})); await refresh(); toast('Moved'); }); };
A.addUser = () => ask('Add team member', [{l:'Name', n:'name', req:1}, {l:'Login email', n:'email', t:'email', req:1}, {l:'Password (8+ characters)', n:'password', min:8, req:1}, {l:'Role', n:'role', opts: [['coord', 'Coordinator · runs recce to billing for every project'], ['designer', 'Designer · makes and uploads creatives'], ['exec', 'Executive · runs only assigned projects'], ['accounts', 'Accounts · billing and reports']]}], 'Add member', async v => {
await adminFn('create_user', v); await refresh(); toast(v.name + ' can now sign in'); });
vTeam = function(){
const team = D.profiles.filter(u => ['master','coord','designer','exec','accounts'].includes(u.role));
const tog = u => u.role === 'master' ? '<span class="muted">Owner</span>' : `<p class="links"><button class="btn s" data-a="tog" data-id="${u.id}">${u.disabled ? 'Turn on' : 'Turn off'}</button><button class="btn s" data-a="pw" data-id="${u.id}">Reset password</button><button class="btn s bad" data-a="rmUser" data-id="${u.id}">Remove</button></p>`;
const what = u => ({master: 'Everything', coord: 'Recce to billing · all projects', designer: 'Creatives at step 5', accounts: 'Billing, all projects'})[u.role] || (D.projects.filter(p => p.exec_id === u.id).map(p => esc(p.name)).join(', ') || 'None yet');
return `<div class="top"><div><h1>Team & clients</h1><p>Only you can add people. Every login sees only what is assigned to it.</p></div></div>

<div class="card sec"><p class="row" style="margin-bottom:12px"/><h2 style="font-size:20px">Clients</h2><span class="sp"/><button class="btn p s" data-a="addClient">Add client</button>
<p class="note">A client login shows only that client’s projects, photos, approvals and bills. It never shows other clients, vendors or vendor details.</p></div>
<div class="card sec"><p class="row" style="margin-bottom:12px"/><h2 style="font-size:20px">Vendors (field team)</h2><span class="sp"/><button class="btn p s" data-a="addVendor">Add vendor</button>
<p class="note">Vendors do the recce (step 1) and the installation (step 8). They never see rates, bills or other vendors.</p></div>`;
};
vReports = function(){
const ps = D.projects; if (!ps.find(p => p.id === repProj)) repProj = ps[0]?.id;
const p = proj(repProj), C = isClient();
if (!p) return `<div class="top"><p/><h1>${C ? 'Proof decks' : 'Reports & billing'}</h1></div><p class="card empty">No projects yet.</p>`;
const ss = D.sites.filter(s => s.project_id === p.id), ok = ss.filter(s => s.stage === 'done'), rej = rej2(ss), rc = ss.filter(s => stepN(s) >= 2);
const fin = bill2(p.id, ok), est = bill2(p.id, ss.filter(s => apArea(s.id) > 0));
const billBox = (t, b, note) => `<div class="card"><h2 style="font-size:20px;margin-bottom:4px">${t}</h2><p class="muted" style="margin:0 0 10px">${note}</p><table class="bt"><tbody><tr><td>Work value · ${b.n} shop${b.n === 1 ? '' : 's'} · ${b.area} sq ft</td><td>${inr(b.sub)}</td></tr>${b.ch.map(c => `<tr><td>${esc(c.label)} <span class="muted">(${c.basis === 'percent' ? num(c.amount) + '% of work value' : inr(c.amount) + ' ' + BASIS[c.basis]})</span></td><td>${inr(c.value)}</td></tr>`).join('')}<tr><td>Taxable value</td><td>${inr(b.taxable)}</td></tr><tr><td>GST @ ${num(b.g)}%</td><td>${inr(b.gst)}</td></tr><tr class="tot"><td>Grand total</td><td>${inr(b.total)}</td></tr></tbody></table></div>`;
const mini = (s, good) => { const a = photosOf(s.id, 'after')[0], b = photosOf(s.id).find(x => ['recce','before'].includes(x.label));
return `<div class="sl"><p class="h"><span>${esc(s.name)}</span><span class="st" style="color:${good ? '#0F7B5F' : '#C2342B'}">${good ? 'DONE' : 'REJECTED'}</span></p><p class="im">${img(b?.path, 'Recce', 'Recce · ' + s.name)}${img(a?.path, 'Installed', 'Installed · ' + s.name)}</p><p>${good ? apText(s.id) : 'Remark: ' + esc(s.client_remark || '')}</p></div>`; };
const rows = ok.flatMap(s => apItems(s.id).map(i => `<tr><td>${esc(s.name)}</td><td>${esc(i.kind)}</td><td>${num(i.w)} × ${num(i.h)} ft${i.qty > 1 ? ' × ' + i.qty : ''}</td><td>${itemArea(i)} sq ft</td><td>${inr(rateOf(s, i))}/sq ft</td><td><b>${inr(itemAmt(s, i))}</b></td></tr>`)).join('');
return `<div class="top"><div><h1>${C ? 'Proof decks' : 'Reports & billing'}</h1><p>Decks are built from the latest data every time you download.</p></div>
<label style="min-width:240px">Project<select data-c="rep">${ps.map(x => `<option value="${x.id}" ${x.id="==" p.id="" ?="" 'selected'="" :="" ''}="">${esc(x.name)}${C ? '' : ' · ' + esc(cname(x.client_id))}</option>`).join('')}</select></label></div>
<div class="grid k6"><p class="card kpi"><span>Done shops</span><b style="color:var(--ok)">${ok.length}</b></p><p class="card kpi"><span>Rejected by client (open)</span><b style="color:var(--bad)">${rej.length}</b></p><p class="card kpi"><span>Billed area</span><b>${fin.area} sq ft</b></p><p class="card kpi"><span>Final bill incl. GST</span><b>${inr(fin.total)}</b></p></div>
<div class="card sec"><p class="row"/><h2 style="font-size:20px;margin:0">Downloads</h2><span class="sp"/>
<button class="btn" data-a="dl" data-id="recce" ${rc.length="" ?="" ''="" :="" 'disabled'}="">Recce PPT</button><button class="btn ok" data-a="dl" data-id="ok" ${ok.length="" ?="" ''="" :="" 'disabled'}="">Final (done) PPT</button><button class="btn bad" data-a="dl" data-id="rej" ${rej.length="" ?="" ''="" :="" 'disabled'}="">Rejected PPT</button><button class="btn" data-a="dl" data-id="csv">Excel (CSV)</button>
<p class="note" id="dlnote" style="margin:10px 0 0"/></div>
<p class="grid two sec">${billBox('Estimate', est, 'All measured shops, approved sizes only. What the project costs if everything is finished.')}${billBox('Final bill', fin, 'Only shops with the client’s final OK, on their actual approved sq. ft.')}</p>
<div class="grid two sec"><div class="card"><h2>Done deck · preview</h2><div class="grid slides"><p>${ok.map(s => mini(s, 1)).join('') || '</p><p class="muted">No shop is done yet.</p><p>'}</p></div></div>
<div class="card"><h2>Rejected deck · preview</h2><div class="grid slides"><p>${rej.map(s => mini(s, 0)).join('') || '</p><p class="muted">Nothing rejected.</p><p>'}</p></div></div></div>
`;
};
async function buildDeck(p, list, kind){
await loadPpt(); const x = new PptxGenJS(); x.layout = 'LAYOUT_WIDE'; const cl = cname(p.client_id), F = 'Arial', NAVY = '12161D';
const TAG = {recce: ['RECCE · FOR APPROVAL', '2250C8', 'RECCE & NOC'], ok: ['FINAL OK BY CLIENT', '0F7B5F', 'PROOF OF EXECUTION'], rej: ['REJECTED BY CLIENT', 'C2342B', 'REJECTED · TO BE REDONE']}[kind];
const head = (sl, title) => { sl.background = {color: 'F6F7F9'}; sl.addShape(x.ShapeType.rect, {x: 0, y: 0, w: 13.33, h: .9, fill: {color: NAVY}});
sl.addText(cl + ' · ' + p.name, {x: .5, y: .15, w: 7.5, h: .6, fontSize: 16, color: 'FFFFFF', bold: true, fontFace: F});
sl.addText(TAG[0], {x: 8.3, y: .2, w: 4.5, h: .5, fontSize: 14, bold: true, color: 'FFFFFF', fill: {color: TAG[1]}, align: 'center', fontFace: F});
sl.addText(title, {x: .5, y: 1.05, w: 12.3, h: .7, fontSize: 28, bold: true, color: '14171C', fontFace: F}); };
const pic = (sl, d, xx, yy, w, h, cap) => { if (d) sl.addImage({data: d, x: xx, y: yy, w, h, sizing: {type: 'cover', w, h}}); else sl.addText('No photo', {x: xx, y: yy, w, h, fill: {color: 'E3E6EB'}, color: '5B6472', align: 'center', fontFace: F});
sl.addText(cap, {x: xx, y: yy + h + .02, w, h: .45, fontSize: 9, color: '5B6472', fontFace: F, valign: 'top'}); };
const capOf = c => LBL[c.label] + ' · ' + phText(c);
let s = x.addSlide(); s.background = {color: NAVY};
s.addText(TAG[2], {x: .7, y: 1.6, w: 12, h: .5, fontSize: 16, color: 'A9C1FF', bold: true, charSpacing: 4, fontFace: F});
s.addText(p.name, {x: .7, y: 2.2, w: 12, h: 1.2, fontSize: 48, color: 'FFFFFF', bold: true, fontFace: F});
s.addText(cl + ' · ' + p.type + (p.city ? ' · ' + p.city : ''), {x: .7, y: 3.4, w: 12, h: .6, fontSize: 20, color: 'A9B3C2', fontFace: F});
s.addText(list.length + ' shop' + (list.length > 1 ? 's' : '') + ' · ' + num(list.reduce((a, q) => a + (kind === 'recce' ? shopArea(q.id) : apArea(q.id)), 0)) + ' sq ft · ' + new Date().toLocaleDateString('en-IN', {day: '2-digit', month: 'short', year: 'numeric'}), {x: .7, y: 4.1, w: 12, h: .5, fontSize: 16, color: 'A9B3C2', fontFace: F});
s.addText('UNBOXED THINKING', {x: .7, y: 6.6, w: 6, h: .4, fontSize: 14, color: 'F26B1D', bold: true, fontFace: F});
for (const q of list) {
const ph = photosOf(q.id).filter(c => !isPdf(c.path)), recce = ph.filter(c => ['recce','before'].includes(c.label)), noc = ph.filter(c => c.label === 'noc'), after = ph.filter(c => c.label === 'after');
const L1 = recce[0], R1 = kind === 'recce' ? (recce[1] || noc[0]) : after[0];
const sl = x.addSlide(); head(sl, q.name);
const [li, ri] = await Promise.all([dataUrl(L1?.path), dataUrl(R1?.path)]);
pic(sl, li, .5, 1.95, 4.2, 3.15, L1 ? capOf(L1) : 'Recce'); pic(sl, ri, 4.9, 1.95, 4.2, 3.15, R1 ? capOf(R1) : (kind === 'recce' ? 'Recce' : 'Installed'));
const rows = [['Address', (q.address || '') + (q.city ? ', ' + q.city : '')], ['GPS', gps(q)], ...(kind === 'recce' ? [['NOC owner', (q.noc_name || '—') + (q.noc_phone ? ' · ' + q.noc_phone : '')]] : [['Installed', fmtT(q.shot_at)]]), ...(isClient() ? [] : [['Vendor', vname(q.vendor_id)]])];
if (kind === 'ok') rows.push(['Final OK', (q.approved_by || cl) + (q.done_at ? ' · ' + fmtT(q.done_at) : '')]);
sl.addTable(rows.map(r => [{text: r[0], options: {color: '5B6472'}}, {text: String(r[1]), options: {bold: true, color: '14171C'}}]), {x: 9.35, y: 1.95, w: 3.5, colW: [1.15, 2.35], fontSize: 10, fontFace: F, border: {type: 'none'}, rowH: .36});
const its = kind === 'recce' ? itemsOf(q.id) : apItems(q.id);
sl.addTable([[{text: 'Work', options: {bold: true, color: '5B6472'}}, {text: 'Size', options: {bold: true, color: '5B6472'}}, {text: 'Qty', options: {bold: true, color: '5B6472'}}, {text: 'Area', options: {bold: true, color: '5B6472'}}], ...its.map(i => [i.kind + (i.material ? ' · ' + i.material : '') + (kind === 'recce' && i.approved === false ? ' (rejected)' : ''), (num(i.w) || '—') + ' × ' + (num(i.h) || '—') + ' ft', String(i.qty), itemArea(i) + ' sq ft'])], {x: 9.35, y: 4.0, w: 3.5, colW: [1.5, .9, .4, .7], fontSize: 9, fontFace: F, color: '14171C', border: {type: 'solid', pt: .5, color: 'D8DCE2'}, rowH: .28});
if (kind === 'rej') sl.addText('Client remark: ' + (q.client_remark || ''), {x: .5, y: 5.8, w: 12.3, h: .8, fontSize: 18, color: 'C2342B', bold: true, fill: {color: 'FBE3E1'}, fontFace: F, margin: 10});
const extra = (kind === 'recce' ? [...recce.slice(1), ...noc] : [...after.slice(1), ...recce.slice(1)]).filter(c => c !== R1);
for (let i = 0; i < extra.length; i += 6) {
const more = x.addSlide(); head(more, q.name + ' · more photos');
const chunk = extra.slice(i, i + 6), ds = await Promise.all(chunk.map(c => dataUrl(c.path)));
chunk.forEach((c, j) => pic(more, ds[j], .5 + (j % 3) * 4.15, 1.95 + Math.floor(j / 3) * 2.65, 3.95, 2.25, capOf(c)));
}
}
return x.write({outputType: 'blob'});
}
download = async function(kind, btn){
const p = proj(repProj), note = $('dlnote');
btn.disabled = true; note.textContent = 'Building the file…'; busy(true);
try {
let data, filename; const base = (p.name + ' ' + cname(p.client_id)).replace(/[^\w ]+/g, '').trim().replace(/ +/g, ' ');
await load();
const ss = D.sites.filter(s => s.project_id === p.id);
if (kind === 'csv') {
const rows = [['Shop','Address','City','GPS','Step','NOC owner','NOC phone','Work','Material','Width ft','Height ft','Qty','Area sq ft','Size approved', ...(isClient() ? [] : ['Vendor']), 'Rate','Amount (if done)','Client remark']];
ss.forEach(s => { const its = itemsOf(s.id); (its.length ? its : [null]).forEach(i => rows.push([s.name, s.address || '', s.city || '', gps(s), stLabel(s), s.noc_name || '', s.noc_phone || '', i?.kind || '', i?.material || '', i?.w ?? '', i?.h ?? '', i?.qty ?? '', i ? itemArea(i) : '', i ? (i.approved === true ? 'Yes' : i.approved === false ? 'No' : '') : '', ...(isClient() ? [] : [vname(s.vendor_id)]), i ? rateOf(s, i) : '', i && s.stage === 'done' && i.approved !== false ? itemAmt(s, i) : 0, s.client_remark || ''])); });
const sumRows = (t, b) => [[], [t], ['Work value (' + b.n + ' shops, ' + b.area + ' sq ft)', num(b.sub)], ...b.ch.map(c => [c.label + ' (' + (c.basis === 'percent' ? num(c.amount) + '% of work value' : c.amount + ' ' + BASIS[c.basis]) + ')', num(c.value)]), ['Taxable value', num(b.taxable)], ['GST ' + num(b.g) + '%', num(b.gst)], ['Grand total', num(b.total)]];
rows.push(...sumRows('FINAL BILL · shops with final OK', bill2(p.id, ss.filter(s => s.stage === 'done'))), ...sumRows('ESTIMATE · all measured shops', bill2(p.id, ss.filter(s => apArea(s.id) > 0))));
data = new Blob(['﻿' + rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\r\n')], {type: 'text/csv'}); filename = base + ' shops.csv';
} else {
const list = kind === 'recce' ? ss.filter(s => stepN(s) >= 2) : kind === 'ok' ? ss.filter(s => s.stage === 'done') : rej2(ss);
data = await buildDeck(p, list, kind);
filename = base + ({recce: ' Recce', ok: ' Final', rej: ' Rejected'})[kind] + ' PPT.pptx';
}
const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; document.body.appendChild(a); a.click(); a.remove();
setTimeout(() => URL.revokeObjectURL(a.href), 10000);
render(); $('dlnote') && ($('dlnote').textContent = 'Downloaded ' + filename);
} catch (e) { $('dlnote') && ($('dlnote').textContent = 'Could not build the file: ' + (e.message || e)); }
finally { btn.disabled = false; busy(false); }
};
addPhotos = async function(s, files, label){
if (label === 'creative') {
for (const f of files) {
const pdf = /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name); let blob = f;
if (pdf) { if (f.size > 25e6) throw new Error('The PDF is larger than 25 MB'); }
else { if (!/^image\//.test(f.type)) throw new Error('Upload an image or a PDF');
const bmp = await createImageBitmap(f).catch(() => { throw new Error('That file is not an image'); }); const k = Math.min(1, 2400 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)); }
const path = `${s.id}/creative-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${pdf ? 'pdf' : 'jpg'}`;
must(await sb.storage.from('photos').upload(path, blob, {contentType: pdf ? 'application/pdf' : 'image/jpeg'}));
const {error} = await sb.from('site_photos').insert({site_id: s.id, label, path, uploaded_by: me.id});
if (error) { await sb.storage.from('photos').remove([path]); throw new Error(error.message); }
}
return;
}
let pos = null;
if (me.role === 'vendor') pos = await getPos(); else { try { pos = await getPos(); } catch (_) {} }
const when = new Date().toLocaleString('en-IN'), place = pos ? await placeName(pos.lat, pos.lng) : null;
for (const f of files) {
const path = `${s.id}/${label}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.jpg`;
const blob = await stamp(f, `${(LBL[label] || label).toUpperCase()} · ${s.name} · ${place ? place + ' · ' : ''}${pos ? pos.lat.toFixed(5) + ', ' + pos.lng.toFixed(5) : 'no GPS'} · ${when}`);
must(await sb.storage.from('photos').upload(path, blob, {contentType: 'image/jpeg'}));
const {error} = await sb.from('site_photos').insert({site_id: s.id, label, path, lat: pos?.lat ?? null, lng: pos?.lng ?? null, place, uploaded_by: me.id});
if (error) { await sb.storage.from('photos').remove([path]); throw new Error(error.message); }
}
};
$('main').addEventListener('change', async e => {
const el = e.target;
if (el.dataset.ap) return run(async () => { must(await sb.from('site_items').update({approved: el.value === '' ? null : el.value === 'y'}).eq('id', el.dataset.ap)); await refresh(); });
if (el.dataset.noc) { const v = k => document.querySelector(`[data-noc="${k}"]`)?.value || '';
return run(async () => { must(await sb.rpc('save_noc', {p_site: shopOpen, p_name: v('name'), p_phone: v('phone'), p_address: v('address')})); await refresh(); }, 'NOC saved'); }
});
if (me && $('app').style.display === 'grid') { load().then(render); }
