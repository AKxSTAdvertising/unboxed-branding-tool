import PptxGenJS from 'pptxgenjs';

const LABELS = { recce: 'Recce', noc: 'NOC', creative: 'Creative', before: 'Before', after: 'Installed' };
const STAGE_ORDER = { recce: 0, recce_check: 1, client_recce: 2, verify: 3, design: 4, creative_check: 5, client_creative: 6, sqft: 7, install: 8, install_check: 9, client_final: 10, done: 11 };
const n = value => Number(value || 0);
const area = item => n(item.w) * n(item.h) * n(item.qty || 1);
const areaForSite = (site, items) => {
  const total = items.filter(item => item.site_id === site.id).reduce((sum, item) => sum + area(item), 0);
  return total || n(site.tent_sqft);
};
const fmtTime = value => value ? new Date(value).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
const gps = site => site.lat != null && site.lng != null ? n(site.lat).toFixed(5) + ', ' + n(site.lng).toFixed(5) : '—';
const isPdf = path => /\.pdf$/i.test(path || '');
const photoCaption = photo => {
  const place = photo.place ? photo.place + ' · ' : '';
  const coordinates = photo.lat != null && photo.lng != null ? n(photo.lat).toFixed(5) + ', ' + n(photo.lng).toFixed(5) : 'No location';
  return (LABELS[photo.label] || photo.label || 'Photo') + ' · ' + place + coordinates + ' · ' + fmtTime(photo.taken_at || photo.created_at);
};
const siteVendor = (site, vendors) => vendors.find(v => v.id === site.vendor_id)?.name || 'Not assigned';

