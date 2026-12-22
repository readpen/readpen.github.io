// Nút Vinh danh (tặng Pen). Trang chỉ cần đặt <span class="vd-slot" data-sid data-author [data-label]>.
(function(){
const ICON='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l3 7-3 6-3-6z"/><path d="M12 9v3M5 9c-1 5 1 9 7 11 6-2 8-6 7-11"/></svg>';
const css=document.createElement('style');css.textContent=`.vd-slot{display:inline-flex}.vdb{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:6px}.vdb.on,.vdb.on svg{color:#b8862f}
.vdb[data-tip]:hover::after,.vdb[data-tip]:focus-visible::after{content:attr(data-tip);position:absolute;bottom:calc(100% + 6px);left:50%;transform:translateX(-50%);background:#1a1a1a;color:#fff;font-size:12px;padding:4px 9px;border-radius:8px;white-space:nowrap;z-index:70}`;
document.head.appendChild(css);
const cache={};
const month=()=>{const d=new Date(Date.now()+7*3600e3);return d.getUTCFullYear()*100+d.getUTCMonth()+1};
const ready=()=>ME&&PROFILE&&PROFILE.daXacNhan18;
// Đã vinh danh tác phẩm này trong tháng chưa (dùng chung cho mọi trang)
function given(sid){
  const k=ME.uid+sid+month();
  return cache[k]||(cache[k]=db.collection('khotruyen').doc(sid).collection('vinhdanh').where('uid','==',ME.uid).get()
    .then(r=>r.docs.some(d=>d.data().thang===month())).catch(e=>{delete cache[k];console.warn('vinhdanh',e);return false}));
}
async function fill(el){
  const{sid,author,label}=el.dataset;
  if(ME&&ME.uid===author){el.innerHTML='';return}
  const on=ready()?await given(sid):false,text=on?'Đã vinh danh':'Vinh danh';
  el.innerHTML=`<button type="button" class="vdb${on?' on':''}" aria-label="${text}"${label?'':` data-tip="${text}"`}>${ICON}${label?`<span>${text}</span>`:''}</button>`;
  el.firstChild.onclick=e=>{e.stopPropagation();if(!ready())return needLogin(location.href);on?alert('Bạn đã vinh danh tác phẩm này trong tháng. Hẹn bạn tháng sau.'):open(sid)};
}
const all=()=>document.querySelectorAll('.vd-slot').forEach(fill);
async function open(sid){
  const u=db.collection('tacgia').doc(ME.uid);
  let T,C;
  try{[T,C]=await Promise.all([u.collection('pen').doc('tong').get(),db.collection('caidat').doc('pen').get()])}catch(e){return alert('Chưa tải được Pen. Thử lại nhé.')}
  const t=T.data()||{},c=C.data()||{},bal=(t.kiemDuoc||0)-(t.daDot||0),min=c.vinhDanhToiThieu||1,max=Math.min(bal,c.vinhDanhToiDa||25,25);
  const m=modal(`<button class="x" aria-label="Đóng">×</button><h3>Vinh danh</h3>`+(max<min
    ?`<p>Bạn có ${bal} Pen, cần ít nhất ${min} Pen. <a href="pen.html"><u>Xem cách nhận Pen</u></a></p>`
    :`<p>Bạn có ${bal} Pen. Mỗi tác phẩm vinh danh 1 lần mỗi tháng.</p><input id="vdn" type="number" inputmode="numeric" min="${min}" max="${max}" value="${Math.min(5,max)}" aria-label="Số Pen" style="width:100px;padding:10px;font-size:18px;text-align:center"> Pen (tối đa ${max})<p><label><input type="checkbox" id="vda"> Ẩn tên tôi</label></p><button class="btn gold" id="vdok">Vinh danh</button>`));
  $('.x',m).onclick=closeModal;
  const ok=$('#vdok',m);if(!ok)return;
  ok.onclick=async()=>{
    const n=Number($('#vdn',m).value),th=month();
    if(!Number.isInteger(n)||n<min||n>max)return alert(`Nhập số từ ${min} đến ${max}.`);
    ok.disabled=true;
    const b=db.batch();
    b.set(db.collection('khotruyen').doc(sid).collection('vinhdanh').doc(th+'_'+ME.uid),{uid:ME.uid,soPen:n,thang:th,anDanh:$('#vda',m).checked,taoAt:SV.serverTimestamp()});
    b.update(u.collection('pen').doc('tong'),{daDot:SV.increment(n),vdTruyen:sid});
    try{await b.commit();cache[ME.uid+sid+th]=Promise.resolve(true);closeModal();all()}
    catch(e){console.error(e);ok.disabled=false;alert('Chưa vinh danh được. Có thể bạn đã vinh danh tác phẩm này trong tháng.')}
  };
}
new MutationObserver(()=>document.querySelectorAll('.vd-slot:not([data-ok])').forEach(el=>{el.dataset.ok=1;fill(el)})).observe(document.body,{childList:true,subtree:true});
document.addEventListener('rp-auth',all);
// Quay lại bằng nút Back thì hỏi lại máy chủ
addEventListener('pageshow',e=>{if(e.persisted){for(const k in cache)delete cache[k];all()}});
})();
