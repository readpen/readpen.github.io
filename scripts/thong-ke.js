// Tính số liệu Trang Phân tích cho từng truyện, theo gia tăng.
// - Chỉ xử lý lượt đọc cũ hơn 6 giờ (để cờ "đọc tới cuối" kịp được ghi).
// - Mỗi truyện lưu mốc đã áp dụng riêng (cur) nên chạy lại không cộng trùng; lỗi một truyện không chặn các truyện khác.
// - Đếm "đang đọc dở" là phần phụ: lỗi (ví dụ thiếu chỉ mục) chỉ làm trường này thành null, không làm hỏng thống kê.
const crypto = require('crypto');
const { db, FV, TS, ymd, getState, setState } = require('./lib');
const DAY = 864e5, NOW = Date.now(), CUT = NOW - 6 * 3600e3, TODAY = ymd(NOW);
const H = u => crypto.createHash('sha1').update(String(u)).digest('base64url').slice(0, 10);
const days = n => Array.from({ length: n }, (_, i) => String(ymd(NOW - i * DAY)));
const cname = t => String(t || '').replace(/^\s*Chương\s*\d+\s*[:.\-–—]?\s*/i, '') || t || '';
const tms = t => (t && typeof t.toMillis === 'function') ? t.toMillis() : 0;
let dangLoi = null;

async function demDang(id) {
  try { return (await db.collectionGroup('dangdoc').where('truyenId', '==', id).where('daDocHet', '==', false).count().get()).data().count; }
  catch (e) { if (!dangLoi) { dangLoi = e; console.warn('[dangdoc] không đếm được -> để trống. code=' + e.code + ' | ' + String(e.message || '').slice(0, 500)); } return null; }
}
async function demThich(id, nd) {
  try { return (await db.collection('khotruyen').doc(id).collection('nguoithich').where('thichAt', '>=', TS.fromMillis(NOW - nd * DAY)).count().get()).data().count; }
  catch (e) { console.warn('[thich] ' + id + ': ' + e.code); return null; }
}

