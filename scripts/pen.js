// Cộng Pen: đọc chương (luotdoc) và đăng chương. Chạy mỗi 30 phút, chạy lại không cộng trùng.
const { db, FV, TS } = require('./lib');
const day = ms => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10).replace(/-/g, '');
const state = db.collection('hethong').doc('pen');
const stories = {};
async function story(ref) {
  if (!(ref.id in stories)) stories[ref.id] = (await ref.get()).data() || null;
  return stories[ref.id];
}

// Cộng cho một người trong một giao dịch. pen_sosach là sổ chống cộng trùng.
async function credit(uid, items, cfg) {
  const u = db.collection('tacgia').doc(uid);
  if (!(await u.get()).exists) return;
  await db.runTransaction(async t => {
    const led = items.map(i => u.collection('pen_sosach').doc(i.id));
    const dRefs = [...new Set(items.map(i => i.day))].map(d => u.collection('pen_ngay').doc(d));
    const snaps = await t.getAll(...led, ...dRefs);
    const days = {};
    snaps.slice(led.length).forEach(s => days[s.id] = { doc: 0, dang: 0, ...s.data() });
    let sum = 0;
    items.forEach((i, k) => {
      if (snaps[k].exists) return;
      const d = days[i.day];
      let pen = 0;
      if (i.loai === 'doc') { pen = Math.max(0, Math.min(cfg.read, cfg.readMax - d.doc)); d.doc += pen; }
      else if (d.dang < cfg.pubMax) { pen = cfg.pub; d.dang++; }
      if (!pen) return;
      sum += pen;
      t.set(led[k], { loai: i.loai, pen, ngay: i.day, taoAt: FV.serverTimestamp() });
    });
    if (!sum) return;
    dRefs.forEach(r => t.set(r, days[r.id]));
    t.set(u.collection('pen').doc('tong'), { kiemDuoc: FV.increment(sum), daDot: FV.increment(0) }, { merge: true });
  });
}

// Đọc các bản ghi mới sau mốc, gom theo người, cộng xong mới lưu mốc.
async function scan(key, group, field, toItem, cfg, cursor, back = 0) {
  let from = cursor - back; // đọc lùi để không sót chương hẹn lịch ghi giờ cũ
  for (let page = 0; page < 10; page++) {
    const r = await db.collectionGroup(group).where(field, '>', TS.fromMillis(from)).orderBy(field).limit(200).get();
    if (r.empty) break;
    const by = {};
    for (const d of r.docs) {
      const at = d.data()[field].toMillis(), it = await toItem(d, at);
      if (it) (by[it.uid] = by[it.uid] || []).push(it);
      from = at;
      cursor = Math.max(cursor, at);
    }
    for (const [uid, items] of Object.entries(by)) await credit(uid, items, cfg);
    await state.set({ [key]: cursor }, { merge: true });
    if (r.size < 200) break;
  }
}

(async () => {
  const c = (await db.collection('caidat').doc('pen').get()).data() || {};
  const cfg = {
    read: c.penDocMoiChuong ?? 1, readMax: c.penDocToiDaNgay ?? c.penToiDaNgay ?? 25,
    pub: c.penDangChuong ?? 10, pubMax: c.penDangToiDaChuongNgay ?? 3,
  };
  const s = (await state.get()).data() || {};
  const start = Date.now() - 24 * 3600e3; // lần đầu: chỉ tính 24 giờ gần nhất
  if (!s.doc || !s.dang) await state.set({ doc: s.doc || start, dang: s.dang || start }, { merge: true });

  await scan('doc', 'luotdoc', 'daDocAt', async (d, at) => {
    const ch = d.ref.parent.parent, st = await story(ch.parent.parent);
    if (!st || st.tacgia_id === d.id) return null; // đọc truyện của mình không tính
    return { uid: d.id, loai: 'doc', day: day(at), id: `doc_${ch.parent.parent.id}_${ch.id}` };
  }, cfg, s.doc || start);

  await scan('dang', 'chuong', 'ngayxuatban', async (d, at) => {
    const ref = d.ref.parent.parent, st = await story(ref), x = d.data();
    if (!st || st.anBoi || x.anBoi || x.trangthaichuong !== 'da_xuat_ban') return null;
    return { uid: st.tacgia_id, loai: 'dang', day: day(at), id: `dang_${ref.id}_${d.id}` };
  }, cfg, s.dang || start, 6 * 3600e3);
  console.log('pen: xong');
})().catch(e => { console.error('[pen]', e.message); process.exit(1); });