async function imageData(url) {
  if (!url) return null;
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function addPicture(slide, data, x, y, w, h, caption, pptx) {
  if (data) slide.addImage({ data, x, y, w, h, sizing: { type: 'cover', w, h } });
  else slide.addText('No photo', { x, y, w, h, fill: { color: 'E3E6EB' }, color: '5B6472', align: 'center', valign: 'mid', fontFace: 'Arial' });
  slide.addText(caption, { x, y: y + h + 0.02, w, h: 0.45, fontSize: 9, color: '5B6472', fontFace: 'Arial', valign: 'top' });
}

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export async function downloadProjectPptx({ project, sites, items, photos, photoUrls, clientName, vendors, kind }) {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.author = 'UNBOXED THINKING';
  pptx.subject = project.name + ' ' + kind + ' report';
  const good = kind === 'final';
  const rejected = kind === 'rejected';
  const tag = {
    recce: ['RECCE · FOR APPROVAL', '2250C8', 'RECCE & NOC'],
    final: ['FINAL OK BY CLIENT', '0F7B5F', 'PROOF OF EXECUTION'],
    rejected: ['REJECTED BY CLIENT', 'C2342B', 'REJECTED · TO BE REDONE']
  }[kind];
  const client = clientName || 'Client';
  const filteredSites = sites.filter(site => {
    if (kind === 'recce') return n(STAGE_ORDER[site.stage]) >= 1;
    if (good) return site.stage === 'done' || site.status === 'ok';
    return n(site.client_rejections) > 0 || site.client_returned === true || site.status === 'rej';
  });
  if (!filteredSites.length) throw new Error('There are no ' + kind + ' site records available for this project yet.');

  const head = (slide, title) => {
    slide.background = { color: 'F6F7F9' };
    slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.9, fill: { color: '12161D' } });
    slide.addText(client + ' · ' + project.name, { x: 0.5, y: 0.15, w: 7.5, h: 0.6, fontSize: 16, color: 'FFFFFF', bold: true, fontFace: 'Arial' });
    slide.addText(tag[0], { x: 8.3, y: 0.2, w: 4.5, h: 0.5, fontSize: 14, bold: true, color: 'FFFFFF', fill: { color: tag[1] }, align: 'center', fontFace: 'Arial' });
    slide.addText(title, { x: 0.5, y: 1.05, w: 12.3, h: 0.7, fontSize: 28, bold: true, color: '14171C', fontFace: 'Arial' });
  };

  const totalArea = filteredSites.reduce((sum, site) => sum + areaForSite(site, items), 0);
  const cover = pptx.addSlide();
  cover.background = { color: '12161D' };
  cover.addText(tag[2], { x: 0.7, y: 1.6, w: 12, h: 0.5, fontSize: 16, color: 'A9C1FF', bold: true, charSpacing: 4, fontFace: 'Arial' });
  cover.addText(project.name, { x: 0.7, y: 2.2, w: 12, h: 1.2, fontSize: 48, color: 'FFFFFF', bold: true, fontFace: 'Arial' });
  cover.addText(client + ' · ' + (project.type || 'Branding project') + (project.city ? ' · ' + project.city : ''), { x: 0.7, y: 3.4, w: 12, h: 0.6, fontSize: 20, color: 'A9B3C2', fontFace: 'Arial' });
  cover.addText(filteredSites.length + ' shop' + (filteredSites.length > 1 ? 's' : '') + ' · ' + totalArea.toLocaleString('en-IN') + ' sq ft · ' + new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }), { x: 0.7, y: 4.1, w: 12, h: 0.5, fontSize: 16, color: 'A9B3C2', fontFace: 'Arial' });
  cover.addText('UNBOXED THINKING', { x: 0.7, y: 6.6, w: 6, h: 0.4, fontSize: 14, color: 'F26B1D', bold: true, fontFace: 'Arial' });

  for (const site of filteredSites) {
    const sitePhotos = photos.filter(photo => photo.site_id === site.id && !isPdf(photo.path));
    const reccePhotos = sitePhotos.filter(photo => ['recce', 'before'].includes(photo.label));
    const nocPhotos = sitePhotos.filter(photo => photo.label === 'noc');
    const afterPhotos = sitePhotos.filter(photo => photo.label === 'after');
    const leftPhoto = reccePhotos[0];
    const rightPhoto = kind === 'recce' ? (reccePhotos[1] || nocPhotos[0]) : afterPhotos[0];
    const slide = pptx.addSlide();
    head(slide, site.name);
    const [leftData, rightData] = await Promise.all([imageData(photoUrls[leftPhoto?.id]), imageData(photoUrls[rightPhoto?.id])]);
    addPicture(slide, leftData, 0.5, 1.95, 4.2, 3.15, leftPhoto ? photoCaption(leftPhoto) : 'Recce', pptx);
    addPicture(slide, rightData, 4.9, 1.95, 4.2, 3.15, rightPhoto ? photoCaption(rightPhoto) : (kind === 'recce' ? 'Recce / NOC' : 'Installed'), pptx);

    const rows = [
      ['Address', (site.address || '') + (site.city ? ', ' + site.city : '')],
      ['GPS', gps(site)],
      ...(kind === 'recce' ? [['NOC owner', (site.noc_name || '—') + (site.noc_phone ? ' · ' + site.noc_phone : '')]] : [['Installed', fmtTime(site.shot_at || site.done_at)]]),
      ['Vendor', siteVendor(site, vendors)]
    ];
    if (good) rows.push(['Final OK', (site.approved_by || client) + (site.done_at ? ' · ' + fmtTime(site.done_at) : '')]);
    if (rejected) rows.push(['Client remark', site.client_remark || site.note_client || 'Changes requested']);
    slide.addTable(rows.map(row => [{ text: row[0], options: { color: '5B6472' } }, { text: String(row[1]), options: { bold: true, color: '14171C' } }]), {
      x: 9.35, y: 1.95, w: 3.5, colW: [1.15, 2.35], fontSize: 10, fontFace: 'Arial', border: { type: 'none' }, rowH: 0.36
    });

    const siteItems = items.filter(item => item.site_id === site.id && (kind === 'recce' || item.approved !== false));
    const itemRows = [
      [{ text: 'Work', options: { bold: true, color: '5B6472' } }, { text: 'Size', options: { bold: true, color: '5B6472' } }, { text: 'Qty', options: { bold: true, color: '5B6472' } }, { text: 'Area', options: { bold: true, color: '5B6472' } }],
      ...siteItems.map(item => [
        item.kind + (item.material ? ' · ' + item.material : '') + (kind === 'recce' && item.approved === false ? ' (rejected)' : ''),
        (n(item.w) || '—') + ' × ' + (n(item.h) || '—') + ' ft',
        String(item.qty || 1),
        area(item).toLocaleString('en-IN') + ' sq ft'
      ])
    ];
    slide.addTable(itemRows, { x: 9.35, y: 4.0, w: 3.5, colW: [1.5, 0.9, 0.4, 0.7], fontSize: 9, fontFace: 'Arial', color: '14171C', border: { type: 'solid', pt: 0.5, color: 'D8DCE2' }, rowH: 0.28 });

    if (rejected) slide.addText('Client remark: ' + (site.client_remark || site.note_client || ''), { x: 0.5, y: 5.8, w: 12.3, h: 0.8, fontSize: 18, color: 'C2342B', bold: true, fill: { color: 'FBE3E1' }, fontFace: 'Arial', margin: 10 });

    const extraPhotos = (kind === 'recce' ? [...reccePhotos.slice(1), ...nocPhotos] : [...afterPhotos.slice(1), ...reccePhotos]).filter(photo => photo.id !== rightPhoto?.id);
    for (let i = 0; i < extraPhotos.length; i += 6) {
      const moreSlide = pptx.addSlide();
      head(moreSlide, site.name + ' · more photos');
      const chunk = extraPhotos.slice(i, i + 6);
      const data = await Promise.all(chunk.map(photo => imageData(photoUrls[photo.id])));
      chunk.forEach((photo, index) => addPicture(moreSlide, data[index], 0.5 + (index % 3) * 4.15, 1.95 + Math.floor(index / 3) * 2.65, 3.95, 2.25, photoCaption(photo), pptx));
    }
  }

  const blob = await pptx.write({ outputType: 'blob' });
  const suffix = kind === 'final' ? ' Final' : kind === 'rejected' ? ' Rejected' : ' Recce';
  const filename = (project.name + ' ' + client).replace(/[^\w ]+/g, '').trim().replace(/ +/g, ' ') + suffix + ' PPT.pptx';
  saveBlob(blob, filename);
  return filename;
}

