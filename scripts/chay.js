// Điều phối: một workflow chạy mỗi 30 phút, mỗi việc tự kiểm tra xem đã tới lúc chưa (dựa vào mốc lưu ở hethong/lichchay,
// không dựa vào giờ đồng hồ, nên lịch của GitHub có trễ vẫn không sót việc).
const { execFileSync } = require('child_process');
const { getState, setState } = require('./lib');
const H = 3600e3, D = 24 * H;
const TASKS = [ // [tên, tệp, chu kỳ tối thiểu]
  ['loc', 'loc.js', 0],                  // mỗi lần chạy: gắn nhãn bài chờ duyệt
  ['hen-lich', 'hen-lich.js', 0],        // mỗi lần chạy (30 phút)
  ['thong-ke', 'thong-ke.js', 4 * H],    // khoảng 4 giờ
  ['xep-hang', 'xep-hang.js', 6 * H],    // khoảng 6 giờ
  ['don-bia', 'don-bia.js', 7 * D],      // khoảng 1 tuần
];
(async () => {
  const force = (process.env.TASK || 'auto').trim() || 'auto', st = await getState('lichchay'), now = Date.now(), upd = {}; let fail = 0;
  for (const [ten, file, gap] of TASKS) {
    const due = force === 'auto' ? now - (st[ten] || 0) >= gap - 5 * 60e3 : force === ten;
    if (!due) { console.log('bỏ qua', ten); continue; }
    console.log('== chạy', ten);
    try { execFileSync('node', ['scripts/' + file], { stdio: 'inherit', env: process.env }); upd[ten] = Date.now(); }
    catch (e) { fail++; console.error('LỖI ở', ten); }
  }
  if (Object.keys(upd).length) await setState('lichchay', upd);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
