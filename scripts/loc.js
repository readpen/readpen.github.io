// Lọc bài chờ duyệt. ĐỢT 1: chỉ gắn nhãn vào duyet/{id}.loc, KHÔNG đăng bài.
// Từ khóa do chủ web nhập ở Quản trị, lưu tại loc/tukhoa (không để trong mã).
const chuan = s => ' ' + String(s).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim() + ' ';
const boHtml = s => String(s || '').replace(/<\/?(p|br)\b[^>]*>/gi, '\n').replace(/<[^>]*>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const laAnh = s => /^https:\/\/res\.cloudinary\.com\/\S+$/.test(s);
// Gom mọi chuỗi trong dữ liệu (truyện tương tác lồng nhiều tầng)
const gom = (v, ra = []) => { if (typeof v === 'string') ra.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(x => gom(x, ra)); return ra; };

function xetChu(chuoi, tuKhoa) {
  const tho = chuoi.filter(s => !laAnh(s)).map(boHtml).join('\n'), sach = chuan(tho), lyDo = [];
  const trung = [...new Set(tuKhoa.filter(t => t && chuan(t).trim() && sach.includes(chuan(t))))];
  if (trung.length) lyDo.push('Từ khóa: ' + trung.slice(0, 10).join(', '));
  if (/https?:\/\/|www\.|t\.me\/|zalo\.me|\b[a-z0-9-]{2,}\.(com|net|org|vn|xyz|info|io|me|link|top|shop|app)\b/i.test(tho)) lyDo.push('Có liên kết');
  if (/[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(tho)) lyDo.push('Có email');
  if (/(?<!\d)(\+?84|0)([ .-]?\d){9}(?!\d)/.test(tho)) lyDo.push('Có số điện thoại');
  return lyDo;
}

async function main() {
  const { db, TS } = require('./lib');
  const cfg = await db.collection('loc').doc('tukhoa').get();
  if (!cfg.exists) { console.log('Chưa lưu từ khóa trong Quản trị, chưa lọc'); return; }
  const tuKhoa = cfg.data().tu || [], banTu = cfg.updateTime.toMillis();
  const cho = await db.collection('duyet').where('trangThai', '==', 'cho').get();
  let kho = null;
  for (const d of cho.docs) {
    try {
      const q = d.data(), moc = q.guiAt.toMillis();
      if (q.loc && q.loc.moc === moc && q.loc.banTu === banTu) continue; // đã lọc đúng bản này
      const data = q.data || {}, lyDo = xetChu([q.ten || '', ...gom(data)], tuKhoa);

      // Ảnh: máy không xem được nội dung ảnh nên ảnh chưa từng duyệt phải để người xem
      const anh = gom(data).filter(laAnh);
      if (anh.length) {
        const daDuyet = new Set();
        if (q.truyenId === 'tt') {
          if (!kho) kho = (await db.collection('bonhanvat').get()).docs.flatMap(o => gom(o.data().anh));
          kho.forEach(u => daDuyet.add(u));
          const cu = (await db.collection('tuongtac').doc(q.chuongId).get()).data();
          if (cu && cu.daDuyet) gom(cu).forEach(u => daDuyet.add(u));
          if (data.truyenId) {
            const s = (await db.collection('khotruyen').doc(data.truyenId).get()).data();
            if (s && s.daDuyet) daDuyet.add(s.biatruyen);
          }
        } else {
          const s = (await db.collection('khotruyen').doc(q.truyenId).get()).data();
          if (s && s.daDuyet) daDuyet.add(s.biatruyen);
        }
        if (anh.some(u => !daDuyet.has(u))) lyDo.push('Có ảnh mới cần xem');
      }
      // Chỉ ghi nếu tác giả chưa gửi lại trong lúc đang lọc
      await d.ref.update({ loc: { dat: !lyDo.length, lyDo, moc, banTu, at: TS.now() } }, { lastUpdateTime: d.updateTime });
      console.log('đã lọc', d.id, lyDo.length ? 'cần xem' : 'đạt');
    } catch (e) { console.error('chưa lọc được', d.id, e.message); }
  }
}
module.exports = { xetChu };
if (require.main === module) main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