async function lam(s, reads) {
  const tk = db.collection('khotruyen').doc(s.id).collection('thongke');
  const sd = await tk.doc('trangthai').get();
  const S = Object.assign({ tc: {}, ng: {}, ngtk: {}, tkAll: [], meta: [], metaN: -1, cur: 0 }, sd.exists ? sd.data() : {});
  const all = new Set(S.tkAll || []);
  let maxT = S.cur || 0;
  if (!S.nd) { S.nd = {}; for (const d in S.ng) S.nd[d] = Object.values(S.ng[d]).reduce((a, x) => a + x[0], 0); }  // tổng lượt đọc mỗi ngày, giữ lâu dài
  for (const r of reads) {
    if (!r.t || r.t <= (S.cur || 0)) continue;            // đã áp dụng ở lần trước
    const d = ymd(r.t), h = H(r.u);
    const a = S.tc[r.c] = S.tc[r.c] || { n: 0, c: 0 }; a.n++; if (r.e) a.c++;
    const g = S.ng[d] = S.ng[d] || {}, b = g[r.c] = g[r.c] || [0, 0]; b[0]++; if (r.e) b[1]++;
    const k = S.ngtk[d] = S.ngtk[d] || []; if (!k.includes(h)) k.push(h);
    if (all.size < 20000) all.add(h);
    S.nd[d] = (S.nd[d] || 0) + 1;
    if (r.t > maxT) maxT = r.t;
  }
  S.cur = maxT;
  const keep = new Set(days(35));
  for (const k of Object.keys(S.ng)) if (!keep.has(k)) delete S.ng[k];
  for (const k of Object.keys(S.ngtk)) if (!keep.has(k)) delete S.ngtk[k];
  S.tkAll = [...all];
  const nmin = Number(ymd(NOW - 800 * DAY)); for (const k of Object.keys(S.nd)) if (Number(k) < nmin) delete S.nd[k];
  if (S.ngayMeta !== TODAY || S.metaN !== (s.soChuong || 0)) {
    const c = await db.collection('khotruyen').doc(s.id).collection('chuong').select('tenchuong', 'thutu', 'trangthaichuong', 'ngayxuatban', 'lichxuatban').get();
    S.meta = c.docs.map(d => ({ id: d.id, ...d.data() })).filter(x => !x.trangthaichuong || x.trangthaichuong === 'da_xuat_ban')
      .sort((a, b) => (a.thutu || 0) - (b.thutu || 0))
      .map(x => ({ id: x.id, thutu: x.thutu || 0, ten: cname(x.tenchuong), ngay: tms(x.ngayxuatban) || tms(x.lichxuatban) }));
    S.metaN = s.soChuong || 0; S.ngayMeta = TODAY;
  }
  const rng = nd => { const ch = {}; let luot = 0; const t = new Set();
    days(nd).forEach(d => { const g = S.ng[d] || {}; for (const c in g) { const a = ch[c] = ch[c] || [0, 0]; a[0] += g[c][0]; a[1] += g[c][1]; luot += g[c][0]; } (S.ngtk[d] || []).forEach(x => t.add(x)); });
    return { luot, taiKhoan: t.size, ch }; };
  const k7 = rng(7), k30 = rng(30);
  const kAll = { luot: Object.values(S.tc).reduce((a, x) => a + x.n, 0), taiKhoan: S.tkAll.length, ch: Object.fromEntries(Object.entries(S.tc).map(([c, x]) => [c, [x.n, x.c]])) };
  k7.thich = await demThich(s.id, 7); k30.thich = await demThich(s.id, 30); kAll.thich = s.luotThich || 0;
  const dang = await demDang(s.id);
  const bd = Math.min(NOW, ...S.meta.map(m => m.ngay).filter(Boolean));
  await tk.doc('trangthai').set(S);
  await tk.doc('hientai').set({ capNhatAt: FV.serverTimestamp(), chuong: S.meta.map(m => ({ id: m.id, thutu: m.thutu, ten: m.ten })), khoang: { 7: k7, 30: k30, all: kAll }, ngay: S.nd, dangDo: dang, soNgay: Math.max(1, Math.ceil((NOW - bd) / DAY)) });
}

(async () => {
  const st = await getState('thong-ke'); const lamMap = st.lam || {};
  const oldCur = st.cursor || 0; let last = oldCur, per = {};
  for (let p = 0; p < 10; p++) {
    const r = await db.collectionGroup('luotdoc').where('daDocAt', '>', TS.fromMillis(last)).where('daDocAt', '<=', TS.fromMillis(CUT)).orderBy('daDocAt').limit(2000).get();
    if (r.empty) break;
    r.docs.forEach(d => { const q = d.ref.path.split('/'), t = tms(d.data().daDocAt); if (!t) return; (per[q[1]] = per[q[1]] || []).push({ c: q[3], u: q[5], t, e: !!d.data().toiCuoi }); last = Math.max(last, t); });
    if (r.size < 2000) break;
  }
  const ss = (await db.collection('khotruyen').where('congkhai', '==', true).get()).docs.map(d => ({ id: d.id, ...d.data() }));
  const todo = ss.filter(s => per[s.id] || lamMap[s.id] !== TODAY);   // mỗi truyện được làm mới tối thiểu 1 lần/ngày
  const ok = {}; let fail = 0, firstErr = null;
  for (let i = 0; i < todo.length; i += 8) {
    await Promise.all(todo.slice(i, i + 8).map(async s => {
      try { await lam(s, per[s.id] || []); ok[s.id] = TODAY; }
      catch (e) { fail++; if (!firstErr) firstErr = e; console.error('[thong-ke] lỗi truyện ' + s.id + ' | code=' + (e.code || '') + ' | ' + String(e.message || '').slice(0, 400)); }
    }));
  }
  // Có lỗi thì giữ mốc cũ để lần sau đọc lại; vì mỗi truyện có mốc "cur" riêng nên đọc lại không bị cộng trùng.
  await setState('thong-ke', { cursor: fail ? oldCur : last, lam: ok });
  console.log(JSON.stringify({ truyenXuLy: todo.length, loi: fail, dangDoKhongDem: !!dangLoi }));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
