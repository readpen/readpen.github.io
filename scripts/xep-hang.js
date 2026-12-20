// Tính 4 bảng xếp hạng (top 100) và tổng vinh danh theo tháng. Chạy 3 lần/ngày.
const { db, FV, TS, ym, chunk, getState, getAll } = require('./lib');
const MAX = 100, NOW = Date.now(), THANG = ym(NOW);

// Bước 0: cộng dồn vinh danh mới vào vinhdanhthang/{truyenId} (theo gia tăng, mốc lưu ở hethong/vinhdanh)
async function vinhDanh() {
  let cur = (await getState('vinhdanh')).cursor || 0, pages = 0;
  while (pages++ < 10) {
    const r = await db.collectionGroup('vinhdanh').where('taoAt', '>', TS.fromMillis(cur)).orderBy('taoAt').limit(400).get();
    if (r.empty) break;
    const agg = {};
    r.docs.forEach(d => {
      const x = d.data(), sid = d.ref.parent.parent.id, a = agg[sid] = agg[sid] || { pen: 0, n: 0, m: {} };
      a.pen += x.soPen; a.n++;
      const m = a.m[x.thang] = a.m[x.thang] || { pen: 0, nguoi: 0 }; m.pen += x.soPen; m.nguoi++;
      cur = Math.max(cur, x.taoAt.toMillis());
    });
    const b = db.batch();
    for (const [sid, a] of Object.entries(agg)) {
      const thangs = {}; for (const [k, v] of Object.entries(a.m)) thangs[k] = { pen: FV.increment(v.pen), nguoi: FV.increment(v.nguoi) };
      b.set(db.collection('vinhdanhthang').doc(sid), { tong: FV.increment(a.pen), soNguoi: FV.increment(a.n), thangs, capNhatAt: FV.serverTimestamp() }, { merge: true });
    }
    b.set(db.collection('hethong').doc('vinhdanh'), { cursor: cur }, { merge: true });
    await b.commit();
    if (r.size < 400) break;
  }
}

async function rowsOf(stories) {
  const ids = [...new Set(stories.map(s => s.tacgia_id).filter(Boolean))], au = {};
  (await getAll(ids.map(i => db.collection('tacgia').doc(i)))).forEach(d => { au[d.id] = d.exists ? d.data().butdanh : null; });
  return stories.map(s => ({ id: s.id, ten: s.tentruyen || '', bia: s.biatruyen || '', tacGia: au[s.tacgia_id] || 'Không xác định', theLoai: s.theloai || '', soChuong: s.soChuong || 0, luotDoc: s.luotDoc || 0, ...(s.pen ? { pen: s.pen } : {}) }));
}
const pub = () => db.collection('khotruyen').where('congkhai', '==', true);
const list = r => r.docs.map(d => ({ id: d.id, ...d.data() }));
async function write(name, stories, extra = {}) {
  await db.collection('bangxephang').doc(name).set({ capNhatAt: FV.serverTimestamp(), danhSach: await rowsOf(stories), ...extra });
  console.log(name, stories.length);
}

(async () => {
  let fail = 0;
  const run = async (ten, f) => { try { await f(); } catch (e) { fail++; console.error('[xep-hang] lỗi ở "' + ten + '" | code=' + (e.code || '') + ' | ' + String(e.message || '').slice(0, 400)); } };
  // Mỗi bảng chạy độc lập: một bảng lỗi không làm mất các bảng khác. Dữ liệu (bìa, tên) luôn lấy mới nhất từ khotruyen tại thời điểm dựng.
  await run('cộng dồn vinh danh', vinhDanh);
  await run('doc', async () => write('doc', list(await pub().orderBy('luotDoc', 'desc').limit(MAX).get())));
  await run('moi', async () => write('moi', list(await pub().orderBy('chuongMoiNhatAt', 'desc').limit(300).get()).filter(s => (s.soChuong || 0) < 10).slice(0, MAX)));
  await run('hoanthanh', async () => write('hoanthanh', list(await pub().where('trangthai', '==', 'Hoàn thành').orderBy('luotDoc', 'desc').limit(MAX).get())));
  await run('vinhdanh', async () => {
    const vd = await db.collection('vinhdanhthang').orderBy(`thangs.${THANG}.pen`, 'desc').limit(MAX).get();
    const pen = {}; vd.docs.forEach(d => { pen[d.id] = ((d.data().thangs || {})[THANG] || {}).pen || 0; });
    const ss = (await getAll(vd.docs.map(d => db.collection('khotruyen').doc(d.id)))).filter(d => d.exists && d.data().congkhai === true).map(d => ({ id: d.id, ...d.data(), pen: pen[d.id] }));
    await write('vinhdanh', ss, { thang: THANG });
  });
  console.log(JSON.stringify({ bangLoi: fail }));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
