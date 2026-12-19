// Đăng các chương hẹn lịch đã tới giờ (không cần tác giả mở Studio).
const { db, TS } = require('./lib');
(async () => {
  const r = await db.collectionGroup('chuong').where('trangthaichuong', '==', 'len_lich').where('lichxuatban', '<=', TS.now()).get();
  for (const d of r.docs) {
    const x = d.data(), sr = d.ref.parent.parent, bn = await sr.collection('bannhap').doc(d.id).get();
    if (x.anBoi || !bn.exists || !(bn.data().noidung || '').trim()) { console.log('bỏ qua', d.ref.path); continue; }
    const b = db.batch();
    b.update(d.ref, { tenchuong: bn.data().tenchuong || x.tenchuong, noidung: bn.data().noidung, trangthaichuong: 'da_xuat_ban', ngayxuatban: x.lichxuatban });
    b.delete(bn.ref); b.update(sr, { chuongMoiNhatAt: x.lichxuatban }); await b.commit();
    const c = await sr.collection('chuong').where('trangthaichuong', '==', 'da_xuat_ban').count().get();
    await sr.update({ soChuong: c.data().count }); console.log('đã đăng', d.ref.path);
  }
})().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
