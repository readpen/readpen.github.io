const LOGO='<svg class="logo-ic" viewBox="0 0 200 116" aria-hidden="true"><g fill="#E9B35F"><path d="M37 24C66 20 93 47 108 92C90 62 70 45 46 40Q44 31 37 24Z"/><path d="M18 47C50 34 82 57 106 93C82 73 59 62 29 64Q26 55 18 47Z"/><path d="M6 73C35 60 73 76 101 93C74 82 45 77 11 82Q10 77 6 73Z"/></g><path class="ln" d="M0 90C40 77 87 85 110 107C128 88 152 81 174 90C148 90 126 99 117 116H105C86 92 45 82 0 90Z"/><path class="ln" d="M62 1H128C158 1 171 14 171 30C171 47 156 58 139 61C159 66 172 85 200 89C172 94 155 87 141 72C131 62 124 57 115 57V50C134 49 142 39 142 27C142 15 133 9 118 9V78L106 93C100 62 92 18 62 1Z"/><path class="lc" d="M111 14L115 44L121 62L111 82L103 61L108 45Z"/><circle cx="111" cy="56" r="3.5" class="ln"/><path class="ls" stroke-width="1.6" d="M111 24V55"/></svg>';
let ME=null,PROFILE=null;
const $=(s,r=document)=>r.querySelector(s);
const isStaff=()=>PROFILE&&['admin','chu_web'].includes(PROFILE.vaitro);
function mountLayout(o={}){
  const lite=o.lite,noSearch=lite||o.noSearch;
  $('#hd').outerHTML=`<header class="hd${noSearch?' hd-no-search':''}" id="hd"><a class="brand${noSearch?' brand-full':''}" href="index.html" aria-label="Về Trang chủ">${LOGO}<span><div class="logo-word">ReadPen</div><small>Every Pen, A World.</small></span></a>
${lite?'<span style="flex:1"></span>':`${o.noSearch?'<span style="flex:1"></span>':`<form class="sbox" id="sform"><input id="sq" placeholder="Tìm truyện..." aria-label="Tìm truyện"><button type="submit" aria-label="Tìm kiếm" title="Tìm kiếm"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M16 16l5 5"/></svg></button></form>`}
<button class="ib" id="pen" aria-label="Studio">✎</button>`}
<button class="ib" id="thm" aria-label="Đổi chế độ sáng / tối"></button><button class="ib" id="bell" aria-label="Thông báo">🔔</button><span class="rel"><button class="ib" id="lng" aria-label="Ngôn ngữ" aria-haspopup="true" aria-expanded="false"></button><div class="pop lgm" id="lmenu" translate="no"></div></span><span class="rel" id="auth-area"></span></header>`;
  const f=$('#footer');if(f)f.innerHTML='© ReadPen - Every Pen, A World.<br><a href="dieu-khoan.html">Điều khoản sử dụng</a> · <a href="chinh-sach-bao-mat.html">Chính sách bảo mật</a>';
  if(!noSearch){
    const p=new URLSearchParams(location.search);$('#sq').value=p.get('q')||'';
    $('#sform').onsubmit=e=>{e.preventDefault();goSearch($('#sq').value)};
    $('#pen').onclick=()=>needLogin('studio.html');
  }else if(!lite){
    $('#pen').onclick=()=>needLogin('studio.html');
  }
  $('#thm').onclick=()=>setTheme(RPTheme.dark()?'sang':'toi');paintTheme();
  $('#bell').onclick=()=>{if(location.pathname.endsWith('thong-bao.html'))return;needLogin('thong-bao.html')};
  document.addEventListener('click',()=>closePops());document.addEventListener('keydown',e=>{if(e.key==='Escape')closePops()});
  $('#lng').onclick=e=>{e.stopPropagation();togglePop($('#lng'),$('#lmenu'))};$('#lmenu').onclick=e=>e.stopPropagation();
  paintLang();loadTranslate();
  hdh();addEventListener('resize',hdh);addEventListener('load',hdh);
  paintAvatar();
}
function goSearch(q,tl,tt){const p=new URLSearchParams();p.set('q',(q||'').trim());if(tl)p.set('tl',tl);if(tt)p.set('tt',tt);p.set('p',1);location.href='tim-kiem.html?'+p}
function needLogin(url){if(ME&&PROFILE&&PROFILE.daKiemTuoi){location.href=url;return}sessionStorage.setItem('rp_pending',JSON.stringify({url}));openLogin()}
const AV=()=>PROFILE&&String(PROFILE.anhdaidien||'').startsWith('http')?PROFILE.anhdaidien:'';
function paintAvatar(){
  const a=$('#auth-area');if(!a)return;
  if(!ME){a.innerHTML='<button class="avatar-btn" id="av" aria-label="Đăng nhập"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z"/></svg></button>';$('#av').onclick=e=>{e.stopPropagation();openLogin()};return}
  const nm=PROFILE?.butdanh||ME.displayName||'?';
  a.innerHTML=`<button class="avatar-btn" id="av" aria-label="Tài khoản" aria-haspopup="true" aria-expanded="false">${AV()?`<img src="${esc(AV())}" alt="" referrerpolicy="no-referrer">`:esc(nm[0].toUpperCase())}</button><div class="pop" id="user-menu"><a href="ho-so.html">Hồ sơ</a><a href="hoat-dong.html">Hoạt động</a><a href="pen.html" id="mpen">Pen của tôi</a><a href="dieu-khoan.html">Điều khoản</a><a href="lien-he.html">Liên hệ</a><a href="cai-dat.html">Cài đặt</a>${isStaff()?'<a href="quan-tri.html">Quản trị</a>':''}<button id="thm2" class="mob-only"></button><button id="lo">Đăng xuất</button></div>`;
  $('#av').onclick=e=>{e.stopPropagation();togglePop($('#av'),$('#user-menu'));penMenu()};
  $('#user-menu').onclick=e=>e.stopPropagation();
  $('#thm2').onclick=()=>{setTheme(RPTheme.dark()?'sang':'toi');$('#user-menu').classList.remove('open')};paintTheme();
  $('#lo').onclick=async()=>{await auth.signOut();openLogin()};
}
async function penMenu(){
  try{const d=(await db.collection('tacgia').doc(ME.uid).collection('pen').doc('tong').get()).data()||{},a=$('#mpen');if(a)a.textContent='Pen '+((d.kiemDuoc||0)-(d.daDot||0))}catch(e){console.warn('pen',e)}
  try{const k=(await db.collection('ink').doc(ME.uid).get()).data()||{},a=$('#mpen');if(a)a.textContent=a.textContent.split('/')[0]+'/Ink '+(k.soDu||0)}catch(e){console.warn('ink',e)}
}
function modal(html){closeModal();const m=document.createElement('div');m.className='modal';m.id='modal';m.innerHTML=`<div class="mcard" role="dialog" aria-modal="true">${html}</div>`;document.body.appendChild(m);return m}
function closeModal(){$('#modal')?.remove()}
function openLogin(){
  const m=modal('<button class="x" aria-label="Đóng">×</button><h3>Đăng nhập bằng Google</h3><p>Đăng nhập để lưu truyện yêu thích, đọc tiếp và viết truyện.</p><button class="btn gold" id="glogin">Đăng nhập bằng Google</button><p style="font-size:12px">Bằng việc tiếp tục sử dụng dịch vụ của ReadPen, bạn đồng ý với <a href="dieu-khoan.html" target="_blank" rel="noopener" style="color:#8a6a1f;text-decoration:underline">Điều khoản sử dụng</a> và <a href="chinh-sach-bao-mat.html" target="_blank" rel="noopener" style="color:#8a6a1f;text-decoration:underline">Chính sách bảo mật</a>.</p>');
  $('.x',m).onclick=()=>{sessionStorage.removeItem('rp_pending');closeModal()};
  $('#glogin').onclick=()=>auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).then(closeModal).catch(e=>{if(location.protocol==='file:')alert('Không đăng nhập được khi mở file trực tiếp. Hãy mở bằng địa chỉ https://');else if(e.code!=='auth/popup-closed-by-user')alert('Chưa đăng nhập được: '+e.code)});
}
// Kiểm tra tuổi: ngày sinh lưu ở tacgia/{uid}/rieng/tuoi (chỉ chính chủ đọc), hồ sơ công khai chỉ giữ cờ daKiemTuoi
const BAN_DK='2026-12-26'; // đổi ngày này khi điều khoản thay đổi quan trọng để xin đồng ý lại
const homNay=()=>new Date(Date.now()+7*3600e3).toISOString().slice(0,10);
// ds dạng yyyy-mm-dd; trả về số tuổi theo ngày Việt Nam, null nếu ngày không hợp lệ
function tinhTuoi(ds){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(ds)||ds<'1900-01-01'||ds>homNay())return null;
  const t=homNay().split('-').map(Number),s=ds.split('-').map(Number);
  return Math.floor(((t[0]*10000+t[1]*100+t[2])-(s[0]*10000+s[1]*100+s[2]))/10000);
}
async function openAge(isNew){
  let coNgay=false;
  try{coNgay=(await db.collection('tacgia').doc(ME.uid).collection('rieng').doc('tuoi').get()).exists}catch(e){console.warn('tuoi',e)}
  const m=modal(`<h3>${isNew?'Hoàn tất đăng ký':'Xác minh độ tuổi'}</h3><p>ReadPen chỉ dành cho người từ đủ 18 tuổi.</p>
<label style="display:block;text-align:left;font-size:14px;margin-bottom:10px">Bút danh (hiển thị công khai)<input id="agbd" maxlength="50" style="width:100%;box-sizing:border-box;padding:9px;margin-top:4px" value="${isNew?'':esc(PROFILE.butdanh||'')}"></label>
${coNgay?'':`<label style="display:block;text-align:left;font-size:14px">Ngày sinh (không hiển thị cho người khác)<input type="date" id="agns" min="1900-01-01" max="${homNay()}" style="width:100%;box-sizing:border-box;padding:9px;margin-top:4px"></label>`}
<label style="display:flex;gap:8px;text-align:left;font-size:14px;margin-top:12px"><input type="checkbox" id="agdy" style="width:auto;margin:3px 0 0"><span>Tôi đã đọc và đồng ý với <a href="dieu-khoan.html" target="_blank" rel="noopener" style="color:#8a6a1f;text-decoration:underline">Điều khoản sử dụng</a> và <a href="chinh-sach-bao-mat.html" target="_blank" rel="noopener" style="color:#8a6a1f;text-decoration:underline">Chính sách bảo mật</a>, gồm việc xử lý dữ liệu cá nhân nêu trong đó.</span></label>
<p style="font-size:12px">Bằng việc tiếp tục sử dụng dịch vụ của ReadPen, bạn đồng ý với các nội dung trên.${coNgay?'':' Ngày sinh lưu một lần, không tự sửa được.'}</p><p id="agloi" role="alert" style="color:#c0392b"></p><button class="btn" id="agok">Tiếp tục</button> <button class="btn" id="agno" style="background:var(--line2);color:var(--text)">Hủy</button>`);
  const loi=t=>$('#agloi',m).textContent=t;
  $('#agno',m).onclick=async()=>{sessionStorage.removeItem('rp_pending');await auth.signOut();closeModal()};
  $('#agok',m).onclick=async()=>{
    const bd=$('#agbd',m).value.trim(),ns=coNgay?null:$('#agns',m).value;
    if(bd.length<2)return loi('Bút danh cần ít nhất 2 ký tự.');
    if(!coNgay){
      const tuoi=tinhTuoi(ns);
      if(tuoi===null)return loi('Vui lòng nhập đúng ngày sinh.');
      if(tuoi<18){sessionStorage.removeItem('rp_pending');await auth.signOut();modal('<h3>Chưa thể đăng nhập</h3><p>ReadPen chỉ dành cho người từ đủ 18 tuổi. Bạn vẫn đọc được truyện mà không cần đăng nhập.</p><button class="btn" id="agdong">Đóng</button>');$('#agdong').onclick=closeModal;return}
    }
    if(!$('#agdy',m).checked)return loi('Bạn cần tích ô đồng ý để tiếp tục.');
    $('#agok',m).disabled=true;
    try{await makeProfile(isNew,bd,ns);closeModal();paintAvatar();document.dispatchEvent(new Event('rp-auth'));afterLogin()}
    catch(e){console.error(e);loi('Chưa lưu được hồ sơ: '+(e.code||e.message));$('#agok',m).disabled=false}
  };
}
async function makeProfile(isNew,butdanh,ngaySinh){
  const ref=db.collection('tacgia').doc(ME.uid),bt=db.batch();
  const dy={dongYBan:BAN_DK,dongYAt:SV.serverTimestamp()};
  // Đã khai tuổi rồi: chỉ ghi nhận đồng ý
  if(!isNew&&PROFILE.daKiemTuoi){await ref.update({butdanh,...dy});PROFILE={...PROFILE,butdanh,dongYBan:BAN_DK};return}
  // username ngẫu nhiên, không lấy từ email
  const taoUser=async()=>{let u;for(let i=0;i<8;i++){u='rp'+Math.floor(1e7+Math.random()*9e7);if((await db.collection('tacgia').where('username','==',u).limit(1).get()).empty)break}return u};
  if(ngaySinh)bt.set(ref.collection('rieng').doc('tuoi'),{ngaySinh:TS.fromDate(new Date(ngaySinh+'T05:00:00Z')),khaiAt:SV.serverTimestamp()});
  if(isNew){
    const p={butdanh,anhdaidien:'chua_co',gioithieutacgia:'',captacgia:'level_1',vaitro:'tac_gia',trangthai_tacgia:'hoat_dong',username:await taoUser(),soCanhBao:0,caiDat:{tbChuongMoi:true,tbYeuThich:true,tbHeThong:true},daXacNhan18:true,daKiemTuoi:true};
    bt.set(ref,{...p,...dy,ngayThamGia:SV.serverTimestamp(),xacNhan18At:SV.serverTimestamp()});
    await bt.commit();PROFILE={...p,dongYBan:BAN_DK};return;
  }
  // Tài khoản cũ: bổ sung một lần, đồng thời gỡ thông tin lấy từ Google khỏi hồ sơ công khai
  const up={butdanh,daKiemTuoi:true,username:await taoUser()};
  if(!('daXacNhan18' in PROFILE)){up.daXacNhan18=true;up.xacNhan18At=SV.serverTimestamp()}
  if(String(PROFILE.anhdaidien||'').includes('googleusercontent.com'))up.anhdaidien='chua_co';
  Object.assign(up,dy);bt.update(ref,up);await bt.commit();PROFILE={...PROFILE,...up,daXacNhan18:true};
}
function afterLogin(){const p=sessionStorage.getItem('rp_pending');if(p){sessionStorage.removeItem('rp_pending');location.href=JSON.parse(p).url}}
auth.onAuthStateChanged(async u=>{
  ME=u;PROFILE=null;
  if(u){try{const s=await db.collection('tacgia').doc(u.uid).get();if(s.exists){PROFILE=s.data();const gd=PROFILE.caiDat&&PROFILE.caiDat.giaoDien;if(gd&&gd!==RPTheme.mode())RPTheme.set(gd)}if((!s.exists||!PROFILE.daKiemTuoi||PROFILE.dongYBan!==BAN_DK)&&!/dieu-khoan|chinh-sach-bao-mat/.test(location.pathname)){paintAvatar();openAge(!s.exists);return}}catch(e){console.warn(e)}afterLogin()}
  paintAvatar();document.dispatchEvent(new Event('rp-auth'));
});
function coverHtml(t,url){const ok=url&&String(url).startsWith('http');return `<div class="cover">${ok?`<img src="${esc(url)}" alt="Bìa ${esc(t)}" loading="lazy" width="300" onerror="this.parentNode.innerHTML=LOGO">`:LOGO}</div>`}
function cardHtml(s,author){return `<a class="card" href="truyen.html?id=${encodeURIComponent(s.id)}" title="${esc(s.tentruyen)}"><div class="cover-box">${coverHtml(s.tentruyen,s.biatruyen)}${s.luotDoc>0?`<span class="views" aria-label="${s.luotDoc} lượt đọc">👁 ${fmtNum(s.luotDoc)}</span>`:''}${s.pen>0?`<span class="views pens" aria-label="${s.pen} Pen vinh danh">✒ ${fmtNum(s.pen)}</span>`:''}</div><h3>${esc(s.tentruyen)}</h3><div class="m">${esc(author||'Không xác định')}</div><div class="m">${esc(s.theloai||'')}</div></a>`}

