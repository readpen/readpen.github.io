// Lọc bài chờ duyệt, gắn nhãn vào duyet/{id}.loc. Khi loc/tukhoa.bat = true thì bài đạt được đăng ngay.
// Từ khóa do chủ web nhập ở Quản trị, lưu tại loc/tukhoa (không để trong mã).
const chuan = s => ' ' + String(s).normalize('NFC').replace(/[\u00AD\u200B-\u200D\u2060\uFEFF]/g, '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim() + ' ';
const boHtml = s => String(s || '').replace(/<\/?(p|br)\b[^>]*>/gi, '\n').replace(/<[^>]*>/g, '')
  .replace(/&#(x?)([0-9a-f]+);/gi, (m, x, n) => { const c = parseInt(n, x ? 16 : 10); return c <= 0x10FFFF ? String.fromCodePoint(c) : m; })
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
  if (/&(?!quot;|apos;)[a-z]{2,10};/i.test(tho)) lyDo.push('Có mã ký tự lạ');
  return lyDo;
}

// Chỉ giữ p, br, strong, em và bỏ mọi thuộc tính (giống DOMPurify ở trang duyệt)
const sachHtml = h => String(h || '').split(/(<[^<>]*>)/).map((x, i) => {
  if (!(i % 2)) return x.replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const m = /^<(\/?)(p|br|strong|em)(?=[\s\/>])/i.exec(x);
  return m ? '<' + m[1] + m[2].toLowerCase() + '>' : '';
}).join('');

// Đăng một bài đã đạt lọc (làm giống nút Duyệt ở duyet.html). Trả về lý do nếu chưa đăng được.
async function dang(db, FV, ref, moc) {
  return db.runTransaction(async t => {
    const m = await t.get(ref);
    if (!m.exists) return 'bài không còn';
    const q = m.data(), d = q.data || {};
    if (q.trangThai !== 'cho' || q.guiAt.toMillis() !== moc) return 'tác giả vừa sửa';
    const tg = (await t.get(db.collection('tacgia').doc(q.uid))).data();
    if (!tg || tg.trangthai_tacgia === 'bi_chan' && !(tg.khoaDen && tg.khoaDen.toMillis() < Date.now())) return 'tác giả đang bị khóa';
    const hen = q.lich && q.lich.toMillis() > Date.now(), nay = FV.serverTimestamp();
    const ghiSo = (o) => {
      t.set(db.collection('tudang').doc(), { uid: q.uid, ten: String(q.ten || ''), henAt: hen ? q.lich : null, at: nay, ...o });
      t.set(db.collection('tacgia').doc(q.uid).collection('thongbao').doc(), { loai: 'he_thong', daDoc: false, taoAt: nay, dich: 'studio.html',
        noidung: (o.tenchuong ? o.tenchuong + ' (' + q.ten + ')' : q.ten) + (hen ? ' đã được duyệt tự động và sẽ đăng theo lịch.' : ' đã được duyệt tự động và đăng.') });
    };

    if (q.truyenId === 'tt') {
      const col = db.collection('tuongtac'), r = col.doc(q.chuongId), x = (await t.get(r)).data();
      if (!x || x.anBoi || x.tacgia_id !== q.uid) return 'truyện không còn hoặc đang bị ẩn';
      const tid = x.truyenId || '', cid = x.chuongId || d.chuongId || '';
      if ((d.truyenId || '') !== tid || (tid && d.chuongId !== cid)) return 'dữ liệu không khớp';
      if (tid) { const s = (await t.get(db.collection('khotruyen').doc(tid))).data(); if (!s || s.tacgia_id !== q.uid || s.anBoi) return 'truyện gốc không hợp lệ'; }
      const cu = tid && !hen ? (await t.get(col.where('truyenId', '==', tid))).docs.filter(o => o.id !== r.id && o.data().congkhai && o.data().chuongId === cid) : [];
      const ngay = x.daDang && x.ngayDang ? x.ngayDang : String(require('./lib').ymd(hen ? q.lich.toMillis() : Date.now()));
      const so = db.collection('tt_ngay').doc(q.uid + '_' + ngay);
      if (!tid && !x.daDang) {
        const ids = ((await t.get(so)).data() || {}).ids || [], cfg = (await t.get(db.collection('caidat').doc('tuongtac'))).data() || {};
        if (!ids.includes(r.id) && ids.length >= (cfg.soKhungNgay ?? 5)) return 'hết suất đăng truyện khung trong ngày';
      }
      // chỉ nhận đúng các trường trang soạn gửi lên
      const up = { khong18: true, daDuyet: true, ngayDang: ngay, capNhatAt: nay };
      for (const k of ['ten', 'boiCanh', 'nv', 'canh', 'chiSo', 'choTuGo', 'biatruyen', 'chuongSo']) if (k in d) up[k] = d[k];
      if (cid) up.chuongId = cid;
      Object.assign(up, hen ? { lichAt: q.lich, congkhai: false } : { congkhai: true, daDang: true, lichAt: FV.delete() });
      t.update(r, up);
      if (!tid && !x.daDang) t.set(so, { ids: FV.arrayUnion(r.id) }, { merge: true });
      if (tid && !hen) { cu.forEach(o => t.update(o.ref, { congkhai: false })); t.set(db.collection('tt_dang').doc(tid + '_' + cid), { truyenId: tid, chuongId: cid, id: r.id, uid: q.uid }); }
      ghiSo({ loai: 'tt', truyenId: tid, chuongId: r.id }); t.delete(ref); return '';
    }

    const sr = db.collection('khotruyen').doc(q.truyenId), s = (await t.get(sr)).data();
    if (!s || s.anBoi || s.tacgia_id !== q.uid) return 'truyện không còn hoặc đang bị ẩn';
    if (!q.chuongId) {
      if ((await t.get(sr.collection('chuong').where('trangthaichuong', '==', 'da_xuat_ban').limit(1))).empty) return 'chờ có chương được đăng';
      const up = { congkhai: true, daDuyet: true };
      for (const k of ['tentruyen', 'theloai', 'gioithieu', 'biatruyen', 'tukhoa']) if (k in d) up[k] = d[k];
      t.update(sr, up); ghiSo({ loai: 'truyen', truyenId: sr.id, chuongId: '' }); t.delete(ref); return '';
    }
    const cr = sr.collection('chuong').doc(q.chuongId), cu = (await t.get(cr)).data();
    if (cu && cu.anBoi) return 'chương đang bị ẩn';
    const noidung = sachHtml(d.noidung), tenchuong = String(d.tenchuong || '');
    if (!noidung.trim()) return 'chương trống';
    if (hen) {
      t.set(cr, { tenchuong, thutu: d.thutu, noidung: '', trangthaichuong: 'len_lich', lichxuatban: q.lich, duyet: true });
      t.update(ref, { trangThai: 'hen', 'data.noidung': noidung });
    } else {
      if (cu && cu.trangthaichuong === 'da_xuat_ban') t.update(cr, { tenchuong, noidung });
      else { t.set(cr, { tenchuong, thutu: d.thutu, noidung, trangthaichuong: 'da_xuat_ban', ngayxuatban: nay, lichxuatban: nay }); t.update(sr, { chuongMoiNhatAt: nay }); }
      t.delete(sr.collection('bannhap').doc(q.chuongId)); t.delete(ref);
    }
    ghiSo({ loai: 'chuong', truyenId: sr.id, chuongId: cr.id, tenchuong }); return '';
  });
}

const PB = 2; // tăng số này khi đổi cách lọc, để bài đang chờ được lọc lại
async function main() {
  const { db, FV, TS } = require('./lib');
  const cfg = await db.collection('loc').doc('tukhoa').get();
  if (!cfg.exists) { console.log('Chưa lưu từ khóa trong Quản trị, chưa lọc'); return; }
  const tuKhoa = cfg.data().tu || [], banTu = cfg.updateTime.toMillis(), bat = cfg.data().bat === true;
  const cho = await db.collection('duyet').where('trangThai', '==', 'cho').get();
  let kho = null;
  const hang = o => o.data().truyenId === 'tt' ? 2 : o.data().chuongId ? 0 : 1;
  for (const d of cho.docs.sort((a, b) => hang(a) - hang(b) || a.data().guiAt.toMillis() - b.data().guiAt.toMillis())) {
    try {
      const q = d.data(), moc = q.guiAt.toMillis();
      const dangNgay = async () => { const vi = await dang(db, FV, d.ref, moc); console.log(vi ? 'chưa đăng ' + d.id + ': ' + vi : 'đã đăng ' + d.id);
        if (!vi && q.chuongId && q.truyenId !== 'tt') { const sr = db.collection('khotruyen').doc(q.truyenId); await sr.update({ soChuong: (await sr.collection('chuong').where('trangthaichuong', '==', 'da_xuat_ban').count().get()).data().count }); } };
      if (q.loc && q.loc.moc === moc && q.loc.banTu === banTu && q.loc.pb === PB) { if (bat && q.loc.dat) await dangNgay(); continue; } // đã lọc đúng bản này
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
        // Bìa tạm cho qua (sẽ bàn lại); ảnh khác chưa duyệt vẫn giữ lại
        if (anh.some(u => u !== data.biatruyen && !daDuyet.has(u))) lyDo.push('Có ảnh mới cần xem');
      }
      if (data.biatruyen && !laAnh(data.biatruyen)) lyDo.push('Ảnh bìa từ nguồn lạ');
      // Chỉ ghi nếu tác giả chưa gửi lại trong lúc đang lọc
      await d.ref.update({ loc: { dat: !lyDo.length, lyDo, moc, banTu, pb: PB, at: TS.now() } }, { lastUpdateTime: d.updateTime });
      console.log('đã lọc', d.id, lyDo.length ? 'cần xem' : 'đạt');
      if (bat && !lyDo.length) await dangNgay();
    } catch (e) { console.error('chưa lọc được', d.id, e.message); }
  }
}
module.exports = { xetChu, sachHtml };
if (require.main === module) main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
