const FIREBASE_CONFIG={apiKey:"AIzaSyBTCRF-ry_AI5-VCFFnZ2fGi2_AAUUXXYw",authDomain:"nhandu-48c8e.firebaseapp.com",projectId:"nhandu-48c8e"};
firebase.initializeApp(FIREBASE_CONFIG);
const auth=firebase.auth(),db=firebase.firestore(),TS=firebase.firestore.Timestamp,SV=firebase.firestore.FieldValue;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stripVN=s=>String(s||"").normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
const tukhoa=t=>[...new Set(stripVN(t).split(/[^a-z0-9]+/).filter(Boolean))];
const fmtNum=n=>n>=1000?(n/1000).toFixed(1).replace('.',',').replace(',0','')+'K':String(n||0);
const fmtDate=d=>{d=d.toDate?d.toDate():d;return String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear()};

// Từ khóa LƯU vào truyện: mỗi từ kèm mọi tiền tố từ 2 ký tự (giao → gi, gia, giao) để gõ dở vẫn tìm ra
const tukhoaLuu=t=>{const o=new Set();tukhoa(t).forEach(w=>{o.add(w);for(let i=2;i<w.length;i++)o.add(w.slice(0,i))});return[...o]};
