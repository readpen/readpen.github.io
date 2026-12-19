// Dùng chung cho các công việc chạy ngầm. Khóa dịch vụ lấy từ biến môi trường FIREBASE_SERVICE_ACCOUNT (GitHub Secrets).
const admin = require('firebase-admin');
if (!process.env.FIREBASE_SERVICE_ACCOUNT) { console.error('Thiếu FIREBASE_SERVICE_ACCOUNT'); process.exit(1); }
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = admin.firestore();
const FV = admin.firestore.FieldValue, TS = admin.firestore.Timestamp;
const VN = 7 * 3600e3; // giờ Việt Nam = UTC+7
const ymd = ms => { const d = new Date(ms + VN); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
const ym = ms => Math.floor(ymd(ms) / 100);
const chunk = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };
const getState = async n => { const s = await db.collection('hethong').doc(n).get(); return s.exists ? s.data() : {}; };
const setState = (n, o) => db.collection('hethong').doc(n).set(o, { merge: true });
const getAll = async refs => { const out = []; for (const c of chunk(refs, 100)) out.push(...await db.getAll(...c)); return out; };
module.exports = { admin, db, FV, TS, VN, ymd, ym, chunk, getState, setState, getAll };
