// Tính số liệu Trang Phân tích cho từng truyện, theo gia tăng.
// - Chỉ xử lý lượt đọc cũ hơn 6 giờ (để cờ "đọc tới cuối" kịp được ghi).
// - Trạng thái trung gian ở khotruyen/{id}/thongke/trangthai; kết quả cho trang web ở thongke/hientai.
const crypto = require('crypto');
const { db, FV, TS, ymd, getState, setState } = require('./lib');
const DAY = 864e5, NOW = Date.now(), CUT = NOW - 6 * 3600e3, TODAY = ymd(NOW);
const H = u => crypto.createHash('sha1').update(u).digest('base64url').slice(0, 10);
const days = n => Array.from({ length: n }, (_, i) => String(ymd(NOW - i * DAY)));
const cname = t => String(t || '').replace(/^\s*Chương\s*\d+\s*[:.\-–—]?\s*/i, '') || t || '';

async function lam(s, reads, daily) {
  const tk = db.collection('khotruyen').doc(s.id).collection('thongke');
  const sd = await tk.doc('trangthai').get();
  const S = Object.assign({ tc: {}, ng: {}, ngtk: {}, tkAll: [], meta: [], metaN: -1 }, sd.exists ? sd.data() : {});
  const all = new Set(S.tkAll);
  for (const r of reads) {
    const d = ymd(r.t), h = H(r.u);
    const a = S.tc[r.c] = S.tc[r.c] || { n: 0, c: 0 }; a.n++; if (r.e) a.c++;
    const g = S.ng[d] = S.ng[d] || {}, b = g[r.c] = g[r.c] || [0, 0]; b[0]++; if (r.e) b[1]++;
    const k = S.ngtk[d] = S.ngtk[d] || []; if (!k.includes(h)) k.push(h);
    if (all.size < 20000) all.add(h);
  }
  const keep = new Set(days(35)); for (const k of Object.keys(S.ng)) if (!keep.has(k)) { delete S.ng[k]; delete S.ngtk[k]; }
  for (const k of Object.keys(S.ngtk)) if (!keep.has(k)) delete S.ngtk[k];
  S.tkAll = [...all];
  if (daily || S.metaN !== (s.soChuong || 0)) {
    const c = await db.collection('khotruyen').doc(s.id).collection('chuong').select('tenchuong', 'thutu', 'trangthaichuong', 'ngayxuatban', 'lichxuatban').get();
    S.meta = c.docs.map(d => ({ id: d.id, ...d.data() })).filter(x => !x.trangthaichuong || x.trangthaichuong === 'da_xuat_ban')
      .sort((a, b) => (a.thutu || 0) - (b.thutu || 0))
      .map(x => ({ id: x.id, thutu: x.thutu || 0, ten: cname(x.tenchuong), ngay: ((x.ngayxuatban || x.lichxuatban || { toMillis: () => 0 }).toMillis)() }));
    S.metaN = s.soChuong || 0;
  }
  const rng = nd => { const ch = {}; let luot = 0; const t = new Set();
    days(nd).forEach(d => { const g = S.ng[d] || {}; for (const c in g) { const a = ch[c] = ch[c] || [0, 0]; a[0] += g[c][0]; a[1] += g[c][1]; luot += g[c][0]; } (S.ngtk[d] || []).forEach(x => t.add(x)); });
    return { luot, taiKhoan: t.size, ch }; };
  const like = async nd => (await db.collection('khotruyen').doc(s.id).collection('nguoithich').where('thichAt', '>=', TS.fromMillis(NOW - nd * DAY)).count().get()).data().count;
  const k7 = rng(7), k30 = rng(30);
  const kAll = { luot: Object.values(S.tc).reduce((a, x) => a + x.n, 0), taiKhoan: S.tkAll.length, ch: Object.fromEntries(Object.entries(S.tc).map(([c, x]) => [c, [x.n, x.c]])) };
  k7.thich = await like(7); k30.thich = await like(30); kAll.thich = s.luotThich || 0;
  const dang = (await db.collectionGroup('dangdoc').where('truyenId', '==', s.id).where('daDocHet', '==', false).count().get()).data().count;
  const bd = Math.min(...S.meta.map(m => m.ngay).filter(Boolean), NOW);
  await tk.doc('trangthai').set(S);
  await tk.doc('hientai').set({ capNhatAt: FV.serverTimestamp(), chuong: S.meta.map(m => ({ id: m.id, thutu: m.thutu, ten: m.ten })), khoang: { 7: k7, 30: k30, all: kAll }, dangDo: dang, soNgay: Math.max(1, Math.ceil((NOW - bd) / DAY)) });
}

(async () => {
  const st = await getState('thong-ke'); let last = TS.fromMillis(st.cursor || 0); const per = {};
  for (let p = 0; p < 10; p++) {
    const r = await db.collectionGroup('luotdoc').where('daDocAt', '>', last).where('daDocAt', '<=', TS.fromMillis(CUT)).orderBy('daDocAt').limit(2000).get();
    if (r.empty) break;
    r.docs.forEach(d => { const q = d.ref.path.split('/'), x = d.data(); (per[q[1]] = per[q[1]] || []).push({ c: q[3], u: q[5], t: x.daDocAt.toMillis(), e: !!x.toiCuoi }); last = x.daDocAt; });
    if (r.size < 2000) break;
  }
  const daily = st.ngayLam !== TODAY, ss = (await db.collection('khotruyen').where('congkhai', '==', true).get()).docs.map(d => ({ id: d.id, ...d.data() }));
  const todo = ss.filter(s => daily || per[s.id]); let fail = 0;
  for (let i = 0; i < todo.length; i += 8) await Promise.all(todo.slice(i, i + 8).map(s => lam(s, per[s.id] || [], daily).catch(e => { fail++; console.error(s.id, e.message); })));
  await setState('thong-ke', { cursor: last.toMillis(), ngayLam: fail ? st.ngayLam || 0 : TODAY });
  console.log('truyện đã xử lý:', todo.length, '| lỗi:', fail);
})().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
