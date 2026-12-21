/* ReadPen - Module Bình luận (dùng chung doc.html + truyen.html)
   Dữ liệu: khotruyen/{sid}/binhluan/{bid}
   Chống spam / thích / báo cáo theo firestore.rules (xem dac-ta-binh-luan-readpen.md). */
(function(){
if(window.RPCmt)return;
const MAXC=350,PAGE=8,inc=firebase.firestore.FieldValue.increment,FP=firebase.firestore.FieldPath;
// Chặn liên kết / địa chỉ liên hệ. PHẢI khớp biểu thức trong firestore.rules (hàm cmtOk).
const LINKRE=/(https?:|www\.|t\.me|zalo\.me|@|[a-z0-9] ?[.,] ?(com|net|org|vn|me|xyz|info|io|co|tv|ly|gg|cc|link|site|online|club|top|shop|app|dev|biz|us|uk)\b)/i;
const bad=t=>LINKRE.test(String(t));
const enc=encodeURIComponent;
const I=(p,f)=>`<svg viewBox="0 0 24 24" width="16" height="16" fill="${f||'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC={
 heart:'<path d="M12 20s-8-5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 9c0 6-8 11-8 11z"/>',
 reply:'<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 016 6v3"/>',
 edit:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>',
 del:'<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
 flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
 send:'<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
 x:'<path d="M18 6L6 18M6 6l12 12"/>',
 ok:'<path d="M5 12l5 5 9-10"/>',
 bub:'<path d="M21 12a8 8 0 01-11.6 7.1L4 20l1.1-4.6A8 8 0 1121 12z"/>',
 list:'<path d="M10 6h11M10 12h11M10 18h11M3 6h2M3 12h2M3 18h2"/>',
 shield:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>'
};
const icon=(n,f)=>I(IC[n],f);
const toastF=t=>{if(typeof toast==='function')toast(t);else alert(t)};
// ---- CSS ----
(function(){const s=document.createElement('style');s.textContent=`
.cm{display:flex;flex-direction:column;min-height:0;height:100%;font-size:14px;line-height:1.5}.cm *{box-sizing:border-box}
.cm-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.cm-it{display:flex;gap:10px;padding:12px 0;border-bottom:1px solid rgba(128,128,128,.22)}.cm-rp{margin-left:42px}
.cm-av{width:32px;height:32px;border-radius:50%;background:#154A7C;color:#fff;overflow:hidden;display:flex;align-items:center;justify-content:center;font-weight:700;flex:none}.cm-av img{width:100%;height:100%;object-fit:cover}
.cm-bd{min-width:0;flex:1}.cm-hd{display:flex;align-items:center;flex-wrap:wrap;gap:2px 8px}
.cm-nm{font-weight:700;font-size:13px;color:inherit}a.cm-nm:hover{text-decoration:underline}
.cm-tag{font-size:11px;font-weight:700;border-radius:999px;padding:1px 8px;background:#E9B35F;color:#0A3560}
.cm-mt{font-size:11px;opacity:.6}a.cm-mt:hover{text-decoration:underline;opacity:.9}
.cm-tx{white-space:pre-wrap;overflow-wrap:anywhere;margin:2px 0 4px}.cm-x{font-style:italic;opacity:.6}
.cm-ac{display:flex;flex-wrap:wrap;gap:2px;margin-left:-8px}
.cm-b{border:0;background:transparent;color:inherit;opacity:.7;display:inline-flex;align-items:center;justify-content:center;gap:4px;min-width:36px;height:34px;padding:0 8px;border-radius:999px;font-weight:600;font-size:12px;font-family:inherit;cursor:pointer}
.cm-b:hover{background:rgba(128,128,128,.16);opacity:1}.cm-b.on{color:#d2574b;opacity:1}.cm-b:disabled{opacity:.35}
.cm-em{text-align:center;opacity:.65;padding:28px 8px}
.cm-more{display:block;margin:12px auto;border:1px solid rgba(128,128,128,.4);background:transparent;color:inherit;border-radius:999px;padding:8px 18px;font-weight:600;font-size:13px;font-family:inherit;cursor:pointer}
.cm-ft{flex:none;border-top:1px solid rgba(128,128,128,.25);padding:10px 0 calc(10px + env(safe-area-inset-bottom,0px))}
.cm-cp,.cm-edit{display:flex;gap:8px;align-items:flex-end}
.cm textarea{flex:1;min-width:0;resize:none;border:1px solid rgba(128,128,128,.45);border-radius:14px;padding:9px 12px;font:inherit;font-size:14px;background:transparent;color:inherit;max-height:110px}
.cm-sd{flex:none;width:40px;height:40px;border-radius:50%;border:0;background:var(--navy,#0A3560);color:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}.cm-sd:disabled{opacity:.4}
.cm-ct{display:flex;justify-content:space-between;font-size:11px;opacity:.6;padding:4px 4px 0}
.cm-lgb{display:block;width:100%;border:1px solid rgba(128,128,128,.5);background:transparent;color:inherit;border-radius:999px;padding:10px;font-weight:600;font-size:14px;font-family:inherit;cursor:pointer}
.cm-note{text-align:center;font-size:13px;opacity:.7;padding:4px 8px}
.cm-rb{margin:0 0 8px 42px}.cm-rb:empty{display:none}
`;document.head.appendChild(s)})();
// ---- tiện ích ----
const AU={};
async function loadAuthors(uids){
  const need=[...new Set(uids)].filter(u=>u&&!(u in AU));
  for(let i=0;i<need.length;i+=10){
    const ch=need.slice(i,i+10);let ok=true;
    try{const r=await db.collection('tacgia').where(FP.documentId(),'in',ch).get();r.docs.forEach(d=>AU[d.id]={n:d.data().butdanh,a:d.data().anhdaidien})}catch(e){ok=false;console.warn('authors',e)}
    if(ok)ch.forEach(u=>{if(!(u in AU))AU[u]=null});
  }
}
const ms=t=>t&&typeof t.toMillis==='function'?t.toMillis():(t&&t._ms)||Date.now();
function ago(t){const s=(Date.now()-t)/1000;if(s<60)return'vừa xong';if(s<3600)return Math.floor(s/60)+' phút';if(s<86400)return Math.floor(s/3600)+' giờ';if(s<2592000)return Math.floor(s/86400)+' ngày';const d=new Date(t),p=n=>String(n).padStart(2,'0');return p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear()}
const canUser=()=>!!(ME&&PROFILE&&PROFILE.daXacNhan18);
const isBlocked=()=>!!(PROFILE&&PROFILE.trangthai_tacgia==='bi_chan'&&(!PROFILE.khoaDen||ms(PROFILE.khoaDen)>Date.now()));
const myName=()=>(PROFILE&&PROFILE.butdanh)||(ME&&ME.displayName)||'Admin';
const CD={root:30,reply:10};
// Đếm số bình luận hiển thị của một chương (1 truy vấn đếm, rất nhẹ)
async function count(sid,cid){
  const q=db.collection('khotruyen').doc(sid).collection('binhluan').where('chuongId','==',cid).where('trangthai','==','hien');
  if(typeof q.count!=='function')return null;
  return (await q.count().get()).data().count;
}
function mount(el,o){
  const col=db.collection('khotruyen').doc(o.sid).collection('binhluan');
  const chap=!!o.chuongId,st={loaded:false,roots:[],reps:{},liked:new Set(),last:null,done:false,busy:false,err:false,until:{}};
  let dead=false;
  el.classList.add('cm');el.innerHTML='<div class="cm-list"></div><div class="cm-ft"></div>';
  const list=el.querySelector('.cm-list'),ft=el.querySelector('.cm-ft');
  const find=id=>st.roots.find(x=>x.id===id)||Object.values(st.reps).flat().find(x=>x.id===id);
  const mine=c=>ME&&c.uid===ME.uid;
  function itemHtml(c,rep){
    const u=AU[c.uid],nm=u&&u.n?u.n:'Không xác định';
    const av=u&&String(u.a||'').startsWith('http')?`<img src="${esc(u.a)}" alt="" referrerpolicy="no-referrer">`:esc((nm[0]||'?').toUpperCase());
    const gone=c.trangthai!=='hien';
    const txt=c.trangthai==='tu_xoa'?'Bình luận đã được xóa.':c.trangthai==='qt_xoa'?'Bình luận đã bị quản trị viên xóa.':esc(c.noiDung);
    const name=u&&u.n?`<a class="cm-nm" href="ho-so.html?u=${enc(c.uid)}">${esc(nm)}</a>`:`<span class="cm-nm">${esc(nm)}</span>`;
    const tag=c.uid===o.authorId?'<span class="cm-tag">Tác giả</span>':'';
    const chl=!chap&&c.chuongSo?`<a class="cm-mt" href="doc.html?id=${enc(o.sid)}&c=${enc(c.chuongId)}">Chương ${c.chuongSo}</a>`:'';
    const liked=st.liked.has(c.id);
    let ac='';
    if(!gone){
      ac+=`<button class="cm-b${liked?' on':''}" data-a="like" aria-label="Thích" title="Thích">${icon('heart',liked?'currentColor':'none')}${c.soThich>0?'<span>'+c.soThich+'</span>':''}</button>`;
      ac+=`<button class="cm-b" data-a="reply" aria-label="Trả lời" title="Trả lời">${icon('reply')}</button>`;
      if(mine(c))ac+=`<button class="cm-b" data-a="edit" aria-label="Sửa" title="Sửa">${icon('edit')}</button><button class="cm-b" data-a="del" aria-label="Xóa" title="Xóa">${icon('del')}</button>`;
      else{ac+=`<button class="cm-b" data-a="rpt" aria-label="Báo cáo" title="Báo cáo">${icon('flag')}</button>`;
        if(typeof isStaff==='function'&&isStaff())ac+=`<button class="cm-b" data-a="adel" aria-label="Xóa (quản trị)" title="Xóa (quản trị)">${icon('shield')}</button>`}
    }
    return `<div class="cm-it${rep?' cm-rp':''}" data-c="${esc(c.id)}"><div class="cm-av">${av}</div><div class="cm-bd"><div class="cm-hd">${name}${tag}${chl}<span class="cm-mt">${ago(ms(c.taoAt))}${c.suaAt&&!gone?' · đã sửa':''}</span></div><div class="cm-tx${gone?' cm-x':''}">${txt}</div><div class="cm-ac">${ac}</div></div></div>`;
  }
  function paint(){
    const t=list.scrollTop;
    let h=st.roots.map(c=>`<div data-g="${esc(c.id)}">${itemHtml(c)}${(st.reps[c.id]||[]).map(r=>itemHtml(r,1)).join('')}<div class="cm-rb" data-rb="${esc(c.id)}"></div></div>`).join('');
    if(!st.loaded&&!st.err)h='<div class="cm-em">Đang tải...</div>';
    else if(!st.roots.length&&st.done)h='<div class="cm-em">Chưa có bình luận nào.</div>';
    if(!st.loaded&&!st.err){}else if(st.err)h+='<div class="cm-em">Không tải được. <button class="cm-more" data-a="more">Thử lại</button></div>';
    else if(!st.done)h+='<button class="cm-more" data-a="more">Xem thêm</button>';
    list.innerHTML=h;list.scrollTop=t;
  }
  function repaint(id){
    const e=list.querySelector('[data-c="'+id+'"]'),c=find(id);if(!e||!c)return;
    const d=document.createElement('div');d.innerHTML=itemHtml(c,c.chaId!=='');e.replaceWith(d.firstElementChild);
  }
  async function loadLikes(ids){
    if(!ME)return;
    for(let i=0;i<ids.length;i+=10){
      try{const r=await db.collection('tacgia').doc(ME.uid).collection('bl_thich').where(FP.documentId(),'in',ids.slice(i,i+10)).get();r.docs.forEach(d=>st.liked.add(d.id))}catch(e){console.warn('likes',e)}
    }
  }
  async function more(){
    if(st.busy||st.done||dead)return;st.busy=true;st.err=false;
    try{
      let q=chap?col.where('chuongId','==',o.chuongId).where('chaId','==',''):col.where('chaId','==','');
      q=q.orderBy('taoAt','desc');if(st.last)q=q.startAfter(st.last);
      const r=await q.limit(PAGE).get(),rs=r.docs.map(d=>({id:d.id,...d.data()}));
      if(r.docs.length)st.last=r.docs[r.docs.length-1];
      if(r.docs.length<PAGE)st.done=true;
      const reps=[];
      for(let i=0;i<rs.length;i+=10){
        const rr=await col.where('chaId','in',rs.slice(i,i+10).map(x=>x.id)).orderBy('taoAt').limit(100).get();
        rr.docs.forEach(d=>reps.push({id:d.id,...d.data()}));
      }
      reps.forEach(x=>(st.reps[x.chaId]=st.reps[x.chaId]||[]).push(x));
      await Promise.all([loadAuthors([...rs,...reps].map(x=>x.uid)),loadLikes([...rs,...reps].map(x=>x.id))]);
      if(dead)return;st.roots.push(...rs);
    }catch(e){console.error(e);st.err=true}
    st.busy=false;st.loaded=true;if(!dead)paint();
  }
  // ---- soạn bình luận ----
  const cdLeft=k=>Math.ceil(((st.until[k]||0)-Date.now())/1000);
  function checkText(t){
    if(!t)return false;
    if(t.length>MAXC){toastF('Bình luận tối đa '+MAXC+' ký tự.');return false}
    if(bad(t)){toastF('Bình luận không được chứa liên kết hoặc địa chỉ liên hệ.');return false}
    return true;
  }
  function failMsg(e){toastF(e&&e.code==='permission-denied'?'Chưa gửi được. Bạn có thể đang bình luận quá nhanh, hoặc tài khoản đang bị khóa.':'Chưa gửi được. Thử lại nhé.')}
  function cdDoc(k){return db.doc(`tacgia/${ME.uid}/bl_cho/${k}`)}
  async function post(btn){
    const ta=ft.querySelector('#cm-t'),t=ta.value.trim();if(!checkText(t))return;
    const key=o.sid+'_'+o.chuongId,w=cdLeft(key);if(w>0)return toastF('Vui lòng chờ '+w+' giây để bình luận tiếp ở chương này.');
    btn.disabled=true;
    const ref=col.doc(),b=db.batch(),c={uid:ME.uid,chuongId:o.chuongId,chuongSo:o.chuongSo,noiDung:t,chaId:'',taoAt:SV.serverTimestamp(),soThich:0,trangthai:'hien'};
    b.set(ref,c);b.set(cdDoc(key),{luc:SV.serverTimestamp()});b.set(cdDoc('_all'),{luc:SV.serverTimestamp()});
    try{
      await b.commit();
      AU[ME.uid]={n:myName(),a:PROFILE&&PROFILE.anhdaidien};
      st.roots.unshift({id:ref.id,...c,taoAt:{_ms:Date.now()}});st.until[key]=Date.now()+CD.root*1000;
      ta.value='';ta.style.height='';counter();paint();list.scrollTop=0;o.onCount&&o.onCount(1);
    }catch(e){console.error(e);failMsg(e)}
    btn.disabled=false;
  }
  function counter(){const ta=ft.querySelector('#cm-t'),c=ft.querySelector('#cm-c');if(ta&&c)c.textContent=ta.value.length+'/'+MAXC}
  function tick(){
    if(dead||!el.isConnected){dead=true;return}
    const w=ft.querySelector('#cm-w');if(!w||!chap)return;
    const n=cdLeft(o.sid+'_'+o.chuongId);w.textContent=n>0?'Chờ '+n+' giây':'';
  }
  const timer=setInterval(()=>{tick();if(dead)clearInterval(timer)},1000);
  function drawFt(){
    if(!chap){ft.style.display='none';return}
    if(!ME||!canUser()){ft.innerHTML='<button class="cm-lgb" data-a="login">Đăng nhập để bình luận</button>';return}
    if(isBlocked()){ft.innerHTML='<div class="cm-note">Tài khoản đang bị khóa, bạn chỉ có thể xem bình luận.</div>';return}
    ft.innerHTML=`<div class="cm-cp"><textarea id="cm-t" rows="1" maxlength="${MAXC}" placeholder="Viết bình luận..." aria-label="Viết bình luận"></textarea><button class="cm-sd" data-a="post" aria-label="Gửi" title="Gửi">${icon('send')}</button></div><div class="cm-ct"><span id="cm-c">0/${MAXC}</span><span id="cm-w"></span></div>`;
    const ta=ft.querySelector('#cm-t');
    ta.oninput=()=>{ta.style.height='auto';ta.style.height=Math.min(110,ta.scrollHeight)+'px';counter()};
    db.doc(`tacgia/${ME.uid}/bl_cho/${o.sid}_${o.chuongId}`).get().then(s=>{if(s.exists&&s.data().luc)st.until[o.sid+'_'+o.chuongId]=ms(s.data().luc)+CD.root*1000;tick()}).catch(()=>{});
  }
  // ---- trả lời ----
  function openReply(rootId){
    if(!ME||!canUser()){needLogin(location.href);return}
    if(isBlocked())return toastF('Tài khoản đang bị khóa, bạn chỉ có thể xem bình luận.');
    const box=list.querySelector('[data-rb="'+rootId+'"]');if(!box)return;
    if(box.innerHTML){box.innerHTML='';return}
    list.querySelectorAll('.cm-rb').forEach(x=>x.innerHTML='');
    box.innerHTML=`<div class="cm-edit"><textarea rows="2" maxlength="${MAXC}" placeholder="Trả lời..." aria-label="Trả lời"></textarea><button class="cm-sd" data-a="rsend" data-root="${esc(rootId)}" aria-label="Gửi" title="Gửi">${icon('send')}</button></div>`;
    box.querySelector('textarea').focus();
  }
  async function sendReply(btn){
    const rootId=btn.dataset.root,root=st.roots.find(x=>x.id===rootId),ta=btn.parentNode.querySelector('textarea'),t=ta.value.trim();
    if(!root||!checkText(t))return;
    const key=o.sid+'_'+root.chuongId+'_tl',w=cdLeft(key);if(w>0)return toastF('Vui lòng chờ '+w+' giây để trả lời tiếp.');
    btn.disabled=true;
    const ref=col.doc(),b=db.batch(),c={uid:ME.uid,chuongId:root.chuongId,chuongSo:root.chuongSo,noiDung:t,chaId:rootId,taoAt:SV.serverTimestamp(),soThich:0,trangthai:'hien'};
    b.set(ref,c);b.set(cdDoc(key),{luc:SV.serverTimestamp()});b.set(cdDoc('_all'),{luc:SV.serverTimestamp()});
    try{
      await b.commit();AU[ME.uid]={n:myName(),a:PROFILE&&PROFILE.anhdaidien};
      (st.reps[rootId]=st.reps[rootId]||[]).push({id:ref.id,...c,taoAt:{_ms:Date.now()}});st.until[key]=Date.now()+CD.reply*1000;
      paint();o.onCount&&o.onCount(1);
    }catch(e){console.error(e);failMsg(e);btn.disabled=false}
  }
  // ---- thích ----
  async function like(c,btn){
    if(!canUser()){needLogin(location.href);return}
    btn.disabled=true;const on=st.liked.has(c.id),b=db.batch(),mineRef=db.doc(`tacgia/${ME.uid}/bl_thich/${c.id}`);
    if(on){b.delete(mineRef);b.update(col.doc(c.id),{soThich:inc(-1)})}
    else{b.set(mineRef,{truyenId:o.sid,thichAt:SV.serverTimestamp()});b.update(col.doc(c.id),{soThich:inc(1)})}
    try{await b.commit();if(on)st.liked.delete(c.id);else st.liked.add(c.id);c.soThich=Math.max(0,(c.soThich||0)+(on?-1:1))}
    catch(e){console.error(e);toastF('Chưa lưu được. Thử lại nhé.')}
    repaint(c.id);
  }
  // ---- sửa / xóa của chính mình ----
  function edit(c){
    const e=list.querySelector('[data-c="'+c.id+'"] .cm-tx');if(!e)return;
    e.outerHTML=`<div class="cm-edit" data-ed="${esc(c.id)}"><textarea rows="2" maxlength="${MAXC}" aria-label="Sửa bình luận">${esc(c.noiDung)}</textarea><button class="cm-b" data-a="esave" aria-label="Lưu" title="Lưu">${icon('ok')}</button><button class="cm-b" data-a="ecancel" aria-label="Hủy" title="Hủy">${icon('x')}</button></div>`;
  }
  async function saveEdit(c,btn){
    const ta=btn.parentNode.querySelector('textarea'),t=ta.value.trim();if(!checkText(t))return;
    if(t===c.noiDung){repaint(c.id);return}
    btn.disabled=true;
    try{await col.doc(c.id).update({noiDung:t,suaAt:SV.serverTimestamp()});c.noiDung=t;c.suaAt={_ms:Date.now()};repaint(c.id)}
    catch(e){console.error(e);failMsg(e);btn.disabled=false}
  }
  async function delMine(c){
    if(!confirm('Xóa bình luận này?'))return;
    try{await col.doc(c.id).update({trangthai:'tu_xoa',noiDung:''});c.trangthai='tu_xoa';c.noiDung='';repaint(c.id);o.onCount&&o.onCount(-1)}
    catch(e){console.error(e);toastF('Chưa xóa được.')}
  }
  // ---- báo cáo ----
  function report(c){
    if(!canUser()){needLogin(location.href);return}
    const R=[['spam','Spam'],['link_rac','Liên kết rác'],['xuc_pham','Xúc phạm'],['spoil_nang','Spoil nặng']];
    const m=modal(`<button class="x" aria-label="Đóng">×</button><div style="text-align:left"><h3>Báo cáo bình luận</h3>${R.map((x,i)=>`<label style="display:block;margin:6px 0;font-size:14px"><input type="radio" name="cmly" value="${x[0]}" ${i?'':'checked'}> ${x[1]}</label>`).join('')}<textarea id="cmg" rows="3" maxlength="500" placeholder="Ghi chú (tùy chọn)" style="width:100%;padding:10px;border:1px solid var(--input-line);border-radius:10px;font:inherit;margin:6px 0"></textarea><button class="btn" id="cmsend">Gửi báo cáo</button></div>`);
    m.querySelector('.x').onclick=closeModal;
    m.querySelector('#cmsend').onclick=async()=>{
      try{await db.collection('baocao').doc(`${ME.uid}_${o.sid}_bl_${c.id}`).set({loai:'binhluan',truyenId:o.sid,chuongId:c.chuongId,binhLuanId:c.id,lyDo:m.querySelector('input:checked').value,ghiChu:m.querySelector('#cmg').value.trim(),nguoiBaoCao:ME.uid,trangThai:'moi',taoAt:SV.serverTimestamp()});closeModal();toastF('Cảm ơn bạn. ReadPen sẽ xem xét.')}
      catch(e){closeModal();toastF(e.code==='permission-denied'?'Bạn đã báo cáo bình luận này rồi.':'Chưa gửi được.')}
    };
  }
  // ---- quản trị: xóa bình luận (admin/chủ web), ghi nhật ký + báo người viết ----
  function adminDel(c){
    const m=modal(`<button class="x" aria-label="Đóng">×</button><div style="text-align:left"><h3>Xóa bình luận</h3><p style="font-size:13px;opacity:.8;white-space:pre-wrap;overflow-wrap:anywhere">${esc(c.noiDung)}</p><label style="font-size:13px">Lý do (ít nhất 5 ký tự)</label><textarea id="cmr" rows="3" maxlength="500" style="width:100%;padding:10px;border:1px solid var(--input-line);border-radius:10px;font:inherit;margin:6px 0"></textarea><button class="btn" id="cmok">Xác nhận xóa</button></div>`);
    m.querySelector('.x').onclick=closeModal;
    m.querySelector('#cmok').onclick=async()=>{
      const r=m.querySelector('#cmr').value.trim();if(r.length<5)return alert('Lý do cần ít nhất 5 ký tự.');
      try{
        const lr=db.collection('nhatky').doc(),b=db.batch();
        b.set(lr,{adminUid:ME.uid,adminTen:myName(),hanhDong:'xoa_binh_luan',doiTuong:{loai:'binhluan',truyenId:o.sid,binhLuanId:c.id,uid:c.uid},tenDoiTuong:c.noiDung,lyDo:r,taoAt:SV.serverTimestamp(),daKhoiPhuc:false});
        b.update(col.doc(c.id),{trangthai:'qt_xoa',noiDung:'',xoaLyDo:r,xoaLogId:lr.id});
        b.set(db.collection('tacgia').doc(c.uid).collection('thongbao').doc(),{loai:'he_thong',noidung:'Một bình luận của bạn đã bị xóa bởi Admin '+myName()+', lý do: '+r+'.',dich:'dieu-khoan.html#dang-bai',taoAt:SV.serverTimestamp(),daDoc:false});
        await b.commit();c.trangthai='qt_xoa';c.noiDung='';closeModal();repaint(c.id);o.onCount&&o.onCount(-1);toastF('Đã xóa bình luận.');
      }catch(e){console.error(e);toastF('Chưa xóa được: '+(e.code||e.message))}
    };
  }
  // ---- sự kiện ----
  el.onclick=e=>{
    const b=e.target.closest('[data-a]');if(!b)return;
    const a=b.dataset.a,it=b.closest('[data-c]'),c=it?find(it.dataset.c):null;
    if(a==='more')more();
    else if(a==='login')needLogin(location.href);
    else if(a==='post')post(b);
    else if(a==='like'&&c)like(c,b);
    else if(a==='reply'&&c)openReply(c.chaId||c.id);
    else if(a==='rsend')sendReply(b);
    else if(a==='edit'&&c)edit(c);
    else if(a==='esave'){const ed=b.closest('[data-ed]');const cc=ed&&find(ed.dataset.ed);if(cc)saveEdit(cc,b)}
    else if(a==='ecancel'){const ed=b.closest('[data-ed]');if(ed)repaint(ed.dataset.ed)}
    else if(a==='del'&&c)delMine(c);
    else if(a==='rpt'&&c)report(c);
    else if(a==='adel'&&c)adminDel(c);
  };
  drawFt();paint();more();
  return{destroy(){dead=true;clearInterval(timer)}};
}
window.RPCmt={mount,count,icon};
})();