const SUN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',MOON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/></svg>';
function paintTheme(){const d=RPTheme.dark(),b=$('#thm'),m=$('#thm2');if(b){b.innerHTML=d?SUN:MOON;b.title=d?'Chuyển sang chế độ sáng':'Chuyển sang chế độ tối'}if(m)m.textContent=d?'☀ Chế độ sáng':'☾ Chế độ tối'}
function setTheme(m){RPTheme.set(m);if(ME&&PROFILE){PROFILE.caiDat=Object.assign({},PROFILE.caiDat||{},{giaoDien:m});db.collection('tacgia').doc(ME.uid).update({'caiDat.giaoDien':m}).catch(e=>console.warn('theme',e))}}
document.addEventListener('rp-theme',paintTheme);

// ---- menu nổi: bấm lại nút để đóng, bấm ra ngoài hoặc nhấn Esc cũng đóng ----
function closePops(){document.querySelectorAll('.pop.open').forEach(x=>x.classList.remove('open'));document.querySelectorAll('[aria-expanded]').forEach(b=>b.setAttribute('aria-expanded','false'))}
function togglePop(btn,menu){const was=menu.classList.contains('open');closePops();if(!was){menu.classList.add('open');btn.setAttribute('aria-expanded','true')}}
// ---- chiều cao header (để thanh tab dính biết đặt ở đâu) ----
function hdh(){const h=document.getElementById('hd');if(h)document.documentElement.style.setProperty('--hd-h',h.offsetHeight+'px')}
// ---- Ngôn ngữ & dịch toàn trang (Google Website Translator) ----
// Menu có tối đa 3 dòng: ngôn ngữ gốc của nội dung (biểu tượng sách), ngôn ngữ máy của người đọc, và English (dự phòng). Dòng trùng nhau được gộp.
// Ngôn ngữ gốc: giao diện web là 'vi'; trang đọc đặt window.RP_SRC = truyện.ngonngu (mặc định 'vi') trước khi gọi loadTranslate().
const GLOBE='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/></svg>',
BOOK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5h7a3 3 0 013 3v12a2 2 0 00-2-2H2zM22 5h-7a3 3 0 00-3 3v12a2 2 0 012-2h8z"/></svg>',
CHK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
const SRC=()=>window.RP_SRC||'vi';
const GT={he:'iw',fil:'tl',jv:'jw'};const gcode=c=>GT[c]||c;           // Google dùng một vài mã khác chuẩn
const devLang=()=>{const l=String(navigator.language||'vi').toLowerCase();if(l==='zh-tw'||l==='zh-hk'||l==='zh-hant')return'zh-TW';if(l.startsWith('zh'))return'zh-CN';return l.split('-')[0]};
const LANG=()=>{let l='';try{l=localStorage.getItem('rp_lang2')||''}catch(e){}return l||SRC()};
const TRANSLATING=()=>LANG()!==SRC();
const langItems=()=>{const a=[{c:SRC(),o:1}];[devLang(),'en'].forEach(c=>{if(!a.some(x=>x.c===c))a.push({c})});return a};
function langName(c){try{const n=new Intl.DisplayNames([c],{type:'language'}).of(c);return n.charAt(0).toUpperCase()+n.slice(1)}catch(e){return c}}
function langMenuHtml(){const cur=LANG();return langItems().map(x=>`<button data-l="${x.c}"${x.c===cur?' class="on" aria-current="true"':''}>${x.o?BOOK:'<i class="gi"></i>'}<span>${esc(langName(x.c))}</span>${x.c===cur?CHK:'<i class="gi"></i>'}</button>`).join('')}
// Mã ngôn ngữ dùng cho giọng đọc (SpeechSynthesis)
const LANGTAG=()=>({vi:'vi-VN',id:'id-ID',en:'en-US',es:'es-ES',fr:'fr-FR',de:'de-DE',pt:'pt-BR',ru:'ru-RU',ja:'ja-JP',ko:'ko-KR',th:'th-TH',hi:'hi-IN',ar:'ar-SA',tr:'tr-TR',it:'it-IT',ms:'ms-MY','zh-CN':'zh-CN','zh-TW':'zh-TW'}[LANG()]||LANG());
(function(){const s=document.createElement('style');s.textContent='.lgm{min-width:170px;max-width:min(240px,86vw)}.lgm button{display:flex;align-items:center;gap:10px;width:100%;white-space:nowrap;text-align:left}.lgm button.on{font-weight:700}.lgm svg,.lgm .gi{width:16px;height:16px;flex:none;display:inline-block}.lgm button span{flex:1;overflow:hidden;text-overflow:ellipsis}';document.head.appendChild(s)})();
function paintLang(){const b=$('#lng'),m=$('#lmenu');if(b){b.innerHTML=GLOBE;b.title=langName(LANG())}if(m){m.innerHTML=langMenuHtml();m.querySelectorAll('[data-l]').forEach(x=>x.onclick=()=>setLang(x.dataset.l))}}
function applyCookie(){
  const past='expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/';
  document.cookie='googtrans=;'+past;document.cookie='googtrans=;'+past+';domain='+location.hostname;
  if(TRANSLATING())document.cookie='googtrans=/'+gcode(SRC())+'/'+gcode(LANG())+';path=/';
}
function setLang(l){
  try{if(l===SRC())localStorage.removeItem('rp_lang2');else localStorage.setItem('rp_lang2',l)}catch(e){}
  applyCookie();location.reload();
}
function loadTranslate(){
  applyCookie();                                   // luôn đồng bộ cookie với ngôn ngữ gốc hiện tại (tránh cookie cũ của truyện khác)
  if(!TRANSLATING()||window._gtLoaded)return;window._gtLoaded=1;
  const inc=[...new Set(langItems().map(x=>gcode(x.c)).concat(gcode(LANG())).filter(c=>c!==gcode(SRC())))].join(',');
  document.body.insertAdjacentHTML('beforeend','<div id="gt_el" style="display:none"></div>');
  window.googleTranslateElementInit=function(){new google.translate.TranslateElement({pageLanguage:gcode(SRC()),includedLanguages:inc,autoDisplay:false},'gt_el')};
  const s=document.createElement('script');s.src='https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';document.head.appendChild(s);
}
