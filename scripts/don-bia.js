// Xóa bìa/avatar cũ không còn dùng trên Cloudinary (sau 7 ngày, và chỉ khi không truyện/hồ sơ nào còn dùng).
const { db, TS } = require('./lib');
const cloud = process.env.CLOUDINARY_CLOUD_NAME, key = process.env.CLOUDINARY_API_KEY, sec = process.env.CLOUDINARY_API_SECRET;
if (!cloud || !key || !sec) { console.error('Thiếu khóa Cloudinary'); process.exit(1); }
const publicId = url => {
  if (!String(url).includes('/' + cloud + '/image/upload/')) return null;
  const p = String(url).split('/image/upload/')[1].split('/');
  while (p.length > 1 && (p[0].includes(',') || /^[a-z]{1,3}_[^/]+$/.test(p[0]))) p.shift();
  if (/^v\d+$/.test(p[0])) p.shift();
  return p.join('/').replace(/\.[a-z0-9]+$/i, '');
};
(async () => {
  const r = await db.collection('bialoai').where('taoAt', '<=', TS.fromMillis(Date.now() - 7 * 864e5)).limit(200).get();
  let xoa = 0, giu = 0, loi = 0;
  for (const d of r.docs) {
    const url = d.data().url, id = publicId(url);
    if (!id) { await d.ref.delete(); continue; }
    const dung = !(await db.collection('khotruyen').where('biatruyen', '==', url).limit(1).get()).empty || !(await db.collection('tacgia').where('anhdaidien', '==', url).limit(1).get()).empty
      || !(await db.collection('tuongtac').where('biatruyen', '==', url).limit(1).get()).empty;
    if (dung) { await d.ref.delete(); giu++; continue; }
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/resources/image/upload?public_ids[]=${encodeURIComponent(id)}`, { method: 'DELETE', headers: { Authorization: 'Basic ' + Buffer.from(key + ':' + sec).toString('base64') } });
    const j = await res.json().catch(() => ({}));
    if (res.ok && j.deleted && ['deleted', 'not_found'].includes(j.deleted[id])) { await d.ref.delete(); xoa++; } else { loi++; console.error('lỗi', id, res.status, JSON.stringify(j)); }
  }
  console.log({ xoa, giu_lai_vi_con_dung: giu, loi });
})().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