export function downloadProjectCsv({ project, sites, items, clientName, vendors }) {
  const rows = [['Shop', 'Address', 'City', 'GPS', 'Stage', 'NOC owner', 'NOC phone', 'Work', 'Material', 'Width ft', 'Height ft', 'Qty', 'Area sq ft', 'Size approved', 'Vendor', 'Client remark']];
  sites.forEach(site => {
    const siteItems = items.filter(item => item.site_id === site.id);
    (siteItems.length ? siteItems : [null]).forEach(item => rows.push([
      site.name, site.address || '', site.city || '', gps(site), site.stage || site.status || '',
      site.noc_name || '', site.noc_phone || '', item?.kind || '', item?.material || '',
      item?.w ?? '', item?.h ?? '', item?.qty ?? '', item ? area(item) : '',
      item ? (item.approved === true ? 'Yes' : item.approved === false ? 'No' : '') : '',
      siteVendor(site, vendors), site.client_remark || site.note_client || ''
    ]));
  });
  const csv = rows.map(row => row.map(value => '"' + String(value ?? '').replace(/"/g, '""') + '"').join(',')).join('\r\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
  const filename = (project.name + ' ' + (clientName || 'Client')).replace(/[^\w ]+/g, '').trim().replace(/ +/g, ' ') + ' shops.csv';
  saveBlob(blob, filename);
  return filename;
}
