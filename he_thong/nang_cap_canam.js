(()=>{'use strict';
const D=document;
// Giáo viên có thể dán sẵn link Web App Google Apps Script vào dòng dưới đây trước khi gửi cho HS:
const DEFAULT_SHEET_WEBHOOK='https://script.google.com/macros/s/AKfycbyXCZUb3xQ87_lvdvoWsbVSGn7HMCCASKPZIfTPCfNMgTk2loB8LagueLwCDP5UBKLD/exec';
const SHEET_KEY='els7-canam-sheet-webhook-v1';
const LEGACY_SHEET_KEYS=['els7-hk1-sheet-webhook-v1','els7-hk2-sheet-webhook-v1'];

/* ---------- 1. TOAST NOTIFICATION TỰ ẨN + QUẢN LÝ FULLSCREEN & IFRAME THỐNG NHẤT ---------- */
function getLessonDoc(){
  try{
    const f=D.getElementById('lesson-frame');
    return (f&&f.contentDocument&&f.contentDocument.body)?f.contentDocument:null;
  }catch{return null;}
}
function isLessonFullscreen(){
  const idoc=getLessonDoc();
  if(idoc&&idoc.fullscreenElement)return true;
  const f=D.getElementById('lesson-frame');
  if(D.fullscreenElement&&(D.fullscreenElement===f||D.fullscreenElement.contains?.(f)))return true;
  return false;
}
function getActiveUiDoc(){
  const idoc=getLessonDoc();
  return (idoc&&isLessonFullscreen())?idoc:D;
}

const _lessonDocEnhancers=[];
function registerLessonEnhancer(fn){
  if(typeof fn==='function')_lessonDocEnhancers.push(fn);
}
function runLessonEnhancers(force=false){
  const classroom=D.getElementById('classroom');
  if(classroom&&classroom.hidden&&!force)return;
  const idoc=getLessonDoc();
  if(!idoc||!idoc.body)return;
  if(!force&&idoc.body.dataset.elsUnifiedAttached==='1')return;
  idoc.body.dataset.elsUnifiedAttached='1';
  _lessonDocEnhancers.forEach(fn=>{try{fn(idoc);}catch{}});
}
(function initUnifiedIframeObserver(){
  const boot=()=>{
    const frame=D.getElementById('lesson-frame');
    if(!frame)return;
    frame.addEventListener('load',()=>runLessonEnhancers(true));
    // Chỉ kiểm tra nhẹ khi classroom đang mở và iframe vừa nạp lại nội dung mới (srcdoc)
    setInterval(()=>{
      const classroom=D.getElementById('classroom');
      if(classroom&&classroom.hidden)return;
      const idoc=getLessonDoc();
      if(idoc&&idoc.body&&idoc.body.dataset.elsUnifiedAttached!=='1'){
        runLessonEnhancers(true);
      }
    },1200);
  };
  if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',boot);
  else boot();
})();

let toastWrap=null;
function ensureToastWrap(targetDoc=D){
  const doc=targetDoc||D;
  if(doc===D){
    if(!toastWrap||!D.body.contains(toastWrap)){
      toastWrap=D.createElement('div');
      toastWrap.className='els-toast-wrap';
      toastWrap.setAttribute('aria-live','polite');
      D.body.appendChild(toastWrap);
    }
    return toastWrap;
  }
  let wrap=doc.querySelector('.els-toast-wrap');
  if(!wrap){
    wrap=doc.createElement('div');
    wrap.className='els-toast-wrap';
    wrap.setAttribute('aria-live','polite');
    doc.body.appendChild(wrap);
  }
  return wrap;
}
window.ELS_TOAST=(msg,kind='info',ms=3200)=>{
  const doc=getActiveUiDoc();
  const w=ensureToastWrap(doc);
  const el=doc.createElement('div');
  el.className='els-toast '+(kind||'');
  el.textContent=msg;
  w.appendChild(el);
  requestAnimationFrame(()=>el.classList.add('show'));
  setTimeout(()=>{el.classList.remove('show');setTimeout(()=>el.remove(),260)},ms);
};

// Quản lý đóng đồng bộ các hộp nổi công cụ Giáo viên
const _popClosers=[];
function registerPopCloser(fn){_popClosers.push(fn);}
function closeOtherTeacherPops(exceptFn){
  _popClosers.forEach(fn=>{if(fn!==exceptFn){try{fn();}catch{}}});
}

/* ---------- 2. HIỆU ỨNG PHÁO HOA CHÚC MỪNG ---------- */
window.ELS_FIREWORKS=()=>{
  try{
    if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    const c=D.createElement('canvas');
    c.className='els-fw-canvas';
    c.width=innerWidth;c.height=innerHeight;
    D.body.appendChild(c);
    const ctx=c.getContext('2d');
    const colors=['#187e78','#f59e0b','#10b981','#3b82f6','#ec4899','#ef4444','#a855f7'];
    const parts=[];
    const bursts=[
      [c.width*0.25,c.height*0.32],
      [c.width*0.5,c.height*0.26],
      [c.width*0.75,c.height*0.34]
    ];
    bursts.forEach(([bx,by])=>{
      for(let i=0;i<34;i++){
        const ang=Math.random()*Math.PI*2,spd=2+Math.random()*5.5;
        parts.push({x:bx,y:by,vx:Math.cos(ang)*spd,vy:Math.sin(ang)*spd-1.2,r:3+Math.random()*3.5,
          color:colors[Math.floor(Math.random()*colors.length)],life:1,decay:0.012+Math.random()*0.012});
      }
    });
    const start=performance.now();
    function tick(now){
      ctx.clearRect(0,0,c.width,c.height);
      let alive=false;
      for(const p of parts){
        if(p.life<=0)continue;
        alive=true;
        p.x+=p.vx;p.y+=p.vy;p.vy+=0.08;p.life-=p.decay;
        ctx.globalAlpha=Math.max(0,p.life);
        ctx.fillStyle=p.color;
        ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();
      }
      if(alive&&now-start<2400)requestAnimationFrame(tick);
      else c.remove();
    }
    requestAnimationFrame(tick);
  }catch{}
};

/* ---------- 3. TỰ ĐỘNG CHỌN GIỌNG ĐỌC TIẾNG ANH TỐI ƯU ---------- */
function autoPickEnglishVoices(){
  if(!('speechSynthesis' in window))return;
  const pick=()=>{
    const list=speechSynthesis.getVoices()||[];
    if(!list.length)return;
    const en=list.filter(v=>/^en[-_]/i.test(v.lang));
    if(!en.length)return;
    const scoreVoice=v=>{
      const n=(v.name||'').toLowerCase(),l=(v.lang||'').toLowerCase();
      let s=0;
      if(/^en[-_]gb/i.test(l))s+=120;
      else if(l.startsWith('en-us'))s+=25;
      else s+=10;
      if(/natural|neural|online|google|samantha|daniel|karen|serena|sonia|libby|aria|guy/.test(n))s+=40;
      if(/compact|espeak/.test(n))s-=20;
      if(v.localService)s+=5;
      return s;
    };
    const ranked=[...en].sort((a,b)=>scoreVoice(b)-scoreVoice(a));
    const voiceA=ranked[0]?.name||'';
    const voiceB=(ranked.find(v=>v.name!==voiceA&&/^en[-_]gb/i.test(v.lang))||ranked.find(v=>/^en[-_]gb/i.test(v.lang))||ranked[1]||ranked[0])?.name||voiceA;
    ['els7-voice-prefs-v2-student','els7-voice-prefs-v2-teacher'].forEach(k=>{
      try{
        const cur=JSON.parse(localStorage.getItem(k)||'{}');
        if(!cur.a&&voiceA){
          localStorage.setItem(k,JSON.stringify({a:voiceA,b:cur.b||voiceB,rate:Number(cur.rate)||0.95}));
        }
      }catch{}
    });
  };
  pick();
  speechSynthesis.addEventListener?.('voiceschanged',pick);
}
autoPickEnglishVoices();


function calcProgress(S,cfg){
  const totalSteps=window.ELS_EXPORT_SCOPE?.stages?.length||5;
  let hk1Total=0,hk1Done=0,hk2Total=0,hk2Done=0;
  cfg.forEach(u=>{
    const sem=u.semester||'hk1';
    u.lessons.forEach((_,j)=>{
      const k='u'+u.n+'l'+(j+1);
      const isDone=window.ELS_CLASSROOM?S.sessions?.[k]?.taught===true:!!(S.sessions?.[k]?.done&&S.sessions[k].done.length>=totalSteps);
      if(sem==='hk2'){hk2Total++;if(isDone)hk2Done++;}
      else{hk1Total++;if(isDone)hk1Done++;}
    });
  });
  return {hk1Done,hk1Total,hk2Done,hk2Total,allDone:hk1Done+hk2Done,allTotal:hk1Total+hk2Total,totalSteps};
}

/* ---------- 4. HUY HIỆU TRẠNG THÁI & THANH TIẾN ĐỘ TRANG CHỦ ---------- */
window.ELS_ENHANCE_HOME=()=>{
  const br=window.ELS_BRIDGE||(window.ELS_BRIDGE||window.ELS_HK1_BRIDGE);
  if(!br)return;
  const S=br.getState(),sem=S.semester||'hk1';
  const cfg=br.getConfig().filter(x=>sem==='all'||(x.semester||'hk1')===sem).sort((a,b)=>(a.order||a.n)-(b.order||b.n));
  const cards=D.querySelectorAll('#home-page .unit');
  const totalSteps=window.ELS_EXPORT_SCOPE?.stages?.length||5;
  cards.forEach((card,idx)=>{
    const unit=cfg[idx];
    if(!unit)return;
    const sel=card.querySelector('select');
    if(!sel)return;
    // Xóa thanh tiến độ & huy hiệu cũ trước khi vẽ lại (tránh nhân đôi khi refresh trang chủ)
    card.querySelectorAll('.els-unit-meta,.els-badge-row').forEach(x=>x.remove());
    // Tính số tiết đã hoàn thành trong Unit
    let doneCount=0;
    unit.lessons.forEach((_,j)=>{
      const k='u'+unit.n+'l'+(j+1);
      const sess=S.sessions?.[k];
      if(window.ELS_CLASSROOM?sess?.taught:sess&&sess.done&&sess.done.length>=totalSteps)doneCount++;
    });
    const pct=Math.round(doneCount*100/Math.max(1,unit.lessons.length));
    // Thanh tiến độ Unit
    const meta=D.createElement('div');
    meta.className='els-unit-meta';
    meta.innerHTML=`<div class="els-prog-row"><span>Tiến độ bài</span><span>${doneCount}/${unit.lessons.length} tiết (${pct}%)</span></div><div class="els-prog-bar"><div class="els-prog-fill" style="width:${pct}%"></div></div>`;
    // Huy hiệu trạng thái của tiết đang chọn
    const badgeRow=D.createElement('div');
    badgeRow.className='els-badge-row';
    const updateBadge=()=>{
      const l=Number(sel.value)||1;
      const k='u'+unit.n+'l'+l;
      const sess=S.sessions?.[k];
      const qlist=S.quizzes?.[k]||[];
      const full=qlist.filter(x=>x.scope==='full');
      const best=full.length?Math.max(...full.map(x=>x.score)):null;
      const doneSteps=sess?.done?.length||0;
      const visitedSteps=sess?.visited?.length||0;
      badgeRow.innerHTML='';
      const b1=D.createElement('span');
      if(window.ELS_CLASSROOM){b1.className='els-badge '+(sess?.taught?'els-badge-done':sess?'els-badge-doing':'els-badge-todo');b1.textContent=sess?.taught?'✓ Đã dạy xong':sess?'Đang dạy · '+(['Warm-up','Explore','Practice','Application','Wrap-up'][sess.stage||0]):'Chưa dạy';}
      else if(doneSteps>=totalSteps){b1.className='els-badge els-badge-done';b1.textContent='✓ Hoàn thành';}
      else if(doneSteps>0||visitedSteps>0){b1.className='els-badge els-badge-doing';b1.textContent=`⏳ Đang học (${doneSteps}/${totalSteps} bước)`;}
      else{b1.className='els-badge els-badge-todo';b1.textContent='○ Chưa học';}
      badgeRow.appendChild(b1);
      if(best!==null){
        const b2=D.createElement('span');
        b2.className='els-badge els-badge-score';
        b2.textContent=`★ Điểm KT: ${best}/5`;
        badgeRow.appendChild(b2);
      }
    };
    sel._elsUpdateBadge=updateBadge;
    if(!sel.dataset.elsBadgeBound){
      sel.dataset.elsBadgeBound='1';
      sel.addEventListener('change',()=>sel._elsUpdateBadge?.());
    }
    updateBadge();
    card.insertBefore(meta,sel);
    sel.insertAdjacentElement('afterend',badgeRow);
  });
};

/* ---------- 5. SỰ KIỆN HOÀN THÀNH BƯỚC / NỘP BÀI KIỂM TRA ---------- */
window.ELS_ON_QUIZ_DONE=(quizResult,quizTarget)=>{
  if(!quizResult)return;
  const ratio=quizResult.total?quizResult.score/quizResult.total:0;
  if(ratio>=0.8){
    window.ELS_PLAY_SFX?.('win');
    window.ELS_FIREWORKS();
    window.ELS_TOAST(`Tuyệt vời! Em đạt ${quizResult.score}/${quizResult.total} câu đúng! 🎉`,'ok',4000);
  }else{
    window.ELS_PLAY_SFX?.(ratio>=0.5?'correct':'wrong');
    window.ELS_TOAST(`Đã lưu kết quả ${quizResult.score}/${quizResult.total}. Hãy bấm "Luyện lại câu sai" nhé!`,'info',3500);
  }
  // Bổ sung nút Copy Zalo + Nộp Google Sheets ngay trên hộp kết quả quiz
  setTimeout(()=>{
    const qr=D.querySelector('#modal-body .quiz-result');
    if(!qr||qr.querySelector('.els-extra-actions'))return;
    const row=D.createElement('div');
    row.className='els-extra-actions';
    const bZalo=D.createElement('button');
    bZalo.className='els-btn-zalo';
    bZalo.textContent='📋 Copy gửi Zalo';
    bZalo.onclick=()=>window.ELS_COPY_ZALO(quizTarget);
    const bSheet=D.createElement('button');
    bSheet.className='els-btn-sheet';
    bSheet.textContent='☁️ Nộp Google Sheets';
    bSheet.onclick=()=>window.ELS_SUBMIT_SHEETS(quizTarget,quizResult);
    if(teacherMode())return;
    row.append(bZalo,bSheet);
    qr.appendChild(row);
  },30);
};

let lastCelebratedKey='';
window.ELS_ON_STEP_DONE=(cur,item)=>{
  if(!cur||!item)return;
  const total=window.ELS_EXPORT_SCOPE?.stages?.length||5;
  const key=`u${cur.unit}l${cur.lesson}`;
  if(item.done.length>=total&&lastCelebratedKey!==key){
    lastCelebratedKey=key;
    window.ELS_PLAY_SFX?.('win');
    window.ELS_FIREWORKS();
    window.ELS_TOAST('Chúc mừng! Đã hoàn thành trọn vẹn tiết học này! 🎉','ok',4000);
  }else{
    window.ELS_PLAY_SFX?.('correct');
    window.ELS_TOAST(`Đã lưu tiến độ (${item.done.length}/${total} bước)`,'ok',2200);
  }
};

/* ---------- 6. COPY ZALO 1 CHẠM & NỘP GOOGLE SHEETS ---------- */
function buildZaloText(target){
  const br=window.ELS_BRIDGE||(window.ELS_BRIDGE||window.ELS_HK1_BRIDGE);
  if(!br)return '';
  const S=br.getState(),cfg=br.getConfig();
  const p=calcProgress(S,cfg);
  const totalSteps=p.totalSteps;
  const lines=[
    '📘 BÁO CÁO HỌC TẬP – TIẾNG ANH 7 (CẢ NĂM)',
    `👤 Học sinh: ${S.name||'Chưa nhập tên'} | Lớp: ${S.className||'Chưa nhập lớp'}`,
    `📊 Tiến độ: HKI ${p.hk1Done}/${p.hk1Total} · HKII ${p.hk2Done}/${p.hk2Total} · Cả năm ${p.allDone}/${p.allTotal} tiết`
  ];
  if(target){
    const uObj=cfg.find(x=>x.n===target.unit);
    const lName=uObj?.lessons?.[target.lesson-1]||('Tiết '+target.lesson);
    const k='u'+target.unit+'l'+target.lesson;
    const qlist=S.quizzes?.[k]||[];
    const last=qlist.at(-1);
    const sess=S.sessions?.[k];
    lines.push(`🎯 Tiết vừa học: ${br.shortLabel(target.unit)} – ${lName}`);
    lines.push(`✅ Các bước: ${(sess?.done?.length||0)}/${totalSteps} | 📝 Kiểm tra: ${last?(last.score+'/'+last.total):'Chưa làm'}`);
  }else{
    const qEntries=Object.entries(S.quizzes||{}).filter(([,v])=>v.length);
    if(qEntries.length){
      lines.push('📝 Điểm kiểm tra gần nhất:');
      qEntries.slice(-5).forEach(([k,list])=>{
        const m=k.match(/^u(\d+)l(\d+)$/);
        if(!m)return;
        const u=+m[1],l=+m[2],last=list.at(-1);
        const lName=cfg.find(x=>x.n===u)?.lessons?.[l-1]||('Tiết '+l);
        lines.push(`  • ${br.shortLabel(u)} – ${lName}: ${last.score}/${last.total}`);
      });
    }
  }
  lines.push(`🕒 Thời gian: ${new Date().toLocaleString('vi-VN')}`);
  return lines.join('\n');
}

async function copyTextSafe(text){
  try{
    if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(text);return true;}
  }catch{}
  try{
    const ta=D.createElement('textarea');
    ta.value=text;ta.style.position='fixed';ta.style.opacity='0';
    D.body.appendChild(ta);ta.select();const ok=D.execCommand('copy');ta.remove();
    return !!ok;
  }catch{return false;}
}

window.ELS_COPY_ZALO=async(target)=>{
  const txt=buildZaloText(target);
  if(await copyTextSafe(txt))window.ELS_TOAST('Đã sao chép báo cáo! Dán (Ctrl+V / Dán) vào nhóm Zalo để gửi nhé.','ok',3600);
  else window.ELS_TOAST('Không thể tự sao chép, vui lòng dùng nút Xuất báo cáo.','warn');
};

function getSheetUrl(){
  try{
    if(!teacherMode()){const linked=assignment?.url;if(linked&&validGatewayUrl(linked))return linked;return (DEFAULT_SHEET_WEBHOOK||'').trim();}
    const direct=localStorage.getItem(SHEET_KEY);
    if(direct&&direct.trim())return direct.trim();
    for(const k of LEGACY_SHEET_KEYS){
      const v=localStorage.getItem(k);
      if(v&&v.trim())return v.trim();
    }
    return (DEFAULT_SHEET_WEBHOOK||'').trim();
  }catch{return DEFAULT_SHEET_WEBHOOK;}
}

const TEACHER_SHEET_PROFILE_KEY='els7-canam-teacher-sheet-profile-v1';
let assignment=null;

function getTeacherSheetProfile(){
  try{
    const o=JSON.parse(localStorage.getItem(TEACHER_SHEET_PROFILE_KEY)||'null');
    return (o&&typeof o==='object'&&o.sheetId)?o:null;
  }catch{return null;}
}
function saveTeacherSheetProfile(prof){
  try{
    if(!prof)localStorage.removeItem(TEACHER_SHEET_PROFILE_KEY);
    else localStorage.setItem(TEACHER_SHEET_PROFILE_KEY,JSON.stringify(prof));
  }catch{throw Error('Không lưu được hồ sơ sổ trên máy.');}
  window.ELS_ENHANCE_HOME_V2_REFRESH?.();
}
function getActiveSheetId(){
  const isTeacher=(window.ELS_BRIDGE?.ROLE==='teacher'||D.body.dataset.audience==='teacher');
  if(isTeacher){
    return getTeacherSheetProfile()?.sheetId||'';
  }
  return assignment?.sid||'';
}

// v15.6: confirmed, versioned HTTPS requests. No JSONP or opaque success.
const TEACHER_SESSION_KEY='els7-canam-teacher-session-v6';
const CONFIG_REVS_KEY='els7-canam-config-revisions-v6';
const CONFIG_BACKUP_KEY='els7-canam-config-backup-v6';
const gatewayChecks=new Map();
function validGatewayUrl(v){try{const u=new URL(v);return u.protocol==='https:'&&u.hostname==='script.google.com'&&/^\/macros\/s\/[A-Za-z0-9_-]+\/exec\/?$/.test(u.pathname)&&!u.search&&!u.hash;}catch{return false;}}
function uid(prefix='r'){return prefix+'_'+(crypto.randomUUID?.().replace(/-/g,'')||Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join(''));}
function teacherMode(){return D.body?.dataset.audience==='teacher'||window.ELS_BRIDGE?.ROLE==='teacher';}
function getTeacherSession(){if(!teacherMode())return null;try{const o=JSON.parse(sessionStorage.getItem(TEACHER_SESSION_KEY)||'null');return o&&o.sheetId===getActiveSheetId()&&o.url===getSheetUrl()&&o.expiresAt>Date.now()?o:null;}catch{return null;}}
function clearTeacherSession(){try{sessionStorage.removeItem(TEACHER_SESSION_KEY);}catch{}}
function teacherCredentials(sid){const a=getTeacherSession();if(!a||a.sheetId!==sid)throw Error('AUTH_REQUIRED: Mở Sổ Sheets và xác minh Gmail trước khi đồng bộ.');return {teacherToken:a.teacherToken};}

window.ELS_V16_IO=Object.freeze({
 roster:cls=>teacherMode()&&window.ELS_TEACHER_AUTH?getRosterForClass(cls):'',
 sid:()=>getActiveSheetId(),copy:s=>copyTextSafe(s),
 teacher:data=>{
  if(!teacherMode()||!window.ELS_TEACHER_AUTH||window.ELS_CLASSROOM?.mode!=='real'||data.sheetId!==getActiveSheetId())throw Error('Hãy mở đúng lớp và sổ của giáo viên.');
  if(getSheetUrl()!==DEFAULT_SHEET_WEBHOOK)throw Error('Luyện từ dùng cổng chính thức của trường.');
  return gatewayPost(getSheetUrl(),{...data,action:'vocab16',...teacherCredentials(data.sheetId)});
 },
 student:data=>gatewayPost(DEFAULT_SHEET_WEBHOOK,{...data,action:'vocab16'})
});
async function readGateway(url,opts){
  const ctrl=new AbortController(),tm=setTimeout(()=>ctrl.abort(),25000);
  try{const r=await fetch(url,{...opts,credentials:'omit',redirect:'follow',cache:'no-store',signal:ctrl.signal});if(!r.ok)throw Error('HTTP '+r.status);const o=await r.json();if(o?.gatewayVersion!==6)throw Error('Cổng Google Sheets chưa triển khai bản v6. Không gửi dữ liệu.');return o;}
  catch(e){if(e?.name==='AbortError')throw Error('Chưa nhận được xác nhận từ máy chủ. Kiểm tra mạng và thử lại.');throw e;}
  finally{clearTimeout(tm);}
}
async function ensureGateway(url){if(!validGatewayUrl(url))throw Error('Đường dẫn Web App phải là HTTPS Google Apps Script /exec.');if((gatewayChecks.get(url)||0)>Date.now()-60000)return;const o=await readGateway(url+'?action=status',{method:'GET'});if(!o.ok)throw Error(o.error||'Cổng chưa sẵn sàng.');gatewayChecks.set(url,Date.now());}
async function gatewayPost(url,payload){await ensureGateway(url);const res=await readGateway(url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload)});if(!res.ok){if(/^AUTH_REQUIRED/.test(res.error||''))clearTeacherSession();throw Error(res.error||'Máy chủ từ chối lưu dữ liệu.');}return res;}
async function provisionTeacherSheet(teacherName,email){
  const url=getSheetUrl();await gatewayPost(url,{action:'request_code',email});
  const code=prompt('Mã xác minh đã gửi đến Gmail của cô/thầy. Nhập mã trong email (8 ký tự):');
  if(!code)throw Error('Chưa nhập mã. Có thể thử lại sau 60 giây.');
  return gatewayPost(url,{action:'verify_teacher',teacher:teacherName,email,code:code.trim()});
}
function configRevKey(){return getSheetUrl()+'|'+getActiveSheetId();}
function readConfigRev(){try{return (JSON.parse(localStorage.getItem(CONFIG_REVS_KEY)||'{}'))[configRevKey()];}catch{return undefined;}}
function saveConfigRev(rev){const o=JSON.parse(localStorage.getItem(CONFIG_REVS_KEY)||'{}');o[configRevKey()]=rev;localStorage.setItem(CONFIG_REVS_KEY,JSON.stringify(o));}
function snapshotConfig(){return {classes:window.ELS_CLASSROOM?.snapshot()||loadClasses(),rosters:loadAllClassRosters(),boards:loadCustomBoardMap(),learningHub:window.ELS_HUB?.getTeacherSnapshot?.(),savedAt:new Date().toISOString()};}
function backupConfig(){const data={...snapshotConfig(),sheetId:getActiveSheetId()};localStorage.setItem(CONFIG_BACKUP_KEY,JSON.stringify(data));return data;}
function escHtml(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
// Allow ordinary lesson formatting; strip scripts, event handlers, external loads and active content from editable boards.
function safeBoardHtml(html){const t=D.createElement('template');t.innerHTML=String(html||'');const allowed=new Set('DIV SPAN P BR STRONG B I EM U UL OL LI H1 H2 H3 H4 H5 H6 TABLE THEAD TBODY TFOOT TR TD TH COLGROUP COL IMG HR SMALL SUP SUB MARK DEL S CODE PRE BLOCKQUOTE SECTION ARTICLE FIGURE FIGCAPTION FONT'.split(' '));const active=new Set('SCRIPT IFRAME OBJECT EMBED LINK META STYLE FORM INPUT TEXTAREA BUTTON SVG MATH VIDEO AUDIO SOURCE TEMPLATE'.split(' '));for(const el of [...t.content.querySelectorAll('*')]){if(!t.content.contains(el))continue;if(active.has(el.tagName)||el.namespaceURI!=='http://www.w3.org/1999/xhtml'){el.remove();continue;}if(!allowed.has(el.tagName)){el.replaceWith(...el.childNodes);continue;}for(const a of [...el.attributes]){const k=a.name.toLowerCase();if(k==='style'){const copy=D.createElement('span');for(const prop of ['color','background-color','font-size','font-family','font-weight','font-style','text-decoration','text-align','vertical-align','margin','margin-left','padding','padding-left','border','border-color','border-width','border-style','width','max-width','height','line-height','list-style-type']){const v=el.style.getPropertyValue(prop);if(v&&!/[\\@]|url\s*\(|expression\s*\(/i.test(v))copy.style.setProperty(prop,v);}el.removeAttribute('style');if(copy.getAttribute('style'))el.setAttribute('style',copy.getAttribute('style'));}else if(k==='src'){if(!(el.tagName==='IMG'&&/^data:image\/(png|jpeg|webp|gif);base64,/i.test(a.value)))el.removeAttribute(a.name);}else if(!['class','colspan','rowspan','width','height','alt','title','dir','lang','color','face','size','start','type'].includes(k))el.removeAttribute(a.name);}}return t.innerHTML;}
function sanitizeBoardMap(map){const out={};for(const [k,v] of Object.entries(map||{})){if(/^u\d+l\d+$|^default$/.test(k)&&typeof v==='string')out[k]=safeBoardHtml(v);}return out;}
function replaceLocalConfig(c){if(!c||!c.classes||!Array.isArray(c.classes.list)||!c.classes.list.length||!c.rosters||typeof c.rosters!=='object'||Array.isArray(c.rosters)||!c.boards||typeof c.boards!=='object'||Array.isArray(c.boards)||!c.classes.list.every(x=>x&&typeof x.name==='string'&&x.name.trim()&&Number.isInteger(x.unit)&&Number.isInteger(x.lesson)&&typeof (x.note||'')==='string')||!Object.values(c.rosters).every(x=>typeof x==='string'))throw Error('Cấu hình tải về không hợp lệ.');if(c.learningHub)window.ELS_HUB?.validateSnapshot(c.learningHub);const tx=window.ELS_CLASSROOM?.planImport(c.classes)||[];const keys=[CLASSES_KEY,ROSTERS_BY_CLASS_KEY,BOARD_CUSTOM_KEY,...tx.map(x=>x[0])],old=keys.map(k=>localStorage.getItem(k));try{localStorage.setItem(CLASSES_KEY,JSON.stringify(c.classes));localStorage.setItem(ROSTERS_BY_CLASS_KEY,JSON.stringify(c.rosters));localStorage.setItem(BOARD_CUSTOM_KEY,JSON.stringify(sanitizeBoardMap(c.boards)));for(const [k,_,v] of tx)localStorage.setItem(k,v);if(c.learningHub)window.ELS_HUB?.mergeTeacherSnapshot(c.learningHub);window.ELS_CLASSROOM?.activateCurrent();}catch(e){keys.forEach((k,i)=>{try{if(old[i]===null)localStorage.removeItem(k);else localStorage.setItem(k,old[i]);}catch{}});throw Error('Bộ nhớ máy không đủ. Đã cố gắng giữ lại dữ liệu cũ.');}}

// v15.9. Only teacher milestones are sent automatically. Store neither OTP nor token here.
const progressSync=(()=>{
 const prefix='els7-teaching-sync-v159:',isReady=()=>teacherMode()&&window.ELS_TEACHER_AUTH&&window.ELS_CLASSROOM?.mode==='real'&&window.ELS_BRIDGE;
 let running=false,timer,delay=5000,notice='',warning=false;
 const current=()=>prefix+configRevKey();
 const read=k=>JSON.parse(localStorage.getItem(k)||'{}');
 const write=(k,o)=>localStorage.setItem(k,JSON.stringify(o));
 const fmt=t=>new Date(t).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'});
 function display(){
  if(!teacherMode()||!window.ELS_TEACHER_AUTH)return;
  const sid=getActiveSheetId();let q={};try{q=read(current())}catch{notice='Không đọc được trạng thái đồng bộ trên máy.';warning=true}
  const offline=!navigator.onLine, auth=!!getTeacherSession();
  let label=!sid?'Chỉ lưu trên máy · Kết nối Sheets':q.blocked?'Hai máy có bản khác nhau · Mở sổ để kiểm tra':offline?'Ngoại tuyến · Đã lưu trên máy':!auth?'Xác minh Gmail để đồng bộ':q.dirty?(q.enabled||q.full?'Chờ gửi tiến độ':'Có thay đổi trên máy · Chọn Lưu lên Sheets'):!q.enabled?(q.at?'Đã tắt tự lưu · Lưu thủ công':'Chưa bật tự lưu · Lưu lên Sheets lần đầu'):q.view===false?'Đã lưu cấu hình · Bảng tiến độ chưa cập nhật':'Tự lưu tiến độ đang bật';
  if(running)label='Đang đồng bộ…';
  if(q.at)label+=' · Lần đồng bộ '+fmt(q.at);
  const status=D.getElementById('tc-cloud');
  if(status){status.textContent='☁ '+(warning&&notice&&!running?notice:label);status.dataset.warn=String(!!(warning||q.blocked||q.dirty||q.view===false));}
  const el=D.getElementById('els-sh-sync-st');
  if(el){el.textContent=notice||label;el.style.color=warning||q.blocked?'#983e13':'#126255';}
  for(const id of ['els-sh-sync-up','els-sh-sync-down','els-sh-unlink','els-sh-auth','els-sh-restore','els-sheet-save']){
    const b=D.getElementById(id);if(b)b.disabled=running;
  }
  const auto=D.getElementById('els-auto');
  if(auto){auto.checked=!!q.enabled;auto.disabled=running||!sid;}
 }
 function show(s='',warn=false){notice=s;warning=warn;display();}
 function schedule(ms=900){clearTimeout(timer);timer=setTimeout(()=>sync('auto'),ms);}
 function changed(){
  if(!isReady()||!getActiveSheetId())return;
  try{const k=current(),q=read(k);q.dirty=uid('change');write(k,q);show();if(q.enabled&&!q.blocked)schedule();}
  catch{show('Không lưu được trạng thái chờ. Hãy kiểm tra dung lượng máy.',true);}
 }
 function resume(){display();if(!isReady()||!getActiveSheetId())return;
  try{const q=read(current());if((q.enabled||q.full)&&q.dirty&&!q.blocked)schedule();}catch{}
 }
 function toggle(on){
  try{const k=current(),q=read(k);if(on&&!q.at){show('Bấm Lưu lên Sheets lần đầu để bật tự lưu.',true);return}
    q.enabled=on;if(!on)delete q.full;write(k,q);show(on?'Đã bật tự lưu tiến độ.':'Đã tắt tự lưu. Cô vẫn có thể bấm Lưu lên Sheets.');if(on)resume();}
  catch(e){show(e.message,true)}
 }
 async function sync(kind){
  if(!isReady()||running)return;
  const auto=kind==='auto',down=kind==='down',k=current(),sid=getActiveSheetId(),url=getSheetUrl();
  if(!sid){if(!auto)show('Hãy kết nối sổ và xác minh Gmail trước.',true);return;}
  const assertSame=()=>{if(!isReady()||k!==current()||!getTeacherSession())throw Error('Phiên đã đổi. Kiểm tra lại sổ và xác minh Gmail.');};
  let again=false;
  try{
   let q=read(k);
   if(auto&&((!q.enabled&&!q.full)||!q.dirty||q.blocked||!navigator.onLine||!getTeacherSession())){display();return}
   if(!down&&!auto){q.dirty=q.dirty||uid('manual');q.full=true;write(k,q);}
   if(!navigator.onLine)throw Error(down?'Cần mạng để tải cấu hình.':'Đã giữ trên máy. Mở ứng dụng khi có mạng để gửi tiếp.');
   if(!getTeacherSession())throw Error('Chọn Xác minh Gmail rồi lưu lại. Dữ liệu vẫn ở máy này.');
   const auth=teacherCredentials(sid),base=readConfigRev(),start=q.dirty;
   running=true;show('Đang đối chiếu với Google Sheets…');
   const remote=await gatewayPost(url,{action:'get_config',sheetId:sid,...auth});assertSame();
   if(typeof remote.revision!=='string'||(!remote.empty&&!remote.config))throw Error('Chưa nhận đủ thông tin từ sổ.');
   q=read(k);
   if(q.pending&&remote.revision===q.pending.rev){
    saveConfigRev(remote.revision);q.at=Date.now();q.view=false;q.enabled=q.enabled!==false;
    if(q.pending.change===q.dirty){delete q.dirty;delete q.full;}
    delete q.pending;delete q.blocked;write(k,q);
    if(!down&&!q.dirty){show('Đã kiểm tra lại bản lưu trên Sheets. Mở trang Tiến độ để kiểm tra bảng.',false);return;}
   }
   if(down){
    if(remote.empty){show('Sổ chưa có tiến độ. Hãy lưu từ máy có dữ liệu trước.',true);return;}
    if(window.ELS_BRIDGE.getCurrent())throw Error('Về bảng tiến độ trước khi tải.');
    if(start!==q.dirty||read(k).dirty!==q.dirty)throw Error('Dữ liệu vừa thay đổi. Hãy kiểm tra lại.');
    if(!confirm((q.dirty?'Có thay đổi trên máy chưa gửi. ':'')+'Tải bản trên sổ về máy này? Danh sách lớp, lời nhắc và bảng ghi bài sẽ theo bản trên sổ. Mốc dạy được gộp theo thời gian. Ứng dụng giữ một bản dự phòng trên máy.')){show('Đã hủy tải.');return;}
    backupConfig();replaceLocalConfig(remote.config);saveConfigRev(remote.revision);
    write(k,{at:Date.now(),enabled:q.enabled!==false});window.ELS_ENHANCE_HOME_V2_REFRESH?.();show('✓ Đã tải cấu hình và mốc dạy. Có thể khôi phục bản trước.');return;
   }
   if((readConfigRev()??'')!==remote.revision||(base===undefined&&!remote.empty&&readConfigRev()===undefined)||q.blocked){
    q.blocked=true;write(k,q);show('Sổ có bản khác. Đã dừng gửi để giữ cả hai bản. Kiểm tra lời nhắc trước khi tải về.',true);return;
   }
   if(auto&&!q.full&&!q.enabled)return;
   if(q.dirty!==start){again=true;show('Đang chờ thay đổi mới nhất.');return;}
   if(auto&&!q.full&&remote.empty){q.enabled=false;write(k,q);show('Sổ chưa có bản gốc. Dùng nút Lưu lên Sheets để khởi tạo.',true);return;}
   const full=!auto||!!q.full;
   let cfg;
   if(full){cfg=backupConfig();delete cfg.sheetId;cfg.boards=sanitizeBoardMap(cfg.boards);}
   else {cfg={...remote.config,classes:window.ELS_CLASSROOM.snapshot(),savedAt:new Date().toISOString()};}
   if(!cfg.classes?.list?.length)throw Error('Chưa có danh sách lớp hợp lệ.');
   const rev=uid('cfg');q.pending={change:start,rev};write(k,q);
   show('Đang gửi '+cfg.classes.list.length+' lớp lên Sheets…');
   const res=await gatewayPost(url,{type:'teacher_config',sheetId:sid,...auth,baseRevision:remote.revision,configRevision:rev,config:cfg});
   assertSame();if(res.revision!==rev)throw Error('Chưa xác nhận đúng phiên bản.');
   const latest=read(k);
   if(latest.pending?.rev!==rev){again=true;show('Có cửa sổ khác đang lưu. Cần đối chiếu lại.',true);return;}
   saveConfigRev(rev);delete latest.pending;delete latest.blocked;
   if(latest.dirty===start){delete latest.dirty;delete latest.full;}else again=true;
   latest.at=Date.now();latest.view=res.progress===true;latest.enabled=latest.enabled!==false;
   write(k,latest);delay=5000;
   show(latest.view?'✓ Đã lưu '+cfg.classes.list.length+' lớp vào TienDo_GiangDay · '+fmt(latest.at):'Đã lưu cấu hình. Bảng TienDo_GiangDay chưa được xác nhận. Kiểm tra cổng Apps Script.',!latest.view);
  }catch(e){
   const msg=String(e.message||e);
   if(/CONFIG_CONFLICT/.test(msg)){try{write(k,{...read(k),blocked:true})}catch{}show('Sổ đã thay đổi trên máy khác. Đã dừng ghi đè.',true);}
   else if(/AUTH_REQUIRED/.test(msg))show('Phiên đã hết hạn. Chọn Xác minh Gmail để tiếp tục.',true);
   else {show(msg,true);if(!down&&/fetch|network|mạng|HTTP 5|chưa nhận được/i.test(msg)&&navigator.onLine){schedule(delay);delay=Math.min(180000,delay*2);}}
  }finally{running=false;display();if(again)schedule();}
 }
 if(D.body?.dataset.audience==='teacher'){
  window.addEventListener('online',()=>{show();resume()});window.addEventListener('offline',()=>show());
  window.addEventListener('storage',e=>{if(e.key?.startsWith(prefix))display()});
  D.addEventListener('visibilitychange',()=>{if(!D.hidden)resume()});
  window.addEventListener('els-teacher-unlocked',()=>setTimeout(resume,800));
  window.addEventListener('load',()=>setTimeout(resume,800));
 }
 return {sync,changed,display,resume,toggle,show};
})();
if(D.body?.dataset.audience==='teacher')window.ELS_PROGRESS=progressSync;

window.ELS_CONFIG_SHEETS=()=>{
  if(!teacherMode()){window.ELS_TOAST('Chức năng này dành cho giáo viên. Học sinh mở link thu bài được gửi.','warn');return;}
  const curUrl=getSheetUrl();
  const prof=getTeacherSheetProfile();
  const dlg=D.createElement('dialog');
  dlg.style.cssText='max-width:540px;width:94vw;border:1px solid #cbd9d3;border-radius:16px;padding:0;overflow:hidden;font-family:"Segoe UI",system-ui,Arial,sans-serif;color:#1d3532';

  function escA(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}

  function renderDialog(){
    const p=getTeacherSheetProfile();
    const u=getSheetUrl();
    dlg.innerHTML=`
      <div style="display:flex;justify-content:space-between;align-items:center;padding:14px 18px;background:linear-gradient(135deg,#187e78,#125c58);color:#fff">
        <h3 style="margin:0;font-size:17px">☁️ Sổ Google Sheets của tôi</h3>
        <button id="els-sh-close" type="button" style="border:none;background:rgba(255,255,255,.16);color:#fff;width:30px;height:30px;border-radius:8px;font-size:18px;cursor:pointer">×</button>
      </div>
      <div style="padding:16px 18px;max-height:78vh;overflow:auto">
        ${p?`
          <div style="background:#e7f7ef;border:1.5px solid #9ad9b8;border-radius:12px;padding:13px 14px;margin-bottom:14px">
            <div style="font-weight:800;color:#115e3b;font-size:15px;margin-bottom:4px">${getTeacherSession()?'✓ Đã xác minh sổ riêng của':'Sổ đã lưu (cần xác minh Gmail):'} ${escA(p.teacherName)}</div>
            <div style="font-size:13px;color:#275346;margin-bottom:10px">Gmail nhận quyền chỉnh sửa: <strong>${escA(p.email)}</strong><br>Mọi bài kiểm tra từ nút <strong>🔗 Chép link HS</strong> và lượt đẩy <strong>📊 Sổ ghi nhận</strong> sẽ tự lưu vào sổ này.</div>
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              <a href="${escA(p.sheetUrl)}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:6px;padding:9px 14px;border-radius:9px;background:#15803d;color:#fff;font-weight:750;font-size:14px;text-decoration:none">📊 Mở Google Sheets của tôi ↗</a>
              <button id="els-sh-auth" type="button" style="padding:9px 12px;border-radius:9px;border:1px solid #b9d2ca;background:#fff;color:#125c58;font-weight:700;font-size:13px;cursor:pointer">${getTeacherSession()?'🔐 Xác minh lại':'🔐 Xác minh Gmail'}</button>
              <button id="els-sh-unlink" type="button" style="padding:9px 12px;border-radius:9px;border:1px solid #b9d2ca;background:#fff;color:#415b56;font-weight:700;font-size:13px;cursor:pointer">🔄 Đổi / Tạo sổ khác</button>
            </div>
          </div>
        `:`
          <div style="background:#f3faf8;border:1.5px solid #b8dcd2;border-radius:12px;padding:14px;margin-bottom:14px">
            <div style="font-weight:800;color:#125c58;font-size:15px;margin-bottom:4px">✨ Cấp sổ Google Sheets riêng chỉ với 1 chạm</div>
            <p style="font-size:13.5px;color:#415b56;margin:0 0 11px;line-height:1.45">Nhập Tên và Gmail đã được cấp quyền, xác minh bằng mã gửi qua email. Hệ thống sẽ kết nối lại sổ cũ hoặc tạo sổ riêng mới.</p>
            <div style="display:grid;gap:9px;margin-bottom:11px">
              <label style="font-size:13px;font-weight:700">Tên giáo viên:
                <input id="els-sh-tname" type="text" placeholder="VD: Cô Lan / Thầy Nam" style="display:block;width:100%;margin-top:4px;padding:8px 10px;border:1px solid #b9cbc4;border-radius:8px;font-size:14px;box-sizing:border-box">
              </label>
              <label style="font-size:13px;font-weight:700">Gmail nhận sổ trên Google Drive:
                <input id="els-sh-email" type="email" placeholder="VD: colan@gmail.com" style="display:block;width:100%;margin-top:4px;padding:8px 10px;border:1px solid #b9cbc4;border-radius:8px;font-size:14px;box-sizing:border-box">
              </label>
            </div>
            <div id="els-sh-status" style="font-size:13px;min-height:18px;margin-bottom:8px;color:#b91c1c"></div>
            <button id="els-sh-create" type="button" style="width:100%;padding:10px 14px;border-radius:10px;border:none;background:#187e78;color:#fff;font-weight:800;font-size:14.5px;cursor:pointer">✨ Tạo &amp; Mở Google Sheets của tôi</button>
          </div>
        `}
        <div style="background:#f7fbfa;border:1.5px solid #c6dfd8;border-radius:12px;padding:12px 14px;margin-bottom:14px">
          <div style="font-weight:800;color:#125c58;font-size:14px;margin-bottom:4px">🔄 Đồng bộ tiến độ giảng dạy</div>
          <p style="font-size:12.5px;color:#4f635e;margin:0 0 9px;line-height:1.45">Lần đầu, chọn Lưu lên Sheets trên máy có tiến độ. Máy khác chọn Tải về máy này. Nút Lưu gửi cả danh sách học sinh, bảng ghi bài và nhật ký.</p>
          <div id="els-sh-sync-st" role="status" style="margin:6px 0 10px;line-height:1.45;font-weight:700;font-size:14px"></div>
          <label style="display:block;margin:8px 0"><input type="checkbox" id="els-auto"> Tự lưu mốc dạy và lời nhắc sau lần đồng bộ đầu</label>
          <p style="font-size:12px">Khi có mạng, mở lại bản giáo viên và xác minh Gmail nếu được yêu cầu.</p>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            <button id="els-sh-sync-up" type="button" style="padding:8px 12px;border-radius:9px;border:none;background:#187e78;color:#fff;font-weight:750;font-size:13px;cursor:pointer">☁️ Lưu lên Sheets</button>
            <button id="els-sh-sync-down" type="button" style="padding:8px 12px;border-radius:9px;border:1.5px solid #187e78;background:#fff;color:#187e78;font-weight:750;font-size:13px;cursor:pointer">📥 Tải về máy này</button>
          </div>
          <button id="els-sh-restore" type="button" style="margin-top:6px;background:none;border:none;color:#146b66;text-decoration:underline;cursor:pointer;font-size:12px">Khôi phục cấu hình trước lần đồng bộ gần nhất</button>
          <button id="els-sh-queue-backup" type="button" style="margin-top:6px;background:none;border:none;color:#146b66;text-decoration:underline;cursor:pointer;font-size:12px">Tải dữ liệu chờ (.json)</button>

        </div>
        <details style="border:1px solid #dce6e2;border-radius:10px;padding:9px 12px;background:#fafcfb">
          <summary style="cursor:pointer;font-size:13px;font-weight:700;color:#4f635e">⚙️ Cài đặt nâng cao (Quản trị viên / Đổi link Web App)</summary>
          <p style="font-size:12.5px;color:#5a6965;margin:8px 0 6px">Đường dẫn Web App trung tâm (<code>he_thong/GoogleSheets_ThuBai.gs</code> v6):</p>
          <input id="els-sheet-in" type="url" placeholder="https://script.google.com/macros/s/.../exec" value="${escA(u)}" style="width:100%;padding:8px 10px;border:1px solid #b9cbc4;border-radius:8px;font-size:13px;box-sizing:border-box">
          <div style="display:flex;justify-content:flex-end;margin-top:8px">
            <button id="els-sheet-save" type="button" style="padding:7px 12px;border-radius:8px;border:none;background:#187e78;color:#fff;font-weight:700;font-size:13px;cursor:pointer">Lưu địa chỉ Web App</button>
          </div>
        </details>
      </div>`;

    dlg.querySelector('#els-sh-close').onclick=()=>{dlg.close();dlg.remove();};
    dlg.querySelector('#els-sheet-save').onclick=()=>{
      const v=dlg.querySelector('#els-sheet-in').value.trim();
      if(v&&!validGatewayUrl(v)){window.ELS_TOAST('Đường dẫn Web App không hợp lệ.','warn');return;}
      if(v!==getSheetUrl())clearTeacherSession();
      try{localStorage.setItem(SHEET_KEY,v);}catch{window.ELS_TOAST('Không lưu được địa chỉ Web App.','warn');return;}
      window.ELS_TOAST(v?'Đã lưu địa chỉ Web App trung tâm!':'Đã xóa địa chỉ Web App.','ok');
    };

    const status=()=>dlg.querySelector('#els-sh-sync-st');
    function showStatus(msg,ok=false){const st=status();if(st){st.style.color=ok?'#15803d':'#b91c1c';st.textContent=msg;}}
    function adoptProfile(res){if(!res.sheetId||!res.teacherToken||!res.expiresAt)throw Error('Máy chủ chưa cấp phiên xác minh v6.');const saved={sheetId:res.sheetId,sheetUrl:res.sheetUrl,teacherName:res.teacherName,email:res.email};const old=getTeacherSheetProfile();if(old?.sheetId&&old.sheetId!==saved.sheetId&&!confirm('Chuyển sang sổ khác? Dữ liệu đang lưu trên máy vẫn được giữ. Không tự chuyển các lượt chờ sang sổ mới.'))throw Error('Đã hủy đổi sổ.');saveTeacherSheetProfile(saved);sessionStorage.setItem(TEACHER_SESSION_KEY,JSON.stringify({sheetId:saved.sheetId,url:getSheetUrl(),teacherToken:res.teacherToken,expiresAt:res.expiresAt}));}
    dlg.querySelector('#els-sh-auth')?.addEventListener('click',async ev=>{const btn=ev.currentTarget,p=getTeacherSheetProfile();btn.disabled=true;try{const res=await provisionTeacherSheet(p.teacherName,p.email);adoptProfile(res);window.ELS_TOAST('Đã xác minh sổ giáo viên.','ok');renderDialog();progressSync.resume();window.ELS_SYNC_QUEUE(true);}catch(e){window.ELS_TOAST(e.message||'Chưa xác minh được Gmail.','warn',5500);}finally{btn.disabled=false;}});
    dlg.querySelector('#els-sh-sync-up').onclick=()=>progressSync.sync('up');
    dlg.querySelector('#els-sh-sync-down').onclick=()=>progressSync.sync('down');
    dlg.querySelector('#els-auto').onchange=e=>progressSync.toggle(e.target.checked);
    progressSync.show();
    dlg.querySelector('#els-sh-queue-backup').onclick=()=>{try{const items=getSheetQueue().filter(x=>x.payload?.type==='class_eval');if(!items.length){showStatus('Không có lượt ghi nhận đang chờ.',true);return;}const u=URL.createObjectURL(new Blob([JSON.stringify(items,null,2)],{type:'application/json'})),a=D.createElement('a');a.href=u;a.download='ELS7_GhiNhan_ChoDongBo.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1500);}catch(e){showStatus(e.message);}};
    dlg.querySelector('#els-sh-restore').onclick=()=>{try{const b=JSON.parse(localStorage.getItem(CONFIG_BACKUP_KEY)||'null');if(!b||b.sheetId!==getActiveSheetId())throw Error('Không có bản cấu hình dự phòng của sổ này.');if(!confirm('Khôi phục bản dự phòng trên máy? Chưa thay đổi dữ liệu trên Sheets.'))return;replaceLocalConfig(b);progressSync.toggle(false);progressSync.changed();window.ELS_ENHANCE_HOME_V2_REFRESH?.();showStatus('✓ Đã khôi phục cấu hình trên máy.',true);}catch(e){showStatus(e.message||'Không khôi phục được.');}};
    dlg.querySelector('#els-sh-unlink')?.addEventListener('click',()=>{if(!confirm('Ngắt kết nối sổ? Dữ liệu trên máy và Google Sheets không bị xóa.'))return;const a=getTeacherSession();if(a)gatewayPost(a.url,{action:'logout',sheetId:a.sheetId,teacherToken:a.teacherToken}).catch(()=>{});clearTeacherSession();saveTeacherSheetProfile(null);renderDialog();});

    dlg.querySelector('#els-sh-create')?.addEventListener('click',async()=>{
      const tName=(dlg.querySelector('#els-sh-tname').value||'').trim();
      const email=(dlg.querySelector('#els-sh-email').value||'').trim();
      const stEl=dlg.querySelector('#els-sh-status');
      const btn=dlg.querySelector('#els-sh-create');
      if(!tName){stEl.textContent='Vui lòng nhập tên giáo viên.';return;}
      if(!email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){stEl.textContent='Vui lòng nhập địa chỉ Gmail hợp lệ.';return;}
      if(!navigator.onLine){stEl.textContent='Cần kết nối Internet để tạo sổ Google Sheets lần đầu.';return;}

      btn.disabled=true;
      btn.textContent='⏳ Đang xác minh Gmail…';
      stEl.style.color='#146b66';
      stEl.textContent='Kiểm tra email để nhận mã xác minh.';

      try{
        const res=await provisionTeacherSheet(tName,email);
        if(!res||!res.ok||!res.sheetId){
          throw new Error(res?.error||'Cổng Apps Script chưa cập nhật v6 hoặc chưa xác minh Gmail.');
        }
        adoptProfile(res);
        progressSync.resume();window.ELS_SYNC_QUEUE(true);
        window.ELS_PLAY_SFX?.('win');
        window.ELS_TOAST(res.existed?'✓ Đã tìm thấy và kết nối lại sổ Google Sheets cũ của bạn!':'🎉 Đã tạo xong sổ Google Sheets riêng và chia sẻ vào Drive của bạn!','ok',4500);
        renderDialog();
      }catch(err){
        btn.disabled=false;
        btn.textContent='✨ Tạo & Mở Google Sheets của tôi';
        stEl.style.color='#b91c1c';
        stEl.textContent='Không tạo được sổ tự động: '+(err?.message||'Kiểm tra cổng Apps Script v6, quyền email và kết nối mạng.');
      }
    });
  }

  D.body.appendChild(dlg);
  renderDialog();
  dlg.showModal();
};

const QUEUE_KEY='els7-canam-sheet-queue-v1';
let isSyncingQueue=false;
function getSheetQueue(){try{const raw=localStorage.getItem(QUEUE_KEY),arr=JSON.parse(raw||'[]');if(!Array.isArray(arr))throw Error('Dữ liệu hàng đợi không hợp lệ');return arr;}catch(e){throw Error('Không đọc được hàng đợi trên máy. Không xóa dữ liệu; hãy sao lưu bộ nhớ ứng dụng.');}}
function roleQueue(){return getSheetQueue().filter(item=>teacherMode()===(item?.payload?.type==='class_eval'));}
function pendingCount(){try{return roleQueue().length;}catch{return 0;}}
function saveSheetQueue(arr){localStorage.setItem(QUEUE_KEY,JSON.stringify(arr));window.ELS_UPDATE_NET_BADGE?.();}
function enqueueSheetPayload(url,payload){
  const q=getSheetQueue();const id=payload.submissionId||uid('q');const safe={...payload};delete safe.teacherToken;
  if(!q.some(x=>x.id===id&&x.url===url&&x.payload?.sheetId===safe.sheetId))q.push({id,url,payload:safe,createdAt:new Date().toISOString()});
  saveSheetQueue(q);return pendingCount();
}
function removeQueueItem(item){const q=getSheetQueue();saveSheetQueue(q.filter(x=>!(x.id===item.id&&x.url===item.url&&x.payload?.sheetId===item.payload?.sheetId)));}
function markConfirmedRecords(ids,sid){if(!teacherMode())return;const set=new Set(ids||[]),all=loadClassEvalLogs();all.forEach(x=>{if(set.has(x.id)){x.synced=true;x.syncedSheetId=sid;}});saveClassEvalLogs(all);}
async function sendQueueItem(item){const p={...item.payload};if(!p.sheetId)throw Error('Lượt cũ chưa có mã sổ; cần giữ lại để đối chiếu thủ công.');if(p.type==='class_eval'){if(!teacherMode()||item.url!==getSheetUrl()||p.sheetId!==getActiveSheetId())throw Error('Lượt ghi nhận thuộc sổ giáo viên khác.');Object.assign(p,teacherCredentials(p.sheetId));}else{if(teacherMode())throw Error('Lượt nộp của học sinh cần gửi từ giao diện học sinh.');p.type='student_submission';p.submissionId=p.submissionId||item.id;}
  const res=await gatewayPost(item.url,p);
  if(p.type==='class_eval'){const confirmed=new Set(res.recordIds||[]);if(!(p.records||[]).every(r=>confirmed.has(r.id)))throw Error('Máy chủ chưa xác nhận đầy đủ lượt ghi nhận.');markConfirmedRecords(res.recordIds,p.sheetId);}
  else if(res.submissionId!==p.submissionId)throw Error('Máy chủ chưa xác nhận đúng mã lượt nộp.');
  removeQueueItem(item);return res;
}
window.ELS_SYNC_QUEUE=async(silent=false)=>{
  if(isSyncingQueue)return;
  let q;try{q=roleQueue();}catch(e){window.ELS_TOAST(e.message,'warn');return;}
  if(!q.length){if(!silent)window.ELS_TOAST('Không có kết quả chờ đồng bộ.','info');return;}
  if(!navigator.onLine){if(!silent)window.ELS_TOAST(`Đang ngoại tuyến · ${q.length} gói chờ xác nhận.`,'warn');return;}
  isSyncingQueue=true;window.ELS_UPDATE_NET_BADGE?.(true);let sent=0,lastError='';
  try{for(const item of q){try{await sendQueueItem(item);sent++;}catch(e){lastError=e.message||'Chưa xác nhận';}}}
  finally{isSyncingQueue=false;window.ELS_UPDATE_NET_BADGE?.(false);}
  if(sent)window.ELS_TOAST(`✓ Máy chủ đã xác nhận ${sent} gói dữ liệu.`,'ok',4200);
  if(lastError&&!silent)window.ELS_TOAST('Còn dữ liệu chờ: '+lastError,'warn',6500);
};
const attemptIds=new WeakMap();
function stableAttemptId(quizResult){if(quizResult&&typeof quizResult==='object'){if(/^sub_[a-f0-9]{32}$/.test(quizResult.elsSubmissionId||''))return quizResult.elsSubmissionId;if(!attemptIds.has(quizResult))attemptIds.set(quizResult,uid('sub'));const id=attemptIds.get(quizResult);quizResult.elsSubmissionId=id;window.ELS_BRIDGE?.save?.();return id;}return uid('sub');}

window.ELS_SUBMIT_SHEETS=async(target,quizResult)=>{
  const url=getSheetUrl();
  if(!url){
    window.ELS_TOAST('Chưa cấu hình đường dẫn Google Sheets. Hãy nhập địa chỉ Web App của giáo viên!','warn',4000);
    window.ELS_CONFIG_SHEETS();
    return;
  }
  const sid=getActiveSheetId();
  const studentLinked=!!assignment;
  if(teacherMode()||!sid||!studentLinked){window.ELS_TOAST(teacherMode()?'Chỉ học sinh nộp bài kiểm tra từ giao diện HS.':'Chưa có sổ thu bài. Hãy mở đường link do giáo viên gửi.','warn',5000);return;}
  const br=window.ELS_BRIDGE||window.ELS_HK1_BRIDGE;
  const S=br?.getState()||{};
  if(!String(S.name||'').trim()||!String(S.className||'').trim()){
    const filled=await new Promise(resolve=>{
      const dlg=D.createElement('dialog');
      dlg.style.cssText='max-width:420px;width:92vw;border:1px solid #cbd9d3;border-radius:14px;padding:18px;font-family:system-ui,Arial,sans-serif;color:#1b2d29';
      dlg.innerHTML=`<h3 style="margin:0 0 6px;color:#146b66">👤 Nhập thông tin trước khi nộp bài</h3>
        <p style="font-size:13.5px;color:#4f635e;margin:0 0 12px">Điền Họ tên và Lớp một lần để giáo viên ghi nhận đúng điểm của em (hệ thống tự lưu cho các lần sau).</p>
        <div style="display:grid;gap:10px">
          <label style="font-size:13.5px;font-weight:700">Họ và tên:
            <input id="els-sub-name" type="text" placeholder="VD: Nguyễn Minh Anh" value="${escHtml(S.name)}" style="display:block;width:100%;margin-top:4px;padding:8px 10px;border:1px solid #b9cbc4;border-radius:8px;font-size:14px">
          </label>
          <label style="font-size:13.5px;font-weight:700">Lớp:
            <input id="els-sub-cls" type="text" placeholder="VD: 7A1" value="${escHtml(S.className)}" style="display:block;width:100%;margin-top:4px;padding:8px 10px;border:1px solid #b9cbc4;border-radius:8px;font-size:14px">
          </label>
        </div>
        <div id="els-sub-err" style="font-size:12.5px;color:#b91c1c;margin-top:8px;min-height:16px"></div>
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px">
          <button id="els-sub-cancel" type="button" style="padding:8px 14px;border-radius:8px;border:1px solid #cbd9d3;background:#f4f7f5;cursor:pointer;font-weight:600">Hủy</button>
          <button id="els-sub-ok" type="button" style="padding:8px 14px;border-radius:8px;border:none;background:#187e78;color:#fff;font-weight:700;cursor:pointer">Lưu & Nộp bài ☁️</button>
        </div>`;
      D.body.appendChild(dlg);
      const nIn=dlg.querySelector('#els-sub-name');
      const cIn=dlg.querySelector('#els-sub-cls');
      const err=dlg.querySelector('#els-sub-err');
      const done=ok=>{dlg.close();dlg.remove();resolve(ok);};
      dlg.querySelector('#els-sub-cancel').onclick=()=>done(false);
      dlg.addEventListener('cancel',ev=>{ev.preventDefault();done(false);},{once:true});
      const submitInfo=()=>{
        const nv=nIn.value.trim(),cv=cIn.value.trim();
        if(!nv||!cv){err.textContent='Em vui lòng nhập đầy đủ cả Họ tên và Lớp nhé!';(nv?cIn:nIn).focus();return;}
        S.name=nv;S.className=cv;
        br?.save?.();
        done(true);
      };
      dlg.querySelector('#els-sub-ok').onclick=submitInfo;
      cIn.addEventListener('keydown',ev=>{if(ev.key==='Enter')submitInfo();});
      nIn.addEventListener('keydown',ev=>{if(ev.key==='Enter')cIn.focus();});
      dlg.showModal();
      (String(S.name||'').trim()?cIn:nIn).focus();
    });
    if(!filled)return;
  }
  const cfg=br?.getConfig()||[];
  const t=target||br?.getCurrent();
  const uObj=t?cfg.find(x=>x.n===t.unit):null;
  const semTag=uObj?(uObj.semester==='hk2'?'HK2':'HK1'):(S.semester==='hk2'?'HK2':S.semester==='hk1'?'HK1':'Cả năm');
  const uLabel=quizResult?.customLesson||(t?(br.shortLabel(t.unit)+' – '+(uObj?.lessons?.[t.lesson-1]||'')):'Tổng hợp Cả năm');
  const p=calcProgress(S,cfg);
  const payload={
    type:'student_submission',
    submissionId:stableAttemptId(quizResult),
    sheetId:sid,
    timestamp:new Date().toISOString(),
    semester:semTag,
    name:S.name||'Chưa nhập',
    className:S.className||'Chưa nhập',
    lesson:uLabel,
    score:quizResult?quizResult.score:'',
    total:quizResult?quizResult.total:'',
    progress:`${p.allDone}/${p.allTotal} (HK1: ${p.hk1Done}/${p.hk1Total}, HK2: ${p.hk2Done}/${p.hk2Total})`,
    summary:buildZaloText(t)
  };
  // Freeze the submission payload as well as its ID: timestamps/progress may change on retry.
  if(quizResult&&typeof quizResult==='object'){if(quizResult.elsSubmissionPayload?.sheetId===sid)Object.assign(payload,quizResult.elsSubmissionPayload);else{quizResult.elsSubmissionPayload={...payload};br?.save?.();}}
  try{const cnt=enqueueSheetPayload(url,payload);if(!navigator.onLine){window.ELS_TOAST(`Đã lưu trên máy · ${cnt} gói chờ xác nhận khi có mạng.`,'warn',4600);return;}await window.ELS_SYNC_QUEUE(false);}catch(e){window.ELS_TOAST('Chưa lưu được bài vào hàng đợi: '+(e.message||'Kiểm tra bộ nhớ máy.'),'warn',6500);}
};


/* ---------- 7. CÔNG CỤ GIÁO VIÊN: HẸN GIỜ + BẢNG GHI BÀI + PHÍM TẮT ---------- */
function playBeep(){
  try{
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return;
    const ctx=new AC();
    [880,1046,1318].forEach((freq,i)=>{
      const osc=ctx.createOscillator(),g=ctx.createGain();
      osc.type='sine';osc.frequency.value=freq;
      g.gain.setValueAtTime(0.18,ctx.currentTime+i*0.18);
      g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+i*0.18+0.35);
      osc.connect(g);g.connect(ctx.destination);
      osc.start(ctx.currentTime+i*0.18);osc.stop(ctx.currentTime+i*0.18+0.36);
    });
  }catch{}
}

let timerSec=180,timerId=null,timerPop=null,timerBtn=null;
function fmtTime(s){const m=Math.floor(s/60),r=s%60;return String(m).padStart(2,'0')+':'+String(r).padStart(2,'0');}
function closeTimerPop(){
  if(timerPop){timerPop.remove();timerPop=null;}
}
registerPopCloser(closeTimerPop);
function updateTimerUI(){
  const label=timerId?('⏱ '+fmtTime(timerSec)):'⏱ Hẹn giờ';
  if(timerBtn){timerBtn.textContent=label;timerBtn.classList.toggle('active',!!timerId);}
  const idoc=getLessonDoc();
  const fsBtn=idoc?.getElementById('els-fs-btn-timer');
  if(fsBtn){fsBtn.textContent=label;fsBtn.classList.toggle('active',!!timerId);}
  const disp=timerPop?.querySelector('.els-timer-display');
  if(disp){disp.textContent=fmtTime(timerSec);disp.classList.toggle('urgent',timerSec>0&&timerSec<=10);}
  const goBtn=timerPop?.querySelector('#els-tm-go');
  if(goBtn)goBtn.textContent=timerId?'Tạm dừng':'Bắt đầu';
}
function stopTimer(){if(timerId){clearInterval(timerId);timerId=null;}updateTimerUI();}
function startTimer(){
  if(timerId)return;
  if(timerSec<=0)timerSec=60;
  timerId=setInterval(()=>{
    timerSec--;
    updateTimerUI();
    if(timerSec<=0){
      stopTimer();
      playBeep();
      window.ELS_TOAST('⏰ Hết giờ hoạt động!','warn',4500);
    }
  },1000);
  updateTimerUI();
}
function toggleTimerPop(forceDoc){
  const targetDoc=(forceDoc&&forceDoc.body)?forceDoc:getActiveUiDoc();
  if(timerPop){
    const sameDoc=timerPop.ownerDocument===targetDoc;
    closeTimerPop();
    if(sameDoc)return;
  }
  closeOtherTeacherPops(closeTimerPop);
  timerPop=targetDoc.createElement('div');
  timerPop.className='els-timer-pop'+(targetDoc!==D?' els-in-fs':'');
  timerPop.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:14px"><span>⏱ Đồng hồ hoạt động</span><button id="els-tm-x" type="button" style="border:none;background:none;font-size:18px;cursor:pointer;color:inherit">×</button></div>
    <div class="els-timer-display">${fmtTime(timerSec)}</div>
    <div class="els-timer-row">
      <button type="button" data-s="60">1 phút</button><button type="button" data-s="180">3 phút</button><button type="button" data-s="300">5 phút</button><button type="button" data-add="30">+30s</button>
    </div>
    <div class="els-timer-row">
      <button type="button" id="els-tm-go" class="primary">${timerId?'Tạm dừng':'Bắt đầu'}</button>
      <button type="button" id="els-tm-rs">Đặt lại</button>
    </div>`;
  targetDoc.body.appendChild(timerPop);
  timerPop.querySelector('#els-tm-x').onclick=closeTimerPop;
  timerPop.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{stopTimer();timerSec=Number(b.dataset.s);updateTimerUI();});
  timerPop.querySelector('[data-add]').onclick=()=>{timerSec+=30;updateTimerUI();};
  timerPop.querySelector('#els-tm-go').onclick=()=>{
    if(timerId)stopTimer();
    else startTimer();
  };
  timerPop.querySelector('#els-tm-rs').onclick=()=>{stopTimer();timerSec=180;updateTimerUI();};
  updateTimerUI();
}

/* ---------- 7A. NGÀY THỰC TẾ CHUẨN GHI BẢNG TIẾNG ANH + BẢNG GHI BÀI CHỈNH SỬA ĐƯỢC (V15) ---------- */
const BOARD_CUSTOM_KEY='els7-canam-custom-board-v1';
const DATE_DUAL_KEY='els7-canam-date-dual-v1';

function getEnglishBoardDate(d=new Date()){
  const days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
  const dayNum=d.getDate();
  const suf=(dayNum%10===1&&dayNum!==11)?'st':(dayNum%10===2&&dayNum!==12)?'nd':(dayNum%10===3&&dayNum!==13)?'rd':'th';
  return `${days[d.getDay()]}, ${months[d.getMonth()]} ${dayNum}${suf}, ${d.getFullYear()}`;
}
function getViDateStr(d=new Date()){
  return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
}
function getIsoDateStr(d=new Date()){
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function isDateDualMode(){
  try{return localStorage.getItem(DATE_DUAL_KEY)==='1';}catch{return false;}
}
function formatLiveDateLabel(d=new Date()){
  const en=getEnglishBoardDate(d);
  return isDateDualMode()?`${en} (${getViDateStr(d)})`:en;
}
function refreshAllDateBadges(){
  const txt='📅 '+formatLiveDateLabel();
  D.querySelectorAll('.els-live-date-pill').forEach(el=>{el.textContent=txt;});
  const idoc=getLessonDoc();
  idoc?.querySelectorAll('.els-live-date-pill').forEach(el=>{el.textContent=txt;});
}
function toggleDateDualMode(){
  try{localStorage.setItem(DATE_DUAL_KEY,isDateDualMode()?'0':'1');}catch{}
  refreshAllDateBadges();
}

function getBoardLessonKey(){
  const cur=window.ELS_BRIDGE?.getCurrent?.();
  return cur?`u${cur.unit}l${cur.lesson}`:'default';
}
function loadCustomBoardMap(){
  try{const o=JSON.parse(localStorage.getItem(BOARD_CUSTOM_KEY)||'{}');return (o&&typeof o==='object')?o:{};}catch{return {};}
}
function saveCustomBoardHtml(key,html){
  try{
    const m=loadCustomBoardMap();
    if(html===null)delete m[key];
    else m[key]=safeBoardHtml(html);
    localStorage.setItem(BOARD_CUSTOM_KEY,JSON.stringify(m));
    return true;
  }catch{return false;}
}

let boardOverlay=null,boardFS=24,boardLight=false,boardEditing=false;
function closeBoardView(){
  boardEditing=false;
  if(boardOverlay){boardOverlay.remove();boardOverlay=null;}
}
function extractDefaultBoardHtml(doc){
  let htmlParts=[];
  if(doc){
    const selectors=['.board-table','.useful-topic','.u4-useful-topic','.useful-language-grid','.vocab-list','.vocab-row','.u4-vocab-row','.vocab-card','section:not([hidden]) .panel'];
    const seen=new Set();
    for(const sel of selectors){
      doc.querySelectorAll(sel).forEach(el=>{
        if(seen.size>=24)return;
        if(el.closest('[hidden]')||el.offsetParent===null)return;
        const clone=el.cloneNode(true);
        // Xóa nút điều khiển/loa chậm trước khi chuyển nút từ vựng thành chữ in đậm
        clone.querySelectorAll('audio,input,select,.no-print,.els-tab-finish,.els-slow-spk,.els-pchoice-spk,.fold,.u4-fold,.inline-audio-settings,.hk-settings,.u4-voice-tools,.line-tools').forEach(x=>x.remove());
        // QUAN TRỌNG: Chuyển các nút chứa từ vựng / câu mẫu tiếng Anh (.word, .u4-word, .vocab-listen) thành thẻ <strong> thay vì xóa mất từ!
        clone.querySelectorAll('button.word,button.u4-word,button.vocab-listen,button.spoken').forEach(btn=>{
          const cleanTxt=(btn.textContent||'').replace(/[🔊🔈🔉🐢▸▾]/g,'').trim();
          const st=doc.createElement('strong');
          st.className='els-board-word';
          st.textContent=cleanTxt;
          const ipa=window.ELS_LOOKUP_IPA?.(cleanTxt)||'';
          const alreadyHasIpa=/\/[^\/]{2,}\//.test((btn.parentElement?.textContent||''));
          if(ipa&&!alreadyHasIpa){
            const frag=doc.createDocumentFragment();
            const ipaEl=doc.createElement('span');
            ipaEl.className='els-board-ipa';
            ipaEl.textContent=' '+ipa+' ';
            frag.append(st,ipaEl);
            btn.replaceWith(frag);
          }else{
            btn.replaceWith(st);
          }
        });
        // Xóa các nút chức năng còn lại (Listen to all, Stop, Check, Record...)
        clone.querySelectorAll('button').forEach(x=>x.remove());
        // Hiện rõ các dòng word forms đang mở (hoặc mở sẵn để HS ghi chép đủ)
        clone.querySelectorAll('.forms,.u4-forms').forEach(f=>{
          if(f.textContent.trim()){f.hidden=false;f.removeAttribute('hidden');}
        });
        const txt=clone.textContent.replace(/\s+/g,' ').trim();
        if(txt.length>8&&!seen.has(txt.slice(0,90))){
          seen.add(txt.slice(0,90));
          htmlParts.push(`<div class="els-board-card">${clone.innerHTML}</div>`);
        }
      });
      if(htmlParts.length>=4)break;
    }
  }
  if(!htmlParts.length){
    htmlParts.push('<div class="els-board-card"><p>Hãy mở sang tab <strong>Explore (Từ vựng / Ngữ pháp)</strong> hoặc bấm <strong>✏️ Chỉnh sửa</strong> / <strong>➕ Thêm khung</strong> để tự viết nội dung bảng ghi bài cho cả lớp.</p></div>');
  }
  return htmlParts.join('');
}
function toggleBoardView(forceDoc){
  const targetDoc=(forceDoc&&forceDoc.body)?forceDoc:getActiveUiDoc();
  if(boardOverlay){
    const sameDoc=boardOverlay.ownerDocument===targetDoc;
    closeBoardView();
    if(sameDoc)return;
  }
  const frame=D.getElementById('lesson-frame');
  const doc=frame?.contentDocument;
  const title=escHtml(D.getElementById('work-title')?.textContent||'Bảng ghi bài nhanh');
  const bKey=getBoardLessonKey();
  const savedCustom=loadCustomBoardMap()[bKey];
  const initialBodyHtml=savedCustom?safeBoardHtml(savedCustom):extractDefaultBoardHtml(doc);

  boardEditing=false;
  boardOverlay=targetDoc.createElement('div');
  boardOverlay.className='els-board-overlay'+(boardLight?' light':'');
  boardOverlay.style.setProperty('--els-board-fs',boardFS+'px');
  boardOverlay.innerHTML=`<div class="els-board-head">
      <div style="display:flex;flex-direction:column;gap:3px">
        <h2>📋 ${title}${savedCustom?' <span style="font-size:12px;font-weight:700;padding:2px 8px;border-radius:999px;background:#f59e0b;color:#1b1b1b;vertical-align:middle">Đã tùy chỉnh</span>':''}</h2>
        <button type="button" class="els-live-date-pill els-board-date-btn" title="Bấm để bật/tắt ngày tiếng Việt">${'📅 '+formatLiveDateLabel()}</button>
      </div>
      <div class="els-board-ctrl">
        <button type="button" id="els-bv-edit" title="Bật/tắt chế độ gõ chỉnh sửa trực tiếp trên bảng">✏️ Chỉnh sửa</button>
        <button type="button" id="els-bv-add" title="Thêm 1 khung ghi chú / dặn dò Homework mới">➕ Thêm khung</button>
        <button type="button" id="els-bv-save" style="background:#15803d;color:#fff;border-color:#16a34a" title="Lưu bảng đã chỉnh sửa riêng cho tiết học này">💾 Lưu bảng</button>
        <button type="button" id="els-bv-reset" title="Khôi phục lại nội dung mặc định từ bài học">↺ Khôi phục</button>
        <button type="button" id="els-bv-dec">A−</button>
        <button type="button" id="els-bv-inc">A+</button>
        <button type="button" id="els-bv-theme">${boardLight?'Bảng tối':'Nền sáng'}</button>
        <button type="button" id="els-bv-close">✕ Đóng (Esc)</button>
      </div>
    </div>
    <div id="els-bv-edit-bar" style="display:none;padding:7px 20px;background:#f59e0b;color:#1b1b1b;font-size:13.5px;font-weight:700;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
      <span>✏️ Đang bật chế độ CHỈNH SỬA — Cô bấm thẳng vào chữ trong bảng để sửa, thêm hoặc xóa; xong bấm "💾 Lưu bảng" để giữ lại cho các lớp sau.</span>
      <button type="button" id="els-bv-done-edit" style="padding:4px 10px;border-radius:7px;border:1px solid #92400e;background:#fff;color:#1b1b1b;font-weight:750;cursor:pointer">✓ Xong chỉnh sửa</button>
    </div>
    <div class="els-board-body">${initialBodyHtml}</div>`;
  targetDoc.body.appendChild(boardOverlay);

  const bodyEl=boardOverlay.querySelector('.els-board-body');
  const editBar=boardOverlay.querySelector('#els-bv-edit-bar');
  const editBtn=boardOverlay.querySelector('#els-bv-edit');

  const setEditing=(on)=>{
    boardEditing=!!on;
    bodyEl.contentEditable=boardEditing?'true':'false';
    bodyEl.classList.toggle('is-editing',boardEditing);
    editBar.style.display=boardEditing?'flex':'none';
    editBtn.textContent=boardEditing?'✓ Đang sửa':'✏️ Chỉnh sửa';
    editBtn.style.background=boardEditing?'#f59e0b':'';
    editBtn.style.color=boardEditing?'#1b1b1b':'';
    if(boardEditing)bodyEl.focus();
  };

  boardOverlay.querySelector('.els-board-date-btn').onclick=toggleDateDualMode;
  editBtn.onclick=()=>setEditing(!boardEditing);
  boardOverlay.querySelector('#els-bv-done-edit').onclick=()=>setEditing(false);

  boardOverlay.querySelector('#els-bv-add').onclick=()=>{
    const card=targetDoc.createElement('div');
    card.className='els-board-card';
    card.innerHTML='<h3>📝 Ghi chú / Dặn dò (Homework)</h3><ul><li>Học thuộc từ vựng và cấu trúc bài học hôm nay.</li><li>Chuẩn bị tiết tiếp theo.</li></ul>';
    bodyEl.appendChild(card);
    setEditing(true);
    card.scrollIntoView({behavior:'smooth',block:'center'});
  };

  boardOverlay.querySelector('#els-bv-save').onclick=()=>{
    setEditing(false);
    if(!saveCustomBoardHtml(bKey,bodyEl.innerHTML)){window.ELS_TOAST('Không lưu được bảng ghi bài. Kiểm tra bộ nhớ máy.','warn');return;}
    window.ELS_TOAST('💾 Đã lưu bảng ghi bài tùy chỉnh cho tiết học này!','ok',2800);
  };

  boardOverlay.querySelector('#els-bv-reset').onclick=()=>{
    setEditing(false);
    if(!saveCustomBoardHtml(bKey,null)){window.ELS_TOAST('Không thể khôi phục bảng đã lưu.','warn');return;}
    bodyEl.innerHTML=extractDefaultBoardHtml(doc);
    window.ELS_TOAST('↺ Đã khôi phục bảng ghi bài mặc định từ tiết học!','info',2400);
  };

  boardOverlay.querySelector('#els-bv-dec').onclick=()=>{boardFS=Math.max(16,boardFS-2);boardOverlay.style.setProperty('--els-board-fs',boardFS+'px')};
  boardOverlay.querySelector('#els-bv-inc').onclick=()=>{boardFS=Math.min(42,boardFS+2);boardOverlay.style.setProperty('--els-board-fs',boardFS+'px')};
  boardOverlay.querySelector('#els-bv-theme').onclick=(ev)=>{boardLight=!boardLight;boardOverlay.classList.toggle('light',boardLight);ev.target.textContent=boardLight?'Bảng tối':'Nền sáng'};
  boardOverlay.querySelector('#els-bv-close').onclick=closeBoardView;
}

function initTeacherTools(){
  if(D.body.dataset.audience!=='teacher')return;
  const nav=D.querySelector('#classroom .simple-nav');
  if(!nav||nav.querySelector('#els-btn-timer'))return;
  timerBtn=D.createElement('button');
  timerBtn.id='els-btn-timer';
  timerBtn.className='els-ttool';
  timerBtn.textContent='⏱ Hẹn giờ';
  timerBtn.title='Đồng hồ đếm ngược hoạt động (1p · 3p · 5p)';
  timerBtn.onclick=toggleTimerPop;

  const boardBtn=D.createElement('button');
  boardBtn.id='els-btn-board';
  boardBtn.className='els-ttool';
  boardBtn.textContent='📋 Bảng ghi bài';
  boardBtn.title='Phóng to nội dung ghi bài tương phản cao (Phím tắt: B)';
  boardBtn.onclick=toggleBoardView;

  const sheetBtn=D.createElement('button');
  sheetBtn.id='els-btn-sheet-cfg';
  sheetBtn.className='els-ttool';
  sheetBtn.textContent='☁️ Sổ Sheets';
  sheetBtn.title='Cài đặt đường dẫn Google Sheets nhận kết quả học sinh';
  sheetBtn.onclick=window.ELS_CONFIG_SHEETS;

  nav.append(timerBtn,boardBtn,sheetBtn);

  // Phím tắt trình chiếu cho GV: T (TV Mode), V (VI Help), B (Bảng ghi bài), Alt+←/→ (Chuyển bước)
  window.addEventListener('keydown',ev=>{
    if(D.getElementById('classroom')?.hidden)return;
    const tag=(ev.target?.tagName||'').toLowerCase();
    if(['input','textarea','select'].includes(tag)||ev.target?.isContentEditable)return;
    if(ev.key==='Escape'){
      if(boardOverlay){boardOverlay.remove();boardOverlay=null;return;}
      closeOtherTeacherPops(null);
      return;
    }
    if(ev.ctrlKey||ev.metaKey)return;
    const k=ev.key.toLowerCase();
    if(k==='b'&&!ev.altKey){ev.preventDefault();toggleBoardView();return;}
    const frameDoc=D.getElementById('lesson-frame')?.contentDocument;
    if(!frameDoc)return;
    if(k==='t'&&!ev.altKey){
      const tvBtn=[...frameDoc.querySelectorAll('button')].find(b=>/tv\s*mode/i.test(b.textContent));
      if(tvBtn){ev.preventDefault();tvBtn.click();window.ELS_TOAST('Đã chuyển chế độ TV Mode (Phím T)','info',1800);}
    }else if(k==='v'&&!ev.altKey){
      const viBtn=[...frameDoc.querySelectorAll('button')].find(b=>/vi\s*help/i.test(b.textContent));
      if(viBtn){ev.preventDefault();viBtn.click();window.ELS_TOAST('Đã bật/tắt Hỗ trợ Tiếng Việt (Phím V)','info',1800);}
    }else if(ev.altKey&&(ev.key==='ArrowRight'||ev.key==='ArrowLeft')){
      const br=(window.ELS_BRIDGE||window.ELS_HK1_BRIDGE);
      const cur=br?.getCurrent();
      if(cur){
        ev.preventDefault();
        const next=Math.max(0,Math.min(4,cur.stage+(ev.key==='ArrowRight'?1:-1)));
        br.send('set-stage',{stage:next});
      }
    }
  });
}

if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',initTeacherTools);
else initTeacherTools();


/* ========== 8. TỰ NHẬN LINK THU BÀI QUA URL (?sheet=...) ========== */
(function captureSheetFromUrl(){
  if(teacherMode())return;
  try{const sp=new URLSearchParams(location.search),sUrl=(sp.get('sheet')||'').trim(),sId=(sp.get('sid')||'').trim();
    if(sp.has('sheet')||sp.has('sid')){

      if(validGatewayUrl(sUrl)&&/^[A-Za-z0-9_-]{20,150}$/.test(sId)){assignment=Object.freeze({url:sUrl,sid:sId});setTimeout(()=>window.ELS_TOAST('Đã nhận mã sổ thu bài từ đường link. Sẽ xác minh khi nộp.','info',3800),400);}
      else setTimeout(()=>window.ELS_TOAST('Link thu bài thiếu mã sổ hoặc không hợp lệ. Vẫn có thể học, chưa thể nộp.','warn',4200),400);
    }
  }catch{}
})();

/* ========== 9. KHO CÂU TỪNG LÀM SAI (AUTO HARVEST & DRILL) ========== */
const WRONG_KEY='els7-canam-wrong-bank-v1';
function getWrongBank(){
  try{const arr=JSON.parse(localStorage.getItem(WRONG_KEY)||'[]');return Array.isArray(arr)?arr:[];}catch{return [];}
}
function saveWrongBank(arr){
  try{localStorage.setItem(WRONG_KEY,JSON.stringify(arr));}catch{}
}
function addWrongItem(lessonKey,qid){
  const list=getWrongBank();
  if(!list.some(x=>x.lessonKey===lessonKey&&x.qid===qid)){
    list.push({lessonKey,qid,at:Date.now()});
    saveWrongBank(list);
  }
}
function removeWrongItem(lessonKey,qid){
  const list=getWrongBank().filter(x=>!(x.lessonKey===lessonKey&&x.qid===qid));
  saveWrongBank(list);
}

// Hook vào ELS_ON_QUIZ_DONE để tự động lưu câu sai & gỡ câu đã làm đúng
const _origOnQuizDone=window.ELS_ON_QUIZ_DONE;
window.ELS_ON_QUIZ_DONE=(quizResult,quizTarget)=>{
  try{
    const br=window.ELS_BRIDGE;
    const bank=br?.getBank?.();
    if(bank&&quizResult&&quizTarget){
      const lk='u'+quizTarget.unit+'l'+quizTarget.lesson;
      const qs=bank[lk]||[];
      (quizResult.ids||[]).forEach(qid=>{
        const q=qs.find(x=>x.id===qid);
        if(!q)return;
        const ans=quizResult.answers?.[qid];
        if(ans!==undefined&&ans!==q.key)addWrongItem(lk,qid);
        else if(ans===q.key)removeWrongItem(lk,qid);
      });
    }
  }catch{}
  _origOnQuizDone?.(quizResult,quizTarget);
};

/* ========== 10. ĐỀ ÔN GIỮA KỲ / CUỐI KỲ & LUYỆN KHO CÂU SAI ========== */
const EXAM_SCOPES=[
  {id:'gk1',label:'Giữa HKI (Unit 1–3 & Review 1)',units:[1,2,3,13]},
  {id:'ck1',label:'Cuối HKI (Unit 1–6 & Review 1–2)',units:[1,2,3,13,4,5,6,14]},
  {id:'gk2',label:'Giữa HKII (Unit 7–9 & Review 3)',units:[7,8,9,15]},
  {id:'ck2',label:'Cuối HKII (Unit 7–12 & Review 3–4)',units:[7,8,9,15,10,11,12,16]},
  {id:'all',label:'Tổng hợp Cả năm (Unit 1–12 & Review 1–4)',units:[1,2,3,13,4,5,6,14,7,8,9,15,10,11,12,16]}
];

function shuffleArr(arr){
  const a=[...arr];
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  return a;
}

// Student-facing URLs only. Never append identity, sheet or lesson parameters.
const REVIEW_APPS = Object.freeze({
  mid: 'https://script.google.com/macros/s/AKfycby2gjFVUjswpJ5nut6YNKytD4KEh1yn38UMPy08YBYt0Nb9cEABt4Z6vXVORuxbfM9wfw/exec',
  final: 'https://script.google.com/macros/s/AKfycbxiOqccUSLBeLlz9-iGL5zdZYuP-ul_E3opxhsGxQO3s9Q-xfCnLWu3zaHLZosYrMHy/exec'
});
function openReviewApps(){
  if(D.querySelector('#els-review-apps'))return;
  const dlg=D.createElement('dialog');
  dlg.id='els-review-apps';
  dlg.className='els-v2-dlg';
  dlg.setAttribute('aria-labelledby','els-review-title');
  dlg.innerHTML=`<div class="els-dlg-head"><h3 id="els-review-title">Chọn đề ôn tập</h3><button type="button" class="els-dlg-close" aria-label="Đóng">×</button></div>
    <div class="els-dlg-body">
      <div class="era-pair"></div>
      <p class="era-message" role="status"></p>
      <button type="button" class="era-practice"><strong>Tự luyện trong Studio</strong><span>Chọn phạm vi từ 485 câu · Dùng được khi mất mạng</span></button>
    </div>`;
  const message=dlg.querySelector('.era-message');
  for(const [key,label] of [['mid','Ôn giữa kỳ I'],['final','Ôn cuối kỳ I']]){
    const link=D.createElement('a');
    link.className='era-link';
    link.dataset.exam=key;
    link.target='_blank';
    link.rel='noopener noreferrer';
    link.referrerPolicy='no-referrer';
    link.innerHTML='<strong>'+label+' <span aria-hidden="true">↗</span></strong><small>'+ (key==='mid'?'Chọn Khối 7':'Phân hiệu 1 → Khối 7') +'</small>';
    const url=REVIEW_APPS[key];
    if(/^https:\/\//.test(url)){
      link.href=url;
      link.onclick=ev=>{
        if(!navigator.onLine){ev.preventDefault();refresh();return;}
        window.ELS_BRIDGE?.save?.();
      };
    }else{
      link.setAttribute('aria-disabled','true');
      link.querySelector('small').textContent='Chưa có đường dẫn';
    }
    dlg.querySelector('.era-pair').append(link);
  }
  function refresh(){
    message.textContent=navigator.onLine?'Đề ôn mở ở thẻ mới. Đóng thẻ đó để quay lại bài học.':'Đang ngoại tuyến. Em có thể tự luyện bên dưới hoặc kết nối mạng để mở ứng dụng.';
    dlg.querySelectorAll('a[href]').forEach(a=>a.setAttribute('aria-disabled',String(!navigator.onLine)));
  }
  dlg.querySelector('.els-dlg-close').onclick=()=>dlg.close();
  dlg.querySelector('.era-practice').onclick=()=>{dlg.close();window.ELS_OPEN_MOCK_EXAM('exam');};
  dlg.addEventListener('close',()=>{
    window.removeEventListener('online',refresh);
    window.removeEventListener('offline',refresh);
    dlg.remove();
  },{once:true});
  window.addEventListener('online',refresh);
  window.addEventListener('offline',refresh);
  refresh();
  (D.fullscreenElement||D.body).append(dlg);
  dlg.showModal();
}

window.ELS_OPEN_MOCK_EXAM=(mode='exam')=>{
  const br=window.ELS_BRIDGE;
  if(!br?.getBank)return;
  const bank=br.getBank(),cfg=br.getConfig();
  const dlg=D.createElement('dialog');
  dlg.className='els-v2-dlg';
  let timerInt=null;

  const cleanup=()=>{if(timerInt)clearInterval(timerInt);dlg.close();dlg.remove();window.ELS_ENHANCE_HOME_V2_REFRESH?.();};

  function collectQuestions(unitList){
    const pool=[];
    const uSet=new Set(unitList);
    Object.entries(bank).forEach(([lk,qs])=>{
      const m=lk.match(/^u(\d+)l(\d+)$/);
      if(!m)return;
      const u=+m[1],l=+m[2];
      if(!uSet.has(u))return;
      const uName=br.shortLabel(u);
      const lName=cfg.find(x=>x.n===u)?.lessons?.[l-1]||('Tiết '+l);
      qs.forEach(q=>pool.push({...q,lessonKey:lk,sourceLabel:`${uName} · ${lName}`}));
    });
    return pool;
  }

  function renderSetup(){
    if(mode==='wrong'){
      const wrongs=getWrongBank();
      const qs=[];
      wrongs.forEach(w=>{
        const arr=bank[w.lessonKey]||[];
        const q=arr.find(x=>x.id===w.qid);
        if(!q)return;
        const m=w.lessonKey.match(/^u(\d+)l(\d+)$/);
        const u=m?+m[1]:0,l=m?+m[2]:0;
        const lName=cfg.find(x=>x.n===u)?.lessons?.[l-1]||('Tiết '+l);
        qs.push({...q,lessonKey:w.lessonKey,sourceLabel:`${br.shortLabel(u)} · ${lName}`});
      });
      if(!qs.length){
        window.ELS_TOAST('Kho câu sai đang trống! Em làm bài rất tốt rồi đó! 🎉','ok',3200);
        dlg.remove();
        return;
      }
      startExam(shuffleArr(qs),'Kho câu từng làm sai ('+qs.length+' câu)',0,true);
      return;
    }
    dlg.innerHTML=`<div class="els-dlg-head"><h3>📝 Tạo Đề ôn Giữa kỳ / Cuối kỳ</h3><button class="els-dlg-close">×</button></div>
      <div class="els-dlg-body">
        <p style="margin:0 0 12px;color:#4f635e;font-size:14px">Hệ thống bốc ngẫu nhiên từ ngân hàng <strong>485 câu hỏi</strong> theo phạm vi bạn chọn, chấm điểm và giải thích chi tiết ngay khi nộp.</p>
        <div style="display:grid;gap:12px">
          <label style="font-weight:700;font-size:14px">Phạm vi ôn tập:
            <select id="els-ex-scope" style="display:block;width:100%;margin-top:6px;padding:9px;border:1px solid #c5d6cf;border-radius:9px;font-size:14px">
              ${EXAM_SCOPES.map(s=>`<option value="${s.id}">${s.label}</option>`).join('')}
            </select>
          </label>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <label style="font-weight:700;font-size:14px">Số lượng câu:
              <select id="els-ex-count" style="display:block;width:100%;margin-top:6px;padding:9px;border:1px solid #c5d6cf;border-radius:9px;font-size:14px">
                <option value="15">15 câu (Nhanh · 10 phút)</option>
                <option value="20" selected>20 câu (Chuẩn · 15 phút)</option>
                <option value="30">30 câu (Thi thử · 25 phút)</option>
              </select>
            </label>
            <label style="font-weight:700;font-size:14px">Đồng hồ bấm giờ:
              <select id="els-ex-timer" style="display:block;width:100%;margin-top:6px;padding:9px;border:1px solid #c5d6cf;border-radius:9px;font-size:14px">
                <option value="1" selected>Có giới hạn thời gian</option>
                <option value="0">Không giới hạn (Tự luyện)</option>
              </select>
            </label>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px">
            <button id="els-ex-cancel" class="els-v2-btn">Đóng</button>
            <button id="els-ex-go" class="els-v2-btn primary">Bắt đầu làm đề →</button>
          </div>
        </div>
      </div>`;
    dlg.querySelector('.els-dlg-close').onclick=cleanup;
    dlg.querySelector('#els-ex-cancel').onclick=cleanup;
    dlg.querySelector('#els-ex-go').onclick=()=>{
      const sc=EXAM_SCOPES.find(s=>s.id===dlg.querySelector('#els-ex-scope').value)||EXAM_SCOPES[0];
      const count=Number(dlg.querySelector('#els-ex-count').value)||20;
      const useTimer=dlg.querySelector('#els-ex-timer').value==='1';
      const mins=count<=15?10:(count<=20?15:25);
      const pool=shuffleArr(collectQuestions(sc.units)).slice(0,count);
      startExam(pool,sc.label,useTimer?mins*60:0,false);
    };
  }

  function startExam(questions,title,secLimit,isWrongMode){
    const picks={};
    let submitted=false;
    let remSec=secLimit;

    function renderQuestions(){
      dlg.innerHTML=`<div class="els-dlg-head">
          <h3>${isWrongMode?'🎯':'📝'} ${title}</h3>
          <div style="display:flex;align-items:center;gap:10px">
            ${secLimit?`<span id="els-ex-clock" style="font-weight:800;background:rgba(255,255,255,.18);padding:4px 10px;border-radius:8px;font-size:14px">⏱ ${fmtTime(remSec)}</span>`:''}
            <button class="els-dlg-close">×</button>
          </div>
        </div>
        <div class="els-dlg-body" id="els-ex-body"></div>`;
      dlg.querySelector('.els-dlg-close').onclick=cleanup;
      const body=dlg.querySelector('#els-ex-body');

      if(submitted){
        const correctCount=questions.filter((q,i)=>picks[i]===q.key).length;
        const pct=Math.round(correctCount*100/Math.max(1,questions.length));
        const resBox=D.createElement('div');
        resBox.style.cssText='background:#e7f7ef;border:1px solid #9bd8b9;border-radius:12px;padding:14px;margin-bottom:14px';
        resBox.innerHTML=`<h3 style="margin:0 0 6px;color:#115e3b">Kết quả: ${correctCount}/${questions.length} câu đúng (${pct}%)</h3>
          <p style="margin:0 0 10px;font-size:14px;color:#293f3d">${isWrongMode?'Các câu làm đúng đã được tự động gỡ khỏi Kho câu sai!':'Các câu làm sai đã được lưu tự động vào Kho câu sai để em ôn lại.'}</p>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            <button id="els-ex-copy" class="els-btn-zalo">📋 Copy kết quả Zalo</button>
            <button id="els-ex-sheet" class="els-btn-sheet">☁️ Nộp Google Sheets</button>
            <button id="els-ex-again" class="els-v2-btn">Làm đề mới</button>
          </div>`;
        body.appendChild(resBox);
        resBox.querySelector('#els-ex-copy').onclick=async()=>{
          const S=br.getState();
          const txt=`📝 KẾT QUẢ ÔN TẬP – TIẾNG ANH 7\n👤 Học sinh: ${S.name||'Chưa nhập'} | Lớp: ${S.className||'Chưa nhập'}\n🎯 Đề: ${title}\n✅ Điểm: ${correctCount}/${questions.length} (${pct}%)\n🕒 ${new Date().toLocaleString('vi-VN')}`;
          if(await copyTextSafe(txt))window.ELS_TOAST('Đã copy kết quả đề ôn để dán vào Zalo!','ok');
        };
        const examSubmission={score:correctCount,total:questions.length,customLesson:'Đề ôn: '+title};
        if(teacherMode()){resBox.querySelector('#els-ex-sheet').remove();resBox.querySelector('#els-ex-copy').remove();}
        else resBox.querySelector('#els-ex-sheet').onclick=()=>window.ELS_SUBMIT_SHEETS(null,examSubmission);
        resBox.querySelector('#els-ex-again').onclick=()=>{if(timerInt)clearInterval(timerInt);renderSetup();};
      }

      questions.forEach((q,i)=>{
        const card=D.createElement('div');
        card.className='els-exam-q';
        card.innerHTML=`<div class="els-exam-q-meta">Câu ${i+1}/${questions.length} · ${q.sourceLabel}</div>
          <div class="els-exam-q-title">${q.q}</div>`;
        const chWrap=D.createElement('div');
        chWrap.className='els-exam-choices';
        q.choices.forEach((txt,j)=>{
          const btn=D.createElement('button');
          btn.type='button';
          btn.className='els-exam-choice';
          if(!submitted&&picks[i]===j)btn.classList.add('picked');
          if(submitted){
            if(j===q.key)btn.classList.add('correct');
            else if(picks[i]===j&&j!==q.key)btn.classList.add('wrong');
          }
          btn.textContent=String.fromCharCode(65+j)+'. '+txt;
          btn.onclick=()=>{
            if(submitted)return;
            picks[i]=j;
            window.ELS_PLAY_SFX?.('tap');
            chWrap.querySelectorAll('.els-exam-choice').forEach((el,idx)=>el.classList.toggle('picked',idx===j));
          };
          chWrap.appendChild(btn);
        });
        card.appendChild(chWrap);
        if(submitted){
          const exp=D.createElement('div');
          exp.className='els-exam-exp';
          const ok=picks[i]===q.key;
          exp.innerHTML=`<strong>${ok?'✓ Chính xác':'✕ Chưa đúng'}</strong> — ${q.explain||''}`;
          card.appendChild(exp);
        }
        body.appendChild(card);
      });

      if(!submitted){
        const foot=D.createElement('div');
        foot.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:14px;padding-top:10px;border-top:1px solid #dce6e1';
        const info=D.createElement('span');
        info.style.cssText='font-size:13px;color:#5a6965';
        info.textContent='Hãy chọn đáp án rồi bấm Nộp bài để xem điểm và giải thích.';
        const subBtn=D.createElement('button');
        subBtn.className='els-v2-btn primary';
        subBtn.textContent='Nộp bài & Chấm điểm';
        subBtn.onclick=()=>finishExam();
        foot.append(info,subBtn);
        body.appendChild(foot);
      }
    }

    function finishExam(){
      if(submitted)return;
      submitted=true;
      if(timerInt){clearInterval(timerInt);timerInt=null;}
      let ok=0;
      questions.forEach((q,i)=>{
        if(picks[i]===q.key){
          ok++;
          removeWrongItem(q.lessonKey,q.id);
        }else{
          addWrongItem(q.lessonKey,q.id);
        }
      });
      const exRatio=questions.length?ok/questions.length:0;
      if(exRatio>=0.8){window.ELS_PLAY_SFX?.('win');window.ELS_FIREWORKS();}
      else if(exRatio>=0.5)window.ELS_PLAY_SFX?.('correct');
      else window.ELS_PLAY_SFX?.('wrong');
      window.ELS_TOAST(`Hoàn thành! Đạt ${ok}/${questions.length} câu đúng.`,exRatio>=0.8?'ok':'info',4000);
      renderQuestions();
      dlg.querySelector('#els-ex-body').scrollTop=0;
    }

    renderQuestions();
    if(secLimit>0){
      timerInt=setInterval(()=>{
        remSec--;
        const cl=dlg.querySelector('#els-ex-clock');
        if(cl)cl.textContent='⏱ '+fmtTime(Math.max(0,remSec));
        if(remSec<=0){
          window.ELS_TOAST('⏰ Hết giờ làm đề! Hệ thống tự động nộp bài.','warn',3500);
          finishExam();
        }
      },1000);
    }
  }

  D.body.appendChild(dlg);
  renderSetup();
  if(D.body.contains(dlg))dlg.showModal();
};

/* ========== 11. DASHBOARD, TÌM KIẾM NHANH & QUẢN LÝ LỚP DẠY TRÊN TRANG CHỦ ========== */
const CLASSES_KEY='els7-canam-teacher-classes-v1';
function loadClasses(){
  try{
    const d=JSON.parse(localStorage.getItem(CLASSES_KEY)||'null');
    if(d&&Array.isArray(d.list)&&d.list.length)return d;
  }catch{}
  return {active:'7A1',list:[
    {name:'7A1',unit:1,lesson:1,note:''},
    {name:'7A2',unit:1,lesson:1,note:''},
    {name:'7A3',unit:1,lesson:1,note:''}
  ]};
}
function saveClasses(d){try{localStorage.setItem(CLASSES_KEY,JSON.stringify(d));}catch{}}

const _origEnhanceHome=window.ELS_ENHANCE_HOME;
window.ELS_ENHANCE_HOME=()=>{
  _origEnhanceHome?.();
  const br=window.ELS_BRIDGE;
  if(!br)return;
  const root=D.getElementById('home-page');
  const scopeRow=root?.querySelector('.year-semesters');
  if(!root||!scopeRow)return;
  root.querySelectorAll('.els-v2-injected').forEach(x=>x.remove());

  const S=br.getState(),cfg=br.getConfig(),p=calcProgress(S,cfg);
  const allFullQuizzes=Object.values(S.quizzes||{}).flat().filter(x=>x.scope==='full'&&x.total>0);
  const avgScore=allFullQuizzes.length?(allFullQuizzes.reduce((a,b)=>a+(b.score/b.total)*10,0)/allFullQuizzes.length).toFixed(1):'—';
  const wrongCount=getWrongBank().length;

  // A. Thẻ tổng quan + nút chức năng nhanh
  const wrap=D.createElement('div');
  wrap.className='els-v2-injected';

  const stats=D.createElement('div');
  stats.className='els-v2-bar';
  if(br.ROLE==='teacher'){
    const clsData=loadClasses();if(window.ELS_CLASSROOM)clsData.active=window.ELS_CLASSROOM.getActive();
    const activeCls=clsData.list.find(c=>c.name===clsData.active)||clsData.list[0];if(activeCls&&S.last)Object.assign(activeCls,S.last);
    stats.innerHTML=`
      <div class="els-stat-card"><span class="els-stat-lbl">Tiến độ dạy cả năm</span><span class="els-stat-val">${p.allDone}/${p.allTotal} tiết</span><span class="els-stat-sub">HKI: ${p.hk1Done}/${p.hk1Total} · HKII: ${p.hk2Done}/${p.hk2Total}</span></div>
      <div class="els-stat-card"><span class="els-stat-lbl">Kho học liệu SGK</span><span class="els-stat-val">97 tiết · 485 câu</span><span class="els-stat-sub">Đủ từ vựng từng tiết · 88 audio</span></div>
      <div class="els-stat-card"><span class="els-stat-lbl">Lớp đang theo dõi</span><span class="els-stat-val">${activeCls?String(activeCls.name).replace(/</g,'&lt;'):'—'}</span><span class="els-stat-sub">${activeCls?(br.shortLabel(activeCls.unit)+' · Tiết '+activeCls.lesson):'Chưa chọn lớp'}</span></div>`;
  }else{
    stats.innerHTML=`
      <div class="els-stat-card"><span class="els-stat-lbl">Tiến độ cả năm</span><span class="els-stat-val">${p.allDone}/${p.allTotal} tiết</span><span class="els-stat-sub">HKI: ${p.hk1Done}/${p.hk1Total} · HKII: ${p.hk2Done}/${p.hk2Total}</span></div>
      <div class="els-stat-card"><span class="els-stat-lbl">Điểm TB kiểm tra</span><span class="els-stat-val">${avgScore}${avgScore!=='—'?' / 10':''}</span><span class="els-stat-sub">${allFullQuizzes.length} lượt làm bài đầy đủ</span></div>
      <div class="els-stat-card"><span class="els-stat-lbl">Kho câu cần ôn lại</span><span class="els-stat-val" style="color:${wrongCount?'#b25e09':'#16794c'}">${wrongCount} câu</span><span class="els-stat-sub">${wrongCount?'Tự động gom từ các bài sai':'Chưa có câu sai nào'}</span></div>`;
  }
  wrap.appendChild(stats);

  const actRow=D.createElement('div');
  actRow.className='els-v2-actions';
  const bExam=D.createElement('button');
  bExam.className='els-v2-btn primary';
  bExam.textContent='📝 Đề ôn Giữa kỳ / Cuối kỳ';
  bExam.onclick=openReviewApps;
  actRow.append(bExam);
  const vbtn=D.createElement('button');vbtn.className='els-v2-btn';vbtn.id='v16open';
  vbtn.textContent=br.ROLE==='teacher'?'Phân tích học tập':'Luyện từ theo lớp';
  vbtn.onclick=()=>window.ELS_V16.open();actRow.append(vbtn);

  // Chỉ hiển thị nút Luyện kho câu sai ở giao diện Học sinh (GV không cần kho câu sai)
  if(br.ROLE!=='teacher'){
    const bWrong=D.createElement('button');
    bWrong.className='els-v2-btn'+(wrongCount?' warn':'');
    bWrong.textContent=`🎯 Luyện kho câu sai (${wrongCount})`;
    bWrong.onclick=()=>window.ELS_OPEN_MOCK_EXAM('wrong');
    actRow.append(bWrong);
  }
  wrap.appendChild(actRow);

  // B. Thanh tìm kiếm nhanh 97 tiết
  const searchWrap=D.createElement('div');
  searchWrap.className='els-search-wrap';
  searchWrap.innerHTML=`<span class="els-search-ico">🔍</span>
    <input class="els-search-input" type="search" placeholder="Tìm nhanh trong 97 tiết (VD: Unit 8, Skills 2, Review 3, Hobbies...)">
    <div class="els-search-results"></div>`;
  const sIn=searchWrap.querySelector('input');
  const sRes=searchWrap.querySelector('.els-search-results');

  const flatLessons=[];
  cfg.forEach(u=>{
    u.lessons.forEach((lName,j)=>{
      flatLessons.push({
        unit:u.n,lesson:j+1,
        sem:u.semester==='hk2'?'HKII':'HKI',
        title:`${br.shortLabel(u.n)} · ${u.title||''}`,
        lessonName:lName,
        haystack:`unit ${u.n} ${br.shortLabel(u.n)} ${u.title||''} ${lName} ${u.semester||''}`.toLowerCase()
      });
    });
  });

  sIn.addEventListener('input',()=>{
    const q=sIn.value.trim().toLowerCase();
    if(!q){sRes.classList.remove('open');sRes.innerHTML='';return;}
    const hits=flatLessons.filter(item=>item.haystack.includes(q)).slice(0,12);
    sRes.innerHTML='';
    if(!hits.length){
      sRes.innerHTML='<div class="els-search-item" style="color:#687772;cursor:default">Không tìm thấy tiết học phù hợp.</div>';
    }else{
      hits.forEach(h=>{
        const row=D.createElement('div');
        row.className='els-search-item';
        row.innerHTML=`<span><strong>${h.title}</strong> — ${h.lessonName}</span><span class="els-search-tag">${h.sem}</span>`;
        row.onclick=()=>{sRes.classList.remove('open');sIn.value='';br.openLesson(h.unit,h.lesson,S.mode);};
        sRes.appendChild(row);
      });
    }
    sRes.classList.add('open');
  });
  if(!D.documentElement.dataset.elsSearchOutsideBound){
    D.documentElement.dataset.elsSearchOutsideBound='1';
    D.addEventListener('click',ev=>{
      D.querySelectorAll('.els-search-wrap').forEach(sw=>{
        if(!sw.contains(ev.target))sw.querySelector('.els-search-results')?.classList.remove('open');
      });
    });
  }
  wrap.appendChild(searchWrap);

  // C. Quản lý tiến độ từng lớp dạy (chỉ hiện ở bản Giáo viên)
  if(br.ROLE==='teacher'&&!window.ELS_CLASSROOM){
    const cPanel=D.createElement('details');
    cPanel.className='els-class-panel';
    const renderClassPanel=()=>{
      const data=loadClasses();
      let curCls=data.list.find(c=>c.name===data.active)||data.list[0];
      const uObj=cfg.find(x=>x.n===curCls.unit)||cfg[0];
      cPanel.innerHTML=`<summary>🏫 Sổ theo dõi tiến độ theo lớp dạy (${escHtml(curCls.name)}: ${br.shortLabel(curCls.unit)} – Tiết ${curCls.lesson})</summary>
        <div class="els-class-chips">
          ${data.list.map(c=>`<button type="button" class="els-class-chip ${c.name===curCls.name?'active':''}" data-cls="${escHtml(c.name)}">${escHtml(c.name)}</button>`).join('')}
          <button type="button" class="els-class-chip" id="els-cls-add">+ Thêm lớp</button>
        </div>
        <div class="els-class-form">
          <select id="els-cls-unit">${cfg.map(u=>`<option value="${u.n}" ${u.n===curCls.unit?'selected':''}>${br.shortLabel(u.n)}: ${u.title||''}</option>`).join('')}</select>
          <select id="els-cls-lesson">${(uObj?.lessons||[]).map((ln,j)=>`<option value="${j+1}" ${j+1===curCls.lesson?'selected':''}>${j+1}. ${ln}</option>`).join('')}</select>
          <textarea id="els-cls-note" placeholder="Ghi chú dặn dò / tiến độ của lớp ${escHtml(curCls.name)} cho tiết sau...">${(curCls.note||'').replace(/</g,'&lt;')}</textarea>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">
          <button type="button" id="els-cls-open" class="els-v2-btn primary">▶ Mở tiết đang dạy của ${escHtml(curCls.name)}</button>
          <button type="button" id="els-cls-save" class="els-v2-btn">💾 Lưu mốc lớp ${escHtml(curCls.name)}</button>
          ${data.list.length>1?`<button type="button" id="els-cls-del" class="els-v2-btn" style="color:#991b1b">Xóa lớp ${escHtml(curCls.name)}</button>`:''}
        </div>`;

      cPanel.querySelectorAll('[data-cls]').forEach(btn=>btn.onclick=()=>{
        data.active=btn.dataset.cls;saveClasses(data);renderClassPanel();
      });
      cPanel.querySelector('#els-cls-add').onclick=()=>{
        const nm=(prompt('Nhập tên lớp mới (VD: 7A4):')||'').trim();
        if(!nm)return;
        if(!data.list.some(c=>c.name===nm))data.list.push({name:nm,unit:1,lesson:1,note:''});
        data.active=nm;saveClasses(data);renderClassPanel();
      };
      const uSel=cPanel.querySelector('#els-cls-unit');
      const lSel=cPanel.querySelector('#els-cls-lesson');
      uSel.onchange=()=>{
        const nu=Number(uSel.value);
        const targetU=cfg.find(x=>x.n===nu);
        lSel.innerHTML=(targetU?.lessons||[]).map((ln,j)=>`<option value="${j+1}">${j+1}. ${ln}</option>`).join('');
      };
      cPanel.querySelector('#els-cls-save').onclick=()=>{
        curCls.unit=Number(uSel.value)||1;
        curCls.lesson=Number(lSel.value)||1;
        curCls.note=cPanel.querySelector('#els-cls-note').value;
        saveClasses(data);
        renderClassPanel();
        window.ELS_TOAST(`Đã lưu mốc dạy lớp ${escHtml(curCls.name)}!`,'ok',2400);
      };
      cPanel.querySelector('#els-cls-open').onclick=()=>{
        curCls.unit=Number(uSel.value)||1;
        curCls.lesson=Number(lSel.value)||1;
        curCls.note=cPanel.querySelector('#els-cls-note').value;
        saveClasses(data);
        br.openLesson(curCls.unit,curCls.lesson,S.mode);
      };
      cPanel.querySelector('#els-cls-del')?.addEventListener('click',()=>{
        data.list=data.list.filter(c=>c.name!==curCls.name);
        data.active=data.list[0].name;saveClasses(data);renderClassPanel();
      });
    };
    renderClassPanel();
    wrap.appendChild(cPanel);
  }

  scopeRow.insertAdjacentElement('beforebegin',wrap);
};
window.ELS_ENHANCE_HOME_V2_REFRESH=()=>window.ELS_ENHANCE_HOME?.();

/* ========== 12. VÒNG QUAY GỌI TÊN NGẪU NHIÊN THEO TỪNG LỚP (GIÁO VIÊN) ========== */
const ROSTERS_BY_CLASS_KEY='els7-canam-rosters-by-class-v2';
const LEGACY_ROSTER_KEY='els7-canam-student-roster-v1';
const PICKER_ACTIVE_CLASS_KEY='els7-canam-picker-class-v2';
const DEFAULT_SAMPLE_ROSTER='Nguyễn Minh Anh\nTrần Gia Bảo\nLê Hoàng Khang\nPhạm Ngọc Linh\nVõ Tuấn Kiệt';
let pickerPop=null,pickerSpinTimer=null;
const pickedByClass=new Map();
let classroomDisplayName=null;

function getPickerClassOptions(){
  const names=[];
  try{
    const raw=localStorage.getItem(CLASSES_KEY);
    if(raw){
      const d=JSON.parse(raw);
      if(d&&Array.isArray(d.list)){
        d.list.forEach(item=>{
          const n=String(item?.name||item||'').trim();
          if(n&&!names.includes(n))names.push(n);
        });
      }
    }
  }catch{}
  try{
    const map=loadAllClassRosters();
    Object.keys(map).forEach(k=>{
      const n=String(k||'').trim();
      if(n&&!names.includes(n))names.push(n);
    });
  }catch{}
  if(!names.length)names.push('7A1','7A2','7A3');
  return names;
}

function loadAllClassRosters(){
  try{
    const raw=localStorage.getItem(ROSTERS_BY_CLASS_KEY);
    if(raw){
      const obj=JSON.parse(raw);
      if(obj&&typeof obj==='object')return obj;
    }
  }catch{}
  const legacy=localStorage.getItem(LEGACY_ROSTER_KEY);
  const initMap={};
  if(legacy&&legacy.trim()){
    initMap['7A1']=legacy;
  }
  return initMap;
}

function saveAllClassRosters(map){
  try{localStorage.setItem(ROSTERS_BY_CLASS_KEY,JSON.stringify(map));}catch{}
}

function removeClassFromMainStore(cls){
  try{
    const raw=localStorage.getItem(CLASSES_KEY);
    if(raw){
      const d=JSON.parse(raw);
      if(d&&Array.isArray(d.list)){
        d.list=d.list.filter(item=>String(item?.name||item||'').trim()!==cls);
        if(!d.list.length){
          d.list=[{name:'7A1',unit:1,lesson:1,note:''}];
        }
        if(d.active===cls){
          d.active=String(d.list[0]?.name||d.list[0]||'7A1').trim();
        }
        localStorage.setItem(CLASSES_KEY,JSON.stringify(d));
      }
    }
  }catch{}
}

function getCurrentPickerClass(){if(window.ELS_CLASSROOM&&window.ELS_TEACHER_AUTH)return window.ELS_CLASSROOM.getActive();
  const classes=getPickerClassOptions();
  try{
    const d=JSON.parse(localStorage.getItem(CLASSES_KEY)||'null');
    if(d?.active&&classes.includes(d.active))return d.active;
    const saved=localStorage.getItem(PICKER_ACTIVE_CLASS_KEY);
    if(saved&&classes.includes(saved))return saved;
  }catch{}
  try{
    const raw=localStorage.getItem(CLASSES_KEY);
    if(raw){
      const d=JSON.parse(raw);
      if(d?.active&&classes.includes(d.active))return d.active;
    }
  }catch{}
  return classes[0]||'7A1';
}

function setCurrentPickerClass(cls){if(window.ELS_CLASSROOM&&window.ELS_BRIDGE?.getCurrent())return;
  try{localStorage.setItem(PICKER_ACTIVE_CLASS_KEY,cls);const d=loadClasses();if(d.list.some(c=>c.name===cls)){d.active=cls;saveClasses(d);}}catch{}
}

function getRosterForClass(cls){
  const map=loadAllClassRosters();
  if(Object.prototype.hasOwnProperty.call(map,cls)){
    return String(map[cls]||'');
  }
  return '';
}

function setRosterForClass(cls,text){
  const map=loadAllClassRosters();
  map[cls]=String(text||'');
  saveAllClassRosters(map);
}

function deleteRosterForClass(cls){
  const map=loadAllClassRosters();
  delete map[cls];
  saveAllClassRosters(map);
  pickedByClass.delete(cls);
  removeClassFromMainStore(cls);
}

function getPickedSetForClass(cls){
  if(!pickedByClass.has(cls))pickedByClass.set(cls,new Set());
  return pickedByClass.get(cls);
}

function closePickerPop(){
  if(pickerSpinTimer!==null){clearInterval(pickerSpinTimer);pickerSpinTimer=null;}
  if(pickerPop){pickerPop.remove();pickerPop=null;}
}
registerPopCloser(closePickerPop);

const EV_REPLY=['Đúng','Chưa đầy đủ','Chưa đúng','Chưa trả lời'];
const EV_PART=['Chủ động','Hợp tác','Cần khuyến khích','Cần nhắc nhở'];
const evalTeacher=()=>teacherMode()&&!!window.ELS_TEACHER_AUTH;
function evalPrivacy(){
  return evalTeacher()&&confirm('Có nhận xét riêng của học sinh. Chỉ mở khi cô đã tắt trình chiếu hoặc đang dùng màn hình riêng. Tiếp tục?');
}
function classEvalNote(r){
  return [r.reply?'Trả lời: '+r.reply:'',r.participation?'Tham gia: '+r.participation:'',r.note||''].filter(Boolean).join(' · ');
}
function evalSupport(x){
  return x.thuoc==='Chưa'||x.doc==='Chưa'||x.doc==='Cần rèn'||x.viet==='Thiếu'||
    EV_REPLY.indexOf(x.reply)>0||EV_PART.indexOf(x.participation)>1;
}
function currentEvalRows(){
  const sid=getActiveSheetId()||'';
  return loadClassEvalLogs().filter(x=>!(x.sheetId||x.syncedSheetId)||(x.sheetId||x.syncedSheetId)===sid);
}
// Newest first. A blank field is not an assessment of that skill.
function evalOverview(names,rows){
  const byName=new Map([...new Set(names)].map(student=>[student,{student,count:0,last:{},previous:{}}]));
  for(const row of rows){
    const v=byName.get(row.student);
    if(!v)continue;
    v.count++;
    for(const k of ['thuoc','doc','viet','reply','participation']){
      if(row[k]&&!v.last[k])v.last[k]=row[k];
      else if(row[k]&&!v.previous[k])v.previous[k]=row[k];
    }
  }
  return Array.from(byName.values());
}
function evalPool(pool,cls,mode){
  if(!evalTeacher()||!['few','follow'].includes(mode))return pool;
  const roster=evalOverview(pool,currentEvalRows().filter(r=>r.className===cls));
  const follow=roster.filter(v=>evalSupport(v.last));
  const options=mode==='follow'&&follow.length?follow:roster;
  const min=Math.min(...options.map(v=>v.count));
  return options.filter(v=>v.count===min).map(v=>v.student);
}
const CLASS_LOG_KEY='els7-canam-class-eval-log-v1';
function loadClassEvalLogs(){
  try{const a=JSON.parse(localStorage.getItem(CLASS_LOG_KEY)||'[]');return Array.isArray(a)?a:[];}catch{return [];}
}
function saveClassEvalLogs(arr){localStorage.setItem(CLASS_LOG_KEY,JSON.stringify(arr));}
function addClassEvalLog(entry){
  if(!evalTeacher()||window.ELS_CLASSROOM?.mode==='trial')throw Error('Chỉ lưu khi giáo viên dạy thật.');
  const raw=localStorage.getItem(CLASS_LOG_KEY);
  const list=raw===null?[]:JSON.parse(raw);
  if(!Array.isArray(list))throw Error('Không đọc được sổ.');
  list.unshift({id:uid('ev'),...entry,sheetId:getActiveSheetId()||''});
  saveClassEvalLogs(list);
  return list.length;
}

window.ELS_OPEN_CLASS_LOG=(filterClass='all')=>{
  if(!evalPrivacy())return;
  closePickerPop();
  const targetDoc=D;
  if(D.fullscreenElement){try{D.exitFullscreen()?.catch(()=>{});}catch{}}
  const idoc=getLessonDoc();
  if(idoc?.fullscreenElement){try{idoc.exitFullscreen()?.catch(()=>{});}catch{}}

  const dlg=targetDoc.createElement('dialog');
  dlg.className='els-v2-dlg';
  dlg.style.maxWidth='1100px';
  dlg.style.width='95vw';
  let selCls=filterClass||'all';
  let selDate='today';
  let selAlert='all';

  function escH(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function csvCell(s){let v=String(s??'');if(/^[\s]*[=+\-@]/.test(v)||/^[\t\r]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';}

  function renderLogModal(){
    const all=currentEvalRows();
    const todayIso=getIsoDateStr();
    const clsSet=[...new Set([...getPickerClassOptions(),...all.map(x=>x.className).filter(Boolean)])];
    const isWarnRow=evalSupport;
    const warnCount=all.filter(x=>{
      if(selCls!=='all'&&x.className!==selCls)return false;
      if(selDate==='today'&&x.isoDate!==todayIso)return false;
      return isWarnRow(x);
    }).length;
    const filtered=all.filter(x=>{
      if(selCls!=='all'&&x.className!==selCls)return false;
      if(selDate==='today'&&x.isoDate!==todayIso)return false;
      if(selAlert==='warn'&&!isWarnRow(x))return false;
      if(selAlert.startsWith('p')&&x.participation!==EV_PART[Number(selAlert.slice(1))])return false;
      return true;
    });

    const counts=EV_PART.map(p=>filtered.filter(x=>x.participation===p).length);
    const assessed=counts.reduce((a,b)=>a+b,0);
    const group=selCls==='all'?[]:evalOverview(
      [...getRosterForClass(selCls).split(/\r?\n/).map(x=>x.trim()).filter(Boolean),...filtered.map(x=>x.student)],filtered);
    function change(v,k){
      return (v.previous[k]?escH(v.previous[k])+' → ':'')+escH(v.last[k]||'—');
    }
    const summary=`<div style="font-size:13px;background:#f1f8f6;color:#154d47;padding:10px 12px;border-radius:10px;margin-bottom:10px;line-height:1.7">
      <strong>Tham gia · ${assessed}/${filtered.length} lượt có ghi nhận</strong>
      <div style="display:flex;gap:4px 16px;flex-wrap:wrap">${EV_PART.map((p,i)=>`<span>${p} <b>${counts[i]}</b></span>`).join('')}</div>
      ${group.length?`<details style="margin-top:5px"><summary style="cursor:pointer;font-weight:700">Xem từng học sinh · ${group.filter(v=>v.count).length} em có lượt trong bộ lọc</summary>
      <div>Hai lần ghi gần nhất của từng mục trong bộ lọc, từ trước đến sau. Dấu — là chưa có ghi nhận.</div>
      <div style="max-height:230px;overflow:auto"><table style="width:100%;text-align:left;color:inherit;font-size:13px"><thead><tr><th>Học sinh</th><th>Lượt</th><th>Trả lời</th><th>Tham gia</th></tr></thead>
      <tbody>${group.map(v=>`<tr><td>${escH(v.student)}</td><td>${v.count}</td><td>${change(v,'reply')}</td><td>${change(v,'participation')}</td></tr>`).join('')}</tbody></table></div></details>`:'Chọn một lớp để xem từng học sinh.'}
    </div>`;
    dlg.innerHTML=`<div class="els-dlg-head">
        <h3>📊 Sổ ghi nhận học sinh trên lớp (${filtered.length} lượt)</h3>
        <button type="button" class="els-dlg-close">×</button>
      </div>
      <div class="els-dlg-body">
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px">
          <select id="els-lg-cls" style="padding:7px 10px;border:1.5px solid #bdd3cb;border-radius:8px;font-weight:700;font-size:13.5px">
            <option value="all"${selCls==='all'?' selected':''}>Tất cả các lớp</option>
            ${clsSet.map(c=>`<option value="${escH(c)}"${selCls===c?' selected':''}>Lớp ${escH(c)}</option>`).join('')}
          </select>
          <select id="els-lg-date" style="padding:7px 10px;border:1.5px solid #bdd3cb;border-radius:8px;font-weight:700;font-size:13.5px">
            <option value="today"${selDate==='today'?' selected':''}>Hôm nay (${getViDateStr()})</option>
            <option value="all"${selDate==='all'?' selected':''}>Tất cả các ngày (${all.length} lượt)</option>
          </select>
          <select id="els-lg-alert" style="padding:7px 10px;border:1.5px solid ${selAlert==='warn'?'#dc2626':'#bdd3cb'};border-radius:8px;font-weight:700;font-size:13.5px;color:${selAlert==='warn'?'#991b1b':'inherit'};background:${selAlert==='warn'?'#fef2f2':'#fff'}">
            <option value="all"${selAlert==='all'?' selected':''}>Tất cả mức độ</option>
            <option value="warn"${selAlert==='warn'?' selected':''}>Cần hỗ trợ (${warnCount})</option>
            ${EV_PART.map((p,i)=>`<option value="p${i}"${selAlert==='p'+i?' selected':''}>${p}</option>`).join('')}
          </select>
          <button type="button" id="els-lg-sheet" class="els-btn-sheet" style="padding:7px 12px;font-size:13.5px;border-radius:10px;border:none;font-weight:700;cursor:pointer">☁️ Đẩy Google Sheets${(()=>{const u=filtered.filter(x=>x.syncedSheetId!==getActiveSheetId()||!x.syncedSheetId).length;return u?' ('+u+' mới)':'';})()}</button>
          <button type="button" id="els-lg-csv" class="els-v2-btn primary" style="padding:7px 12px;font-size:13.5px">📥 Xuất Excel (.csv)</button>
          <button type="button" id="els-lg-zalo" class="els-btn-zalo" style="padding:7px 12px;font-size:13.5px;border-radius:10px;border:none;font-weight:700;cursor:pointer">📋 Copy gửi Zalo</button>
          ${filtered.length?`<button type="button" id="els-lg-clear" class="els-v2-btn" style="padding:7px 10px;font-size:13px;color:#991b1b;margin-left:auto">🗑 Xóa danh sách đang lọc</button>`:''}
        </div>
        ${summary}
        ${!filtered.length?`<div style="padding:24px;text-align:center;color:#5a6965;background:#f7fbfa;border:1px dashed #c5d6cf;border-radius:12px">
            Chưa có lượt ghi nhận nào cho bộ lọc này. Mở <strong>🎲 Gọi tên</strong> trong tiết học để ghi nhận học sinh.
          </div>`:`
          <div style="overflow-x:auto">
            <table style="width:100%;border-collapse:collapse;font-size:13.5px">
              <thead>
                <tr style="background:#e7f4f1;color:#124e4a">
                  <th style="padding:8px;border:1px solid #c5dbd5">Ngày</th>
                  <th style="padding:8px;border:1px solid #c5dbd5">Lớp</th>
                  <th style="padding:8px;border:1px solid #c5dbd5">Học sinh</th>
                  <th style="padding:8px;border:1px solid #c5dbd5">Bài / Tiết</th>
                  <th style="padding:8px;border:1px solid #c5dbd5">Thuộc bài</th>
                  <th style="padding:8px;border:1px solid #c5dbd5">Đọc bài</th>
                  <th style="padding:8px;border:1px solid #c5dbd5">Viết bài</th>
                  <th style="padding:8px;border:1px solid #c5dbd5">Trả lời</th>
                  <th style="padding:8px;border:1px solid #c5dbd5">Tham gia</th>
                  <th style="padding:8px;border:1px solid #c5dbd5">Ghi chú</th>
                  <th style="padding:8px;border:1px solid #c5dbd5"></th>
                </tr>
              </thead>
              <tbody>
                ${filtered.map(r=>`<tr>
                  <td style="padding:7px;border:1px solid #dce8e4;white-space:nowrap">${escH(r.viDate)}</td>
                  <td style="padding:7px;border:1px solid #dce8e4;font-weight:700">${escH(r.className)}</td>
                  <td style="padding:7px;border:1px solid #dce8e4;font-weight:750;color:#134e4a">${escH(r.student)}${r.syncedSheetId&&r.syncedSheetId===getActiveSheetId()?' <span title="Máy chủ xác nhận đã lưu" style="font-size:11px;color:#15803d">☁️</span>':r.synced?' <span title="Trạng thái cũ chưa được xác minh; có thể đồng bộ lại" style="color:#b45309">⏳</span>':''}</td>
                  <td style="padding:7px;border:1px solid #dce8e4;font-size:12.5px">${escH(r.lesson)}</td>
                  <td style="padding:7px;border:1px solid #dce8e4;text-align:center;font-weight:700;color:${r.thuoc==='Thuộc'?'#15803d':r.thuoc==='Chưa'?'#b91c1c':'#6b7280'}">${escH(r.thuoc||'—')}</td>
                  <td style="padding:7px;border:1px solid #dce8e4;text-align:center;font-weight:700;color:${r.doc==='Tốt'?'#15803d':r.doc==='Cần rèn'?'#b45309':r.doc==='Chưa'?'#b91c1c':'#6b7280'}">${escH(r.doc||'—')}</td>
                  <td style="padding:7px;border:1px solid #dce8e4;text-align:center;font-weight:700;color:${r.viet==='Đầy đủ'?'#15803d':r.viet==='Thiếu'?'#b91c1c':'#6b7280'}">${escH(r.viet||'—')}</td>
                  <td style="padding:7px;border:1px solid #dce8e4">${escH(r.reply||'—')}</td>
                  <td style="padding:7px;border:1px solid #dce8e4">${escH(r.participation||'—')}</td>
                  <td style="padding:7px;border:1px solid #dce8e4">${escH(r.note||'')}</td>
                  <td style="padding:7px;border:1px solid #dce8e4;text-align:center"><button type="button" data-del="${escH(r.id)}" style="border:none;background:none;color:#b91c1c;cursor:pointer;font-weight:800" title="Xóa dòng này">✕</button></td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>`}
      </div>`;

    dlg.querySelector('.els-dlg-close').onclick=()=>{dlg.close();dlg.remove();};
    dlg.querySelector('#els-lg-cls').onchange=ev=>{selCls=ev.target.value;renderLogModal();};
    dlg.querySelector('#els-lg-date').onchange=ev=>{selDate=ev.target.value;renderLogModal();};
    dlg.querySelector('#els-lg-alert').onchange=ev=>{selAlert=ev.target.value;renderLogModal();};

    dlg.querySelector('#els-lg-sheet').onclick=async ev=>{
      const btn=ev.currentTarget,url=getSheetUrl(),sid=getActiveSheetId();if(!sid||!validGatewayUrl(url)){window.ELS_TOAST('Hãy kết nối sổ riêng trong Sổ Sheets trước.','warn');return;}
      const wrong=filtered.filter(x=>x.sheetId&&x.sheetId!==sid);if(wrong.length){window.ELS_TOAST('Có lượt thuộc sổ khác. Hãy lọc đúng sổ/lớp trước khi gửi.','warn',5000);return;}
      const unbound=filtered.filter(x=>!x.sheetId);if(unbound.length&&!confirm(`Có ${unbound.length} lượt cũ chưa xác định sổ. Xác nhận các lượt này thuộc sổ ${getTeacherSheetProfile()?.teacherName||''}?`))return;
      const targets=filtered.filter(x=>x.syncedSheetId!==sid);if(!targets.length){window.ELS_TOAST('Các lượt đang lọc đã được máy chủ xác nhận.','ok');return;}
      btn.disabled=true;try{
        // Bind legacy records only after explicit confirmation; keep the original IDs.
        const ids=new Set(targets.map(r=>r.id));const allNow=loadClassEvalLogs();allNow.forEach(r=>{if(ids.has(r.id)&&!r.sheetId)r.sheetId=sid;});saveClassEvalLogs(allNow);
        const queuedIds=new Set(getSheetQueue().filter(x=>x.url===url&&x.payload?.sheetId===sid&&x.payload?.type==='class_eval').flatMap(x=>(x.payload.records||[]).map(r=>r.id)));
        const fresh=targets.filter(r=>!queuedIds.has(r.id));
        for(let i=0;i<fresh.length;i+=200){const records=fresh.slice(i,i+200).map(r=>({id:r.id,viDate:r.viDate,enDate:r.enDate,className:r.className,student:r.student,lesson:r.lesson,thuoc:r.thuoc||'',doc:r.doc||'',viet:r.viet||'',note:classEvalNote(r)}));enqueueSheetPayload(url,{type:'class_eval',sheetId:sid,timestamp:new Date().toISOString(),records});}
        if(navigator.onLine)await window.ELS_SYNC_QUEUE(false);else window.ELS_TOAST('Đã lưu hàng đợi trên máy, chưa đồng bộ.','warn');
        if(dlg.open)renderLogModal();
      }catch(e){window.ELS_TOAST('Chưa xác nhận đồng bộ: '+e.message,'warn',5500);}finally{btn.disabled=false;}
    };

    dlg.querySelector('#els-lg-csv').onclick=()=>{
      if(!filtered.length){window.ELS_TOAST('Chưa có dữ liệu để xuất!','warn');return;}
      const header=['Ngày','Ngày tiếng Anh','Lớp','Học sinh','Bài học / Tiết','Thuộc bài','Đọc bài','Viết bài','Trả lời','Mức độ tham gia','Ghi chú'];
      const rows=filtered.map(r=>[r.viDate,r.enDate,r.className,r.student,r.lesson,r.thuoc||'',r.doc||'',r.viet||'',r.reply||'',r.participation||'',r.note||''].map(csvCell).join(','));
      const csv='\ufeff'+header.map(csvCell).join(',')+'\r\n'+rows.join('\r\n');
      const blob=new Blob([csv],{type:'text/csv;charset=utf-8'});
      const url=URL.createObjectURL(blob);
      const a=D.createElement('a');
      a.href=url;
      a.download=`SoGhiNhan_Lop${selCls==='all'?'TatCa':selCls}_${getIsoDateStr()}.csv`;
      a.click();
      setTimeout(()=>URL.revokeObjectURL(url),1500);
      window.ELS_TOAST('📥 Đã xuất tệp Excel (.csv) chuẩn tiếng Việt!','ok',3000);
    };

    dlg.querySelector('#els-lg-zalo').onclick=async()=>{
      if(!filtered.length){window.ELS_TOAST('Chưa có dữ liệu để sao chép!','warn');return;}
      const head=`📋 GHI NHẬN TRÊN LỚP – TIẾNG ANH 7 (${selCls==='all'?'Tất cả các lớp':'Lớp '+selCls} · ${selDate==='today'?getViDateStr():'Tổng hợp'})`;
      const lines=filtered.map((r,i)=>{
        const parts=[];
        if(r.thuoc)parts.push('Thuộc bài: '+r.thuoc);
        if(r.doc)parts.push('Đọc: '+r.doc);
        if(r.viet)parts.push('Viết: '+r.viet);
        if(r.note&&!r.reply&&!r.participation)parts.push('Ghi chú: '+r.note);
        return `${i+1}. ${r.student} (${r.className} · ${r.viDate}): ${parts.join(' | ')||'Đã gọi tên'}`;
      });
      if(await copyTextSafe([head,...lines].join('\n'))){
        window.ELS_TOAST('📋 Đã sao chép sổ ghi nhận! Dán vào Zalo để gửi nhé.','ok',3200);
      }
    };

    dlg.querySelector('#els-lg-clear')?.addEventListener('click',()=>{
      if(!confirm('Xóa các lượt đang lọc khỏi máy này? Các lượt đã gửi hoặc đang chờ trên Sheets không bị xóa.'))return;
      const delIds=new Set(filtered.map(x=>x.id));
      saveClassEvalLogs(loadClassEvalLogs().filter(x=>!delIds.has(x.id)));
      window.ELS_TOAST('Đã xóa các lượt ghi nhận đang lọc.','info',2200);
      renderLogModal();
    });

    dlg.querySelectorAll('[data-del]').forEach(btn=>btn.onclick=()=>{
      const id=btn.dataset.del;
      if(!confirm('Xóa lượt khỏi máy này? Dữ liệu đã gửi/đang chờ trên Sheets không bị xóa.'))return;
      saveClassEvalLogs(loadClassEvalLogs().filter(x=>x.id!==id));
      renderLogModal();
    });
  }

  targetDoc.body.appendChild(dlg);
  renderLogModal();
  dlg.showModal();
};

function togglePickerPop(forceDoc){
  if(!evalTeacher())return;
  const targetDoc=(forceDoc&&forceDoc.body)?forceDoc:getActiveUiDoc();
  if(pickerPop){
    const sameDoc=pickerPop.ownerDocument===targetDoc;
    closePickerPop();
    if(sameDoc)return;
  }
  closeOtherTeacherPops(closePickerPop);
  let classes=getPickerClassOptions();
  let curClass=getCurrentPickerClass();
  const savedText=getRosterForClass(curClass);
  let pickedStudent='';
  const evalState={scope:'current',thuoc:'',doc:'',viet:'',reply:'',participation:''};
  function getTargetLessonLabel(scope){
    const br=window.ELS_BRIDGE;
    const cur=br?.getCurrent?.();
    const cfg=(br?.getConfig?.()||[]).slice().sort((a,b)=>(a.order||a.n)-(b.order||b.n));
    if(!cur||!cfg.length)return scope==='prev'?'Bài cũ (tiết trước)':'Trang chủ';
    const uIdx=cfg.findIndex(x=>x.n===cur.unit);
    if(uIdx<0)return br.shortLabel(cur.unit)+' · Tiết '+cur.lesson;
    if(scope!=='prev'){
      const uObj=cfg[uIdx];
      return `${br.shortLabel(uObj.n)} · ${uObj.lessons?.[cur.lesson-1]||('Tiết '+cur.lesson)}`;
    }
    if(cur.lesson>1){
      const uObj=cfg[uIdx];
      return `Bài cũ: ${br.shortLabel(uObj.n)} · ${uObj.lessons?.[cur.lesson-2]||('Tiết '+(cur.lesson-1))}`;
    }
    if(uIdx>0){
      const prevU=cfg[uIdx-1];
      const lastL=(prevU.lessons?.length)||1;
      return `Bài cũ: ${br.shortLabel(prevU.n)} · ${prevU.lessons?.[lastL-1]||('Tiết '+lastL)}`;
    }
    return 'Bài cũ (tiết trước)';
  }

  pickerPop=targetDoc.createElement('div');
  pickerPop.style.cssText='width:min(396px,92vw);max-height:calc(100dvh - 98px);overflow-y:auto;box-sizing:border-box';
  pickerPop.className='els-picker-pop'+(targetDoc!==D?' els-in-fs':'');
  pickerPop.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;font-weight:750;font-size:14px;margin-bottom:8px">
      <span>🎲 Gọi tên &amp; Ghi nhận HS</span>
      <div style="display:flex;align-items:center;gap:6px">
        <button id="els-pk-open-log" type="button" class="els-v2-btn" style="padding:3px 8px;font-size:12px" title="Xem và xuất sổ ghi nhận ra Excel / Zalo">📊 Sổ ghi nhận</button>
        <button id="els-pk-x" type="button" style="border:none;background:none;font-size:18px;cursor:pointer;color:inherit">×</button>
      </div>
    </div>
    <div style="display:flex;align-items:center;gap:6px;margin-bottom:8px;flex-wrap:wrap">
      <label for="els-pk-class" style="font-size:12.5px;font-weight:700;color:#187e78">Lớp:</label>
      <select id="els-pk-class" style="flex:1;min-width:95px;padding:5px 8px;border-radius:8px;border:1px solid #b9cbc4;font-weight:700;font-size:13px;background:#fff;color:#1b2d29">
        ${classes.map(c=>`<option value="${escHtml(c)}"${c===curClass?' selected':''}>Lớp ${escHtml(c)}</option>`).join('')}
      </select>
      <button id="els-pk-add-cls" type="button" class="els-v2-btn" style="padding:5px 9px;font-size:12px" title="Thêm tên lớp mới">+ Lớp</button>
      <button id="els-pk-del-cls" type="button" class="els-v2-btn" style="padding:5px 9px;font-size:12px;color:#991b1b;border-color:#fecaca;background:#fef2f2" title="Xóa lớp đang chọn">🗑</button>
    </div>
    <div id="els-pk-inline-box" style="display:none;align-items:center;gap:6px;margin-bottom:8px;padding:7px 8px;border-radius:9px;background:#f4f9f7;border:1px solid #c5d6cf;flex-wrap:wrap"></div>
    <select id="els-pk-mode" aria-label="Cách gọi tên" style="width:100%;padding:6px 8px;border:1px solid #c9ded9;background:#f6faf9;color:#215951;border-radius:8px;font-size:13px">
      <option value="random">Gọi ngẫu nhiên</option>
      <option value="few">Ưu tiên ít lượt ghi nhận</option>
      <option value="follow">Ưu tiên gọi lại</option>
    </select>
    <div id="els-pk-stage" class="els-picker-stage">Bấm Quay để chọn (Lớp ${escHtml(curClass)})</div>
    <div style="display:flex;gap:8px;margin-bottom:8px">
      <button id="els-pk-spin" type="button" class="els-v2-btn primary" style="flex:1;justify-content:center">🎲 Quay chọn HS</button>
      <button id="els-pk-reset" type="button" class="els-v2-btn" title="Đặt lại danh sách chưa gọi của lớp này">↺</button>
    </div>
    <div id="els-pk-eval" class="els-pk-eval-box" style="display:none">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px">
        <strong id="els-ev-who" style="font-size:13px;color:#125c58">Đánh giá nhanh</strong>
        <span style="font-size:11.5px;color:#5a6965">${getViDateStr()}</span>
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:4px 0">
        <button id="els-ev-private" type="button" class="els-v2-btn" aria-expanded="false" aria-controls="els-ev-detail" style="font-size:13px;padding:6px 10px">Hiện nhận xét</button>
        <span id="els-ev-quick" tabindex="0" role="group" aria-label="Ghi nhanh bằng phím khi trình chiếu" style="flex:1;font-size:12px;line-height:1.4;padding:4px;color:#28554f;border-radius:6px">A–D · 1–4 · Enter lưu</span>
      </div>
      <div id="els-ev-detail" style="display:none">
      <div id="els-ev-profile" hidden style="font:13px/1.45 system-ui;color:#224d49;padding:8px 10px;background:#e1f2ef;border-radius:10px;margin:5px 0;overflow-wrap:anywhere;max-height:155px;overflow:auto"></div>
      <div class="els-ev-row" style="margin-bottom:5px">
        <span class="els-ev-lbl">Ghi cho:</span>
        <button type="button" class="els-ev-scope active" data-evscope="current">📌 Tiết này</button>
        <button type="button" class="els-ev-scope" data-evscope="prev">⏪ Bài cũ (tiết trước)</button>
      </div>
      <div id="els-ev-lesson-preview" style="font-size:11.5px;color:#146b66;font-weight:700;margin:0 0 6px;padding:3px 7px;background:#e6f5f1;border-radius:6px"></div>
      ${[['reply','Trả lời',EV_REPLY,'ABCD'],['participation','Mức độ tham gia học tập',EV_PART,'1234']].map(([key,label,options,keys])=>`
        <fieldset style="border:0;padding:0;margin:7px 0;min-width:0">
         <legend style="font-size:12px;font-weight:750;color:#254a45;margin-bottom:4px">${label}</legend>
         <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px">
          ${options.map((v,i)=>`<button type="button" class="els-ev-chip" data-evk="${key}" data-evv="${v}" style="padding:5px 6px;min-height:31px;white-space:normal;border-radius:9px;text-align:left;line-height:1.3"><span style="opacity:.8">${keys[i]} · </span>${v}</button>`).join('')}
         </div>
        </fieldset>`).join('')}
      <div class="els-ev-row">
        <span class="els-ev-lbl">Thuộc bài:</span>
        <button type="button" class="els-ev-chip" data-evk="thuoc" data-evv="Thuộc">✓ Thuộc</button>
        <button type="button" class="els-ev-chip" data-evk="thuoc" data-evv="Chưa">✕ Chưa</button>
      </div>
      <div class="els-ev-row">
        <span class="els-ev-lbl">Đọc bài:</span>
        <button type="button" class="els-ev-chip" data-evk="doc" data-evv="Tốt">✓ Tốt</button>
        <button type="button" class="els-ev-chip" data-evk="doc" data-evv="Cần rèn">~ Cần rèn</button>
        <button type="button" class="els-ev-chip" data-evk="doc" data-evv="Chưa">✕ Chưa</button>
      </div>
      <div class="els-ev-row">
        <span class="els-ev-lbl">Viết bài:</span>
        <button type="button" class="els-ev-chip" data-evk="viet" data-evv="Đầy đủ">✓ Đầy đủ</button>
        <button type="button" class="els-ev-chip" data-evk="viet" data-evv="Thiếu">✕ Thiếu</button>
      </div>
      <div style="display:flex;gap:6px;margin-top:6px">
        <input id="els-ev-note" type="text" maxlength="1800" placeholder="Ghi chú (tùy chọn)" style="flex:1;min-width:0;padding:5px 8px;border:1px solid #b9cbc4;border-radius:7px;font-size:12.5px;background:#fff;color:#1b2d29">
      </div>
      <div style="margin:5px 0;font-size:11.5px;color:#36605d">Chọn lại để bỏ chọn. Phím Backspace xóa lựa chọn trả lời và tham gia khi đang ghi nhanh.</div>
      </div>
      <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;position:sticky;bottom:0;z-index:2;padding:5px 0;background:#f3faf8;border-top:1px solid #c5dfd9">
        <button id="els-ev-next" type="button" class="els-v2-btn" style="padding:6px 10px;font-size:13px;flex:1">Lưu &amp; gọi tiếp</button>
        <button id="els-ev-save" type="button" class="els-v2-btn primary" style="padding:5px 10px;font-size:12.5px">💾 Lưu</button>
      </div>
    </div>
    <label style="font-size:12px;display:flex;align-items:center;gap:6px;color:#4f635e;margin-bottom:6px">
      <input id="els-pk-nodup" type="checkbox" checked> Không gọi trùng học sinh đã gọi trong lượt
    </label>
    <details>
      <summary id="els-pk-sum" style="font-size:13px;cursor:pointer;font-weight:700;color:#187e78">Danh sách lớp ${escHtml(curClass)} (mỗi dòng 1 tên)</summary>
      <textarea id="els-pk-list">${savedText.replace(/</g,'&lt;')}</textarea>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;gap:6px;flex-wrap:wrap">
        <span id="els-pk-count" style="font-size:11.5px;color:#5a6965"></span>
        <span style="display:inline-flex;gap:10px;align-items:center">
          <button id="els-pk-clean-list" type="button" style="border:none;background:none;color:#0f766e;font-size:11.5px;font-weight:700;cursor:pointer;text-decoration:underline" title="Tự bỏ số thứ tự (1., 2.), cột thừa từ Excel và tên trùng">✨ Làm sạch DS</button>
          <button id="els-pk-clear-sample" type="button" style="border:none;background:none;color:#187e78;font-size:11.5px;font-weight:700;cursor:pointer;text-decoration:underline">Xóa tên mẫu / Nhập mới</button>
        </span>
      </div>
    </details>`;
  targetDoc.body.appendChild(pickerPop);

  const clsSel=pickerPop.querySelector('#els-pk-class');
  const stage=pickerPop.querySelector('#els-pk-stage');
  const ta=pickerPop.querySelector('#els-pk-list');
  const sumEl=pickerPop.querySelector('#els-pk-sum');
  const cntEl=pickerPop.querySelector('#els-pk-count');
  const noDup=pickerPop.querySelector('#els-pk-nodup');
  const inlineBox=pickerPop.querySelector('#els-pk-inline-box');
  const evalBox=pickerPop.querySelector('#els-pk-eval');
  const evWho=pickerPop.querySelector('#els-ev-who');
  const evNote=pickerPop.querySelector('#els-ev-note');
  const evDetail=evalBox.querySelector('#els-ev-detail'),evQuick=evalBox.querySelector('#els-ev-quick');
  const evPrivate=evalBox.querySelector('#els-ev-private'),evSave=evalBox.querySelector('#els-ev-save');
  const evNext=evalBox.querySelector('#els-ev-next'),pickMode=pickerPop.querySelector('#els-pk-mode');
  const spinButton=pickerPop.querySelector('#els-pk-spin');
  function hasEntry(){
    return !!(evalState.thuoc||evalState.doc||evalState.viet||evalState.reply||evalState.participation||evNote.value.trim());
  }
  function canDiscard(){
    return !pickedStudent||!hasEntry()||confirm('Lượt hiện tại chưa lưu. Bỏ lượt này và tiếp tục?');
  }
  function refreshQuick(){
    evQuick.textContent=hasEntry()?'Đã chọn · Enter lưu':'A–D · 1–4 · Enter lưu';
  }
  function quickProfile(){
    const host=evalBox.querySelector('#els-ev-profile');
    if(!host)return;
    host.replaceChildren();host.hidden=true;
    if(!pickedStudent||!evalTeacher()||window.ELS_CLASSROOM?.mode!=='real')return;
    const rows=currentEvalRows().filter(x=>x.className===curClass&&x.student===pickedStudent);
    const make=(tag,t)=>{const el=targetDoc.createElement(tag);el.textContent=t;return el;};
    if(!rows.length)host.append(make('strong','Chưa có ghi nhận trước đó'));
    if(rows.length){
      const history=make('details','');
      history.id='els-ev-history';
      history.append(make('summary','Gần đây · '+rows.length+' lượt đã lưu'));
      // Never automatically expose past remarks on a potentially mirrored screen.
      history.open=targetDoc===D&&window.screen?.isExtended===true&&
        !!D.getElementById('classroom')?.hasAttribute('data-ep');
      host.append(history);
      const last=rows[0];
      const text=r=>[r.viDate,r.reply,r.participation,r.thuoc&&'Thuộc bài · '+r.thuoc,r.doc&&'Đọc · '+r.doc,r.viet&&'Viết · '+r.viet,r.note].filter(Boolean).join(' · ');
      history.append(make('div',text(last)));
      if(rows.length>1){
        const more=make('details','');more.append(make('summary','Xem thêm '+Math.min(rows.length-1,2)+' lượt'));
        for(const r of rows.slice(1,3))more.append(make('p',r.lesson+' · '+text(r)));
        history.append(more);
      }
      if(evalSupport(last))history.append(make('div','Gợi ý · Cho thêm thời gian hoặc gợi ý ngắn trước khi hỏi lại.'));
    }
    host.hidden=false;
  }
  function showDetail(open){
    if(open)quickProfile();
    else{
      const profile=evalBox.querySelector('#els-ev-profile');
      profile.replaceChildren();profile.hidden=true;
    }
    evDetail.style.display=open?'block':'none';
    evPrivate.setAttribute('aria-expanded',String(open));
    evPrivate.textContent=open?'Ẩn nhận xét':'Hiện nhận xét';
    refreshQuick();
    if(pickedStudent)evQuick.focus({preventScroll:true});
  }
  evPrivate.onclick=()=>{
    const open=evDetail.style.display==='none';
    if(!open||(pickedStudent&&evalTeacher()))showDetail(open);
  };
  evNote.addEventListener('input',refreshQuick);
  evQuick.onkeydown=e=>{
    if(!pickedStudent||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||!evalTeacher())return;
    const key=e.key.toUpperCase();
    if(!['ENTER','BACKSPACE'].includes(key)&&!/^[1-4A-D]$/.test(key))return;
    e.preventDefault();e.stopPropagation();
    if(e.repeat)return;
    if(key==='ENTER'){evSave.click();return;}
    if(key==='BACKSPACE'){evalState.reply='';evalState.participation='';}
    else if('ABCD'.includes(key))evalState.reply=EV_REPLY['ABCD'.indexOf(key)];
    else evalState.participation=EV_PART[Number(key)-1];
    refreshEvalChips();
  };
  evNext.onclick=()=>{
    if(!pickedStudent)return;
    evSave.click();
    if(!pickedStudent)spinButton.click();
  };


  function hideInlineBox(){inlineBox.style.display='none';inlineBox.innerHTML='';}
  function refreshEvalChips(){
    refreshQuick();
    evalBox.querySelectorAll('.els-ev-chip').forEach(b=>{
      const k=b.dataset.evk,v=b.dataset.evv;
      const active=evalState[k]===v;
      b.setAttribute('aria-pressed',String(active));
      b.classList.toggle('active',active);
      b.classList.toggle('bad',active&&(v==='Chưa'||v==='Thiếu'));
      b.classList.toggle('warn',active&&v==='Cần rèn');
    });
  }
  const evLessonPreview=pickerPop.querySelector('#els-ev-lesson-preview');
  function refreshScopeUI(){
    evalBox.querySelectorAll('.els-ev-scope').forEach(b=>{
      b.classList.toggle('active',b.dataset.evscope===evalState.scope);
    });
    if(evLessonPreview)evLessonPreview.textContent='↳ '+getTargetLessonLabel(evalState.scope);
  }
  evalBox.querySelectorAll('.els-ev-scope').forEach(btn=>btn.onclick=()=>{
    evalState.scope=btn.dataset.evscope||'current';
    window.ELS_PLAY_SFX?.('tap');
    refreshScopeUI();
  });

  function openEvalFor(name){
    pickedStudent=name;
    evalState.thuoc='';evalState.doc='';evalState.viet='';evalState.reply='';evalState.participation='';evalState.scope='current';
    evNote.value='';
    evWho.textContent='Ghi nhận: '+name;
    evalBox.style.display='block';
    refreshScopeUI();
    showDetail(true);
    refreshEvalChips();
    // Scroll inside the picker only. Leave the lesson and the TV position alone.
    if(pickerPop.clientHeight&&evalBox.getBoundingClientRect().bottom>pickerPop.getBoundingClientRect().bottom){
      const top=evalBox.getBoundingClientRect().top-pickerPop.getBoundingClientRect().top;
      pickerPop.scrollTop+=Math.max(0,top-6);
    }
  }

  evalBox.querySelectorAll('.els-ev-chip').forEach(btn=>btn.onclick=()=>{
    const k=btn.dataset.evk,v=btn.dataset.evv;
    evalState[k]=(evalState[k]===v)?'':v;
    window.ELS_PLAY_SFX?.('tap');
    refreshEvalChips();
  });

  pickerPop.querySelector('#els-ev-save').onclick=()=>{
    if(!pickedStudent){window.ELS_TOAST('Hãy bấm Quay chọn HS trước khi lưu ghi nhận!','warn');return;}
    const lessonTxt=getTargetLessonLabel(evalState.scope);
    const now=new Date();
    if(!evalTeacher())return;
    if(window.ELS_CLASSROOM&&window.ELS_CLASSROOM.mode!=='real'){window.ELS_TOAST('Xem thử không lưu vào sổ lớp.','info');return;}
    if(window.ELS_CLASSROOM&&curClass!==window.ELS_CLASSROOM.getActive()){window.ELS_TOAST('Chọn đúng lớp đang dạy trước khi lưu.','warn');return;}
    if(!hasEntry()){window.ELS_TOAST('Chọn ít nhất một tiêu chí hoặc ghi chú.','warn');return;}
    try{addClassEvalLog({
      isoDate:getIsoDateStr(now),
      viDate:getViDateStr(now),
      enDate:getEnglishBoardDate(now),
      className:curClass,
      student:pickedStudent,
      ...window.ELS_CLASSROOM?.evalTag?.(curClass),
      lesson:lessonTxt,
      thuoc:evalState.thuoc,
      doc:evalState.doc,
      viet:evalState.viet,
      reply:evalState.reply,participation:evalState.participation,
      note:evNote.value.trim()
    });}catch{window.ELS_TOAST('Không lưu được ghi nhận. Kiểm tra bộ nhớ máy.','warn');return;}
    window.ELS_PLAY_SFX?.('correct');
    window.ELS_CLASSROOM?.refreshReview?.();
    window.ELS_TOAST(`💾 Đã lưu ghi nhận cho ${pickedStudent} (Lớp ${curClass})!`,'ok',2800);
    pickedStudent='';evalBox.style.display='none';
    showDetail(false);evNote.value='';pickerPop.scrollTop=0;
  };

  pickerPop.querySelector('#els-pk-open-log').onclick=()=>{
    if(!canDiscard())return;
    window.ELS_OPEN_CLASS_LOG(curClass);
  };

  function cancelPickerSpin(){if(pickerSpinTimer!==null){clearInterval(pickerSpinTimer);pickerSpinTimer=null;}stage.classList.remove('spinning');pickedStudent='';const btn=pickerPop?.querySelector('#els-pk-spin');if(btn)btn.disabled=false;}
  function rebuildSelect(targetClass){
    cancelPickerSpin();
    classes=getPickerClassOptions();
    if(targetClass&&!classes.includes(targetClass)){
      classes.unshift(targetClass);
    }
    curClass=targetClass&&classes.includes(targetClass)?targetClass:(classes[0]||'7A1');
    clsSel.innerHTML=classes.map(c=>`<option value="${escHtml(c)}"${c===curClass?' selected':''}>Lớp ${escHtml(c)}</option>`).join('');
    setCurrentPickerClass(curClass);
    ta.value=getRosterForClass(curClass);
    stage.textContent=`Bấm Quay để chọn (Lớp ${curClass})`;
    evalBox.style.display='none';
    updateCount();
  }

  function updateCount(){
    const list=ta.value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
    const called=getPickedSetForClass(curClass).size;
    sumEl.textContent=`Danh sách lớp ${curClass} (mỗi dòng 1 tên)`;
    cntEl.textContent=`Sĩ số: ${list.length} HS · Đã gọi lượt này: ${called}`;
  }

  function switchClass(nextCls){
    cancelPickerSpin();
    curClass=nextCls;
    setCurrentPickerClass(curClass);
    if(![...clsSel.options].some(o=>o.value===curClass)){
      const opt=targetDoc.createElement('option');
      opt.value=curClass;
      opt.textContent='Lớp '+curClass;
      clsSel.appendChild(opt);
    }
    clsSel.value=curClass;
    ta.value=getRosterForClass(curClass);
    stage.textContent=`Bấm Quay để chọn (Lớp ${curClass})`;
    evalBox.style.display='none';
    hideInlineBox();
    updateCount();
  }

  updateCount();

  clsSel.addEventListener('change',()=>{if(!canDiscard()){clsSel.value=curClass;return;}switchClass(clsSel.value);});

  pickerPop.querySelector('#els-pk-add-cls').onclick=()=>{
    inlineBox.style.display='flex';
    inlineBox.innerHTML=`<input id="els-pk-new-cls" type="text" placeholder="Tên lớp (VD: 7A4, 7B1)" style="flex:1;min-width:110px;padding:5px 8px;border:1px solid #b9cbc4;border-radius:7px;font-size:12.5px;background:#fff;color:#1b2d29">
      <button id="els-pk-new-ok" type="button" class="els-v2-btn primary" style="padding:5px 9px;font-size:12px">Thêm</button>
      <button id="els-pk-new-no" type="button" class="els-v2-btn" style="padding:5px 8px;font-size:12px">Hủy</button>`;
    const inp=inlineBox.querySelector('#els-pk-new-cls');
    const doAdd=()=>{
      const clean=(inp.value||'').trim();
      if(!clean)return;
      setRosterForClass(clean, getRosterForClass(clean));
      switchClass(clean);
      window.ELS_TOAST(`Đã chuyển sang danh sách lớp ${clean}!`,'ok',2200);
    };
    inlineBox.querySelector('#els-pk-new-ok').onclick=doAdd;
    inlineBox.querySelector('#els-pk-new-no').onclick=hideInlineBox;
    inp.addEventListener('keydown',ev=>{if(ev.key==='Enter')doAdd();else if(ev.key==='Escape')hideInlineBox();});
    inp.focus();
  };

  pickerPop.querySelector('#els-pk-del-cls').onclick=()=>{
    const target=clsSel.value||curClass;
    if(!target)return;
    inlineBox.style.display='flex';
    inlineBox.innerHTML=`<span style="flex:1;font-size:12px;color:#991b1b;font-weight:700">Xóa lớp ${target.replace(/</g,'&lt;')} và danh sách?</span>
      <button id="els-pk-del-ok" type="button" class="els-v2-btn" style="padding:5px 9px;font-size:12px;background:#dc2626;color:#fff;border-color:#b91c1c">Xóa</button>
      <button id="els-pk-del-no" type="button" class="els-v2-btn" style="padding:5px 8px;font-size:12px">Hủy</button>`;
    inlineBox.querySelector('#els-pk-del-ok').onclick=()=>{
      deleteRosterForClass(target);
      const nextList=getPickerClassOptions();
      const nextCls=nextList[0]||'7A1';
      setRosterForClass(nextCls, getRosterForClass(nextCls));
      hideInlineBox();
      rebuildSelect(nextCls);
      window.ELS_TOAST(`Đã xóa lớp ${target} và chuyển sang lớp ${nextCls}!`,'info',2600);
    };
    inlineBox.querySelector('#els-pk-del-no').onclick=hideInlineBox;
  };

  pickerPop.querySelector('#els-pk-clear-sample').onclick=()=>{
    cancelPickerSpin();
    ta.value='';
    setRosterForClass(curClass,'');
    getPickedSetForClass(curClass).clear();
    stage.textContent=`Đã xóa danh sách lớp ${curClass}`;
    evalBox.style.display='none';
    ta.focus();
    updateCount();
  };

  function cleanRosterText(raw){
    const seen=new Set();
    const out=[];
    String(raw||'').split(/\r?\n/).forEach(line=>{
      let s=line.trim();
      if(!s)return;
      if(s.includes('\t')){
        const cols=s.split('\t').map(c=>c.trim()).filter(Boolean);
        const nameCol=cols.find(c=>/[A-Za-zÀ-ỹ]{2,}/.test(c)&&!/^(stt|họ.*tên|lớp|điểm|ghi chú)$/i.test(c));
        s=nameCol||'';
      }
      s=s.replace(/^\d{1,3}\s*[\.)\-–:]\s*/,'').replace(/^\d{1,3}\s+(?=[A-Za-zÀ-ỹ])/,'').trim();
      if(!s||/^(stt|họ và tên|họ tên|danh sách|tên học sinh)$/i.test(s))return;
      const key=s.toLowerCase();
      if(!seen.has(key)){seen.add(key);out.push(s);}
    });
    return out.join('\n');
  }

  ta.addEventListener('paste',ev=>{
    const clip=(ev.clipboardData||window.clipboardData)?.getData('text');
    if(!clip)return;
    if(/\t|^\s*\d+[\.)\-\s]/m.test(clip)){
      ev.preventDefault();
      const cleaned=cleanRosterText(clip);
      ta.value=cleaned;
      setRosterForClass(curClass,cleaned);
      updateCount();
      window.ELS_TOAST(`✨ Đã tự làm sạch ${cleaned?cleaned.split('\n').length:0} tên học sinh dán từ Excel/Word!`,'ok',2600);
    }
  });

  pickerPop.querySelector('#els-pk-clean-list')?.addEventListener('click',()=>{
    const cleaned=cleanRosterText(ta.value);
    ta.value=cleaned;
    setRosterForClass(curClass,cleaned);
    updateCount();
    window.ELS_TOAST(`✨ Đã làm sạch danh sách còn ${cleaned?cleaned.split('\n').length:0} học sinh!`,'ok',2400);
  });

  ta.addEventListener('input',()=>{
    setRosterForClass(curClass,ta.value);
    updateCount();
  });

  pickerPop.querySelector('#els-pk-x').onclick=()=>{if(canDiscard())closePickerPop();};

  pickerPop.querySelector('#els-pk-reset').onclick=()=>{
    if(!canDiscard())return;
    cancelPickerSpin();
    getPickedSetForClass(curClass).clear();
    stage.textContent=`Đã đặt lại vòng mới (Lớp ${curClass})`;
    evalBox.style.display='none';
    updateCount();
    window.ELS_TOAST(`Đã xóa lịch sử gọi tên lớp ${curClass} trong lượt này!`,'info',2000);
  };

  pickerPop.querySelector('#els-pk-spin').onclick=()=>{
    if(pickerSpinTimer!==null||!evalTeacher()||!canDiscard())return;
    pickedStudent='';
    const names=ta.value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
    if(!names.length){
      window.ELS_TOAST(`Lớp ${curClass} chưa có tên học sinh. Hãy dán danh sách vào ô bên dưới!`,'warn',3400);
      return;
    }
    const calledSet=getPickedSetForClass(curClass);
    let pool=noDup.checked?names.filter(n=>!calledSet.has(n)):names;
    if(!pool.length){
      calledSet.clear();
      pool=names;
      window.ELS_TOAST(`Đã gọi hết lớp ${curClass}, bắt đầu vòng mới!`,'info',2200);
    }
    pool=evalPool(pool,curClass,pickMode.value);
    showDetail(false);
    pickerPop.scrollTop=0;
    evalBox.style.display='none';
    stage.classList.add('spinning');
    let ticks=0;
    const spinClass=curClass,spinPanel=pickerPop,spinBtn=pickerPop.querySelector('#els-pk-spin');spinBtn.disabled=true;
    pickerSpinTimer=setInterval(()=>{
      if(pickerPop!==spinPanel||curClass!==spinClass||!evalTeacher()){cancelPickerSpin();return;}
      stage.textContent=names[Math.floor(Math.random()*names.length)];
      classroomDisplayName?.(stage.textContent,false);
      ticks++;
      if(ticks>=16){
        clearInterval(pickerSpinTimer);pickerSpinTimer=null;spinBtn.disabled=false;
        const winner=pool[Math.floor(Math.random()*pool.length)];
        if(noDup.checked)calledSet.add(winner);
        stage.classList.remove('spinning');
        stage.textContent='🎉 '+winner;
        classroomDisplayName?.(winner,true);
        updateCount();
        openEvalFor(winner);
        playBeep();
      }
    },65);
  };
}

// Chèn nút Gọi tên cạnh nút Hẹn giờ
const _origInitTeacher=initTeacherTools;
function attachPickerBtn(){
  if(D.body.dataset.audience!=='teacher')return;
  const nav=D.querySelector('#classroom .simple-nav');
  if(!nav||nav.querySelector('#els-btn-picker'))return;
  const pkBtn=D.createElement('button');
  pkBtn.id='els-btn-picker';
  pkBtn.className='els-ttool';
  pkBtn.textContent='🎲 Gọi tên';
  pkBtn.title='Quay chọn ngẫu nhiên học sinh theo từng lớp';
  pkBtn.onclick=togglePickerPop;
  const tm=nav.querySelector('#els-btn-timer');
  if(tm)tm.insertAdjacentElement('afterend',pkBtn);
  else nav.appendChild(pkBtn);
}
if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',attachPickerBtn);
else setTimeout(attachPickerBtn,50);


/* ========== 13. SERVICE WORKER + NHÃN TRẠNG THÁI MẠNG + TẢI SẴN HỌC NGOẠI TUYẾN (V3) ========== */
const MODULE_CACHE_NAME='els7-modules-v4-hub';
const IS_WEB_MODE=/^https?:$/i.test(location.protocol);

if(IS_WEB_MODE&&'serviceWorker' in navigator){
  navigator.serviceWorker.register('../sw.js').catch(()=>{});
}

function getUnitAssets(u){
  const isRev=!!u.review;
  const num=isRev?u.review:u.n;
  const slug=(isRev?'review':'unit')+num;
  return [
    new URL('units/'+slug+'.html',location.href).href,
    new URL('modules/'+slug+'.js',location.href).href
  ];
}

async function isUnitCached(u){
  if(!IS_WEB_MODE)return true;
  if(!('caches' in window))return false;
  try{
    const cache=await caches.open(MODULE_CACHE_NAME);
    const urls=getUnitAssets(u);
    const m=await Promise.all(urls.map(url=>cache.match(url,{ignoreSearch:true})));
    return m.every(Boolean);
  }catch{return false;}
}

async function cacheUnitAssets(u,refresh=false){
  if(!IS_WEB_MODE||!('caches' in window))return true;
  const cache=await caches.open(MODULE_CACHE_NAME);
  const urls=getUnitAssets(u);
  for(const url of urls){
    const hit=await cache.match(url,{ignoreSearch:true});
    if(refresh||!hit){
      const res=await fetch(refresh?url+'?els_refresh='+Date.now():url,{cache:'no-cache'});
      if(!res.ok)throw new Error('HTTP '+res.status);
      await cache.put(url,res);
    }
  }
  return true;
}

async function uncacheUnitAssets(u){
  if(!IS_WEB_MODE||!('caches' in window))return;
  const cache=await caches.open(MODULE_CACHE_NAME);
  for(const url of getUnitAssets(u)){
    await cache.delete(url,{ignoreSearch:true});
  }
}

async function getCachedUnitSet(cfg){
  const set=new Set();
  if(!IS_WEB_MODE){cfg.forEach(u=>set.add(u.n));return set;}
  if(!('caches' in window))return set;
  try{
    const cache=await caches.open(MODULE_CACHE_NAME);
    await Promise.all(cfg.map(async u=>{
      const urls=getUnitAssets(u);
      const hits=await Promise.all(urls.map(url=>cache.match(url,{ignoreSearch:true})));
      if(hits.every(Boolean))set.add(u.n);
    }));
  }catch{}
  return set;
}

/* Nhãn trạng thái mạng trên thanh Header */
let netPillEl=null;
function ensureNetBadge(){
  const bar=D.querySelector('header.top .wrap > .row');
  if(!bar)return null;
  if(!netPillEl||!D.body.contains(netPillEl)){
    netPillEl=D.createElement('button');
    netPillEl.type='button';
    netPillEl.id='els-net-pill';
    netPillEl.className='els-net-pill online';
    netPillEl.onclick=()=>{
      const qLen=pendingCount();
      if(qLen>0){
        if(navigator.onLine)window.ELS_SYNC_QUEUE(false);
        else window.ELS_TOAST(`Đang ngoại tuyến · Có ${qLen} bài trong hàng đợi, sẽ tự gửi Google Sheets ngay khi có mạng!`,'warn',4200);
      }else if(IS_WEB_MODE){
        window.ELS_OPEN_OFFLINE_MANAGER();
      }else{
        window.ELS_TOAST(navigator.onLine?'Đang trực tuyến (mở từ máy tính). Toàn bộ 97 tiết luôn sẵn sàng ngoại tuyến!':'Đang ngoại tuyến (mở từ máy tính). Toàn bộ 97 tiết vẫn chạy bình thường!','info',3600);
      }
    };
    bar.insertBefore(netPillEl,bar.firstChild);
  }
  return netPillEl;
}

window.ELS_UPDATE_NET_BADGE=(syncing=false)=>{
  const el=ensureNetBadge();
  if(!el)return;
  let qLen=0;try{qLen=roleQueue().length;}catch{el.className='els-net-pill offline';el.textContent='⚠️ Hàng đợi cần kiểm tra';return;}
  const online=navigator.onLine;
  el.classList.remove('online','offline','syncing');
  if(syncing){
    el.classList.add('syncing');
    el.textContent=`🔄 Đang đồng bộ (${qLen})`;
    el.title='Đang gửi các kết quả chờ lên Google Sheets…';
  }else if(online){
    el.classList.add('online');
    el.textContent=qLen?`🟢 Trực tuyến · Gửi ngay (${qLen})`:(IS_WEB_MODE?'🟢 Trực tuyến':'🟢 Trực tuyến · Bản máy');
    el.title=qLen?'Bấm để đồng bộ ngay các kết quả chờ lên Google Sheets':'Kết nối mạng ổn định. Bấm để quản lý học ngoại tuyến.';
  }else{
    el.classList.add('offline');
    el.textContent=qLen?`🟠 Ngoại tuyến · Chờ gửi (${qLen})`:'🟠 Ngoại tuyến · Lưu trên máy';
    el.title='Đang mất mạng. Kết quả chờ trên máy; sẽ thử đồng bộ khi có mạng và đủ quyền.';
  }
};

window.addEventListener('online',()=>{
  window.ELS_UPDATE_NET_BADGE(false);
  window.ELS_TOAST('🟢 Đã có mạng trở lại!','ok',2400);
  setTimeout(()=>window.ELS_SYNC_QUEUE(true),600);
});
window.addEventListener('offline',()=>{
  window.ELS_UPDATE_NET_BADGE(false);
  window.ELS_TOAST('🟠 Đã chuyển sang chế độ Ngoại tuyến — bài học đã lưu vẫn chạy bình thường!','warn',3800);
});

if(D.readyState==='loading'){
  D.addEventListener('DOMContentLoaded',()=>{
    window.ELS_UPDATE_NET_BADGE(false);
    if(navigator.onLine&&pendingCount())setTimeout(()=>window.ELS_SYNC_QUEUE(true),1500);
  });
}else{
  window.ELS_UPDATE_NET_BADGE(false);
  if(navigator.onLine&&pendingCount())setTimeout(()=>window.ELS_SYNC_QUEUE(true),1500);
}

/* Trình quản lý tải sẵn học ngoại tuyến (Dialog) */
window.ELS_OPEN_OFFLINE_MANAGER=async()=>{
  const br=window.ELS_BRIDGE;
  if(!br)return;
  const cfg=br.getConfig().slice().sort((a,b)=>(a.order||a.n)-(b.order||b.n));
  if(!IS_WEB_MODE){
    window.ELS_TOAST('💾 Bạn đang mở bản giải nén trực tiếp trên máy tính — toàn bộ 97 tiết đã sẵn sàng ngoại tuyến 100%!','ok',4200);
    return;
  }
  if(!('caches' in window)){
    window.ELS_TOAST('Trình duyệt này chưa hỗ trợ lưu đệm ngoại tuyến (cần chạy qua HTTPS).','warn',4000);
    return;
  }

  const dlg=D.createElement('dialog');
  dlg.className='els-v2-dlg';
  let busy=false;

  const closeDlg=()=>{if(busy)return;dlg.close();dlg.remove();window.ELS_ENHANCE_HOME_V2_REFRESH?.();};

  async function renderModal(){
    const cachedSet=await getCachedUnitSet(cfg);
    let quotaTxt='';
    try{
      if(navigator.storage?.estimate){
        const est=await navigator.storage.estimate();
        const usedMB=((est.usage||0)/1048576).toFixed(1);
        quotaTxt=` · Bộ nhớ đã dùng: ~${usedMB} MB`;
      }
    }catch{}

    dlg.innerHTML=`<div class="els-dlg-head">
        <h3>📥 Tải sẵn học ngoại tuyến (${cachedSet.size}/${cfg.length} bài)</h3>
        <button class="els-dlg-close">×</button>
      </div>
      <div class="els-dlg-body">
        <p style="margin:0 0 10px;font-size:14px;color:#4f635e">
          Tải sẵn các Unit bạn sắp dạy hoặc ôn tập để <strong>không bị gián đoạn khi mất mạng</strong>. Mở bài nào trên web hệ thống cũng tự lưu bài đó.${quotaTxt}
        </p>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px">
          <button id="els-off-hk1" class="els-v2-btn primary">📥 Tải sẵn HKI (8 bài)</button>
          <button id="els-off-hk2" class="els-v2-btn primary">📥 Tải sẵn HKII (8 bài)</button>
          <button id="els-off-all" class="els-v2-btn">📥 Tải cả năm (16 bài)</button>
          <button id="els-off-refresh" class="els-v2-btn">↻ Cập nhật các bài đã tải</button>
          <button id="els-off-clear" class="els-v2-btn" style="color:#991b1b">🗑 Xóa đệm</button>
        </div>
        <div id="els-off-status" style="font-size:13px;font-weight:700;color:#187e78;min-height:18px"></div>
        <div class="els-off-prog" id="els-off-prog" hidden><div class="els-off-prog-fill" id="els-off-fill"></div></div>
        <div id="els-off-list"></div>
      </div>`;

    dlg.querySelector('.els-dlg-close').onclick=closeDlg;
    const statusEl=dlg.querySelector('#els-off-status');
    const progWrap=dlg.querySelector('#els-off-prog');
    const progFill=dlg.querySelector('#els-off-fill');
    const listEl=dlg.querySelector('#els-off-list');

    async function batchDownload(targets,label,refresh=false){
      if(busy)return;
      if(!navigator.onLine){window.ELS_TOAST('Cần có kết nối mạng để tải sẵn bài học!','warn');return;}
      busy=true;
      progWrap.hidden=false;
      let done=0,ok=0;
      for(const u of targets){
        statusEl.textContent=`Đang tải ${br.shortLabel(u.n)} (${done+1}/${targets.length})…`;
        progFill.style.width=Math.round((done/targets.length)*100)+'%';
        try{await cacheUnitAssets(u,refresh);ok++;}catch{}
        done++;
      }
      progFill.style.width='100%';
      busy=false;
      window.ELS_TOAST(`Đã tải sẵn ${ok}/${targets.length} bài (${label}) để học ngoại tuyến! 📥`,'ok',3600);
      await renderModal();
    }

    dlg.querySelector('#els-off-hk1').onclick=()=>batchDownload(cfg.filter(u=>(u.semester||'hk1')==='hk1'),'HKI');
    dlg.querySelector('#els-off-hk2').onclick=()=>batchDownload(cfg.filter(u=>u.semester==='hk2'),'HKII');
    dlg.querySelector('#els-off-all').onclick=()=>batchDownload(cfg,'Cả năm');
    dlg.querySelector('#els-off-refresh').onclick=()=>{const targets=cfg.filter(u=>cachedSet.has(u.n));if(!targets.length){window.ELS_TOAST('Chưa có bài tải sẵn.','info');return;}batchDownload(targets,'Cập nhật học liệu',true);};
    dlg.querySelector('#els-off-clear').onclick=async()=>{
      if(busy||!confirm('Xóa toàn bộ học liệu đã tải ngoại tuyến? Tiến độ học và sổ ghi nhận vẫn được giữ.'))return;
      await caches.delete(MODULE_CACHE_NAME);
      window.ELS_TOAST('Đã xóa bộ nhớ đệm các bài học ngoại tuyến!','info',2600);
      await renderModal();
    };

    cfg.forEach(u=>{
      const cached=cachedSet.has(u.n);
      const row=D.createElement('div');
      row.className='els-off-row'+(cached?' cached':'');
      row.innerHTML=`<div>
          <strong style="font-size:14px">${br.shortLabel(u.n)}: ${u.title||''}</strong>
          <div style="font-size:12px;color:#5a6965">${u.semester==='hk2'?'Học kỳ II':'Học kỳ I'} · ${u.lessons.length} tiết · ${cached?'<span style="color:#16794c;font-weight:700">✓ Đã sẵn sàng ngoại tuyến</span>':'Chưa tải sẵn'}</div>
        </div>`;
      const btn=D.createElement('button');
      btn.type='button';
      btn.className='els-v2-btn'+(cached?'':' primary');
      btn.style.padding='6px 11px';
      btn.style.fontSize='13px';
      btn.textContent=cached?'Xóa':'📥 Tải';
      btn.onclick=async()=>{
        if(busy)return;
        if(cached){
          await uncacheUnitAssets(u);
          window.ELS_TOAST(`Đã gỡ bộ nhớ đệm ${br.shortLabel(u.n)}.`,'info',2000);
          await renderModal();
        }else{
          await batchDownload([u],br.shortLabel(u.n));
        }
      };
      row.appendChild(btn);
      listEl.appendChild(row);
    });
  }

  D.body.appendChild(dlg);
  await renderModal();
  dlg.showModal();
};

/* Gắn nút "Tải sẵn học ngoại tuyến" lên trang chủ & từng thẻ Unit */
const _origEnhanceHomeV2=window.ELS_ENHANCE_HOME;
window.ELS_ENHANCE_HOME=()=>{
  _origEnhanceHomeV2?.();
  window.ELS_UPDATE_NET_BADGE?.(false);
  const br=window.ELS_BRIDGE;
  if(!br)return;
  const root=D.getElementById('home-page');
  const actRow=root?.querySelector('.els-v2-actions');
  const cfgAll=br.getConfig();
  const S=br.getState(),sem=S.semester||'hk1';
  const cfgVis=cfgAll.filter(x=>sem==='all'||(x.semester||'hk1')===sem).sort((a,b)=>(a.order||a.n)-(b.order||b.n));

  if(actRow&&!actRow.querySelector('#els-btn-offline-mgr')){
    const bOff=D.createElement('button');
    bOff.id='els-btn-offline-mgr';
    bOff.className='els-v2-btn';
    bOff.textContent=IS_WEB_MODE?'📥 Tải sẵn học ngoại tuyến':'💾 Bản ngoại tuyến (16/16 bài)';
    bOff.onclick=()=>window.ELS_OPEN_OFFLINE_MANAGER();
    actRow.appendChild(bOff);

    if(IS_WEB_MODE){
      getCachedUnitSet(cfgAll).then(set=>{
        bOff.textContent=`📥 Tải sẵn học ngoại tuyến (${set.size}/${cfgAll.length} bài)`;
      });
    }
  }

  // Nút tải nhanh trên từng thẻ Unit khi chạy bản Web
  if(IS_WEB_MODE&&('caches' in window)){
    const cards=root?.querySelectorAll('#home-page .unit')||[];
    getCachedUnitSet(cfgVis).then(cachedSet=>{
      cards.forEach((card,idx)=>{
        const u=cfgVis[idx];
        if(!u||card.querySelector('.els-unit-off-btn'))return;
        const cached=cachedSet.has(u.n);
        const ub=D.createElement('button');
        ub.type='button';
        ub.className='els-unit-off-btn'+(cached?' cached':'');
        ub.textContent=cached?'✓ Đã lưu ngoại tuyến':'📥 Lưu bài này học offline';
        ub.onclick=async()=>{
          if(ub.classList.contains('cached')){
            window.ELS_TOAST(`${br.shortLabel(u.n)} đã lưu sẵn trên máy, mất mạng vẫn mở bình thường!`,'ok',2600);
            return;
          }
          if(!navigator.onLine){window.ELS_TOAST('Cần có mạng để tải sẵn bài này!','warn');return;}
          ub.disabled=true;
          ub.textContent='⏳ Đang tải về máy…';
          try{
            await cacheUnitAssets(u);
            ub.classList.add('cached');
            ub.textContent='✓ Đã lưu ngoại tuyến';
            window.ELS_TOAST(`Đã lưu ${br.shortLabel(u.n)} để học không cần mạng! 📥`,'ok',2800);
            const mgrBtn=D.getElementById('els-btn-offline-mgr');
            if(mgrBtn){
              const s2=await getCachedUnitSet(cfgAll);
              mgrBtn.textContent=`📥 Tải sẵn học ngoại tuyến (${s2.size}/${cfgAll.length} bài)`;
            }
          }catch{
            ub.textContent='📥 Thử tải lại offline';
            window.ELS_TOAST('Tải bài chưa thành công, hãy kiểm tra kết nối mạng.','err');
          }finally{
            ub.disabled=false;
          }
        };
        card.appendChild(ub);
      });
    });
  }
};
window.ELS_ENHANCE_HOME_V2_REFRESH=()=>window.ELS_ENHANCE_HOME?.();


(function injectPronunciationChoiceSpeaker(){
  function sanitizeSpeechText(raw){
    return String(raw||'')
      .replace(/[🔊🔈🔉]/g,' ')
      .replace(/\b(speaker|loa)\b/gi,' ')
      .replace(/^[A-Ea-e][\.\)]\s*/,'')
      .replace(/\s+/g,' ')
      .trim();
  }

  function patchSpeechWindow(win){
    if(!win||!win.speechSynthesis||win.speechSynthesis._elsSpeakerPatched)return;
    try{
      const origSpeak=win.speechSynthesis.speak.bind(win.speechSynthesis);
      win.speechSynthesis.speak=function(utt){
        if(utt&&typeof utt.text==='string'){
          const cleaned=sanitizeSpeechText(utt.text);
          if(!cleaned)return;
          utt.text=cleaned;
        }
        return origSpeak(utt);
      };
      win.speechSynthesis._elsSpeakerPatched=true;
    }catch{}
  }

  patchSpeechWindow(window);

  function enhanceDoc(doc){
    if(!doc||!doc.body)return;
    const win=doc.defaultView;
    if(win)patchSpeechWindow(win);

    if(!doc.body.dataset.elsPronunSpkReady){
      doc.body.dataset.elsPronunSpkReady='1';

      const st=doc.createElement('style');
      st.textContent=`
        .els-pchoice-spk{
          display:inline-flex;align-items:center;justify-content:center;
          width:22px;height:22px;margin-left:6px;padding:0;
          border-radius:6px;border:1px solid #b9cbc4;
          background:#f2f8f6;color:#187e78;font-size:12px;
          cursor:pointer;vertical-align:middle;line-height:1;
          transition:background .15s,color .15s;
        }
        .els-pchoice-spk:hover{background:#187e78;color:#fff;border-color:#187e78}
        .els-pchoice-spk.speaking{background:#d97706;color:#fff;border-color:#b45309}
      `;
      (doc.head||doc.body).appendChild(st);
    }

    function speakWord(text,btn){
      const clean=sanitizeSpeechText(text);
      if(!clean)return;
      try{
        const targetWin=(win&&win.speechSynthesis)?win:window;
        if(!('speechSynthesis' in targetWin))return;
        patchSpeechWindow(targetWin);
        targetWin.speechSynthesis.cancel();
        const Utter=targetWin.SpeechSynthesisUtterance||window.SpeechSynthesisUtterance;
        const u=new Utter(clean);
        const voices=targetWin.speechSynthesis.getVoices()||[];
        const enVoices=voices.filter(v=>/^en[-_]/i.test(v.lang));
        const best=enVoices.find(v=>/^en[-_]gb/i.test(v.lang))||enVoices.find(v=>/en[-_](gb|us)/i.test(v.lang)&&/natural|neural|google|samantha|daniel|karen|aria/i.test(v.name))
          ||enVoices.find(v=>/en[-_](gb|us)/i.test(v.lang))
          ||enVoices[0];
        if(best)u.voice=best;
        u.lang=best?.lang||'en-GB';
        u.rate=0.9;
        doc.querySelectorAll('.els-pchoice-spk.speaking').forEach(x=>x.classList.remove('speaking'));
        if(btn)btn.classList.add('speaking');
        u.onend=()=>{if(btn)btn.classList.remove('speaking');};
        u.onerror=()=>{if(btn)btn.classList.remove('speaking');};
        targetWin.speechSynthesis.speak(u);
      }catch{}
    }

    function extractPureWord(item){
      const clone=item.cloneNode(true);
      clone.querySelectorAll('.els-pchoice-spk,button,svg,img').forEach(x=>x.remove());
      const cleaned=sanitizeSpeechText(clone.textContent||'');
      const m=cleaned.match(/^([A-Za-z][A-Za-z'\-]*)/);
      return m?m[1].trim():cleaned;
    }

    function isInsidePronunciation(el){
      let cur=el;
      while(cur&&cur!==doc.body){
        if(cur.hasAttribute?.('hidden')||cur.style?.display==='none')return false;
        const id=(cur.id||'').toLowerCase();
        const cls=(typeof cur.className==='string'?cur.className:'').toLowerCase();
        if(/pronun/.test(id)||/pronun/.test(cls))return true;
        const heading=cur.querySelector?.(':scope > h1, :scope > h2, :scope > h3, :scope > h4, :scope > .section-title, :scope > .panel-title');
        if(heading&&/pronunciation/i.test(heading.textContent||''))return true;
        cur=cur.parentElement;
      }
      const activeTab=doc.querySelector('[role="tab"][aria-selected="true"], .tab.active, .subtab.active, button.active');
      if(activeTab&&/pronunciation/i.test(activeTab.textContent||'')){
        const parentQ=el.closest('section, article, div, li');
        if(parentQ&&/choose the odd sound|pronunciation/i.test(parentQ.textContent||''))return true;
      }
      return false;
    }

    function decorate(){
      const candidates=doc.querySelectorAll('button,label,[role="radio"],.choice,.option,.btn-choice,span,a');
      candidates.forEach(item=>{
        if(item.classList.contains('els-pchoice-spk'))return;
        if(item.querySelector('.els-pchoice-spk'))return;
        if(item.closest('.els-pchoice-spk'))return;
        const clone=item.cloneNode(true);
        clone.querySelectorAll('.els-pchoice-spk,button').forEach(x=>x.remove());
        const txt=sanitizeSpeechText(clone.textContent||'');
        if(!txt||txt.length>45)return;
        const m=txt.match(/^([A-Za-z][A-Za-z'\-]*)$/);
        if(!m)return;
        if(!isInsidePronunciation(item))return;

        const spk=doc.createElement('span');
        spk.className='els-pchoice-spk';
        spk.title='Nghe từ: '+m[1].trim();
        spk.setAttribute('role','button');
        spk.setAttribute('aria-label',m[1].trim());
        spk.tabIndex=0;
        spk.textContent='🔊';
        const onPlay=(ev)=>{
          ev.preventDefault();
          ev.stopPropagation();
          const pureWord=extractPureWord(item)||m[1].trim();
          speakWord(pureWord,spk);
        };
        spk.addEventListener('click',onPlay);
        spk.addEventListener('keydown',(ev)=>{
          if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();ev.stopPropagation();onPlay(ev);}
        });
        item.appendChild(spk);
      });
    }

    decorate();
    if(!doc.body.dataset.elsPronunObsReady){
      doc.body.dataset.elsPronunObsReady='1';
      let raf=false;
      const mo=new MutationObserver(()=>{
        if(raf)return;
        raf=true;
        requestAnimationFrame(()=>{raf=false;decorate();});
      });
      mo.observe(doc.body,{childList:true,subtree:true});
    }
  }

  registerLessonEnhancer(enhanceDoc);
})();


/* ========== 14. ĐƯỜNG LINK RIÊNG TỪNG TIẾT HỌC (DEEP LINK) + NÚT CHÉP LINK NHANH (GIÁO VIÊN) ========== */
(function initLessonDeepLinkAndShare(){
  const DEFAULT_ONLINE_STUDENT_URL='https://dophuc2407.github.io/english7/he_thong/student.html';
  const STAGE_NAMES=['Warm-up','Explore','Practice','Apply & Check','Wrap-up'];
  let deepLinkConsumed=false;
  let linkPop=null;

  function resolveStudentBaseUrl(){
    if(IS_WEB_MODE){
      try{return new URL('./student.html',location.href).href.split('?')[0].split('#')[0];}catch{}
    }
    return DEFAULT_ONLINE_STUDENT_URL;
  }

  function buildStudentLessonUrl(unitNum,lessonNum,opts={}){
    const base=resolveStudentBaseUrl();
    const params=new URLSearchParams();
    params.set('unit',String(unitNum));
    params.set('lesson',String(lessonNum));
    params.set('assigned',unitNum+'-'+lessonNum);
    if(opts.stage!==undefined&&opts.stage!==null&&Number(opts.stage)>0){
      params.set('stage',String(Number(opts.stage)));
    }
    if(opts.includeSheet&&getTeacherSheetProfile()?.sheetId){
      const sUrl=getSheetUrl();
      if(sUrl&&/^https:\/\/script\.google\.com\//i.test(sUrl)){
        params.set('sheet',sUrl);
      }
      const sId=getTeacherSheetProfile()?.sheetId||'';
      if(sId){
        params.set('sid',sId);
      }
    }
    return `${base}?${params.toString()}`;
  }

  function parseUnitParam(raw,cfg){
    if(raw===null||raw===undefined)return null;
    const s=String(raw).trim().toLowerCase();
    if(!s)return null;
    let num=NaN;
    const revMatch=s.match(/^(?:r|rev|review)[\s\-_]*([1-4])$/);
    if(revMatch){
      num=12+Number(revMatch[1]);
    }else{
      const uMatch=s.match(/^(?:u|unit)?[\s\-_]*(\d+)$/);
      if(uMatch)num=Number(uMatch[1]);
    }
    if(!Number.isFinite(num))return null;
    return cfg.find(x=>x.n===num)||null;
  }

  function parseStageParam(raw){
    if(raw===null||raw===undefined)return 0;
    const s=String(raw).trim().toLowerCase();
    if(!s)return 0;
    if(/^[0-4]$/.test(s))return Number(s);
    if(/^warm/.test(s))return 0;
    if(/^expl/.test(s))return 1;
    if(/^prac/.test(s))return 2;
    if(/^(apply|app|check|quiz)/.test(s))return 3;
    if(/^wrap/.test(s))return 4;
    return 0;
  }

  function getUrlQueryParams(){
    const sp=new URLSearchParams(location.search);
    if(sp.has('unit')||sp.has('u'))return sp;
    if(location.hash&&/[#&?](?:unit|u)=/i.test(location.hash)){
      return new URLSearchParams(location.hash.replace(/^#/,''));
    }
    return sp;
  }

  // Shared lesson links (also old links without a sheet) are single-lesson sessions.
  // A history entry created by the free-study menu remains free on refresh.
  if(D.body.dataset.audience==='student'){
    const p=getUrlQueryParams(),direct=(p.has('unit')||p.has('u'))&&(p.has('lesson')||p.has('l'));
    const fromMenu=history.state?.elsFreeUrl===location.href;
    if(p.has('assigned')||(direct&&(!fromMenu||p.has('sid')||p.has('sheet')))){
      const cfg=JSON.parse(D.getElementById('course-config').textContent);
      const u=parseUnitParam(p.get('unit')??p.get('u'),cfg);
      const raw=p.get('lesson')??p.get('l'),n=Number(raw);
      const valid=!!u&&/^\d+$/.test(raw)&&n>=1&&n<=u.lessons.length&&
        (!p.has('assigned')||p.get('assigned')===u.n+'-'+n);
      window.ELS_ASSIGNED=Object.freeze({unit:valid?u.n:0,lesson:valid?n:0});
      D.head.insertAdjacentHTML('beforeend',window.ELS_TASK_STYLE);
      if(!valid){
        const alert=D.createElement('p');
        alert.className='wrap';alert.setAttribute('role','alert');
        alert.textContent='Liên kết bài được giao không hợp lệ. Em hãy xin lại đường dẫn từ giáo viên.';
        D.body.prepend(alert);
      }else{
        const profile=D.createElement('button');
        profile.textContent='Tên và lớp';profile.onclick=()=>openStudentProfileModal(false);
        D.querySelector('#classroom .simple-nav')?.prepend(profile);
      }
    }
  }

  function syncUrlWithLesson(unitNum,lessonNum){
    if(window.ELS_ASSIGNED)return;
    if(!IS_WEB_MODE)return;
    try{
      const url=new URL(location.href);
      url.searchParams.set('unit',String(unitNum));
      url.searchParams.set('lesson',String(lessonNum));
      url.searchParams.delete('u');
      url.searchParams.delete('l');
      url.searchParams.delete('stage');
      url.searchParams.delete('s');
      history.replaceState(D.body.dataset.audience==='student'?{elsFreeUrl:url.origin+url.pathname+url.search}:null,'',url.pathname+url.search);
    }catch{}
  }

  function clearLessonFromUrl(){
    if(window.ELS_ASSIGNED)return;
    if(!IS_WEB_MODE)return;
    try{
      const url=new URL(location.href);
      let changed=false;
      ['unit','u','lesson','l','stage','s'].forEach(k=>{
        if(url.searchParams.has(k)){url.searchParams.delete(k);changed=true;}
      });
      if(changed)history.replaceState(null,'',url.pathname+(url.search||''));
    }catch{}
  }

  function tryOpenDeepLink(){
    if(window.ELS_ASSIGNED?.unit===0)return true;
    if(deepLinkConsumed)return false;
    const br=window.ELS_BRIDGE;
    if(!br)return false;
    const sp=getUrlQueryParams();
    const rawUnit=sp.get('unit')??sp.get('u');
    if(!rawUnit){
      deepLinkConsumed=true;
      return false;
    }
    const cfg=br.getConfig()||[];
    const unitObj=parseUnitParam(rawUnit,cfg);
    deepLinkConsumed=true;
    if(!unitObj){
      window.ELS_TOAST('Đường link bài học không đúng mã Unit/Review, hệ thống mở trang chủ.','warn',3400);
      clearLessonFromUrl();
      return false;
    }
    const rawLesson=sp.get('lesson')??sp.get('l')??'1';
    const parsedL=parseInt(rawLesson,10);
    const lessonNum=(Number.isFinite(parsedL)&&parsedL>=1&&parsedL<=unitObj.lessons.length)?parsedL:1;
    const stageNum=parseStageParam(sp.get('stage')??sp.get('s'));

    try{
      const S=br.getState();
      if(S){
        S.semester=unitObj.semester||'hk1';
        br.save?.();
      }
    }catch{}

    const mode=br.ROLE==='student'?'self':(br.getState()?.mode||'teacher');
    setTimeout(()=>{
      br.openLesson(unitObj.n,lessonNum,mode,stageNum);
      syncUrlWithLesson(unitObj.n,lessonNum);
      const lName=unitObj.lessons[lessonNum-1]||('Tiết '+lessonNum);
      const stageNote=stageNum>0?` (${STAGE_NAMES[stageNum]||''})`:'';
      window.ELS_TOAST(`Đã mở thẳng ${br.shortLabel(unitObj.n)} · ${lName}${stageNote}! 🎯`,'ok',3200);
    },30);
    return true;
  }

  function closeLinkPop(){
    if(linkPop){linkPop.remove();linkPop=null;}
  }
  registerPopCloser(closeLinkPop);

  function toggleShareLinkPop(){
    if(linkPop){closeLinkPop();return;}
    closeOtherTeacherPops(closeLinkPop);
    const br=window.ELS_BRIDGE;
    const cur=br?.getCurrent?.();
    if(!br||!cur){
      window.ELS_TOAST('Hãy mở một tiết học trước để sao chép link riêng!','warn',2600);
      return;
    }
    const cfg=br.getConfig()||[];
    const unitObj=cfg.find(x=>x.n===cur.unit);
    const lName=unitObj?.lessons?.[cur.lesson-1]||('Tiết '+cur.lesson);
    const label=`${br.shortLabel(cur.unit)} · ${lName}`;
    const hasSheet=!!(getTeacherSheetProfile()?.sheetId&&validGatewayUrl(getSheetUrl()));
    const curStage=Number(cur.stage||0);
    const stageName=STAGE_NAMES[curStage]||'Warm-up';

    linkPop=D.createElement('div');
    linkPop.id='els-link-pop';
    linkPop.className='els-picker-pop';
    linkPop.style.width='min(370px,92vw)';
    linkPop.innerHTML=`
      <div style="display:flex;justify-content:space-between;align-items:center;font-weight:750;font-size:14px;margin-bottom:6px">
        <span>🔗 Link riêng gửi học sinh</span>
        <button id="els-lk-x" type="button" style="border:none;background:none;font-size:18px;cursor:pointer">×</button>
      </div>
      <div style="font-size:13px;font-weight:700;color:#187e78;margin-bottom:8px">${label.replace(/</g,'&lt;')}</div>
      <input id="els-lk-url" type="text" readonly style="width:100%;padding:8px 10px;border:1px solid #b9cbc4;border-radius:8px;font-size:12.5px;background:#f8fbfa;color:#1b2d29;margin-bottom:8px">
      <div style="display:flex;flex-direction:column;gap:5px;margin-bottom:10px;font-size:12.5px;color:#3d524d">
        <label style="display:flex;align-items:center;gap:6px;cursor:pointer">
          <input id="els-lk-stage" type="checkbox"${curStage>0?'':' disabled'}>
          <span>Mở thẳng bước đang chiếu: <strong>${stageName}</strong>${curStage===0?' (mặc định đầu tiết)':''}</span>
        </label>
        <label style="display:flex;align-items:center;gap:6px;cursor:${hasSheet?'pointer':'not-allowed'};opacity:${hasSheet?'1':'0.6'}">
          <input id="els-lk-sheet" type="checkbox"${hasSheet?' checked':' disabled'}>
          <span>Kèm link Google Sheets thu bài${hasSheet?'':' (chưa cài ở nút ☁️ Link thu bài)'}</span>
        </label>
      </div>
      ${!IS_WEB_MODE?'<div style="font-size:11.5px;color:#8a5a00;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:6px 8px;margin-bottom:8px">Đang mở bản máy tính — link tự trỏ về bản trực tuyến GitHub Pages để HS mở được trên điện thoại.</div>':''}
      <div style="display:flex;gap:10px;align-items:center;background:#f4faf8;border:1px solid #cce2dc;border-radius:10px;padding:8px 10px;margin-bottom:9px">
        <canvas id="els-lk-qr" width="96" height="96" style="width:96px;height:96px;background:#fff;border-radius:6px;border:1px solid #d5e4df;flex-shrink:0"></canvas>
        <div style="font-size:12px;color:#35524d;line-height:1.4">
          <div style="font-weight:800;color:#125c58;margin-bottom:3px">📱 Mã QR vào thẳng tiết học</div>
          <div>Học sinh hoặc GV dự giờ quét mã là mở đúng tiết này (tự kèm sổ Google Sheets của bạn).</div>
          <button id="els-lk-qr-big" type="button" class="els-v2-btn" style="margin-top:6px;padding:4px 9px;font-size:12px">🔍 Phóng to QR chiếu lớp</button>
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button id="els-lk-copy" type="button" class="els-v2-btn primary" style="flex:1;justify-content:center">📋 Sao chép link</button>
        <button id="els-lk-zalo" type="button" class="els-v2-btn" style="flex:1;justify-content:center">💬 Chép tin Zalo</button>
      </div>`;
    D.body.appendChild(linkPop);

    const urlInput=linkPop.querySelector('#els-lk-url');
    const stageCb=linkPop.querySelector('#els-lk-stage');
    const sheetCb=linkPop.querySelector('#els-lk-sheet');

    const qrCanvas=linkPop.querySelector('#els-lk-qr');
    function refreshLink(){
      const latest=br.getCurrent?.()||cur;
      const u=buildStudentLessonUrl(latest.unit,latest.lesson,{
        stage:stageCb.checked?Number(latest.stage||0):null,
        includeSheet:sheetCb.checked
      });
      urlInput.value=u;
      try{window.ELS_DRAW_QR?.(qrCanvas,u,96);}catch{}
      return u;
    }

    refreshLink();
    urlInput.addEventListener('click',()=>urlInput.select());
    stageCb.addEventListener('change',refreshLink);
    sheetCb.addEventListener('change',refreshLink);
    linkPop.querySelector('#els-lk-x').onclick=closeLinkPop;
    linkPop.querySelector('#els-lk-qr-big').onclick=()=>{
      const u=refreshLink();
      const qDlg=D.createElement('dialog');
      qDlg.style.cssText='max-width:440px;width:92vw;border:1px solid #cbd9d3;border-radius:18px;padding:20px;text-align:center;font-family:"Segoe UI",system-ui,Arial,sans-serif;color:#143834';
      qDlg.innerHTML=`<h3 style="margin:0 0 6px;font-size:19px;color:#125c58">📱 Quét mã vào thẳng bài học</h3>
        <p style="margin:0 0 12px;font-size:14px;color:#4f635e;font-weight:700">${label}</p>
        <canvas id="els-qr-modal-cv" width="280" height="280" style="width:280px;height:280px;max-width:76vw;height:auto;border:2px solid #d2e4de;border-radius:12px;background:#fff;padding:8px"></canvas>
        <p style="margin:10px 0 14px;font-size:12px;color:#5a6965;word-break:break-all">${u.replace(/</g,'&lt;')}</p>
        <button id="els-qr-modal-close" type="button" style="padding:9px 20px;border-radius:10px;border:none;background:#187e78;color:#fff;font-weight:750;font-size:14.5px;cursor:pointer">Đóng</button>`;
      D.body.appendChild(qDlg);
      try{window.ELS_DRAW_QR?.(qDlg.querySelector('#els-qr-modal-cv'),u,280);}catch{}
      qDlg.querySelector('#els-qr-modal-close').onclick=()=>{qDlg.close();qDlg.remove();};
      qDlg.showModal();
    };

    linkPop.querySelector('#els-lk-copy').onclick=async()=>{
      const u=refreshLink();
      if(await copyTextSafe(u)){
        window.ELS_TOAST(`Đã sao chép link riêng cho ${label}! Dán vào Zalo gửi HS nhé. 🔗`,'ok',3200);
        closeLinkPop();
      }else{
        urlInput.select();
        window.ELS_TOAST('Hãy bấm Ctrl+C để sao chép đường link trong ô.','info',2600);
      }
    };

    linkPop.querySelector('#els-lk-zalo').onclick=async()=>{
      const u=refreshLink();
      const msg=`📘 Tiếng Anh 7 – ${label}\nCác em bấm vào đường link dưới đây để vào thẳng bài học và làm bài tập nhé:\n${u}`;
      if(await copyTextSafe(msg)){
        window.ELS_TOAST(`Đã chép tin nhắn kèm link ${label}! Dán vào nhóm Zalo lớp nhé. 💬`,'ok',3400);
        closeLinkPop();
      }else{
        urlInput.select();
        window.ELS_TOAST('Không thể tự sao chép, vui lòng sao chép thủ công.','warn',2600);
      }
    };
  }

  function attachCopyLinkBtn(){
    if(D.body.dataset.audience!=='teacher')return;
    const nav=D.querySelector('#classroom .simple-nav');
    if(!nav||nav.querySelector('#els-btn-copy-link'))return;
    const btn=D.createElement('button');
    btn.id='els-btn-copy-link';
    btn.type='button';
    btn.className='els-ttool';
    btn.textContent='🔗 Chép link HS';
    btn.title='Học sinh chỉ mở được tiết này trong liên kết được giao';
    btn.onclick=toggleShareLinkPop;
    const sheetBtn=nav.querySelector('#els-btn-sheet-cfg');
    if(sheetBtn)sheetBtn.insertAdjacentElement('afterend',btn);
    else nav.appendChild(btn);
  }

  // Theo dõi chuyển bài / quay về trang chủ để cập nhật thanh địa chỉ URL
  function observeClassroomRoute(){
    const classroom=D.getElementById('classroom');
    const workTitle=D.getElementById('work-title');
    if(classroom&&!classroom.dataset.elsRouteObs){
      classroom.dataset.elsRouteObs='1';
      const syncNow=()=>{
        const br=window.ELS_BRIDGE;
        if(!br)return;
        if(classroom.hidden){
          closeLinkPop();
          if(deepLinkConsumed)clearLessonFromUrl();
        }else{
          const cur=br.getCurrent?.();
          if(cur&&cur.unit&&cur.lesson)syncUrlWithLesson(cur.unit,cur.lesson);
        }
      };
      new MutationObserver(syncNow).observe(classroom,{attributes:true,attributeFilter:['hidden']});
      if(workTitle)new MutationObserver(syncNow).observe(workTitle,{childList:true,characterData:true,subtree:true});
    }
  }

  window.addEventListener('keydown',ev=>{
    if(ev.key==='Escape'&&linkPop)closeLinkPop();
  });

  // Mở rộng ELS_ENHANCE_HOME: tự mở Deep Link lần đầu + gắn nút chép link nhanh trên từng thẻ Unit (GV)
  const _origEnhanceHomeV3=window.ELS_ENHANCE_HOME;
  window.ELS_ENHANCE_HOME=()=>{
    _origEnhanceHomeV3?.();
    attachCopyLinkBtn();
    observeClassroomRoute();

    if(tryOpenDeepLink())return;

    const br=window.ELS_BRIDGE;
    if(!br)return;
    const classroom=D.getElementById('classroom');
    if(classroom?.hidden)clearLessonFromUrl();

    // Gắn nút chép nhanh link tiết đang chọn ngay trên từng thẻ Unit ở cổng Giáo viên
    if(br.ROLE==='teacher'){
      const root=D.getElementById('home-page');
      const cfgAll=br.getConfig()||[];
      const S=br.getState(),sem=S.semester||'hk1';
      const cfgVis=cfgAll.filter(x=>sem==='all'||(x.semester||'hk1')===sem).sort((a,b)=>(a.order||a.n)-(b.order||b.n));
      const cards=root?.querySelectorAll('#home-page .unit')||[];
      cards.forEach((card,idx)=>{
        const u=cfgVis[idx];
        if(!u||card.querySelector('.els-unit-copy-btn'))return;
        const copyBtn=D.createElement('button');
        copyBtn.type='button';
        copyBtn.className='els-unit-off-btn els-unit-copy-btn';
        copyBtn.style.marginTop='6px';
        copyBtn.textContent='🔗 Chép link HS cho tiết này';
        copyBtn.onclick=async()=>{
          const sel=card.querySelector('select');
          const lNum=Number(sel?.value)||1;
          const lName=u.lessons?.[lNum-1]||('Tiết '+lNum);
          const hasSheet=!!(getTeacherSheetProfile()?.sheetId&&validGatewayUrl(getSheetUrl()));
          const link=buildStudentLessonUrl(u.n,lNum,{includeSheet:hasSheet});
          if(await copyTextSafe(link)){
            window.ELS_TOAST(`Đã chép link riêng: ${br.shortLabel(u.n)} · ${lName}! 🔗`,'ok',3000);
          }else{
            window.ELS_TOAST('Không thể tự sao chép trên trình duyệt này.','warn',2600);
          }
        };
        card.appendChild(copyBtn);
      });
    }
  };
  window.ELS_ENHANCE_HOME_V2_REFRESH=()=>window.ELS_ENHANCE_HOME?.();

  if(D.readyState==='loading'){
    D.addEventListener('DOMContentLoaded',()=>{attachCopyLinkBtn();observeClassroomRoute();});
  }else{
    setTimeout(()=>{attachCopyLinkBtn();observeClassroomRoute();},60);
  }
})();



/* ========== 15. GHIM THÔNG MINH DỮ LIỆU BÀI ĐỌC / HỘI THOẠI SONG SONG & MỞ RỘNG 100% KHI ẨN (V14.1) ========== */
(function initSmartLesson1Pin(){
  const CONV_NEED_RE=/\b(conversation|dialogue|dialog|true\s*\/\s*false|t\s*\(true\)|read\s+again|in\s+the\s+conversation|from\s+the\s+conversation)\b/i;

  function enhanceDoc(doc){
    if(!doc||!doc.body)return;

    if(!doc.body.dataset.elsSmartPinCss){
      doc.body.dataset.elsSmartPinCss='1';
      const st=doc.createElement('style');
      st.id='els-smart-pin-style';
      st.textContent=`
        /* Mở rộng 100% chiều ngang khi ẩn cột dữ liệu (độ ưu tiên cao nhất, thắng mọi rule :is(...) của module) */
        html[data-els-layout="unit3"] body #screen .els-ref-collapsed.els-ref-collapsed,
        body #screen .els-ref-collapsed.els-ref-collapsed{
          display:block !important;
          grid-template-columns:minmax(0,1fr) !important;
          width:100% !important;
          max-width:none !important;
        }
        html[data-els-layout="unit3"] body #screen .els-ref-collapsed > .els-ref-col-hidden,
        body #screen .els-ref-collapsed > .els-ref-col-hidden{
          display:none !important;
        }
        html[data-els-layout="unit3"] body #screen .els-ref-collapsed > .els-ex-col-expanded,
        body #screen .els-ref-collapsed > .els-ex-col-expanded{
          display:block !important;
          width:100% !important;
          max-width:none !important;
          grid-column:1 / -1 !important;
        }
        html[data-els-layout="unit3"] body #screen .els-ref-collapsed > .els-ex-col-expanded .panel,
        html[data-els-layout="unit3"] body #screen .els-ref-collapsed > .els-ex-col-expanded .subpane,
        html[data-els-layout="unit3"] body #screen .els-ref-collapsed > .els-ex-col-expanded .question{
          width:100% !important;
          max-width:none !important;
        }

        /* Bố cục song song 2 cột gọn gàng, ghim mượt toàn bộ chiều cao khung hình khi cuộn câu hỏi */
        html[data-els-layout="unit3"] body #screen :is([class*="-reference-grid"],.reading-grid,.compact-reading-grid,.review-exercise-grid:has(>.reference-pin)):not(.els-ref-collapsed){
          display:grid !important;
          grid-template-columns:minmax(0,0.95fr) minmax(0,1.15fr) !important;
          gap:14px !important;
          align-items:start !important;
          width:100% !important;
          max-width:none !important;
        }
        html[data-els-layout="unit3"] body #screen :is([class*="sticky-reference"],.reading-sticky,.compact-reading-reference,.review-exercise-grid>.reference-pin).els-keep-sticky-ref,
        html[data-els-layout="unit3"] body #screen :is([class*="sticky-reference"],.reading-sticky,.compact-reading-reference,.review-exercise-grid>.reference-pin):not(.els-audio-reference){
          position:sticky !important;
          top:var(--els-sticky-top,56px) !important;
          align-self:start !important;
          max-height:calc(100dvh - var(--els-sticky-top,56px) - 10px) !important;
          overflow-y:auto !important;
          overflow-x:hidden !important;
          overscroll-behavior:contain !important;
          z-index:4 !important;
          padding-right:2px !important;
        }
        /* Tinh gọn phần đầu & thanh chọn giọng đọc trong cột ghim bên trái để hiện được nhiều dòng hội thoại/bài đọc nhất */
        #screen :is([class*="sticky-reference"],.reading-sticky,.compact-reading-reference,.reference-pin) > .panel{
          padding:10px 12px !important;
          margin-bottom:0 !important;
        }
        #screen :is([class*="sticky-reference"],.reading-sticky,.compact-reading-reference,.reference-pin) :is(h2,h3,h4){
          font-size:17px !important;
          line-height:1.25 !important;
          margin:0 0 6px !important;
        }
        #screen :is([class*="sticky-reference"],.reading-sticky,.compact-reading-reference,.reference-pin) :is(.inline-audio-settings,.hk-settings,.u4-voice-tools,.reading-settings){
          font-size:12px !important;
          padding:4px 7px !important;
          gap:4px 6px !important;
          margin:0 0 6px !important;
        }
        #screen :is([class*="sticky-reference"],.reading-sticky,.compact-reading-reference,.reference-pin) :is(.inline-audio-settings,.hk-settings,.u4-voice-tools,.reading-settings) :is(select,button,label){
          font-size:12px !important;
          padding:3px 6px !important;
          min-height:26px !important;
          max-width:138px !important;
        }
        #screen :is([class*="sticky-reference"],.reading-sticky,.compact-reading-reference,.reference-pin) .dialogue > .row,
        #screen :is([class*="sticky-reference"],.reading-sticky,.compact-reading-reference,.reference-pin) .panel > .row{
          gap:5px !important;
          margin:0 0 6px !important;
        }
        #screen :is([class*="sticky-reference"],.reading-sticky,.compact-reading-reference,.reference-pin) .dialogue > .row button,
        #screen :is([class*="sticky-reference"],.reading-sticky,.compact-reading-reference,.reference-pin) .panel > .row button,
        #screen :is([class*="sticky-reference"],.reading-sticky,.compact-reading-reference,.reference-pin) .line-tools button{
          font-size:12.5px !important;
          line-height:1.2 !important;
          padding:4px 9px !important;
          min-height:28px !important;
          border-radius:7px !important;
        }
        #screen :is([class*="sticky-reference"],.reading-sticky,.compact-reading-reference,.reference-pin) :is(.speaker-line,.dialogue-line,.u4-dialogue-line,.mono-sentence-row){
          font-size:clamp(15.5px,1.32vw,18.5px) !important;
          line-height:1.45 !important;
          padding:5px 0 !important;
        }
        #screen :is([class*="sticky-reference"],.reading-sticky,.compact-reading-reference,.reference-pin) :is(p,.reading-text,.passage,.review-source){
          font-size:clamp(15.5px,1.32vw,18.5px) !important;
          line-height:1.48 !important;
        }
        /* Audio nằm bên trong cột bài đọc/hội thoại ghim luôn dính gọn ở đầu cột */
        #screen :is([class*="sticky-reference"],.reading-sticky,.compact-reading-reference,.reference-pin) :is(.els-track-pin,.pinned-audio,.audio-block,.audio){
          position:sticky !important;
          top:0 !important;
          z-index:8 !important;
          margin:0 0 6px !important;
          padding:4px 6px !important;
          background:var(--paper,#fffdf8) !important;
        }
        @media(max-width:760px){
          html[data-els-layout="unit3"] body #screen :is([class*="-reference-grid"],.reading-grid,.compact-reading-grid,.review-exercise-grid:has(>.reference-pin)):not(.els-ref-collapsed){
            grid-template-columns:minmax(0,1fr) !important;
          }
          html[data-els-layout="unit3"] body #screen :is([class*="sticky-reference"],.reading-sticky,.compact-reading-reference,.review-exercise-grid>.reference-pin).els-keep-sticky-ref{
            position:static !important;
            max-height:42vh !important;
          }
        }

        /* Thanh nút bật/tắt dữ liệu gọn gàng, không bị phóng chữ theo .u5-content */
        .els-pin-toggle-bar{
          display:flex !important;align-items:center !important;justify-content:flex-end !important;gap:8px !important;
          margin:0 0 8px 0 !important;
        }
        #screen .els-pin-toggle-btn,
        .els-pin-toggle-btn{
          display:inline-flex !important;align-items:center !important;gap:6px !important;
          padding:6px 12px !important;border-radius:8px !important;min-height:32px !important;
          border:1.5px solid #187e78 !important;background:#eef7f5 !important;color:#146b66 !important;
          font-family:"Segoe UI",system-ui,Arial,sans-serif !important;
          font-size:13.5px !important;line-height:1.25 !important;font-weight:750 !important;cursor:pointer !important;
          transition:background .15s,color .15s;
        }
        #screen .els-pin-toggle-btn:hover,
        .els-pin-toggle-btn:hover{background:#187e78 !important;color:#ffffff !important}
        #screen .els-pin-toggle-btn.is-shown,
        .els-pin-toggle-btn.is-shown{background:#187e78 !important;color:#ffffff !important}
        #screen .els-pin-toggle-btn.is-shown:hover,
        .els-pin-toggle-btn.is-shown:hover{background:#12635f !important}
      `;
      (doc.head||doc.body).appendChild(st);
    }

    function getActiveTabInfo(exCol){
      const nav=exCol.querySelector('.subtabs, .week11-tabs');
      if(!nav)return null;
      const btns=[...nav.querySelectorAll('button')];
      if(!btns.length)return null;
      let idx=btns.findIndex(b=>b.classList.contains('active')||b.getAttribute('aria-pressed')==='true'||b.getAttribute('aria-selected')==='true');
      if(idx<0)idx=0;
      const label=(btns[idx]?.textContent||'').trim();

      let paneText='';
      const panes=[...exCol.querySelectorAll('.subpane, .week11-stack > *:not(nav)')].filter(el=>!el.hidden&&el.offsetParent!==null);
      if(panes.length){
        const heads=[...panes[0].querySelectorAll('h2, h3, h4, .panel-title, legend')].slice(0,3).map(h=>h.textContent||'').join(' ');
        paneText=heads||(panes[0].textContent||'').slice(0,220);
      }else{
        const heads=[...exCol.querySelectorAll('h2, h3, h4')].slice(0,3).map(h=>h.textContent||'').join(' ');
        paneText=heads;
      }
      return {nav,btns,idx,label,paneText};
    }

    function shouldPinConversation(info){
      if(!info)return true;
      if(info.idx===0)return true;
      const combined=`${info.label} ${info.paneText}`;
      return CONV_NEED_RE.test(combined);
    }

    function applyGridLayout(grid,refCol,exCol,showRef){
      grid.classList.toggle('els-ref-collapsed',!showRef);
      refCol.classList.toggle('els-ref-col-hidden',!showRef);
      exCol.classList.toggle('els-ex-col-expanded',!showRef);
      if(!showRef){
        refCol.style.setProperty('display','none','important');
        grid.style.setProperty('display','block','important');
        grid.style.setProperty('grid-template-columns','minmax(0,1fr)','important');
        grid.style.setProperty('width','100%','important');
        exCol.style.setProperty('display','block','important');
        exCol.style.setProperty('width','100%','important');
        exCol.style.setProperty('max-width','none','important');
        exCol.style.setProperty('grid-column','1 / -1','important');
      }else{
        refCol.style.removeProperty('display');
        grid.style.removeProperty('display');
        grid.style.removeProperty('grid-template-columns');
        grid.style.removeProperty('width');
        exCol.style.removeProperty('display');
        exCol.style.removeProperty('width');
        exCol.style.removeProperty('max-width');
        exCol.style.removeProperty('grid-column');
      }
    }

    function processGrids(){
      const grids=doc.querySelectorAll('[class*="-reference-grid"], .compact-reading-grid, .reading-grid, .review-exercise-grid');
      grids.forEach(grid=>{
        if(grid.children.length<2)return;
        const refCol=grid.firstElementChild;
        const exCol=grid.children[1];
        if(!refCol||!exCol)return;
        if(!refCol.matches('[class*="sticky-reference"],.reading-sticky,.compact-reading-reference,.reference-pin,.readable-source'))return;

        // Đánh dấu giữ sticky cho mọi cột có văn bản bài đọc/hội thoại (ngăn .els-audio-reference vô hiệu hóa sticky)
        const hasReadingOrConv=!!refCol.querySelector('.dialogue,.speaker-line,.commu-script,.u4-dialogue-line,.reading-text,.passage,.review-source,p,table');
        if(hasReadingOrConv)refCol.classList.add('els-keep-sticky-ref');

        const refHead=(refCol.querySelector('h2, h3, h4')?.textContent||refCol.textContent||'').slice(0,160);
        const isConvRef=/Conversation\s*·\s*Dữ liệu đối chiếu|Dữ liệu đối chiếu/i.test(refHead)
          &&!!refCol.querySelector('.dialogue, .speaker-line, .commu-script, .u4-dialogue-line');
        const info=getActiveTabInfo(exCol);

        // Chỉ gắn nút Ẩn/Hiện cho khung hội thoại bài 1 hoặc bài đọc song song có nút tab / nhiều câu hỏi
        if(!isConvRef&&!hasReadingOrConv)return;

        let bar=exCol.querySelector(':scope > .els-pin-toggle-bar');
        let btn=bar?.querySelector('.els-pin-toggle-btn');
        if(!bar){
          bar=doc.createElement('div');
          bar.className='els-pin-toggle-bar no-print';
          btn=doc.createElement('button');
          btn.type='button';
          btn.className='els-pin-toggle-btn';
          bar.appendChild(btn);
          exCol.insertBefore(bar,exCol.firstChild);
        }

        const tabKey=info?(String(info.idx)+'|'+info.label):'single';
        if(grid.dataset.elsLastTabKey!==tabKey){
          grid.dataset.elsLastTabKey=tabKey;
          delete grid.dataset.elsManualPin;
        }

        const autoShow=isConvRef?(info&&info.btns.length>=2?shouldPinConversation(info):true):true;
        const showRef=grid.dataset.elsManualPin!==undefined?(grid.dataset.elsManualPin==='1'):autoShow;

        applyGridLayout(grid,refCol,exCol,showRef);
        btn.classList.toggle('is-shown',showRef);
        if(isConvRef){
          btn.textContent=showRef?'📌 Ẩn dữ liệu bài 1 (Mở rộng bài tập)':'📌 Hiện dữ liệu bài 1 (Hội thoại)';
          btn.title=showRef?'Thu gọn cột hội thoại để câu hỏi mở rộng 100% chiều ngang':'Mở lại cột hội thoại bài 1 song song với câu hỏi';
        }else{
          btn.textContent=showRef?'📌 Ẩn bài đọc (Mở rộng bài tập)':'📌 Hiện bài đọc song song';
          btn.title=showRef?'Ẩn bài đọc để bài tập dàn hết 100% chiều ngang':'Hiện lại bài đọc song song với câu hỏi';
        }

        if(!btn.dataset.elsBound){
          btn.dataset.elsBound='1';
          btn.addEventListener('click',()=>{
            const currentlyShown=!grid.classList.contains('els-ref-collapsed');
            grid.dataset.elsManualPin=currentlyShown?'0':'1';
            processGrids();
          });
        }

        if(info&&!info.nav.dataset.elsPinNavBound){
          info.nav.dataset.elsPinNavBound='1';
          info.nav.addEventListener('click',()=>{
            setTimeout(processGrids,25);
          });
        }
      });
    }

    processGrids();
    if(!doc.body.dataset.elsSmartPinObs){
      doc.body.dataset.elsSmartPinObs='1';
      let rafPending=false;
      const mo=new MutationObserver(()=>{
        if(rafPending)return;
        rafPending=true;
        requestAnimationFrame(()=>{rafPending=false;processGrids();});
      });
      mo.observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class','aria-pressed']});
    }
  }

  registerLessonEnhancer(enhanceDoc);
})();



/* ========== 16. CĂN CHỈNH BỐ CỤC, GHIM FILE NGHE SGK GỌN (KHÔNG CHỌN GIỌNG), ẨN "YOUR ANSWER" THỪA (V14.3) ========== */
(function initAutoLayoutPolish(){
  // A. Căn chỉnh thanh công cụ trên trang cha (tránh tràn mép phải trên laptop 13–14 inch)
  function injectParentAutoFit(){
    if(D.getElementById('els-autofit-parent-style'))return;
    const st=D.createElement('style');
    st.id='els-autofit-parent-style';
    st.textContent=`
      body.learning .bar{
        height:auto !important;
        min-height:48px !important;
        padding:6px 12px !important;
      }
      body.learning .simple-nav{
        display:flex !important;
        flex-wrap:wrap !important;
        align-items:center !important;
        gap:6px !important;
        width:100% !important;
      }
      body[data-audience="teacher"].learning .simple-nav button{
        font-size:13.5px !important;
        line-height:1.25 !important;
        padding:6px 10px !important;
        border-radius:8px !important;
        white-space:nowrap !important;
      }
      body[data-audience="student"].learning .simple-nav button{
        font-size:13.5px !important;
        line-height:1.25 !important;
        padding:6px 10px !important;
        border-radius:8px !important;
        white-space:nowrap !important;
      }
      body.learning #lesson-frame{
        height:calc(100dvh - var(--els-bar-h, 54px)) !important;
        width:100% !important;
        display:block !important;
      }
      @media(max-width:1100px){
        body[data-audience="teacher"].learning .simple-nav button{
          font-size:12.5px !important;
          padding:5px 8px !important;
        }
      }
    `;
    (D.head||D.body).appendChild(st);

    const syncBarHeight=()=>{
      const bar=D.querySelector('#classroom .bar');
      if(!bar)return;
      const h=Math.ceil(bar.getBoundingClientRect().height);
      if(h>20)D.documentElement.style.setProperty('--els-bar-h',h+'px');
    };
    const bar=D.querySelector('#classroom .bar');
    if(bar&&typeof ResizeObserver!=='undefined'){
      new ResizeObserver(syncBarHeight).observe(bar);
    }
    window.addEventListener('resize',syncBarHeight);
    setTimeout(syncBarHeight,120);
  }

  // B. Căn chỉnh bên trong iframe tiết học (Dùng overflow-x: clip để KHÔNG làm hỏng position: sticky + ghim file nghe SGK gọn gàng)
  function enhanceLessonDoc(doc){
    if(!doc||!doc.body)return;

    if(!doc.getElementById('els-autofit-lesson-style')){
      const st=doc.createElement('style');
      st.id='els-autofit-lesson-style';
      st.textContent=`
        /* QUAN TRỌNG: Dùng overflow-x: clip để position: sticky luôn hoạt động mượt */
        html,body{
          max-width:100% !important;
          overflow-x:clip !important;
          box-sizing:border-box !important;
        }
        #screen,
        #screen .classroom-shell,
        #screen .classroom-content,
        #screen .u5-content,
        #screen .subpane,
        #screen .review-exercise-grid,
        #screen .review-exercise-grid > div{
          max-width:100% !important;
          box-sizing:border-box !important;
          overflow:visible !important;
        }
        /* Thanh step-toolbar luôn ghim trên cùng làm mốc */
        html[data-els-layout="unit3"] #screen .classroom-content > .step-toolbar{
          position:sticky !important;
          top:0 !important;
          z-index:25 !important;
        }
        /* Tắt sticky trên .subtabs để KHÔNG bị thanh file nghe / thanh từ vựng đè lên nút tab như ảnh chụp */
        html[data-els-layout="unit3"] body #screen .u5-content .subtabs,
        html[data-els-layout="unit3"] body #screen .subtabs{
          position:static !important;
          top:auto !important;
          z-index:auto !important;
          box-shadow:none !important;
        }
        /* GHIM FILE NGHE CỦA SÁCH (HKI + HKII + Review 1–4): 1 dòng gọn gàng, KHÔNG hiện thanh chọn giọng TTS */
        html[data-els-layout="unit3"] body #screen .els-track-pin,
        html[data-els-layout="unit3"] body #screen .pinned-audio:not(.els-track-holder),
        html[data-els-layout="unit3"] body #screen .pinned-listening,
        html[data-els-layout="unit3"] body #screen .els-auto-audio-pin{
          position:sticky !important;
          top:var(--els-sticky-top,52px) !important;
          z-index:18 !important;
          background:#eef8f5 !important;
          border:1.5px solid #9fd0c2 !important;
          border-radius:11px !important;
          padding:6px 12px !important;
          margin:4px 0 10px !important;
          box-shadow:0 4px 14px rgba(16,62,58,0.13) !important;
          max-width:100% !important;
          display:flex !important;
          align-items:center !important;
          gap:8px 12px !important;
          flex-wrap:wrap !important;
        }
        /* Ẩn hoàn toàn khung chọn giọng TTS (Voice A / Voice B / Thử tiếng / Stop) bên trong hộp file nghe SGK */
        #screen :is(.audio,.pinned-audio,.pinned-listening,.els-track-pin,.els-auto-audio-pin,.audio-block) :is(.inline-audio-settings,.hk-settings,.u4-voice-tools){
          display:none !important;
        }
        /* Tiêu đề file nghe gọn 1 dòng */
        html[data-els-layout="unit3"] body #screen :is(.els-track-pin,.pinned-audio,.pinned-listening,.els-auto-audio-pin) > strong,
        .els-audio-pin-tag{
          font-family:"Segoe UI",system-ui,Arial,sans-serif !important;
          font-size:14px !important;
          line-height:1.25 !important;
          font-weight:800 !important;
          color:#125c58 !important;
          white-space:nowrap !important;
          display:inline-flex !important;
          align-items:center !important;
          gap:5px !important;
          margin:0 !important;
        }
        html[data-els-layout="unit3"] body #screen :is(.els-track-pin,.pinned-audio,.pinned-listening,.els-auto-audio-pin) > audio{
          display:block !important;
          flex:1 1 260px !important;
          width:100% !important;
          max-width:560px !important;
          height:36px !important;
          margin:0 !important;
        }
        /* Nút tốc độ 0.8x siêu gọn dành riêng cho file nghe SGK (không cần chọn giọng) */
        .els-track-slow-btn{
          padding:4px 10px !important;
          min-height:30px !important;
          border-radius:999px !important;
          border:1.5px solid #e6b85c !important;
          background:#fff9eb !important;
          color:#924d07 !important;
          font-family:"Segoe UI",system-ui,Arial,sans-serif !important;
          font-size:12.5px !important;
          font-weight:800 !important;
          line-height:1.2 !important;
          cursor:pointer !important;
          white-space:nowrap !important;
          transition:background .15s,color .15s !important;
        }
        .els-track-slow-btn:hover{background:#f59e0b !important;color:#fff !important;border-color:#d97706 !important}
        .els-track-slow-btn.active{background:#d97706 !important;color:#fff !important;border-color:#b45309 !important}

        /* Hỗ trợ top động cho cột bài đọc khi phía trên có thanh file nghe đang ghim */
        html[data-els-layout="unit3"] body #screen :is([class*="sticky-reference"],.reading-sticky,.compact-reading-reference,.review-exercise-grid>.reference-pin).els-keep-sticky-ref{
          top:var(--els-ref-top, var(--els-sticky-top, 52px)) !important;
          max-height:calc(100dvh - var(--els-ref-top, var(--els-sticky-top, 52px)) - 10px) !important;
        }

        /* Ẩn nhãn "Your answer" thừa sau khi ô nhập đã chuyển lên dòng câu hỏi */
        #screen .year-inline-controls > label.els-orphan-label,
        #screen .year-inline-controls > label:not(:has(input:not([type="hidden"]),select,textarea)){
          display:none !important;
        }
        /* Căn gọn nhóm nút Check ngay cạnh câu hỏi điền từ */
        #screen .year-inline-controls{
          display:inline-flex !important;
          align-items:center !important;
          gap:6px !important;
          margin:2px 0 2px 6px !important;
          vertical-align:middle !important;
          flex-wrap:wrap !important;
        }
        #screen .year-inline-controls button,
        #screen .entry-line > button{
          font-size:14.5px !important;
          line-height:1.2 !important;
          padding:6px 13px !important;
          min-height:34px !important;
          border-radius:8px !important;
          font-weight:700 !important;
          vertical-align:middle !important;
        }
        #screen .question details > summary,
        #screen .panel details > summary{
          font-size:14.5px !important;
          line-height:1.3 !important;
          padding:4px 8px !important;
        }
        #screen input.year-inline{
          min-width:6ch !important;
          width:12ch !important;
          max-width:min(100%,24ch) !important;
          padding:2px 6px !important;
          min-height:1.45em !important;
          font-size:0.95em !important;
        }
        #screen .question{
          padding:12px 14px !important;
        }
        #screen .question .prompt,
        #screen .question .year-inline-sentence{
          line-height:1.55 !important;
          margin-bottom:6px !important;
        }
        /* Tự động căn gọn khung bài học trên màn hình laptop 13–14 inch (<= 1280px) */
        @media(max-width:1280px){
          html[data-els-layout="unit3"] #screen{
            width:calc(100% - 20px) !important;
            padding:10px 0 22px !important;
          }
          html[data-els-layout="unit3"] #screen .classroom-shell,
          html[data-els-layout="unit3"] #screen .classroom-grid{
            grid-template-columns:minmax(148px,176px) minmax(0,1fr) !important;
            gap:12px !important;
          }
          html[data-els-layout="unit3"] #screen .classroom-rail{
            padding:8px !important;
          }
          html[data-els-layout="unit3"] #screen .sequence-nav button{
            font-size:13.5px !important;
            padding:8px 10px !important;
            white-space:normal !important;
            text-align:left !important;
          }
          html[data-els-layout="unit3"] #screen .classroom-title h1{
            font-size:clamp(24px,2.8vw,34px) !important;
          }
          html[data-els-layout="unit3"] #screen .u5-content .subtabs button{
            font-size:14px !important;
            padding:6px 11px !important;
          }
        }
        @media print{
          .els-audio-pin-tag,.els-track-slow-btn{display:none !important;}
        }
      `;
      (doc.head||doc.body).appendChild(st);
    }

    function syncStickyOffsets(){
      const tb=doc.querySelector('#screen .classroom-content > .step-toolbar');
      const h=(tb&&tb.offsetParent!==null)?Math.ceil(tb.getBoundingClientRect().height):0;
      const baseTop=(h>10?Math.min(h+4,76):6);
      doc.documentElement.style.setProperty('--els-sticky-top',baseTop+'px');
      doc.documentElement.style.setProperty('--reference-top',baseTop+'px');

      // Tự động tính vị trí ghim xếp chồng khi trong cùng 1 bài vừa có File nghe vừa có Word Bank hoặc Bài đọc
      const root=doc.getElementById('screen');
      if(!root)return;
      root.querySelectorAll('.panel').forEach(panel=>{
        const pinAud=panel.querySelector(':scope > .pinned-audio:not(.els-track-holder), :scope > .els-track-pin, :scope > .els-auto-audio-pin, :scope > .pinned-listening');
        const audH=(pinAud&&pinAud.offsetParent!==null)?Math.ceil(pinAud.getBoundingClientRect().height):0;
        const stackedTop=(audH>15?(baseTop+audH+6):baseTop)+'px';
        panel.querySelectorAll('.wordbank,.meaning-word-bank,.skills1-word-bank,.els-auto-wordbank,details.g7-reference').forEach(wb=>{
          if(wb.closest('.question'))return;
          wb.style.setProperty('--els-wb-top',stackedTop);
        });
        panel.querySelectorAll('.reference-pin,[class*="sticky-reference"],.reading-sticky,.compact-reading-reference').forEach(ref=>{
          ref.style.setProperty('--els-ref-top',stackedTop);
        });
      });
    }

    function ensurePinnedListeningAudio(){
      const root=doc.getElementById('screen');
      if(!root)return;
      root.querySelectorAll('audio').forEach(a=>{
        if(a.closest('.line-tools'))return;
        if(a.closest('details:not([open])'))return;

        // Nạp metadata sẵn cho file audio nhúng nội bộ (data:audio/...) để hiện đúng tổng thời lượng thay vì 0:00 / 0:00
        if(a.src&&a.src.startsWith('data:audio/')&&a.preload==='none'){
          a.preload='metadata';
        }

        let holder=a.closest('.els-track-pin,.pinned-audio,.pinned-listening,.els-auto-audio-pin');
        if(!holder){
          const parent=a.parentElement;
          if(!parent)return;
          holder=doc.createElement('div');
          holder.className='els-auto-audio-pin';
          parent.insertBefore(holder,a);
          holder.appendChild(a);
        }else if(holder.classList.contains('els-track-holder')){
          const inner=holder.querySelector('.els-track-pin');
          if(inner)holder=inner;
        }
        if(!holder)return;

        // Kiểm tra khung bọc ngoài .els-track-holder (HKI: Units 1–6 & Review 1–2) để ẩn nhãn strong & thanh chọn giọng bị tách bên ngoài
        const outer=holder.parentElement?.classList?.contains('els-track-holder')?holder.parentElement:null;
        let outerLabel='';
        if(outer){
          outer.querySelectorAll(':scope > .inline-audio-settings, :scope > .hk-settings, :scope > .u4-voice-tools').forEach(s=>{
            s.style.setProperty('display','none','important');
          });
          const outerStrong=outer.querySelector(':scope > strong');
          if(outerStrong){
            const rawTxt=(outerStrong.textContent||'').replace(/^🎧\s*/,'').trim();
            if(rawTxt&&!/^Track\s+\d+/i.test(rawTxt)&&!/^Textbook audio/i.test(rawTxt)){
              outerLabel=rawTxt;
            }
            outerStrong.style.setProperty('display','none','important');
          }
          const outerSmall=outer.querySelector(':scope > small.vn');
          if(outerSmall&&/^Track\s+\d+/i.test((outerSmall.textContent||'').trim())){
            outerSmall.style.setProperty('display','none','important');
          }
        }

        // Gỡ bỏ / ẩn hoàn toàn thanh chọn giọng TTS bên trong hộp file nghe của sách
        holder.querySelectorAll('.inline-audio-settings,.hk-settings,.u4-voice-tools').forEach(s=>{
          s.style.setProperty('display','none','important');
        });

        // Tránh trùng nhãn hoàn toàn ở cả HKI và HKII: chỉ giữ đúng 1 tiêu đề duy nhất kèm biểu tượng 🎧
        const existingStrong=holder.querySelector(':scope > strong');
        if(existingStrong){
          holder.querySelectorAll(':scope > .els-audio-pin-tag').forEach(t=>t.remove());
          const txt=(existingStrong.textContent||'').trim();
          if(txt&&!txt.startsWith('🎧'))existingStrong.textContent='🎧 '+txt;
        }else if(!holder.querySelector(':scope > .els-audio-pin-tag')){
          const trk=a.dataset.track
            ?(outerLabel?`Track ${a.dataset.track} · ${outerLabel}`:`Textbook audio · Track ${a.dataset.track}`)
            :(outerLabel||'File nghe SGK');
          const tag=doc.createElement('span');
          tag.className='els-audio-pin-tag no-print';
          tag.textContent='🎧 '+trk;
          holder.insertBefore(tag,holder.firstChild);
        }

        // Gắn nút nghe chậm 🐢 0.8x siêu gọn trực tiếp cho file nghe SGK (không cần chọn giọng)
        if(!holder.querySelector('.els-track-slow-btn')){
          const sb=doc.createElement('button');
          sb.type='button';
          sb.className='els-track-slow-btn no-print';
          sb.textContent='🐢 0.8x';
          sb.title='Bật/tắt tốc độ nghe chậm 0.8x cho bài nghe sách giáo khoa';
          sb.addEventListener('click',()=>{
            const slow=!sb.classList.contains('active');
            sb.classList.toggle('active',slow);
            a.playbackRate=slow?0.8:1.0;
            sb.textContent=slow?'🐢 0.8x (Đang bật)':'🐢 0.8x';
          });
          a.addEventListener('play',()=>{
            if(sb.classList.contains('active'))a.playbackRate=0.8;
            else a.playbackRate=1.0;
          });
          holder.appendChild(sb);
        }
      });
    }

    function cleanInlineControls(){
      doc.querySelectorAll('.year-inline-controls > label').forEach(lbl=>{
        const hasVisibleControl=!!lbl.querySelector('input:not([type="hidden"]),select,textarea');
        if(!hasVisibleControl){
          lbl.classList.add('els-orphan-label');
          lbl.style.setProperty('display','none','important');
        }
      });
    }

    ensurePinnedListeningAudio();
    cleanInlineControls();
    syncStickyOffsets();

    if(!doc.body.dataset.elsAutoFitObs){
      doc.body.dataset.elsAutoFitObs='1';
      let raf=false;
      const mo=new MutationObserver(()=>{
        if(raf)return;
        raf=true;
        requestAnimationFrame(()=>{
          raf=false;
          ensurePinnedListeningAudio();
          cleanInlineControls();
          syncStickyOffsets();
        });
      });
      mo.observe(doc.body,{childList:true,subtree:true});
      doc.defaultView?.addEventListener('resize',syncStickyOffsets);
    }
  }

  registerLessonEnhancer(enhanceLessonDoc);
  if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',injectParentAutoFit);
  else injectParentAutoFit();
})();


/* ========== 17. ĐỒNG HỒ BẤM GIỜ & GỌI TÊN NGẪU NHIÊN KHI FULL SCREEN + TINH GỌN NÚT KHÓA GV (V13) ========== */
(function initFullscreenTeacherDock(){
  if(D.body.dataset.audience!=='teacher')return;

  // Thu gọn nút "Khóa giao diện GV" sang góc dưới-trái, mờ nhẹ để không đè góc bài học và Toast
  function polishLockButton(){
    if(D.getElementById('els-lock-polish-style'))return;
    const st=D.createElement('style');
    st.id='els-lock-polish-style';
    st.textContent=`
      #teacher-signout{
        left:12px !important;
        right:auto !important;
        bottom:10px !important;
        padding:6px 11px !important;
        font-size:12.5px !important;
        font-weight:700 !important;
        opacity:0.48 !important;
        transition:opacity .18s ease, transform .18s ease !important;
        box-shadow:0 3px 10px rgba(0,0,0,.12) !important;
      }
      #teacher-signout:hover,
      #teacher-signout:focus-visible{
        opacity:1 !important;
        transform:translateY(-1px) !important;
      }
      @media print{#teacher-signout{display:none !important;}}
    `;
    (D.head||D.body).appendChild(st);
  }

  function injectFsStylesAndDock(doc){
    if(!doc||!doc.body)return;

    if(!doc.getElementById('els-fs-tools-style')){
      const st=doc.createElement('style');
      st.id='els-fs-tools-style';
      st.textContent=`
        .els-fs-dock{
          position:fixed;
          right:16px;
          bottom:16px;
          z-index:2147483640;
          display:none;
          align-items:center;
          gap:8px;
          padding:6px 8px;
          border-radius:999px;
          background:rgba(16,41,36,0.92);
          border:1px solid rgba(255,255,255,0.22);
          box-shadow:0 10px 28px rgba(0,0,0,0.3);
          backdrop-filter:blur(6px);
          font-family:system-ui,'Segoe UI',Arial,sans-serif;
        }
        body.els-is-fullscreen .els-fs-dock{
          display:inline-flex !important;
        }
        .els-fs-dock button{
          padding:7px 13px !important;
          border-radius:999px !important;
          border:1px solid rgba(255,255,255,0.25) !important;
          background:#187e78 !important;
          color:#ffffff !important;
          font:700 13.5px/1.2 system-ui,'Segoe UI',Arial,sans-serif !important;
          cursor:pointer;
          white-space:nowrap;
          display:inline-flex;
          align-items:center;
          gap:5px;
          transition:background .15s, transform .12s;
        }
        .els-fs-dock button:hover{background:#12635f !important;transform:translateY(-1px)}
        .els-fs-dock button.active{background:#d97706 !important;border-color:#fbbf24 !important;color:#fff !important}
        /* Popups & Toast hiển thị sắc nét ngay trong Full Screen */
        .els-timer-pop.els-in-fs{
          position:fixed;right:16px;bottom:72px;left:auto;top:auto;
          z-index:2147483642;
          background:#fffdf8;color:#223836;
          border:1px solid #cbd9d3;border-radius:14px;
          padding:14px 16px;
          box-shadow:0 16px 40px rgba(16,38,35,0.34);
          min-width:260px;max-width:min(340px,92vw);
          font-family:system-ui,'Segoe UI',Arial,sans-serif;
        }
        .els-timer-pop.els-in-fs .els-timer-display{
          font-size:40px;font-weight:800;text-align:center;
          letter-spacing:2px;font-variant-numeric:tabular-nums;
          margin:4px 0 10px;color:#187e78;
        }
        .els-timer-pop.els-in-fs .els-timer-display.urgent{color:#c92a2a;animation:elsFsPulse .8s infinite}
        @keyframes elsFsPulse{0%,100%{opacity:1}50%{opacity:.45}}
        .els-timer-pop.els-in-fs .els-timer-row{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-top:8px}
        .els-timer-pop.els-in-fs .els-timer-row button{
          padding:6px 10px;border-radius:8px;border:1px solid #c9d7d1;
          background:#f3f7f5;color:#223836;font-weight:700;font-size:13px;cursor:pointer;
        }
        .els-timer-pop.els-in-fs .els-timer-row button.primary{background:#187e78;color:#fff;border-color:#187e78}
        .els-picker-pop.els-in-fs{
          position:fixed;right:16px;bottom:72px;top:auto;
          width:335px;max-width:92vw;max-height:calc(100dvh - 94px);overflow-y:auto;
          background:#fff;color:#223836;
          border:1px solid #c5d6cf;border-radius:14px;
          box-shadow:0 18px 42px rgba(0,0,0,0.32);
          padding:14px;z-index:2147483642;
          font-family:system-ui,'Segoe UI',Arial,sans-serif;
        }
        .els-picker-pop.els-in-fs .els-picker-stage{
          margin:10px 0;padding:16px 10px;text-align:center;border-radius:12px;
          background:linear-gradient(135deg,#187e78,#125c58);color:#fff;
          font-size:22px;font-weight:800;min-height:64px;
          display:flex;align-items:center;justify-content:center;letter-spacing:.02em;
        }
        .els-picker-pop.els-in-fs .els-picker-stage.spinning{background:linear-gradient(135deg,#d97706,#b45309)}
        .els-picker-pop.els-in-fs textarea{
          width:100%;min-height:84px;padding:8px;border:1px solid #c5d6cf;
          border-radius:8px;font-size:13px;font-family:inherit;margin-top:6px;box-sizing:border-box;
        }
        .els-picker-pop.els-in-fs .els-v2-btn{
          padding:7px 12px;border-radius:9px;border:1px solid #c5d6cf;
          background:#fff;color:#223836;font-weight:700;font-size:13.5px;
          cursor:pointer;display:inline-flex;align-items:center;gap:5px;
        }
        .els-picker-pop.els-in-fs .els-v2-btn.primary{background:#187e78;color:#fff;border-color:#187e78}
        .els-toast-wrap{
          position:fixed;left:16px;bottom:18px;z-index:2147483645;
          display:flex;flex-direction:column;gap:8px;
          max-width:min(360px,calc(100vw - 32px));pointer-events:none;
        }
        .els-toast{
          pointer-events:auto;background:#1f3533;color:#fff;padding:11px 15px;border-radius:12px;
          font:600 14.5px/1.4 system-ui,Arial,sans-serif;box-shadow:0 10px 28px rgba(17,34,32,.3);
          border-left:4px solid #2cc7b8;opacity:0;transform:translateY(12px);
          transition:opacity .22s ease,transform .22s ease;
        }
        .els-toast.show{opacity:1;transform:translateY(0)}
        .els-toast.ok{border-left-color:#34d399;background:#143a2b}
        .els-toast.warn{border-left-color:#fbbf24;background:#442c0c}
        .els-toast.err{border-left-color:#f87171;background:#4a1818}
        .els-board-overlay{position:fixed;inset:0;z-index:2147483644;background:#102924;color:#f7f7ef;display:flex;flex-direction:column;font-family:"Segoe UI",system-ui,Arial,sans-serif}
        .els-board-overlay.light{background:#fffef8;color:#182826}
        .els-board-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 20px;background:rgba(0,0,0,.28);border-bottom:1px solid rgba(255,255,255,.15);flex-wrap:wrap}
        .els-board-overlay.light .els-board-head{background:#eaf3ef;border-bottom-color:#c6d9d1}
        .els-board-head h2{margin:0;font-size:19px;color:inherit}
        .els-board-ctrl{display:flex;gap:8px;flex-wrap:wrap}
        .els-board-ctrl button{padding:7px 12px;border-radius:8px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.12);color:inherit;font-weight:700;cursor:pointer;font-size:14px}
        .els-board-overlay.light .els-board-ctrl button{border-color:#adc5bc;background:#fff}
        .els-board-body{flex:1;overflow:auto;padding:24px clamp(18px,4vw,56px);font-size:var(--els-board-fs,24px);line-height:1.55}
        .els-board-card{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.16);border-radius:14px;padding:18px 22px;margin-bottom:18px}
        .els-board-overlay.light .els-board-card{background:#fff;border-color:#cfdcd6;box-shadow:0 2px 10px rgba(0,0,0,.05)}
        .els-board-body table{width:100%;border-collapse:collapse;margin:10px 0}
        .els-board-body th,.els-board-body td{border:1px solid rgba(255,255,255,.25);padding:10px 12px;text-align:left}
        .els-board-overlay.light .els-board-body th,.els-board-overlay.light .els-board-body td{border-color:#c9d8d2}
        @media print{.els-fs-dock,.els-timer-pop,.els-picker-pop,.els-toast-wrap,.els-board-overlay{display:none !important;}}
      `;
      (doc.head||doc.body).appendChild(st);
    }

    if(!doc.getElementById('els-fs-dock')){
      const dock=doc.createElement('div');
      dock.id='els-fs-dock';
      dock.className='els-fs-dock no-print';

      const bTimer=doc.createElement('button');
      bTimer.id='els-fs-btn-timer';
      bTimer.type='button';
      bTimer.textContent=timerId?('⏱ '+fmtTime(timerSec)):'⏱ Hẹn giờ';
      bTimer.classList.toggle('active',!!timerId);
      bTimer.title='Mở đồng hồ đếm ngược ngay trong chế độ Full Screen';
      bTimer.onclick=()=>toggleTimerPop(doc);

      const bPicker=doc.createElement('button');
      bPicker.id='els-fs-btn-picker';
      bPicker.type='button';
      bPicker.textContent='🎲 Gọi tên';
      bPicker.title='Mở vòng quay gọi tên ngẫu nhiên ngay trong chế độ Full Screen';
      bPicker.onclick=()=>togglePickerPop(doc);

      const bBoard=doc.createElement('button');
      bBoard.id='els-fs-btn-board';
      bBoard.type='button';
      bBoard.textContent='📋 Bảng ghi bài';
      bBoard.title='Phóng to nội dung ghi bài ngay trong Full Screen (Phím B)';
      bBoard.onclick=()=>toggleBoardView(doc);

      const bDraw=doc.createElement('button');
      bDraw.id='els-fs-btn-draw';
      bDraw.type='button';
      bDraw.textContent='🖍️ Bút vẽ';
      bDraw.title='Bật bút gạch chân / khoanh tròn trực tiếp trên màn hình (Phím D)';
      bDraw.onclick=()=>window.ELS_TOGGLE_DRAW?.(doc);

      dock.append(bTimer,bPicker,bBoard,bDraw);
      doc.body.appendChild(dock);
    }

    if(!doc.body.dataset.elsFsListeners){
      doc.body.dataset.elsFsListeners='1';
      doc.addEventListener('fullscreenchange',syncFullscreenState);
      doc.addEventListener('keydown',ev=>{
        const tag=(ev.target?.tagName||'').toLowerCase();
        if(['input','textarea','select'].includes(tag)||ev.target?.isContentEditable)return;
        if(ev.key==='Escape'){
          if(boardOverlay){ev.preventDefault();closeBoardView();return;}
          if(!isLessonFullscreen())closeOtherTeacherPops(null);
        }
        if(!ev.ctrlKey&&!ev.metaKey&&!ev.altKey&&ev.key.toLowerCase()==='b'){
          ev.preventDefault();
          toggleBoardView(doc);
        }
        if(!ev.ctrlKey&&!ev.metaKey&&!ev.altKey&&ev.key.toLowerCase()==='d'){
          ev.preventDefault();
          window.ELS_TOGGLE_DRAW?.(doc);
        }
      });
    }
    syncFullscreenState();
  }

  function syncFullscreenState(){
    const idoc=getLessonDoc();
    const active=isLessonFullscreen();
    if(idoc&&idoc.body){
      idoc.body.classList.toggle('els-is-fullscreen',active);
    }
    // Tự chuyển hộp Hẹn giờ / Gọi tên đang mở sang đúng khung hiển thị khi bật/tắt Full Screen
    const targetDoc=active&&idoc?idoc:D;
    if(timerPop&&timerPop.ownerDocument!==targetDoc){
      closeTimerPop();
      toggleTimerPop(targetDoc);
    }
    if(pickerPop&&pickerPop.ownerDocument!==targetDoc){
      closePickerPop();
      togglePickerPop(targetDoc);
    }
    if(boardOverlay&&boardOverlay.ownerDocument!==targetDoc){
      closeBoardView();
      toggleBoardView(targetDoc);
    }
    updateTimerUI();
  }

  D.addEventListener('fullscreenchange',syncFullscreenState);
  registerLessonEnhancer(injectFsStylesAndDock);
  if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',polishLockButton);
  else polishLockButton();
})();



/* ========== 18. BỘ ÂM THANH ĐÚNG/SAI (WEB AUDIO API - 0 KB MP3) + THANH TIẾN ĐỘ CHIA ĐỐT (V14) ========== */
const SFX_KEY='els7-sfx-enabled-v1';
let _sfxCtx=null;
function getSfxCtx(){
  try{
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return null;
    if(!_sfxCtx)_sfxCtx=new AC();
    if(_sfxCtx.state==='suspended')_sfxCtx.resume().catch(()=>{});
    return _sfxCtx;
  }catch{return null;}
}
window.ELS_SFX_ENABLED=()=>{
  try{return localStorage.getItem(SFX_KEY)!=='0';}catch{return true;}
};
window.ELS_SET_SFX=(on)=>{
  try{localStorage.setItem(SFX_KEY,on?'1':'0');}catch{}
  D.querySelectorAll('#els-btn-sfx,.els-sfx-pill,.els-vg-sfx-btn').forEach(b=>{
    b.classList.toggle('muted',!on);
    b.textContent=on?'🔊 Âm báo':'🔇 Tắt tiếng';
    b.title=on?'Đang bật âm thanh Đúng/Sai (bấm để tắt)':'Đang tắt âm thanh Đúng/Sai (bấm để bật)';
  });
};
window.ELS_PLAY_SFX=(kind='correct')=>{
  if(!window.ELS_SFX_ENABLED())return;
  const ctx=getSfxCtx();
  if(!ctx)return;
  try{
    const now=ctx.currentTime;
    const playTone=(freq,start,dur,vol,type='sine')=>{
      const osc=ctx.createOscillator(),g=ctx.createGain();
      osc.type=type;
      osc.frequency.setValueAtTime(freq,start);
      g.gain.setValueAtTime(0.0001,start);
      g.gain.linearRampToValueAtTime(vol,start+0.015);
      g.gain.exponentialRampToValueAtTime(0.0001,start+dur);
      osc.connect(g);g.connect(ctx.destination);
      osc.start(start);osc.stop(start+dur+0.02);
    };
    if(kind==='correct'){
      playTone(587.33,now,0.13,0.14,'triangle');      // D5
      playTone(880.00,now+0.09,0.22,0.16,'triangle'); // A5
    }else if(kind==='wrong'){
      playTone(255,now,0.14,0.12,'sine');
      playTone(205,now+0.09,0.20,0.12,'sine');
    }else if(kind==='win'){
      [523.25,659.25,783.99,1046.5].forEach((f,i)=>playTone(f,now+i*0.09,0.24,0.14,'triangle'));
    }else if(kind==='tap'){
      playTone(620,now,0.045,0.05,'sine');
    }
  }catch{}
};

(function initSfxAndQuizProgressUI(){
  function ensureHeaderSfxBtn(){
    const bar=D.querySelector('header.top .wrap > .row');
    if(!bar||D.getElementById('els-sfx-hdr'))return;
    const b=D.createElement('button');
    b.type='button';
    b.id='els-sfx-hdr';
    b.className='els-sfx-pill';
    b.onclick=()=>{
      const next=!window.ELS_SFX_ENABLED();
      window.ELS_SET_SFX(next);
      if(next)window.ELS_PLAY_SFX('correct');
      window.ELS_TOAST(next?'🔊 Đã bật âm thanh phản hồi Đúng / Sai!':'🔇 Đã tắt âm thanh phản hồi.','info',2000);
    };
    const netEl=bar.querySelector('#els-net-pill');
    if(netEl)netEl.insertAdjacentElement('afterend',b);
    else bar.insertBefore(b,bar.firstChild);
    window.ELS_SET_SFX(window.ELS_SFX_ENABLED());
  }

  // Nâng cấp hộp Kiểm tra cuối tiết (#modal-body): thanh tiến độ chia đốt (1/5) + âm thanh Đúng/Sai
  function enhanceQuizModal(){
    const body=D.getElementById('modal-body');
    if(!body)return;
    const quizRoot=body.querySelector('.quiz-root');
    if(!quizRoot)return;
    const qs=[...quizRoot.querySelectorAll('.quiz-question')];
    if(!qs.length)return;

    let wrap=quizRoot.querySelector(':scope > .els-quiz-segs-wrap');
    if(!wrap){
      wrap=D.createElement('div');
      wrap.className='els-quiz-segs-wrap';
      wrap.innerHTML='<div class="els-quiz-segs"></div><span class="els-quiz-seg-badge">0/'+qs.length+'</span>';
      quizRoot.insertBefore(wrap,quizRoot.firstChild);
    }
    const segsEl=wrap.querySelector('.els-quiz-segs');
    const badge=wrap.querySelector('.els-quiz-seg-badge');
    if(segsEl.children.length!==qs.length){
      segsEl.innerHTML=qs.map(()=>'<span class="els-quiz-seg"></span>').join('');
    }
    let done=0,okCnt=0;
    qs.forEach((card,i)=>{
      const seg=segsEl.children[i];
      if(!seg)return;
      const exp=card.querySelector('.explain');
      const isOk=exp&&!exp.hidden&&exp.classList.contains('explain-ok');
      const isBad=exp&&!exp.hidden&&exp.classList.contains('explain-wrong');
      seg.className='els-quiz-seg'+(isOk?' ok':isBad?' bad':'');
      if(isOk||isBad)done++;
      if(isOk)okCnt++;
    });
    badge.textContent=`${done}/${qs.length}`+(done===qs.length?` · ${okCnt} đúng`:'');
  }

  function hookQuizModalAudioAndProgress(){
    const body=D.getElementById('modal-body');
    if(!body||body.dataset.elsV14QuizHooked)return;
    body.dataset.elsV14QuizHooked='1';
    body.addEventListener('click',ev=>{
      const btn=ev.target?.closest?.('.btn-choice');
      if(!btn||btn.disabled)return;
      setTimeout(()=>{
        enhanceQuizModal();
        if(btn.classList.contains('correct'))window.ELS_PLAY_SFX('correct');
        else if(btn.classList.contains('wrong'))window.ELS_PLAY_SFX('wrong');
      },15);
    },true);
    new MutationObserver(()=>enhanceQuizModal()).observe(body,{childList:true,subtree:true});
  }

  // Hook âm thanh Đúng/Sai vào toàn bộ bài tập tương tác trong 97 tiết (iframe)
  function attachLessonSfx(doc){
    if(!doc||!doc.body||doc.body.dataset.elsSfxHooked)return;
    doc.body.dataset.elsSfxHooked='1';
    let lastInteract=0,lastPlayed=0;
    const markInteract=()=>{lastInteract=Date.now();};
    doc.addEventListener('pointerdown',markInteract,true);
    doc.addEventListener('click',markInteract,true);
    doc.addEventListener('keydown',ev=>{
      if(ev.key==='Enter'||ev.key===' ')markInteract();
    },true);

    const mo=new MutationObserver(muts=>{
      const now=Date.now();
      if(now-lastInteract>700||now-lastPlayed<200)return;
      let sawCorrect=false,sawWrong=false;
      for(const m of muts){
        const el=m.target;
        if(!el||el.nodeType!==1)continue;
        if(el.closest?.('.els-fs-dock,.els-timer-pop,.els-picker-pop,.els-board-overlay'))continue;
        if(m.type==='attributes'&&m.attributeName==='class'){
          const cls=el.classList;
          if(cls.contains('correct')||cls.contains('explain-ok'))sawCorrect=true;
          else if(cls.contains('wrong')||cls.contains('explain-wrong'))sawWrong=true;
        }else if(m.type==='childList'){
          for(const n of m.addedNodes){
            if(n.nodeType!==1)continue;
            if(n.matches?.('.correct,.explain-ok')||n.querySelector?.('.correct,.explain-ok'))sawCorrect=true;
            if(n.matches?.('.wrong,.explain-wrong')||n.querySelector?.('.wrong,.explain-wrong'))sawWrong=true;
          }
        }
      }
      if(sawWrong&&!sawCorrect){lastPlayed=now;window.ELS_PLAY_SFX('wrong');}
      else if(sawCorrect){lastPlayed=now;window.ELS_PLAY_SFX('correct');}
    });
    mo.observe(doc.body,{attributes:true,attributeFilter:['class'],childList:true,subtree:true});
  }

  registerLessonEnhancer(attachLessonSfx);

  const boot=()=>{
    ensureHeaderSfxBtn();
    hookQuizModalAudioAndProgress();
  };
  if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',boot);
  else boot();
})();


/* ========== 19. TỰ DỪNG AUDIO CHỒNG NHAU + NÚT NGHE CHẬM 🐢 (0.7X) + PHÔNG TIẾNG VIỆT CHUẨN (V14) ========== */
(function initSlowSpeechAndAudioGuard(){
  function speakEnglish(text,rate=0.92,btn=null){
    const clean=String(text||'')
      .replace(/[🔊🔈🔉🐢▸▾→]/g,' ')
      .replace(/\s+/g,' ')
      .trim();
    if(!clean)return;
    try{
      // Dừng mọi thẻ <audio> đang chạy ở cả trang cha lẫn iframe
      D.querySelectorAll('audio').forEach(a=>{try{a.pause();}catch{}});
      const idoc=getLessonDoc();
      idoc?.querySelectorAll('audio').forEach(a=>{try{a.pause();}catch{}});
      if(!('speechSynthesis' in window))return;
      window.speechSynthesis.cancel();
      const u=new SpeechSynthesisUtterance(clean);
      const voices=window.speechSynthesis.getVoices()||[];
      const en=voices.filter(v=>/^en[-_]/i.test(v.lang));
      const best=en.find(v=>/^en[-_]gb/i.test(v.lang))||en.find(v=>/en[-_](gb|us)/i.test(v.lang)&&/natural|neural|google|samantha|daniel|karen|aria/i.test(v.name))
        ||en.find(v=>/en[-_](gb|us)/i.test(v.lang))
        ||en[0];
      if(best)u.voice=best;
      u.lang=best?.lang||'en-GB';
      u.rate=rate;
      if(btn){
        btn.classList.add('speaking');
        u.onend=u.onerror=()=>btn.classList.remove('speaking');
      }
      window.speechSynthesis.speak(u);
    }catch{}
  }
  window.ELS_SPEAK_EN=speakEnglish;

  // Guard 1: Dừng audio khác ở trang cha
  D.addEventListener('play',ev=>{
    const el=ev.target;
    if(!el||el.tagName!=='AUDIO')return;
    D.querySelectorAll('audio').forEach(a=>{if(a!==el)try{a.pause();}catch{}});
    getLessonDoc()?.querySelectorAll('audio').forEach(a=>{try{a.pause();}catch{}});
    try{window.speechSynthesis?.cancel();}catch{}
  },true);

  function enhanceLessonAudioAndSlowBtn(doc){
    if(!doc||!doc.body)return;

    // 1. Phông tiêu đề tiếng Việt chuẩn (không hở dấu Georgia) + CSS nút 🐢 Chậm
    if(!doc.getElementById('els-v14-lesson-polish')){
      const st=doc.createElement('style');
      st.id='els-v14-lesson-polish';
      st.textContent=`
        html[data-els-layout="unit3"] .top .brand,
        html[data-els-layout="unit3"] #screen .classroom-title h1,
        #screen .classroom-title h1 {
          font-family: "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif !important;
          font-weight: 800 !important;
          letter-spacing: -0.015em !important;
        }
        .els-slow-spk{
          display:inline-flex;align-items:center;justify-content:center;
          gap:2px;margin-left:5px;padding:2px 7px;
          border-radius:999px;border:1px solid #eab354;
          background:#fff9eb;color:#9a5108;
          font-size:12px !important;font-weight:750 !important;line-height:1.25 !important;
          cursor:pointer;vertical-align:middle;
          transition:background .15s,color .15s,transform .1s;
        }
        .els-slow-spk:hover{background:#f59e0b;color:#fff;border-color:#d97706}
        .els-slow-spk.speaking{background:#d97706;color:#fff;border-color:#b45309}
        @media print{.els-slow-spk{display:none !important;}}
      `;
      (doc.head||doc.body).appendChild(st);
    }

    // 2. Tự động dừng audio khác khi 1 audio bắt đầu phát trong iframe
    if(!doc.body.dataset.elsAudioGuard){
      doc.body.dataset.elsAudioGuard='1';
      doc.addEventListener('play',ev=>{
        const el=ev.target;
        if(!el||el.tagName!=='AUDIO')return;
        doc.querySelectorAll('audio').forEach(a=>{if(a!==el)try{a.pause();}catch{}});
        try{doc.defaultView?.speechSynthesis?.cancel();}catch{}
        try{window.speechSynthesis?.cancel();}catch{}
      },true);
    }

    // 3. Gắn nút 🐢 (0.7x) cạnh từ vựng & câu mẫu trong bước Explore
    function addSlowButtons(){
      const targets=doc.querySelectorAll('.vocab-top > .word, .u4-vocab-top > .u4-word, .useful-examples .word, .u4-useful-examples .u4-word, .u5-useful-examples .word, .vocab-row .vocab-listen');
      targets.forEach(el=>{
        if(el.dataset.elsSlowAdded)return;
        if(el.nextElementSibling?.classList.contains('els-slow-spk'))return;
        let text='';
        if(el.classList.contains('vocab-listen')){
          text=el.querySelector('strong')?.textContent||'';
        }else{
          text=el.textContent||'';
        }
        text=text.replace(/[🔊🔈🔉🐢▸▾→]/g,' ').replace(/\s+/g,' ').trim();
        if(!text||!/[A-Za-z]{2,}/.test(text)||text.length>140)return;
        el.dataset.elsSlowAdded='1';
        const btn=doc.createElement('button');
        btn.type='button';
        btn.className='els-slow-spk no-print';
        btn.textContent='🐢';
        btn.title='Nghe đọc chậm (0.7x): '+text;
        btn.setAttribute('aria-label','Nghe chậm '+text);
        btn.addEventListener('click',ev=>{
          ev.preventDefault();
          ev.stopPropagation();
          speakEnglish(text,0.68,btn);
        });
        el.insertAdjacentElement('afterend',btn);
      });
    }

    addSlowButtons();
    if(!doc.body.dataset.elsSlowObs){
      doc.body.dataset.elsSlowObs='1';
      let raf=false;
      const mo=new MutationObserver(()=>{
        if(raf)return;
        raf=true;
        requestAnimationFrame(()=>{raf=false;addSlowButtons();});
      });
      mo.observe(doc.body,{childList:true,subtree:true});
    }
  }

  registerLessonEnhancer(enhanceLessonAudioAndSlowBtn);
})();


/* ========== 20. PHỤ ĐỀ TIẾNG VIỆT THẺ UNIT + KHUNG CHÀO & THANH HỒ SƠ HỌC SINH (V14) ========== */
const UNIT_VI_SUBTITLES={
  1:'Sở thích',
  2:'Sống khỏe mạnh',
  3:'Hoạt động cộng đồng',
  4:'Âm nhạc và Nghệ thuật',
  5:'Đồ ăn và Thức uống',
  6:'Chuyến thăm ngôi trường',
  7:'Giao thông',
  8:'Phim ảnh',
  9:'Lễ hội trên thế giới',
  10:'Các nguồn năng lượng',
  11:'Di chuyển trong tương lai',
  12:'Các nước nói tiếng Anh',
  13:'Ôn tập giữa HKI · Units 1–3',
  14:'Ôn tập cuối HKI · Units 4–6',
  15:'Ôn tập giữa HKII · Units 7–9',
  16:'Ôn tập cuối HKII · Units 10–12'
};

function openStudentProfileModal(isFirstWelcome=false){
  const br=window.ELS_BRIDGE;
  if(!br||br.ROLE!=='student')return;
  const S=br.getState();
  if(D.querySelector('dialog.els-welcome-dlg'))return;
  const dlg=D.createElement('dialog');
  dlg.className='els-welcome-dlg';
  dlg.innerHTML=`<div class="els-welcome-head">
      <h3>${isFirstWelcome?'👋 Chào mừng em đến với English Learning Studio 7!':'✏️ Cập nhật thông tin học sinh'}</h3>
      <p>Nhập Họ tên và Lớp một lần để hệ thống lưu tiến độ cả năm và nộp bài chính xác cho giáo viên.</p>
    </div>
    <div class="els-welcome-body">
      <div style="display:grid;gap:12px">
        <label style="font-size:14px;font-weight:700">Họ và tên của em:
          <input id="els-wl-name" type="text" placeholder="Ví dụ: Nguyễn Minh Anh" value="${escHtml(S.name)}" style="display:block;width:100%;margin-top:5px;padding:10px 12px;border:1.5px solid #bdd3cb;border-radius:10px;font-size:15px">
        </label>
        <label style="font-size:14px;font-weight:700">Lớp:
          <input id="els-wl-cls" type="text" placeholder="Ví dụ: 7A1" value="${escHtml(S.className)}" style="display:block;width:100%;margin-top:5px;padding:10px 12px;border:1.5px solid #bdd3cb;border-radius:10px;font-size:15px">
        </label>
      </div>
      <div id="els-wl-err" style="font-size:13px;color:#b91c1c;margin-top:8px;min-height:18px"></div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:10px">
        <button id="els-wl-skip" type="button" style="border:none;background:none;color:#5a6965;font-size:13.5px;font-weight:600;cursor:pointer;text-decoration:underline">${isFirstWelcome?'Để sau':'Đóng'}</button>
        <button id="els-wl-go" type="button" class="els-v2-btn primary" style="padding:10px 18px;font-size:15px">${isFirstWelcome?'Bắt đầu học →':'💾 Lưu thông tin'}</button>
      </div>
    </div>`;
  D.body.appendChild(dlg);
  const nIn=dlg.querySelector('#els-wl-name');
  const cIn=dlg.querySelector('#els-wl-cls');
  const err=dlg.querySelector('#els-wl-err');
  const closeDlg=()=>{dlg.close();dlg.remove();};
  dlg.querySelector('#els-wl-skip').onclick=()=>{
    try{sessionStorage.setItem('els7-welcome-skipped','1');}catch{}
    closeDlg();
  };
  const saveAndGo=()=>{
    const nv=nIn.value.trim(),cv=cIn.value.trim();
    if(!nv||!cv){
      err.textContent='Em hãy điền đầy đủ cả Họ tên và Lớp nhé!';
      (nv?cIn:nIn).focus();
      return;
    }
    S.name=nv;S.className=cv;
    br.save?.();
    closeDlg();
    window.ELS_TOAST(`Chào ${nv} (Lớp ${cv})! Chúc em học thật tốt! 🌟`,'ok',3000);
    window.ELS_ENHANCE_HOME_V2_REFRESH?.();
  };
  dlg.querySelector('#els-wl-go').onclick=saveAndGo;
  nIn.addEventListener('keydown',ev=>{if(ev.key==='Enter')cIn.focus();});
  cIn.addEventListener('keydown',ev=>{if(ev.key==='Enter')saveAndGo();});
  dlg.showModal();
  nIn.focus();
}

/* ========== 21. KHU TRÒ CHƠI & LUYỆN TỪ VỰNG THEO TỪNG LESSON (97 TIẾT · 4 MINI-GAME) (V14.5) ========== */
const ELS_VOCAB_LESSONS={"u1l1":[["hobby","n.","sở thích","/ˈhɒbi/","hobbies (n. plural): các sở thích"],["dollhouse","n.","nhà búp bê","/ˈdɒlhaʊs/"],["cardboard","n.","bìa cứng","/ˈkɑːdbɔːd/"],["glue","n. / v.","keo dán; dán","/ɡluː/"],["creative","adj.","sáng tạo","/kriˈeɪtɪv/","create (v.): tạo ra · creation (n.): sự sáng tạo; sản phẩm · creativity (n.): óc sáng tạo"],["unusual","adj.","khác thường","/ʌnˈjuːʒuəl/","usual (adj.): thông thường · usually (adv.): thường xuyên"],["horse riding","n. phr.","cưỡi ngựa","/ˈhɔːs raɪdɪŋ/","ride (v.): cưỡi; đi xe · rider (n.): người cưỡi ngựa; người đi xe"],["collect","v.","sưu tầm","/kəˈlekt/","collection (n.): bộ sưu tập · collector (n.): người sưu tầm"]],"u1l2":[["go jogging","v. phr.","đi chạy bộ","/ɡəʊ ˈdʒɒɡɪŋ/","jog (v.): chạy bộ"],["do judo","v. phr.","tập võ judo","/duː ˈdʒuːdəʊ/"],["do yoga","v. phr.","tập yoga","/duː ˈjəʊɡə/"],["collect coins","v. phr.","sưu tầm tiền xu","/kəˈlekt kɔɪnz/","collection (n.): bộ sưu tập · collector (n.): người sưu tầm"],["make models","v. phr.","làm mô hình","/meɪk ˈmɒdlz/"],["gardening","n.","việc làm vườn","/ˈɡɑːdnɪŋ/","garden (n. / v.): vườn; làm vườn · gardener (n.): người làm vườn"],["enjoy","v.","thích, tận hưởng","/ɪnˈdʒɔɪ/","enjoyable (adj.): thú vị · enjoyment (n.): sự thích thú"]],"u1l3":[["regular","adj.","đều đặn, thường xuyên","/ˈreɡjələ(r)/","regularly (adv.): một cách đều đặn"],["timetable","n.","thời gian biểu","/ˈtaɪmteɪbl/"],["general truth","n. phr.","sự thật hiển nhiên","/ˈdʒenrəl truːθ/"],["lesson","n.","bài học; tiết học","/ˈlesn/"],["flight","n.","chuyến bay","/flaɪt/","fly (v.): bay"]],"u1l4":[["interested","adj.","quan tâm, thích thú","/ˈɪntrəstɪd/","interest (n. / v.): sự quan tâm; làm quan tâm · interesting (adj.): thú vị"],["free time","n. phr.","thời gian rảnh","/ˌfriː ˈtaɪm/"],["especially","adv.","đặc biệt là","/ɪˈspeʃəli/"],["painting","n.","việc vẽ tranh; bức tranh","/ˈpeɪntɪŋ/","paint (v. / n.): vẽ; sơn · painter (n.): họa sĩ"],["dislike","v. / n.","không thích; sự không thích","/dɪsˈlaɪk/"]],"u1l5":[["outdoor","adj.","ngoài trời","/ˈaʊtdɔː(r)/","outdoors (adv.): ở ngoài trời"],["patient","adj.","kiên nhẫn","/ˈpeɪʃnt/","patience (n.): sự kiên nhẫn · patiently (adv.): một cách kiên nhẫn"],["responsibility","n.","trách nhiệm","/rɪˌspɒnsəˈbɪləti/","responsible (adj.): có trách nhiệm"],["maturity","n.","sự trưởng thành","/məˈtʃʊərəti/","mature (adj. / v.): trưởng thành"],["valuable","adj.","có giá trị","/ˈvæljuəbl/","value (n. / v.): giá trị; coi trọng"],["benefit","n. / v.","lợi ích; mang lại lợi ích","/ˈbenɪfɪt/","beneficial (adj.): có ích"],["reduce stress","v. phr.","giảm căng thẳng","/rɪˈdjuːs stres/"]],"u1l6":[["decorate","v.","trang trí","/ˈdekəreɪt/","decoration (n.): sự trang trí; đồ trang trí"],["furniture","n.","đồ nội thất","/ˈfɜːnɪtʃə(r)/"],["cloth","n.","vải","/klɒθ/"],["cousin","n.","anh/chị/em họ","/ˈkʌzn/"],["creative","adj.","sáng tạo","/kriˈeɪtɪv/","create (v.): tạo ra · creativity (n.): óc sáng tạo"],["patient","adj.","kiên nhẫn","/ˈpeɪʃnt/","patience (n.): sự kiên nhẫn"]],"u1l7":[["collect","v.","sưu tầm","/kəˈlekt/","collection (n.): bộ sưu tập · collector (n.): người sưu tầm"],["popular","adj.","phổ biến","/ˈpɒpjələ(r)/","popularity (n.): sự phổ biến"],["persuade","v.","thuyết phục","/pəˈsweɪd/"],["creativity","n.","óc sáng tạo","/ˌkriːeɪˈtɪvəti/","create (v.): tạo ra · creative (adj.): sáng tạo"],["take up","phr. v.","bắt đầu một sở thích","/teɪk ʌp/"]],"u2l1":[["healthy","adj.","khỏe mạnh; có lợi cho sức khỏe","/ˈhelθi/","health (n.): sức khỏe · unhealthy (adj.): không lành mạnh · healthily (adv.): một cách lành mạnh"],["outdoor activity","n. phr.","hoạt động ngoài trời","/ˈaʊtdɔː(r) ækˈtɪvəti/","active (adj.): năng động · activity (n.): hoạt động"],["sunburn","n.","cháy nắng","/ˈsʌnbɜːn/","sunburnt (adj.): bị cháy nắng"],["suncream","n.","kem chống nắng","/ˈsʌnkriːm/"],["boating","n.","hoạt động chèo thuyền","/ˈbəʊtɪŋ/"],["cycling","n.","hoạt động đạp xe","/ˈsaɪklɪŋ/","cycle (v.): đạp xe · cyclist (n.): người đi xe đạp"],["lunch box","n. phr.","hộp đựng bữa trưa","/ˈlʌntʃ bɒks/"],["fresh air","n. phr.","không khí trong lành","/freʃ eə(r)/"]],"u2l2":[["dim light","n. phr.","ánh sáng yếu","/dɪm laɪt/"],["lip balm","n. phr.","son dưỡng môi","/ˈlɪp bɑːm/"],["chapped lips","n. phr.","môi nứt nẻ","/tʃæpt lɪps/"],["coloured vegetables","n. phr.","rau củ nhiều màu sắc","/ˈkʌləd ˈvedʒtəblz/"],["red spots","n. phr.","các nốt đỏ","/red spɒts/"],["skin condition","n. phr.","tình trạng da","/skɪn kənˈdɪʃn/"],["fit","adj.","khỏe mạnh, cân đối","/fɪt/","fitness (n.): thể lực"],["affect","v.","ảnh hưởng đến","/əˈfekt/"],["avoid","v.","tránh","/əˈvɔɪd/"]],"u2l3":[["simple sentence","n. phr.","câu đơn","/ˈsɪmpl ˈsentəns/"],["subject","n.","chủ ngữ","/ˈsʌbdʒɪkt/"],["verb","n.","động từ","/vɜːb/"],["object","n.","tân ngữ","/ˈɒbdʒɪkt/"],["adverb","n.","trạng từ","/ˈædvɜːb/"],["tofu","n.","đậu phụ","/ˈtəʊfuː/"],["vitamin","n.","vitamin","/ˈvɪtəmɪn/"]],"u2l4":[["health tip","n. phr.","lời khuyên về sức khỏe","/helθ tɪp/"],["tired","adj.","mệt mỏi","/ˈtaɪəd/","tire (v.): làm mệt · tiring (adj.): gây mệt mỏi"],["eyedrops","n. plural","thuốc nhỏ mắt","/ˈaɪdrɒps/"],["protein","n.","chất đạm","/ˈprəʊtiːn/"],["fat","n.","chất béo","/fæt/"],["diet","n.","chế độ ăn uống","/ˈdaɪət/"]],"u2l5":[["acne","n.","mụn trứng cá","/ˈækni/"],["pimple","n.","mụn","/ˈpɪmpl/"],["disease","n.","bệnh","/dɪˈziːz/"],["serious","adj.","nghiêm trọng","/ˈsɪəriəs/","seriously (adv.): một cách nghiêm trọng"],["put on weight","v. phr.","tăng cân","/pʊt ɒn weɪt/"],["sleepy","adj.","buồn ngủ","/ˈsliːpi/","sleep (v. / n.): ngủ; giấc ngủ"],["flu","n.","bệnh cúm","/fluː/"],["dry","adj.","khô","/draɪ/","dryness (n.): sự khô"]],"u2l6":[["habit","n.","thói quen","/ˈhæbɪt/"],["provide","v.","cung cấp","/prəˈvaɪd/"],["tidy","adj.","ngăn nắp","/ˈtaɪdi/","untidy (adj.): bừa bộn"],["clean","adj. / v.","sạch; lau dọn","/kliːn/","cleanliness (n.): sự sạch sẽ"],["virus","n.","vi-rút","/ˈvaɪrəs/","viruses (n. plural): các vi-rút"],["surroundings","n. plural","môi trường xung quanh","/səˈraʊndɪŋz/"],["exercise","v. / n.","tập thể dục; bài tập","/ˈeksəsaɪz/"]],"u2l7":[["active","adj.","năng động","/ˈæktɪv/","activity (n.): hoạt động · actively (adv.): một cách tích cực"],["healthy","adj.","khỏe mạnh","/ˈhelθi/","health (n.): sức khỏe · unhealthy (adj.): không lành mạnh"],["fit","adj.","khỏe mạnh, cân đối","/fɪt/","fitness (n.): thể lực"],["dirty","adj.","bẩn","/ˈdɜːti/","dirt (n.): bụi bẩn"],["tidy","adj.","ngăn nắp","/ˈtaɪdi/","untidy (adj.): bừa bộn"],["campaign","n.","chiến dịch","/kæmˈpeɪn/"]],"u3l1":[["community service","n. phr.","hoạt động phục vụ cộng đồng","/kəˈmjuːnəti ˈsɜːvɪs/"],["donate","v.","quyên góp, tặng","/dəʊˈneɪt/","donation (n.): sự quyên góp; đồ quyên góp · donor (n.): người quyên góp"],["volunteer","v. / n.","tình nguyện; tình nguyện viên","/ˌvɒlənˈtɪə(r)/","voluntary (adj.): tự nguyện"],["homeless","adj.","vô gia cư","/ˈhəʊmləs/","home (n.): nhà, mái ấm · homelessness (n.): tình trạng vô gia cư"],["nursing home","n. phr.","viện dưỡng lão","/ˈnɜːsɪŋ həʊm/"],["pick up litter","v. phr.","nhặt rác","/pɪk ʌp ˈlɪtə(r)/"],["plant","v. / n.","trồng; cây","/plɑːnt/"],["teach","v.","dạy","/tiːtʃ/","teacher (n.): giáo viên · taught (past / past participle): đã dạy"]],"u3l2":[["exchange","v. / n.","trao đổi; sự trao đổi","/ɪksˈtʃeɪndʒ/"],["tutor","v. / n.","dạy kèm; gia sư","/ˈtjuːtə(r)/"],["recycle","v.","tái chế","/ˌriːˈsaɪkl/","recycling (n.): việc tái chế · recyclable (adj.): có thể tái chế"],["water","v. / n.","tưới nước; nước","/ˈwɔːtə(r)/"],["the elderly","n. phr.","người cao tuổi","/ði ˈeldəli/","elderly (adj.): cao tuổi"],["provide","v.","cung cấp","/prəˈvaɪd/"]],"u3l3":[["join","v.","tham gia","/dʒɔɪn/"],["send","v.","gửi","/send/","sent (past / past participle): đã gửi"],["help","v. / n.","giúp đỡ; sự giúp đỡ","/help/","helpful (adj.): hay giúp đỡ; hữu ích · helpless (adj.): bất lực"],["rural area","n. phr.","vùng nông thôn","/ˈrʊərəl ˈeəriə/"],["flooded area","n. phr.","vùng bị ngập lụt","/ˈflʌdɪd ˈeəriə/","flood (v. / n.): làm ngập; lũ lụt"]],"u3l4":[["compliment","n. / v.","lời khen; khen ngợi","/ˈkɒmplɪmənt/"],["lonely","adj.","cô đơn","/ˈləʊnli/","loneliness (n.): sự cô đơn"],["benefit","n. / v.","lợi ích; mang lại lợi ích","/ˈbenɪfɪt/","beneficial (adj.): có ích"],["protect","v.","bảo vệ","/prəˈtekt/","protection (n.): sự bảo vệ"],["environment","n.","môi trường","/ɪnˈvaɪrənmənt/","environmental (adj.): thuộc môi trường"],["street children","n. phr.","trẻ em đường phố","/striːt ˈtʃɪldrən/"],["clean-up activity","n. phr.","hoạt động dọn vệ sinh","/ˈkliːn ʌp ækˈtɪvəti/"]],"u3l5":[["develop","v.","phát triển","/dɪˈveləp/","development (n.): sự phát triển"],["monthly","adv. / adj.","hằng tháng","/ˈmʌnθli/","month (n.): tháng"],["proud","adj.","tự hào","/praʊd/","pride (n.): niềm tự hào"],["useful","adj.","hữu ích","/ˈjuːsfl/","use (v. / n.): sử dụng; sự sử dụng · useless (adj.): vô ích"],["raise money","v. phr.","gây quỹ","/reɪz ˈmʌni/"],["exchange","v. / n.","trao đổi; sự trao đổi","/ɪksˈtʃeɪndʒ/"]],"u3l6":[["skill","n.","kỹ năng","/skɪl/","skilful (adj.): khéo léo · skilfully (adv.): một cách khéo léo"],["enjoyable","adj.","thú vị","/ɪnˈdʒɔɪəbl/","enjoy (v.): thích, tận hưởng · enjoyment (n.): sự thích thú"],["collect","v.","thu gom, sưu tầm","/kəˈlekt/","collection (n.): bộ sưu tập; sự thu gom · collector (n.): người sưu tầm"],["nearby","adj. / adv.","gần đó","/ˌnɪəˈbaɪ/"],["rubbish","n.","rác","/ˈrʌbɪʃ/"]],"u3l7":[["donate","v.","quyên góp","/dəʊˈneɪt/","donation (n.): sự quyên góp · donor (n.): người quyên góp"],["volunteer","v. / n.","tình nguyện; tình nguyện viên","/ˌvɒlənˈtɪə(r)/","voluntary (adj.): tự nguyện"],["environment","n.","môi trường","/ɪnˈvaɪrənmənt/","environmental (adj.): thuộc môi trường"],["solution","n.","giải pháp","/səˈluːʃn/","solve (v.): giải quyết"],["neighbourhood","n.","khu phố","/ˈneɪbəhʊd/","neighbour (n.): hàng xóm"]],"u13l1":[["community","n","cộng đồng","/kəˈmjuːnəti/"],["volunteer","v / n","tình nguyện; tình nguyện viên","/ˌvɒlənˈtɪə(r)/","voluntary (adj): tự nguyện"],["donate","v","quyên góp","/dəʊˈneɪt/","donation (n): sự quyên góp"],["hobby","n","sở thích","/ˈhɒbi/"],["chapped lips","n. phr.","môi nứt nẻ","/tʃæpt lɪps/"],["mountainous","adj","thuộc miền núi","/ˈmaʊntənəs/","mountain (n): núi"],["coloured vegetables","n. phr.","rau củ có màu sắc","/ˈkʌləd ˈvedʒtəblz/"]],"u13l2":[["happiness","n","hạnh phúc","/ˈhæpinəs/","happy (adj): hạnh phúc · happily (adv): một cách vui vẻ"],["express","v","bày tỏ","/ɪkˈspres/","expression (n): sự biểu lộ"],["laughter","n","tiếng cười","/ˈlɑːftə(r)/","laugh (v): cười"],["adventure","n","cuộc phiêu lưu","/ədˈventʃə(r)/"],["experience","n","kinh nghiệm; trải nghiệm","/ɪkˈspɪəriəns/"]],"u4l1":[["classical","adj.","cổ điển","/ˈklæsɪkl/"],["classic","n. / adj.","tác phẩm kinh điển / kinh điển","/ˈklæsɪk/"],["spare time","n. phr.","thời gian rảnh","/speə(r) taɪm/"],["musical instrument","n. phr.","nhạc cụ","/ˈmjuːzɪkl ˈɪnstrəmənt/"],["landscape","n.","phong cảnh / tranh phong cảnh","/ˈlændskeɪp/"],["art gallery","n. phr.","phòng trưng bày nghệ thuật","/ɑːt ˈɡæləri/"],["water puppet show","n. phr.","buổi biểu diễn múa rối nước","/ˈwɔːtə(r) ˈpʌpɪt ʃəʊ/"],["puppet","n.","con rối","/ˈpʌpɪt/"],["puppetry","n.","nghệ thuật múa rối","/ˈpʌpɪtri/"],["paintbrush","n.","cọ vẽ","/ˈpeɪntbrʌʃ/"],["camera","n.","máy ảnh","/ˈkæmrə/"],["painting","n.","tranh vẽ","/ˈpeɪntɪŋ/"],["photo","n.","ảnh","/ˈfəʊtəʊ/"],["paint","v.","vẽ, sơn","/peɪnt/"],["painter","n.","họa sĩ","/ˈpeɪntə(r)/"]],"u4l2":[["concert hall","n. phr.","phòng hòa nhạc","/ˈkɒnsət hɔːl/"],["art gallery","n. phr.","phòng trưng bày","/ɑːt ˈɡæləri/"],["puppet theatre","n. phr.","nhà hát múa rối","/ˈpʌpɪt ˈθɪətə(r)/"],["musician","n.","nhạc công","/mjuˈzɪʃn/"],["painter","n.","họa sĩ","/ˈpeɪntə(r)/"],["actress","n.","nữ diễn viên","/ˈæktrəs/"],["actor","n.","nam diễn viên","/ˈæktə(r)/"],["act","v.","đóng vai","/ækt/"],["artist","n.","nghệ sĩ","/ˈɑːtɪst/"],["art","n.","nghệ thuật","/ɑːt/"],["artistic","adj.","có năng khiếu nghệ thuật","/ɑːˈtɪstɪk/"],["composer","n.","nhà soạn nhạc","/kəmˈpəʊzə(r)/"],["compose","v.","soạn nhạc","/kəmˈpəʊz/"],["composition","n.","tác phẩm âm nhạc","/ˌkɒmpəˈzɪʃn/"],["portrait","n.","tranh chân dung","/ˈpɔːtreɪt/"],["photography","n.","nghệ thuật nhiếp ảnh","/fəˈtɒɡrəfi/"],["photo","n.","bức ảnh","/ˈfəʊtəʊ/"],["photographer","n.","nhiếp ảnh gia","/fəˈtɒɡrəfə(r)/"],["perform","v.","biểu diễn","/pəˈfɔːm/"],["performance","n.","buổi biểu diễn","/pəˈfɔːməns/"],["performer","n.","người biểu diễn","/pəˈfɔːmə(r)/"],["museum","n.","bảo tàng","/mjuˈziːəm/"],["orchestra","n.","dàn nhạc","/ˈɔːkɪstrə/"],["drawing","n.","bức vẽ","/ˈdrɔːɪŋ/"]],"u4l3":[["comparison","n.","sự so sánh","/kəmˈpærɪsn/"],["compare","v.","so sánh","/kəmˈpeə(r)/"],["comparative","adj.","mang tính so sánh","/kəmˈpærətɪv/"],["similarity","n.","sự tương đồng","/ˌsɪməˈlærəti/"],["similar","adj.","tương tự","/ˈsɪmələ(r)/"],["difference","n.","sự khác biệt","/ˈdɪfrəns/"],["different","adj.","khác biệt","/ˈdɪfrənt/"],["museum","n.","bảo tàng","/mjuˈziːəm/"],["modern","adj.","hiện đại","/ˈmɒdn/"],["friendly","adj.","thân thiện","/ˈfrendli/"],["expensive","adj.","đắt","/ɪkˈspensɪv/"]],"u4l4":[["preference","n.","sự yêu thích hơn","/ˈprefrəns/"],["prefer","v.","thích hơn","/prɪˈfɜː(r)/"],["compulsory","adj.","bắt buộc","/kəmˈpʌlsəri/"],["optional","adj.","tự chọn","/ˈɒpʃənl/"],["choir","n.","dàn hợp xướng","/ˈkwaɪə(r)/"],["drama","n.","kịch / nghệ thuật sân khấu","/ˈdrɑːmə/"],["dramatic","adj.","thuộc kịch / đầy kịch tính","/drəˈmætɪk/"],["compulsory subject","n. phr.","môn học bắt buộc","/kəmˈpʌlsəri ˈsʌbdʒɪkt/"],["art club","n. phr.","câu lạc bộ mỹ thuật","/ɑːt klʌb/"]],"u4l5":[["puppetry","n.","nghệ thuật múa rối","/ˈpʌpɪtri/"],["puppet","n.","con rối","/ˈpʌpɪt/"],["puppeteer","n.","nghệ sĩ múa rối","/ˌpʌpɪˈtɪə(r)/"],["string","n.","sợi dây","/strɪŋ/"],["stringed","adj.","có dây","/strɪŋd/"],["control","v.","điều khiển","/kənˈtrəʊl/"],["controller","n.","người / bộ điều khiển","/kənˈtrəʊlə(r)/"],["controlled","adj.","được kiểm soát","/kənˈtrəʊld/"],["traditional","adj.","truyền thống","/trəˈdɪʃənl/"],["festival","n.","lễ hội","/ˈfestɪvl/"],["perform","v.","biểu diễn","/pəˈfɔːm/"],["performance","n.","buổi biểu diễn","/pəˈfɔːməns/"],["fantastic","adj.","tuyệt vời","/fænˈtæstɪk/"],["schoolyard","n.","sân trường","/ˈskuːljɑːd/"],["tradition","n.","truyền thống","/trəˈdɪʃn/"],["duration","n.","thời lượng","/djuˈreɪʃn/"]],"u4l6":[["pavement","n.","vỉa hè","/ˈpeɪvmənt/"],["pave","v.","lát đường","/peɪv/"],["occur","v.","xảy ra / diễn ra","/əˈkɜː(r)/"],["occurrence","n.","sự việc xảy ra","/əˈkʌrəns/"],["support","n. / v.","sự ủng hộ / ủng hộ","/səˈpɔːt/"],["supportive","adj.","hay giúp đỡ / ủng hộ","/səˈpɔːtɪv/"],["supporter","n.","người ủng hộ","/səˈpɔːtə(r)/"],["huge","adj.","khổng lồ","/hjuːdʒ/"],["hugely","adv.","vô cùng","/ˈhjuːdʒli/"],["street painting","n. phr.","vẽ tranh đường phố","/striːt ˈpeɪntɪŋ/"],["invitation","n.","lời mời","/ˌɪnvɪˈteɪʃn/"],["invite","v.","mời","/ɪnˈvaɪt/"]],"u4l7":[["exhibition","n.","cuộc triển lãm","/ˌeksɪˈbɪʃn/"],["exhibit","v. / n.","trưng bày / hiện vật","/ɪɡˈzɪbɪt/"],["art collection","n. phr.","bộ sưu tập nghệ thuật","/ɑːt kəˈlekʃn/"],["works of art","n. phr.","các tác phẩm nghệ thuật","/wɜːks əv ɑːt/"],["visitor","n.","khách tham quan","/ˈvɪzɪtə(r)/"],["visit","v.","tham quan","/ˈvɪzɪt/"],["perform","v.","biểu diễn","/pəˈfɔːm/"],["performance","n.","buổi biểu diễn","/pəˈfɔːməns/"]],"u4l8":[["perform","v.","biểu diễn","/pəˈfɔːm/"],["art","n.","nghệ thuật","/ɑːt/"],["prefer","v.","thích hơn","/prɪˈfɜː(r)/"],["tradition","n.","truyền thống","/trəˈdɪʃn/"],["invite","v.","mời","/ɪnˈvaɪt/"],["differ","v.","khác nhau","/ˈdɪfə(r)/"]],"u5l1":[["roast","v.","quay, nướng","/rəʊst/","roast chicken (n. phr.): gà quay"],["fry","v.","rán, chiên","/fraɪ/","fried (adj.): được rán · fried tofu (n. phr.): đậu phụ rán"],["shrimp","n.","tôm","/ʃrɪmp/",""],["lemonade","n.","nước chanh","/ˌleməˈneɪd/",""],["mineral water","n. phr.","nước khoáng","/ˈmɪnərəl ˌwɔːtə/",""],["spring rolls","n. phr.","nem rán, chả giò","/ˌsprɪŋ ˈrəʊlz/",""]],"u5l2":[["teaspoon","n.","thìa cà phê; tsp","/ˈtiːspuːn/",""],["tablespoon","n.","thìa canh; tbsp","/ˈteɪbəlspuːn/",""],["litre","n.","lít; l","/ˈliːtə/",""],["millilitre","n.","mi-li-lít; ml","/ˈmɪlɪliːtə/",""],["kilo","n.","ki-lô-gam; kg","/ˈkiːləʊ/",""],["gram","n.","gam; g","/ɡræm/",""],["omelette","n.","trứng tráng","/ˈɒmlət/",""],["pancake","n.","bánh kếp","/ˈpænkeɪk/",""],["butter","n.","bơ","/ˈbʌtə/",""],["onion","n.","hành tây","/ˈʌnjən/",""],["pepper","n.","hạt tiêu","/ˈpepə/",""],["ingredient","n.","nguyên liệu","/ɪnˈɡriːdiənt/",""]],"u5l3":[["countable noun","n. phr.","danh từ đếm được","/ˈkaʊntəbl naʊn/"],["uncountable noun","n. phr.","danh từ không đếm được","/ʌnˈkaʊntəbl naʊn/"],["quantity","n.","số lượng","/ˈkwɒntəti/",""],["recipe","n.","công thức nấu ăn","/ˈresəpi/",""]],"u5l4":[["eel","n","con lươn","/iːl/"],["foreign","adj","nước ngoài","/ˈfɒrən/","foreigner (n): người nước ngoài"],["favourite","adj","ưa thích","/ˈfeɪvərɪt/"],["interview","v / n","phỏng vấn; cuộc phỏng vấn","/ˈɪntəvjuː/","interviewer (n): người phỏng vấn · interviewee (n): người được phỏng vấn"],["try","v","thử","/traɪ/"]],"u5l5":[["snack","n","đồ ăn nhẹ, đồ ăn vặt","/snæk/"],["taste","n / v","vị; nếm","/teɪst/","tasty (adj): ngon"],["broth","n","nước dùng","/brɒθ/"],["stew","v","hầm","/stjuː/","stewing (V-ing): việc hầm"],["boneless","adj","không xương","/ˈbəʊnləs/","bone (n): xương"]],"u5l6":[["meal","n","bữa ăn","/miːl/"],["breakfast","n","bữa sáng","/ˈbrekfəst/"],["lunch","n","bữa trưa","/lʌntʃ/"],["dinner","n","bữa tối","/ˈdɪnə(r)/"],["fabulous","adj","tuyệt vời","/ˈfæbjələs/"],["healthy","adj","lành mạnh, tốt cho sức khỏe","/ˈhelθi/","health (n): sức khỏe"]],"u5l7":[["cook","v.","nấu ăn","/kʊk/","cooking (n.): việc nấu ăn"],["health","n.","sức khỏe","/helθ/","healthy (adj.): lành mạnh"],["salt","n.","muối","/sɒlt/","salty (adj.): mặn"],["fry","v.","rán, chiên","/fraɪ/","fried (adj.): được rán"],["taste","n./v.","vị; nếm","/teɪst/","tasty (adj.): ngon"],["mix","v.","trộn","/mɪks/","mixture (n.): hỗn hợp"]],"u5l8":[["cook","v.","nấu ăn","/kʊk/","cooking (n.): việc nấu ăn"],["health","n.","sức khỏe","/helθ/","healthy (adj.): lành mạnh"],["salt","n.","muối","/sɒlt/","salty (adj.): mặn"],["fry","v.","rán, chiên","/fraɪ/","fried (adj.): được rán"],["taste","n./v.","vị; nếm","/teɪst/","tasty (adj.): ngon"],["mix","v.","trộn","/mɪks/","mixture (n.): hỗn hợp"]],"u5l9":[["cook","v.","nấu ăn","/kʊk/","cooking (n.): việc nấu ăn"],["health","n.","sức khỏe","/helθ/","healthy (adj.): lành mạnh"],["salt","n.","muối","/sɒlt/","salty (adj.): mặn"],["fry","v.","rán, chiên","/fraɪ/","fried (adj.): được rán"],["taste","n./v.","vị; nếm","/teɪst/","tasty (adj.): ngon"],["mix","v.","trộn","/mɪks/","mixture (n.): hỗn hợp"]],"u6l1":[["lower secondary school","n. phr.","trường trung học cơ sở","/ˈləʊə(r) ˈsekəndri skuːl/"],["member","n.","thành viên","/ˈmembə(r)/","membership (n.): tư cách thành viên; sự tham gia"],["remind","v.","nhắc nhở, gợi nhớ","/rɪˈmaɪnd/","reminder (n.): lời nhắc, vật nhắc nhở"],["visit","v. / n.","tham quan; chuyến thăm","/ˈvɪzɪt/","visitor (n.): khách tham quan"],["computer room","n. phr.","phòng máy tính","/kəmˈpjuːtə(r) ruːm/"],["school library","n. phr.","thư viện trường","/skuːl ˈlaɪbrəri/","librarian (n.): thủ thư"],["school garden","n. phr.","vườn trường","/skuːl ˈɡɑːdn/"],["playground","n.","sân chơi","/ˈpleɪɡraʊnd/"],["gym","n.","phòng tập thể dục","/dʒɪm/"]],"u6l2":[["entrance examination","n. phr.","kỳ thi đầu vào","/ˈentrəns ɪɡˌzæmɪˈneɪʃn/","examine (v.): kiểm tra, xem xét · examiner (n.): giám khảo"],["school facilities","n. phr.","cơ sở vật chất của trường","/skuːl fəˈsɪlətiz/","facility (n.): cơ sở, tiện ích"],["outdoor activities","n. phr.","hoạt động ngoài trời","/ˈaʊtdɔː(r) ækˈtɪvətiz/","activity (n.): hoạt động · active (adj.): năng động · actively (adv.): một cách tích cực"],["midterm test","n. phr.","bài kiểm tra giữa kỳ","/ˌmɪdtɜːm test/"],["gifted students","n. phr.","học sinh có năng khiếu","/ˈɡɪftɪd ˈstjuːdnts/","gift (n.): năng khiếu; món quà · gifted (adj.): có năng khiếu"]],"u6l3":[["at","prep.","vào lúc; ở, tại","/æt/"],["in","prep.","vào; ở trong","/ɪn/"],["on","prep.","vào; ở trên","/ɒn/"],["break time","n. phr.","giờ ra chơi","/ˈbreɪk taɪm/"],["staffroom","n.","phòng giáo viên","/ˈstɑːfruːm/"],["travel agent’s","n. phr.","văn phòng đại lý du lịch","/ˈtrævl ˈeɪdʒənts/"]],"u6l4":[["overseas","adj. / adv.","ở nước ngoài","/ˌəʊvəˈsiːz/"],["learning resources","n. phr.","nguồn học liệu","/ˈlɜːnɪŋ rɪˈsɔːsɪz/"],["modern","adj.","hiện đại","/ˈmɒdn/","modernise (v.): hiện đại hóa"],["science laboratory","n. phr.","phòng thí nghiệm khoa học","/ˈsaɪəns ləˈbɒrətri/"],["activity studio","n. phr.","phòng sinh hoạt, hoạt động","/ækˈtɪvəti ˈstjuːdiəʊ/"],["school trip","n. phr.","chuyến tham quan của trường","/skuːl trɪp/"]],"u6l5":[["well-known","adj.","nổi tiếng","/ˌwel ˈnəʊn/"],["gifted","adj.","có năng khiếu","/ˈɡɪftɪd/","gift (n.): năng khiếu; món quà"],["intelligent","adj.","thông minh","/ɪnˈtelɪdʒənt/","intelligence (n.): trí thông minh"],["hard-working","adj.","chăm chỉ","/ˌhɑːd ˈwɜːkɪŋ/"],["royal","adj.","thuộc hoàng gia","/ˈrɔɪəl/","royalty (n.): hoàng gia"],["entrance exam","n. phr.","kỳ thi đầu vào","/ˈentrəns ɪɡˈzæm/","examine (v.): kiểm tra · examination (n.): kỳ thi"],["projector","n.","máy chiếu","/prəˈdʒektə(r)/"],["English lab","n. phr.","phòng thực hành tiếng Anh","/ˈɪŋɡlɪʃ læb/"]],"u6l6":[["outdoor activity","n. phr.","hoạt động ngoài trời","/ˈaʊtdɔː(r) ækˈtɪvəti/","active (adj.): năng động · actively (adv.): một cách tích cực"],["recycle","v.","tái chế","/ˌriːˈsaɪkl/","recycling (n.): việc tái chế · recyclable (adj.): có thể tái chế"],["encourage","v.","khuyến khích","/ɪnˈkʌrɪdʒ/","encouragement (n.): sự khuyến khích"],["protect","v.","bảo vệ","/prəˈtekt/","protection (n.): sự bảo vệ"],["environment","n.","môi trường","/ɪnˈvaɪrənmənt/","environmental (adj.): thuộc môi trường"],["vegetable","n.","rau","/ˈvedʒtəbl/"]],"u6l7":[["facility","n.","cơ sở, tiện ích","/fəˈsɪləti/","facilities (n. plural): cơ sở vật chất, tiện ích"],["gifted","adj.","có năng khiếu","/ˈɡɪftɪd/","gift (n.): năng khiếu; món quà"],["activity","n.","hoạt động","/ækˈtɪvəti/","active (adj.): năng động · actively (adv.): một cách tích cực"],["locate","v.","đặt, định vị","/ləʊˈkeɪt/","location (n.): vị trí"],["visit","v. / n.","tham quan; chuyến thăm","/ˈvɪzɪt/","visitor (n.): khách tham quan"]],"u6l8":[["facility","n.","cơ sở, tiện ích","/fəˈsɪləti/","facilities (n. plural): cơ sở vật chất"],["gift","n.","năng khiếu; món quà","/ɡɪft/","gifted (adj.): có năng khiếu"],["examine","v.","kiểm tra","/ɪɡˈzæmɪn/","examination (n.): kỳ thi"],["member","n.","thành viên","/ˈmembə(r)/","membership (n.): tư cách thành viên"],["active","adj.","năng động","/ˈæktɪv/","activity (n.): hoạt động · activities (n. plural): các hoạt động"],["visit","v. / n.","tham quan; chuyến thăm","/ˈvɪzɪt/","visitor (n.): khách tham quan"]],"u6l9":[["entrance examination","n. phr.","kỳ thi đầu vào","/ˈentrəns ɪɡˌzæmɪˈneɪʃn/","examine (v.): kiểm tra, xem xét · examiner (n.): giám khảo"],["school facilities","n. phr.","cơ sở vật chất của trường","/skuːl fəˈsɪlətiz/","facility (n.): cơ sở, tiện ích"],["outdoor activities","n. phr.","hoạt động ngoài trời","/ˈaʊtdɔː(r) ækˈtɪvətiz/","activity (n.): hoạt động · active (adj.): năng động · actively (adv.): một cách tích cực"],["midterm test","n. phr.","bài kiểm tra giữa kỳ","/ˌmɪdtɜːm test/"],["gifted students","n. phr.","học sinh có năng khiếu","/ˈɡɪftɪd ˈstjuːdnts/","gift (n.): năng khiếu; món quà · gifted (adj.): có năng khiếu"],["at","prep.","vào lúc; ở, tại","/æt/"],["in","prep.","vào; ở trong","/ɪn/"],["on","prep.","vào; ở trên","/ɒn/"],["break time","n. phr.","giờ ra chơi","/ˈbreɪk taɪm/"],["staffroom","n.","phòng giáo viên","/ˈstɑːfruːm/"],["travel agent’s","n. phr.","văn phòng đại lý du lịch","/ˈtrævl ˈeɪdʒənts/"]],"u14l1":[["perform","v","biểu diễn","/pəˈfɔːm/","performance (n): buổi biểu diễn · performer (n): người biểu diễn"],["compose","v","sáng tác","/kəmˈpəʊz/","composer (n): nhà soạn nhạc · composition (n): tác phẩm"],["gifted","adj","có năng khiếu","/ˈɡɪftɪd/","gift (n): năng khiếu; món quà"],["entrance exam","n. phr.","kỳ thi đầu vào","/ˈentrəns ɪɡˈzæm/"],["classical","adj","thuộc nhạc cổ điển","/ˈklæsɪkl/"],["in advance","adv. phr.","trước","/ɪn ədˈvɑːns/"],["campfire","n","lửa trại","/ˈkæmpfaɪə(r)/"]],"u14l2":[["orchestra","n","dàn nhạc","/ˈɔːkɪstrə/"],["audience","n","khán giả","/ˈɔːdiəns/"],["perform","v","biểu diễn","/pəˈfɔːm/","performance (n): buổi biểu diễn"],["starter","n","món khai vị","/ˈstɑːtə(r)/"],["main dish","n. phr.","món chính","/meɪn dɪʃ/"],["dessert","n","món tráng miệng","/dɪˈzɜːt/"],["taste","v / n","nếm; vị","/teɪst/","tasty (adj): ngon"]],"u7l1":[["cycle","v","đạp xe","/ˈsaɪkl/","cyclist (n): người đi xe đạp · cycling (n): việc đạp xe"],["traffic jam","n. phr.","tắc đường","/ˈtræfɪk dʒæm/"],["cross the road","v. phr.","băng qua đường","/krɒs ðə rəʊd/","crossing (n): chỗ qua đường"],["rush hour","n. phr.","giờ cao điểm","/ˈrʌʃ aʊə(r)/"],["crowded","adj","đông đúc","/ˈkraʊdɪd/","crowd (n): đám đông"],["teach","v","dạy","/tiːtʃ/","taught (past / p.p.): đã dạy"]],"u7l2":[["road sign","n. phr.","biển báo giao thông","/ˈrəʊd saɪn/"],["cycle lane","n. phr.","làn đường dành cho xe đạp","/ˈsaɪkl leɪn/"],["traffic lights","n. phr.","đèn giao thông","/ˈtræfɪk laɪts/"],["ride","v","đi xe đạp, xe máy","/raɪd/","rider (n): người đi xe"],["drive","v","lái xe","/draɪv/","driver (n): người lái xe"],["sail","v","đi thuyền","/seɪl/","sailor (n): thủy thủ"],["pavement","n","vỉa hè","/ˈpeɪvmənt/"]],"u7l3":[["distance","n","khoảng cách","/ˈdɪstəns/","distant (adj): xa"],["nearest","adj","gần nhất","/ˈnɪərɪst/","near (adj / adv): gần"],["careful","adj","cẩn thận","/ˈkeəfl/","carefully (adv): một cách cẩn thận · careless (adj): bất cẩn"],["dangerous","adj","nguy hiểm","/ˈdeɪndʒərəs/","danger (n): sự nguy hiểm · dangerously (adv): một cách nguy hiểm"],["overweight","adj","thừa cân","/ˌəʊvəˈweɪt/"]],"u7l4":[["means of transport","n. phr.","phương tiện giao thông","/miːnz əv ˈtrænspɔːt/"],["system","n","hệ thống","/ˈsɪstəm/"],["roof","n","mái","/ruːf/"],["fine","v / n","phạt tiền; tiền phạt","/faɪn/"],["handlebars","n. plural","tay lái xe đạp","/ˈhændlbɑːz/"],["allow","v","cho phép","/əˈlaʊ/","allowed (adj): được phép"]],"u7l5":[["pedestrian","n","người đi bộ","/pəˈdestriən/"],["passenger","n","hành khách","/ˈpæsɪndʒə(r)/"],["obey","v","tuân thủ","/əˈbeɪ/","disobey (v): không tuân thủ · obedient (adj): biết vâng lời"],["seatbelt","n","dây an toàn","/ˈsiːtbelt/"],["signal","n / v","tín hiệu; ra hiệu","/ˈsɪɡnəl/"],["safety","n","sự an toàn","/ˈseɪfti/","safe (adj): an toàn · safely (adv): một cách an toàn · unsafe (adj): không an toàn"]],"u7l6":[["traffic problem","n. phr.","vấn đề giao thông","/ˈtræfɪk ˈprɒbləm/"],["population","n","dân số","/ˌpɒpjuˈleɪʃn/"],["increase","n / v","sự gia tăng; tăng","/ɪnˈkriːs/"],["narrow","adj","hẹp","/ˈnærəʊ/"],["bumpy","adj","gồ ghề","/ˈbʌmpi/","bump (n): chỗ gồ, chỗ xóc"],["obey","v","tuân thủ","/əˈbeɪ/","disobey (v): không tuân thủ"]],"u7l7":[["road user","n. phr.","người tham gia giao thông","/ˈrəʊd juːzə(r)/"],["passenger","n","hành khách","/ˈpæsɪndʒə(r)/"],["pilot","n","phi công","/ˈpaɪlət/"],["cardboard","n","bìa cứng","/ˈkɑːdbɔːd/"],["warn","v","cảnh báo","/wɔːn/","warning (n): lời cảnh báo"],["information","n","thông tin","/ˌɪnfəˈmeɪʃn/","inform (v): thông báo"]],"u8l1":[["comedy","n","phim hài","/ˈkɒmədi/","comedian (n): diễn viên hài"],["fantasy","n","phim giả tưởng; sự tưởng tượng","/ˈfæntəsi/","fantastic (adj): tuyệt vời"],["documentary","n","phim tài liệu","/ˌdɒkjuˈmentri/"],["horror film","n. phr.","phim kinh dị","/ˈhɒrə(r) fɪlm/"],["science fiction film","n. phr.","phim khoa học viễn tưởng","/ˌsaɪəns ˈfɪkʃn fɪlm/"],["frightening","adj","đáng sợ","/ˈfraɪtnɪŋ/","frighten (v): làm sợ · frightened (adj): sợ hãi"],["moving","adj","cảm động","/ˈmuːvɪŋ/","move (v): làm cảm động; di chuyển"],["review","n / v","bài nhận xét; nhận xét","/rɪˈvjuː/"]],"u8l2":[["dull","adj","buồn tẻ","/dʌl/"],["violent","adj","bạo lực","/ˈvaɪələnt/","violence (n): bạo lực"],["confusing","adj","khó hiểu","/kənˈfjuːzɪŋ/","confuse (v): làm bối rối · confused (adj): bối rối · confusion (n): sự bối rối"],["shocking","adj","gây sốc","/ˈʃɒkɪŋ/","shock (v / n): gây sốc; cú sốc · shocked (adj): bị sốc"],["enjoyable","adj","thú vị","/ɪnˈdʒɔɪəbl/","enjoy (v): thích · enjoyment (n): sự thích thú"]],"u8l3":[["amateur","adj / n","không chuyên; người nghiệp dư","/ˈæmətə(r)/"],["performance","n","sự thể hiện; màn trình diễn","/pəˈfɔːməns/","perform (v): biểu diễn · performer (n): người biểu diễn"],["leading role","n. phr.","vai chính","/ˌliːdɪŋ ˈrəʊl/"],["success","n","sự thành công","/səkˈses/","succeed (v): thành công · successful (adj): thành công · successfully (adv): một cách thành công"]],"u8l4":[["suggest","v","đề nghị","/səˈdʒest/","suggestion (n): lời đề nghị"],["accept","v","chấp nhận","/əkˈsept/","acceptance (n): sự chấp nhận"],["decline","v","từ chối","/dɪˈklaɪn/"],["survey","n / v","cuộc khảo sát; khảo sát","/ˈsɜːveɪ/"],["star","v / n","đóng vai chính; ngôi sao","/stɑː(r)/"],["favourite","adj / n","yêu thích; người hoặc vật yêu thích","/ˈfeɪvərɪt/"]],"u8l5":[["series","n","loạt phim","/ˈsɪəriːz/"],["wizard","n","phù thủy nam","/ˈwɪzəd/"],["must-see","n / adj","bộ phim rất đáng xem; rất đáng xem","/ˌmʌst ˈsiː/"],["gripping","adj","hấp dẫn, lôi cuốn","/ˈɡrɪpɪŋ/"],["direct","v","đạo diễn","/daɪˈrekt/","director (n): đạo diễn"],["powerful","adj","mạnh mẽ","/ˈpaʊəfl/","power (n): sức mạnh"],["amazing","adj","đáng kinh ngạc","/əˈmeɪzɪŋ/","amaze (v): làm kinh ngạc · amazed (adj): kinh ngạc"]],"u8l6":[["naughty","adj","tinh nghịch","/ˈnɔːti/"],["twins","n. plural","cặp song sinh","/twɪnz/","twin (n / adj): người sinh đôi; sinh đôi"],["star","v / n","đóng vai chính; ngôi sao","/stɑː(r)/"],["character","n","nhân vật","/ˈkærəktə(r)/"],["summary","n","bản tóm tắt","/ˈsʌməri/","summarise (v): tóm tắt"]],"u8l7":[["comedy","n","phim hài","/ˈkɒmədi/","comedian (n): diễn viên hài"],["fantasy","n","phim giả tưởng; sự tưởng tượng","/ˈfæntəsi/","fantastic (adj): tuyệt vời"],["documentary","n","phim tài liệu","/ˌdɒkjuˈmentri/"],["horror film","n. phr.","phim kinh dị","/ˈhɒrə(r) fɪlm/"],["science fiction film","n. phr.","phim khoa học viễn tưởng","/ˌsaɪəns ˈfɪkʃn fɪlm/"],["poster","n","áp phích","/ˈpəʊstə(r)/"],["exhibition","n","cuộc triển lãm","/ˌeksɪˈbɪʃn/","exhibit (v): trưng bày"],["opinion","n","ý kiến","/əˈpɪnjən/"],["vote","v / n","bỏ phiếu; phiếu bầu","/vəʊt/"]],"u9l1":[["folk dance","n. phr.","điệu múa dân gian","/ˈfəʊk dɑːns/"],["costume","n","trang phục","/ˈkɒstjuːm/"],["float","n","xe diễu hành","/fləʊt/"],["parade","n / v","cuộc diễu hành; diễu hành","/pəˈreɪd/"],["feast","n","bữa tiệc","/fiːst/"],["fireworks display","n. phr.","màn bắn pháo hoa","/ˈfaɪəwɜːks dɪˈspleɪ/"],["celebrate","v","kỷ niệm; tổ chức lễ","/ˈselɪbreɪt/","celebration (n): lễ kỷ niệm; sự tổ chức lễ"]],"u9l2":[["Easter","n","lễ Phục sinh","/ˈiːstə(r)/"],["Halloween","n","lễ Halloween","/ˌhæləʊˈiːn/"],["Thanksgiving","n","lễ Tạ ơn","/ˌθæŋksˈɡɪvɪŋ/"],["Christmas","n","lễ Giáng sinh","/ˈkrɪsməs/"],["Mid-Autumn Festival","n. phr.","Tết Trung thu","/ˌmɪd ˈɔːtəm ˈfestɪvl/"],["carve","v","chạm khắc","/kɑːv/","carving (n): sự chạm khắc"],["perform","v","biểu diễn","/pəˈfɔːm/","performance (n): màn biểu diễn · performer (n): người biểu diễn"],["prepare","v","chuẩn bị","/prɪˈpeə(r)/","preparation (n): sự chuẩn bị"]],"u9l3":[["auxiliary verb","n. phr.","trợ động từ","/ɔːɡˈzɪliəri vɜːb/"],["modal verb","n. phr.","động từ khuyết thiếu","/ˌməʊdl ˈvɜːb/"],["costume","n","trang phục","/ˈkɒstjuːm/"],["lunar month","n. phr.","tháng âm lịch","/ˈluːnə(r) mʌnθ/"]],"u9l4":[["disappoint","v","làm thất vọng","/ˌdɪsəˈpɔɪnt/","disappointed (adj): thất vọng · disappointing (adj): gây thất vọng · disappointment (n): sự thất vọng"],["symbol","n","biểu tượng","/ˈsɪmbl/","symbolise (v): tượng trưng"],["meaning","n","ý nghĩa","/ˈmiːnɪŋ/","mean (v): có nghĩa"],["reunion","n","sự sum họp","/ˌriːˈjuːniən/"],["prosperity","n","sự thịnh vượng","/prɒˈsperəti/","prosperous (adj): thịnh vượng"]],"u9l5":[["gather","v","tụ họp","/ˈɡæðə(r)/","gathering (n): sự tụ họp"],["feature","v","giới thiệu như điểm nổi bật","/ˈfiːtʃə(r)/"],["twins","n. plural","cặp song sinh","/twɪnz/","twin (n / adj): người sinh đôi; sinh đôi"],["perform","v","biểu diễn","/pəˈfɔːm/","performance (n): màn biểu diễn · performer (n): người biểu diễn"],["uniform","n","đồng phục","/ˈjuːnɪfɔːm/"]],"u9l6":[["turkey","n","gà tây","/ˈtɜːki/"],["cornbread","n","bánh ngô","/ˈkɔːnbred/"],["gather","v","tụ họp","/ˈɡæðə(r)/","gathering (n): sự tụ họp"],["traditional","adj","truyền thống","/trəˈdɪʃənl/","tradition (n): truyền thống · traditionally (adv): theo truyền thống"],["adult","n","người lớn","/ˈædʌlt/"]],"u9l7":[["lion dance","n. phr.","múa lân","/ˈlaɪən dɑːns/"],["float","n","xe diễu hành","/fləʊt/"],["costume","n","trang phục","/ˈkɒstjuːm/"],["gathering","n","sự tụ họp","/ˈɡæðərɪŋ/","gather (v): tụ họp"],["create","v","sáng tạo","/kriˈeɪt/","creation (n): sự sáng tạo · creative (adj): sáng tạo"]],"u15l1":[["feast","n","bữa tiệc","/fiːst/"],["shocking","adj","gây sốc","/ˈʃɒkɪŋ/","shock (v / n): gây sốc; cú sốc"],["fantasy","n","phim giả tưởng","/ˈfæntəsi/"],["violent","adj","bạo lực","/ˈvaɪələnt/","violence (n): bạo lực"],["distance","n","khoảng cách","/ˈdɪstəns/"]],"u15l2":[["unusual","adj","khác thường","/ʌnˈjuːʒuəl/","usual (adj): thông thường · usually (adv): thường xuyên"],["pole","n","cây cột","/pəʊl/"],["ham","n","giăm bông","/hæm/"],["water cannon","n. phr.","vòi phun nước áp lực","/ˈwɔːtə(r) ˈkænən/"],["relationship","n","mối quan hệ","/rɪˈleɪʃnʃɪp/"],["public transport","n. phr.","phương tiện giao thông công cộng","/ˌpʌblɪk ˈtrænspɔːt/"]],"u10l1":[["energy","n","năng lượng","/ˈenədʒi/","energetic (adj): tràn đầy năng lượng"],["source","n","nguồn","/sɔːs/"],["renew","v","làm mới; tái tạo","/rɪˈnjuː/","renewable (adj): có thể tái tạo · non-renewable (adj): không thể tái tạo"],["coal","n","than đá","/kəʊl/"],["oil","n","dầu mỏ","/ɔɪl/"],["natural gas","n. phr.","khí tự nhiên","/ˌnætʃrəl ˈɡæs/"],["replace","v","thay thế","/rɪˈpleɪs/","replacement (n): sự thay thế"],["run out","phr. v.","cạn kiệt","/rʌn aʊt/"]],"u10l2":[["solar energy","n. phr.","năng lượng mặt trời","/ˈsəʊlər ˈenədʒi/"],["wind energy","n. phr.","năng lượng gió","/wɪnd ˈenədʒi/"],["hydro energy","n. phr.","thủy năng","/ˈhaɪdrəʊ ˈenədʒi/"],["nuclear energy","n. phr.","năng lượng hạt nhân","/ˈnjuːkliə(r) ˈenədʒi/"],["pollute","v","gây ô nhiễm","/pəˈluːt/","pollution (n): sự ô nhiễm · polluted (adj): bị ô nhiễm · polluting (adj): gây ô nhiễm"],["danger","n","sự nguy hiểm","/ˈdeɪndʒə(r)/","dangerous (adj): nguy hiểm · dangerously (adv): một cách nguy hiểm"],["recycle","v","tái chế","/ˌriːˈsaɪkl/","recycling (n): việc tái chế · recyclable (adj): có thể tái chế"],["government","n","chính phủ","/ˈɡʌvənmənt/"]],"u10l3":[["develop","v","phát triển","/dɪˈveləp/","development (n): sự phát triển"],["reduce","v","giảm","/rɪˈdjuːs/","reduction (n): sự giảm"],["protect","v","bảo vệ","/prəˈtekt/","protection (n): sự bảo vệ"],["environment","n","môi trường","/ɪnˈvaɪrənmənt/","environmental (adj): thuộc môi trường"]],"u10l4":[["explain","v","giải thích","/ɪkˈspleɪn/","explanation (n): lời giải thích"],["mean","v","có nghĩa","/miːn/","meaning (n): ý nghĩa · meaningful (adj): có ý nghĩa"],["save","v","tiết kiệm; cứu","/seɪv/","saving (n): sự tiết kiệm"],["public transport","n. phr.","phương tiện giao thông công cộng","/ˌpʌblɪk ˈtrænspɔːt/"],["light bulb","n. phr.","bóng đèn","/ˈlaɪt bʌlb/"],["warm","v / adj","làm ấm; ấm áp","/wɔːm/"]],"u10l5":[["energy","n","năng lượng","/ˈenədʒi/","energetic (adj): tràn đầy năng lượng"],["source","n","nguồn","/sɔːs/"],["renew","v","làm mới; tái tạo","/rɪˈnjuː/","renewable (adj): có thể tái tạo · non-renewable (adj): không thể tái tạo"],["limit","v / n","giới hạn","/ˈlɪmɪt/","limited (adj): có hạn"],["available","adj","sẵn có","/əˈveɪləbl/","availability (n): sự sẵn có"],["safe","adj","an toàn","/seɪf/","safety (n): sự an toàn · safely (adv): một cách an toàn"],["rely on","phr. v.","phụ thuộc vào; dựa vào","/rɪˈlaɪ ɒn/","reliable (adj): đáng tin cậy"],["advantage","n","ưu điểm","/ədˈvɑːntɪdʒ/","disadvantage (n): nhược điểm"]],"u10l6":[["electricity","n","điện","/ɪˌlekˈtrɪsəti/","electric (adj): chạy bằng điện · electrical (adj): thuộc về điện"],["appliance","n","thiết bị gia dụng","/əˈplaɪəns/"],["solar panel","n. phr.","tấm pin năng lượng mặt trời","/ˈsəʊlə(r) ˈpænl/"],["low energy light bulb","n. phr.","bóng đèn tiết kiệm năng lượng","/ləʊ ˈenədʒi ˈlaɪt bʌlb/"],["turn off","phr. v.","tắt","/tɜːn ɒf/"],["heat","v / n","làm nóng; nhiệt","/hiːt/","heating (n): việc sưởi ấm"]],"u10l7":[["energy","n","năng lượng","/ˈenədʒi/","energetic (adj): tràn đầy năng lượng"],["source","n","nguồn","/sɔːs/"],["renew","v","làm mới; tái tạo","/rɪˈnjuː/","renewable (adj): có thể tái tạo · non-renewable (adj): không thể tái tạo"],["effect","n","tác động; hiệu quả","/ɪˈfekt/","effective (adj): hiệu quả · effectively (adv): một cách hiệu quả"],["drip","v","nhỏ giọt","/drɪp/"],["overheat","v","làm quá nóng","/ˌəʊvəˈhiːt/"],["overcool","v","làm quá lạnh","/ˌəʊvəˈkuːl/"]],"u11l1":[["hyperloop","n","hệ thống tàu siêu tốc trong ống","/ˈhaɪpəluːp/"],["teleporter","n","thiết bị dịch chuyển tức thời (giả tưởng)","/ˈtelɪpɔːtə(r)/"],["traffic jam","n. phr.","kẹt xe","/ˈtræfɪk dʒæm/"],["fume","n","khí, khói có hại","/fjuːm/"],["eco-friendly","adj","thân thiện với môi trường","/ˌiːkəʊ ˈfrendli/"],["pollute","v","gây ô nhiễm","/pəˈluːt/","pollution (n): sự ô nhiễm · polluting (adj): gây ô nhiễm"],["travel","v / n","đi lại; sự đi lại","/ˈtrævl/","traveller (n): người đi du lịch"]],"u11l2":[["bamboo-copter","n","chong chóng tre (phương tiện giả tưởng)","/ˌbæmˈbuː ˈkɒptə(r)/"],["skyTran","n","hệ thống tàu điện trên cao","/ˈskaɪtræn/"],["solar-powered","adj","chạy bằng năng lượng mặt trời","/ˌsəʊlə ˈpaʊəd/"],["driver","n","người lái xe","/ˈdraɪvə(r)/","drive (v): lái xe · driverless (adj): không người lái"],["sail","v","đi bằng thuyền buồm","/seɪl/","sailing (n): việc đi thuyền buồm"],["fly","v","bay","/flaɪ/","flight (n): chuyến bay"],["autopilot","n","bộ phận / chế độ lái tự động","/ˈɔːtəʊpaɪlət/"]],"u11l3":[["predict","v","dự đoán","/prɪˈdɪkt/","prediction (n): sự dự đoán"],["possessive pronoun","n. phr.","đại từ sở hữu","/pəˈzesɪv ˈprəʊnaʊn/"],["parking place","n. phr.","chỗ đỗ xe","/ˈpɑːkɪŋ pleɪs/"],["disappear","v","biến mất","/ˌdɪsəˈpɪə(r)/","disappearance (n): sự biến mất"],["appear","v","xuất hiện","/əˈpɪə(r)/","appearance (n): sự xuất hiện"]],"u11l4":[["certainly","adv","chắc chắn","/ˈsɜːtnli/","certain (adj): chắc chắn"],["probably","adv","có lẽ","/ˈprɒbəbli/","probable (adj): có khả năng xảy ra · probability (n): khả năng xảy ra"],["self-balancing","adj","tự cân bằng","/ˌself ˈbælənsɪŋ/"],["convenient","adj","tiện lợi","/kənˈviːniənt/","convenience (n): sự tiện lợi · conveniently (adv): một cách thuận tiện"],["switch","n / v","công tắc; bật / tắt","/swɪtʃ/"],["solowheel","n","xe điện một bánh","/ˈsəʊləʊwiːl/"]],"u11l5":[["charge","v","sạc điện","/tʃɑːdʒ/","charger (n): bộ sạc"],["passenger","n","hành khách","/ˈpæsɪndʒə(r)/"],["economical","adj","tiết kiệm","/ˌiːkəˈnɒmɪkl/","economically (adv): một cách tiết kiệm · economy (n): nền kinh tế; sự tiết kiệm"],["function","n","chức năng","/ˈfʌŋkʃn/"],["introduce","v","giới thiệu","/ˌɪntrəˈdjuːs/","introduction (n): sự giới thiệu"],["comfort","n","sự thoải mái","/ˈkʌmfət/","comfortable (adj): thoải mái · comfortably (adv): một cách thoải mái"],["run on","phr. v.","chạy bằng (nhiên liệu)","/rʌn ɒn/"]],"u11l6":[["bullet train","n. phr.","tàu cao tốc hình đầu đạn","/ˈbʊlɪt treɪn/"],["accident","n","tai nạn","/ˈæksɪdənt/"],["avoid","v","tránh","/əˈvɔɪd/","avoidable (adj): có thể tránh được"],["noise","n","tiếng ồn","/nɔɪz/","noisy (adj): ồn ào"],["advantage","n","ưu điểm","/ədˈvɑːntɪdʒ/","disadvantage (n): nhược điểm"],["convenient","adj","tiện lợi","/kənˈviːniənt/","convenience (n): sự tiện lợi"],["expensive","adj","đắt tiền","/ɪkˈspensɪv/","inexpensive (adj): không đắt tiền"]],"u11l7":[["bamboo-copter","n","chong chóng tre (phương tiện giả tưởng)","/ˌbæmˈbuː ˈkɒptə(r)/"],["skyTran","n","hệ thống tàu điện trên cao","/ˈskaɪtræn/"],["solar-powered","adj","chạy bằng năng lượng mặt trời","/ˌsəʊlə ˈpaʊəd/"],["driver","n","người lái xe","/ˈdraɪvə(r)/","drive (v): lái xe · driverless (adj): không người lái"],["electricity","n","điện","/ɪˌlekˈtrɪsəti/","electric (adj): chạy bằng điện"],["create","v","tạo ra","/kriˈeɪt/","creation (n): sự tạo ra · creative (adj): sáng tạo"],["imagine","v","tưởng tượng","/ɪˈmædʒɪn/","imagination (n): trí tưởng tượng · imaginary (adj): tưởng tượng; không có thật"]],"u12l1":[["landscape","n","phong cảnh","/ˈlændskeɪp/"],["penguin","n","chim cánh cụt","/ˈpeŋɡwɪn/"],["sunset","n","hoàng hôn","/ˈsʌnset/"],["island","n","hòn đảo","/ˈaɪlənd/"],["Australia","n","nước Úc","/ɒˈstreɪliə/","Australian (adj / n): thuộc Úc; người Úc"],["amaze","v","làm kinh ngạc","/əˈmeɪz/","amazing (adj): đáng kinh ngạc · amazed (adj): kinh ngạc · amazement (n): sự kinh ngạc"],["outdoor","adj","ngoài trời","/ˈaʊtdɔː(r)/"]],"u12l2":[["island country","n. phr.","đảo quốc","/ˈaɪlənd ˈkʌntri/"],["Scottish kilt","n. phr.","váy truyền thống nam Scotland","/ˈskɒtɪʃ kɪlt/"],["tattoo","n / v","hình xăm; xăm","/təˈtuː/"],["castle","n","lâu đài","/ˈkɑːsl/"],["coastline","n","đường bờ biển","/ˈkəʊstlaɪn/"],["native","adj / n","bản địa; người bản địa","/ˈneɪtɪv/"],["unique","adj","độc đáo","/juˈniːk/","uniquely (adv): một cách độc đáo"],["ancient","adj","cổ xưa","/ˈeɪnʃənt/"],["local","adj / n","thuộc địa phương; người địa phương","/ˈləʊkl/"]],"u12l3":[["article","n","mạo từ","/ˈɑːtɪkl/"],["attract","v","thu hút","/əˈtrækt/","attraction (n): điểm thu hút; điểm tham quan · attractive (adj): hấp dẫn"],["capital","n","thủ đô","/ˈkæpɪtl/"],["entertain","v","giải trí","/ˌentəˈteɪn/","entertainment (n): sự giải trí"],["Canadian","adj / n","thuộc Canada; người Canada","/kəˈneɪdiən/"]],"u12l4":[["amaze","v","làm kinh ngạc","/əˈmeɪz/","amazing (adj): đáng kinh ngạc · amazed (adj): kinh ngạc · amazement (n): sự kinh ngạc"],["royal","adj","thuộc hoàng gia","/ˈrɔɪəl/"],["population","n","dân số","/ˌpɒpjuˈleɪʃn/","populate (v): cư trú"],["fact","n","sự thật; thông tin","/fækt/"],["coast","n","bờ biển","/kəʊst/","coastal (adj): ven biển"]],"u12l5":[["shine","v","chiếu sáng","/ʃaɪn/","shining (adj): tỏa sáng; chan hòa ánh nắng"],["ancient","adj","cổ xưa","/ˈeɪnʃənt/"],["history","n","lịch sử","/ˈhɪstri/","historic (adj): có ý nghĩa lịch sử · historical (adj): thuộc lịch sử"],["rich","adj","phong phú; giàu có","/rɪtʃ/","richness (n): sự phong phú"],["culture","n","văn hóa","/ˈkʌltʃə(r)/","cultural (adj): thuộc văn hóa"],["create","v","sáng tạo","/kriˈeɪt/","creative (adj): sáng tạo · creativity (n): óc sáng tạo"]],"u12l6":[["tour","n / v","chuyến tham quan; đi tham quan","/tʊə(r)/","tourist (n): du khách · tourism (n): ngành du lịch"],["guard","n / v","lính gác; bảo vệ","/ɡɑːd/"],["schedule","n","lịch trình","/ˈʃedjuːl/"],["collection","n","bộ sưu tập","/kəˈlekʃn/","collect (v): sưu tầm"],["diary entry","n. phr.","trang nhật ký","/ˈdaɪəri ˈentri/"]],"u12l7":[["landscape","n","phong cảnh","/ˈlændskeɪp/"],["penguin","n","chim cánh cụt","/ˈpeŋɡwɪn/"],["sunset","n","hoàng hôn","/ˈsʌnset/"],["island","n","hòn đảo","/ˈaɪlənd/"],["symbol","n","biểu tượng","/ˈsɪmbl/","symbolise (v): tượng trưng"],["native","adj / n","bản địa; người bản địa","/ˈneɪtɪv/"],["poster","n","áp phích","/ˈpəʊstə(r)/"]],"u16l1":[["source","n","nguồn","/sɔːs/"],["symbol","n","biểu tượng","/ˈsɪmbl/"],["attract","v","thu hút","/əˈtrækt/","attraction (n): điểm thu hút · attractive (adj): hấp dẫn"],["renew","v","tái tạo","/rɪˈnjuː/","renewable (adj): có thể tái tạo"],["electricity","n","điện","/ɪˌlekˈtrɪsəti/","electrical (adj): thuộc điện"],["nature","n","thiên nhiên","/ˈneɪtʃə(r)/","natural (adj): tự nhiên"],["nation","n","quốc gia","/ˈneɪʃn/","national (adj): thuộc quốc gia"]],"u16l2":[["source","n","nguồn","/sɔːs/"],["symbol","n","biểu tượng","/ˈsɪmbl/"],["attract","v","thu hút","/əˈtrækt/","attraction (n): điểm thu hút · attractive (adj): hấp dẫn"],["float plane","n. phr.","thủy phi cơ","/ˈfləʊt pleɪn/"],["dogsled","n","xe trượt tuyết do chó kéo","/ˈdɒɡsled/"],["lane","n","làn đường","/leɪn/"],["land","v","hạ cánh","/lænd/"],["take off","phr. v.","cất cánh","/teɪk ɒf/"]]};
const VOCAB_MASTERED_KEY='els7-vocab-mastered-v1';
const VOCAB_GROUPS=[
  {id:'1',label:'Unit 1: Hobbies · Sở thích',units:['1']},
  {id:'2',label:'Unit 2: Healthy Living · Sống khỏe mạnh',units:['2']},
  {id:'3',label:'Unit 3: Community Service · Hoạt động cộng đồng',units:['3']},
  {id:'13',label:'Review 1 · Ôn tập Units 1–3',units:['13']},
  {id:'4',label:'Unit 4: Music and Arts · Âm nhạc & Nghệ thuật',units:['4']},
  {id:'5',label:'Unit 5: Food and Drinks · Đồ ăn & Thức uống',units:['5']},
  {id:'6',label:'Unit 6: A Visit to a School · Thăm trường học',units:['6']},
  {id:'14',label:'Review 2 · Ôn tập Units 4–6',units:['14']},
  {id:'7',label:'Unit 7: Traffic · Giao thông',units:['7']},
  {id:'8',label:'Unit 8: Films · Phim ảnh',units:['8']},
  {id:'9',label:'Unit 9: Festivals Around the World · Lễ hội',units:['9']},
  {id:'15',label:'Review 3 · Ôn tập Units 7–9',units:['15']},
  {id:'10',label:'Unit 10: Energy Sources · Nguồn năng lượng',units:['10']},
  {id:'11',label:'Unit 11: Travelling in the Future · Giao thông tương lai',units:['11']},
  {id:'12',label:'Unit 12: English-Speaking Countries · Các nước nói tiếng Anh',units:['12']},
  {id:'16',label:'Review 4 · Ôn tập Units 10–12',units:['16']},
  {id:'all',label:'🌟 Toàn bộ cả năm (Units 1–12 & Review 1–4)',units:['1','2','3','4','5','6','7','8','9','10','11','12','13','14','15','16']}
];

function getMasteredMap(){
  try{const o=JSON.parse(localStorage.getItem(VOCAB_MASTERED_KEY)||'{}');return (o&&typeof o==='object')?o:{};}catch{return {};}
}
function saveMasteredMap(o){
  try{localStorage.setItem(VOCAB_MASTERED_KEY,JSON.stringify(o));}catch{}
}
function mapVocabRows(u,rows){
  return (rows||[]).map(row=>({unit:String(u),w:row[0],pos:row[1]||'',vi:row[2]||'',ipa:row[3]||'',forms:row[4]||''}));
}
function getLessonOptionsForUnit(groupId){
  if(String(groupId)==='all')return [];
  const uNum=Number(groupId);
  const cfg=window.ELS_BRIDGE?.getConfig?.()||[];
  const uObj=cfg.find(x=>x.n===uNum);
  const names=uObj?.lessons||[];
  const opts=[];
  if(names.length){
    names.forEach((lName,i)=>{
      const lNum=i+1;
      const rows=ELS_VOCAB_LESSONS[`u${uNum}l${lNum}`]||[];
      if(rows.length)opts.push({lesson:String(lNum),label:`Tiết ${lNum}: ${lName} (${rows.length} từ)`,count:rows.length});
    });
  }else{
    for(let lNum=1;lNum<=10;lNum++){
      const rows=ELS_VOCAB_LESSONS[`u${uNum}l${lNum}`];
      if(rows&&rows.length)opts.push({lesson:String(lNum),label:`Lesson ${lNum} (${rows.length} từ)`,count:rows.length});
    }
  }
  return opts;
}
function getVocabWordsForSelection(groupId,lessonId='all'){
  const gid=String(groupId||'1');
  const lid=String(lessonId||'all');
  const seen=new Map();
  const addRow=(u,row)=>{
    const w=row[0],k=w.toLowerCase();
    const item={unit:String(u),w,pos:row[1]||'',vi:row[2]||'',ipa:row[3]||'',forms:row[4]||''};
    const prev=seen.get(k);
    if(!prev||(item.ipa.length>prev.ipa.length)||(item.forms.length>prev.forms.length)){
      seen.set(k,item);
    }
  };
  if(gid!=='all'&&lid!=='all'){
    const rows=ELS_VOCAB_LESSONS[`u${gid}l${lid}`]||[];
    rows.forEach(r=>addRow(gid,r));
    if(seen.size)return [...seen.values()];
  }
  const g=VOCAB_GROUPS.find(x=>x.id===gid)||VOCAB_GROUPS[0];
  g.units.forEach(u=>{
    for(let l=1;l<=12;l++){
      const rows=ELS_VOCAB_LESSONS[`u${u}l${l}`];
      if(!rows)continue;
      rows.forEach(r=>addRow(u,r));
    }
  });
  return [...seen.values()];
}

window.ELS_OPEN_VOCAB_STUDIO=(initialUnitId=null,initialLessonId=null)=>{
  const br=window.ELS_BRIDGE;
  const isTeacher=(br?.ROLE==='teacher'||D.body.dataset.audience==='teacher');
  const cur=br?.getCurrent?.();
  let selectedGroup=String(initialUnitId||(cur?.unit)||'1');
  if(!VOCAB_GROUPS.some(g=>g.id===selectedGroup))selectedGroup='1';

  let selectedLesson='all';
  if(initialLessonId!==null&&initialLessonId!==undefined&&String(initialLessonId)!==''){
    selectedLesson=String(initialLessonId);
  }else if(cur&&String(cur.unit)===selectedGroup&&cur.lesson){
    selectedLesson=String(cur.lesson);
  }

  let activeMode='flashcard'; // flashcard | match | scramble | listen
  let tvBig=false;

  const dlg=D.createElement('dialog');
  dlg.className='els-vg-dlg';
  const closeStudio=()=>{
    try{window.speechSynthesis?.cancel();}catch{}
    dlg.close();dlg.remove();
  };

  function escHtml(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}

  dlg.innerHTML=`<div class="els-vg-head">
      <h3>🎮 ${isTeacher?'Trò chơi Từ vựng lớp học (Theo từng Lesson)':'Luyện từ vựng theo từng Lesson'}</h3>
      <div class="els-vg-head-tools">
        ${isTeacher?'<button type="button" id="els-vg-tv" class="els-vg-head-btn" title="Phóng to chữ và nút để chiếu lên TV/máy chiếu">📺 Chiếu lớp</button>':''}
        <button type="button" id="els-vg-sfx" class="els-vg-head-btn els-vg-sfx-btn"></button>
        <button type="button" id="els-vg-close" class="els-vg-head-btn" style="font-size:16px;padding:4px 10px">✕</button>
      </div>
    </div>
    <div class="els-vg-body">
      <div class="els-vg-top-controls">
        <select id="els-vg-unit" aria-label="Chọn Unit hoặc Review">
          ${VOCAB_GROUPS.map(g=>`<option value="${g.id}"${g.id===selectedGroup?' selected':''}>${escHtml(g.label)}</option>`).join('')}
        </select>
        <select id="els-vg-lesson" aria-label="Chọn Lesson hoặc Cả Unit"></select>
        <button type="button" id="els-vg-shuffle" class="els-v2-btn">🔀 Trộn mới</button>
      </div>
      <div class="els-vg-modes">
        <button type="button" class="els-vg-mode-btn active" data-mode="flashcard"><span class="ico">🃏</span><span>Thẻ lật từ</span></button>
        <button type="button" class="els-vg-mode-btn" data-mode="match"><span class="ico">🔗</span><span>Nối Anh–Việt</span></button>
        <button type="button" class="els-vg-mode-btn" data-mode="scramble"><span class="ico">🔤</span><span>Xếp chữ</span></button>
        <button type="button" class="els-vg-mode-btn" data-mode="listen"><span class="ico">🎧</span><span>Nghe Đúng/Sai</span></button>
      </div>
      <div id="els-vg-stage" class="els-vg-stage"></div>
    </div>`;

  D.body.appendChild(dlg);
  window.ELS_SET_SFX(window.ELS_SFX_ENABLED());

  const unitSel=dlg.querySelector('#els-vg-unit');
  const lessonSel=dlg.querySelector('#els-vg-lesson');
  const stageEl=dlg.querySelector('#els-vg-stage');
  dlg.querySelector('#els-vg-close').onclick=closeStudio;
  dlg.querySelector('#els-vg-sfx').onclick=()=>{
    const next=!window.ELS_SFX_ENABLED();
    window.ELS_SET_SFX(next);
    if(next)window.ELS_PLAY_SFX('correct');
  };
  dlg.querySelector('#els-vg-tv')?.addEventListener('click',ev=>{
    tvBig=!tvBig;
    dlg.classList.toggle('els-vg-tv',tvBig);
    ev.currentTarget.classList.toggle('active',tvBig);
    ev.currentTarget.textContent=tvBig?'📺 Đang phóng to':'📺 Chiếu lớp';
  });

  function populateLessons(keepLesson=null){
    if(selectedGroup==='all'){
      const totalAll=getVocabWordsForSelection('all','all').length;
      lessonSel.innerHTML=`<option value="all">📚 Tất cả 97 tiết (${totalAll} từ)</option>`;
      lessonSel.disabled=true;
      selectedLesson='all';
      return;
    }
    const opts=getLessonOptionsForUnit(selectedGroup);
    const unitTotal=getVocabWordsForSelection(selectedGroup,'all').length;
    const isRev=Number(selectedGroup)>=13;
    const allLbl=isRev?`📚 Cả bài Review (${unitTotal} từ)`:`📚 Cả Unit ${selectedGroup} (${unitTotal} từ)`;
    const validIds=new Set(['all',...opts.map(o=>o.lesson)]);
    selectedLesson=(keepLesson&&validIds.has(String(keepLesson)))?String(keepLesson):'all';
    lessonSel.disabled=false;
    lessonSel.innerHTML=`<option value="all"${selectedLesson==='all'?' selected':''}>${escHtml(allLbl)}</option>`
      +opts.map(o=>`<option value="${o.lesson}"${selectedLesson===o.lesson?' selected':''}>${escHtml(o.label)}</option>`).join('');
  }

  function renderMode(){
    try{window.speechSynthesis?.cancel();}catch{}
    dlg.querySelectorAll('.els-vg-mode-btn').forEach(b=>b.classList.toggle('active',b.dataset.mode===activeMode));
    const words=getVocabWordsForSelection(selectedGroup,selectedLesson);
    const unitPool=getVocabWordsForSelection(selectedGroup,'all');
    if(!words.length){
      stageEl.innerHTML='<p style="text-align:center;color:#5a6965">Chưa có dữ liệu từ vựng cho mục này.</p>';
      return;
    }
    if(activeMode==='flashcard')renderFlashcards(words);
    else if(activeMode==='match')renderMatchGame(words);
    else if(activeMode==='scramble')renderScrambleGame(words);
    else renderListenTF(words,unitPool);
  }

  /* --- MODE 1: FLASHCARD 2 MẶT --- */
  let fcOnlyUnmastered=false;
  function renderFlashcards(allWords){
    const mMap=getMasteredMap();
    let deck=fcOnlyUnmastered?allWords.filter(x=>!mMap[x.w.toLowerCase()]):[...allWords];
    if(!deck.length){fcOnlyUnmastered=false;deck=[...allWords];}
    let idx=0,flipped=false;

    function draw(){
      const item=deck[idx];
      const isKnown=!!getMasteredMap()[item.w.toLowerCase()];
      const curMastered=allWords.filter(x=>getMasteredMap()[x.w.toLowerCase()]).length;
      const scopeHint=selectedLesson!=='all'?(lessonSel.options[lessonSel.selectedIndex]?.textContent||''):`Kho đang chọn: ${allWords.length} từ`;
      stageEl.innerHTML=`
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;font-size:13.5px;color:#48615c">
          <span><strong>Thẻ ${idx+1}/${deck.length}</strong>${!isTeacher?` · Đã thuộc: <strong style="color:#15803d">${curMastered}/${allWords.length}</strong>`:` · ${escHtml(scopeHint)}`}</span>
          ${!isTeacher?`<label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;font-weight:600">
            <input id="els-fc-filter" type="checkbox"${fcOnlyUnmastered?' checked':''}> Chỉ xem từ chưa thuộc
          </label>`:''}
        </div>
        <div id="els-fc-card" class="els-fc-card${flipped?' flipped':''}" role="button" tabindex="0">
          ${!flipped?`
            <div class="els-fc-pos">${escHtml(item.pos||'vocab')}</div>
            <div class="els-fc-word">${escHtml(item.w)}</div>
            ${item.ipa?`<div class="els-fc-ipa">${escHtml(item.ipa)}</div>`:''}
            <div class="els-vg-audio-row">
              <button type="button" id="els-fc-spk" class="els-vg-spk-btn">🔊 Nghe</button>
              <button type="button" id="els-fc-slow" class="els-vg-spk-btn slow">🐢 Chậm (0.7x)</button>
            </div>
            <div class="els-fc-hint">👆 Chạm vào thẻ để lật xem nghĩa tiếng Việt</div>
          `:`
            <div class="els-fc-pos">${escHtml(item.w)} (${escHtml(item.pos||'vocab')})</div>
            <div class="els-fc-vi">${escHtml(item.vi)}</div>
            ${item.ipa?`<div class="els-fc-ipa">${escHtml(item.ipa)}</div>`:''}
            ${item.forms?`<div class="els-fc-forms"><strong>Word forms:</strong> ${escHtml(item.forms)}</div>`:''}
            <div class="els-vg-audio-row">
              <button type="button" id="els-fc-spk" class="els-vg-spk-btn">🔊 Nghe</button>
              <button type="button" id="els-fc-slow" class="els-vg-spk-btn slow">🐢 Chậm (0.7x)</button>
            </div>
            <div class="els-fc-hint">👆 Chạm lại để quay về mặt tiếng Anh</div>
          `}
        </div>
        <div class="els-fc-nav">
          <button type="button" id="els-fc-prev" class="els-v2-btn">‹ Trước</button>
          ${!isTeacher?`<button type="button" id="els-fc-know" class="els-v2-btn${isKnown?' primary':''}">${isKnown?'✓ Đã thuộc từ này':'☆ Đánh dấu đã thuộc'}</button>`:`<button type="button" id="els-fc-flipbtn" class="els-v2-btn">${flipped?'🔄 Xem tiếng Anh':'🔄 Lật xem nghĩa'}</button>`}
          <button type="button" id="els-fc-next" class="els-v2-btn primary">Sau ›</button>
        </div>`;

      stageEl.querySelector('#els-fc-filter')?.addEventListener('change',ev=>{
        fcOnlyUnmastered=ev.target.checked;
        renderFlashcards(allWords);
      });
      const card=stageEl.querySelector('#els-fc-card');
      card.onclick=()=>{flipped=!flipped;window.ELS_PLAY_SFX('tap');draw();};
      stageEl.querySelector('#els-fc-flipbtn')?.addEventListener('click',()=>{flipped=!flipped;window.ELS_PLAY_SFX('tap');draw();});
      stageEl.querySelector('#els-fc-spk').onclick=ev=>{ev.stopPropagation();window.ELS_SPEAK_EN(item.w,0.92,ev.currentTarget);};
      stageEl.querySelector('#els-fc-slow').onclick=ev=>{ev.stopPropagation();window.ELS_SPEAK_EN(item.w,0.68,ev.currentTarget);};
      stageEl.querySelector('#els-fc-prev').onclick=()=>{idx=(idx-1+deck.length)%deck.length;flipped=false;draw();};
      stageEl.querySelector('#els-fc-next').onclick=()=>{idx=(idx+1)%deck.length;flipped=false;draw();};
      stageEl.querySelector('#els-fc-know')?.addEventListener('click',()=>{
        const m=getMasteredMap();
        const k=item.w.toLowerCase();
        if(m[k])delete m[k];else{m[k]=1;window.ELS_PLAY_SFX('correct');}
        saveMasteredMap(m);
        draw();
      });
    }
    draw();
  }

  /* --- MODE 2: NỐI CẶP ANH - VIỆT --- */
  function renderMatchGame(allWords){
    const roundWords=shuffleArr(allWords).slice(0,Math.min(5,allWords.length));
    const leftList=shuffleArr(roundWords);
    const rightList=shuffleArr(roundWords);
    let pickLeft=null,pickRight=null,matched=new Set(),mistakes=0;

    function draw(){
      const total=roundWords.length;
      const done=matched.size;
      stageEl.innerHTML=`
        <div class="els-quiz-segs-wrap">
          <div class="els-quiz-segs">${roundWords.map((_,i)=>`<span class="els-quiz-seg${i<done?' ok':''}"></span>`).join('')}</div>
          <span class="els-quiz-seg-badge">${done}/${total} cặp</span>
        </div>
        <p style="margin:0 0 8px;text-align:center;font-size:14px;color:#4f635e;font-weight:600">Chạm một từ tiếng Anh bên trái, rồi chạm nghĩa tiếng Việt đúng bên phải</p>
        ${done===total?`
          <div style="text-align:center;padding:18px;background:#e7f7ef;border:1px solid #a3dfc1;border-radius:14px;margin-bottom:12px">
            <div style="font-size:20px;font-weight:800;color:#115e3b;margin-bottom:6px">🎉 Hoàn thành xuất sắc ${total}/${total} cặp!</div>
            <div style="font-size:13.5px;color:#294943;margin-bottom:12px">${mistakes===0?'Không sai lần nào — tuyệt đỉnh!':'Số lần chọn nhầm: '+mistakes}</div>
            <button type="button" id="els-mt-again" class="els-v2-btn primary">▶ Chơi lượt mới</button>
          </div>
        `:''}
        <div class="els-match-grid">
          <div class="els-match-col" id="els-mt-left">
            ${leftList.map((it,i)=>{
              const isDone=matched.has(it.w);
              const isSel=pickLeft===i;
              return `<button type="button" class="els-match-item${isDone?' matched':''}${isSel?' selected':''}" data-li="${i}"${isDone?' disabled':''}><span>🔊</span><span>${escHtml(it.w)}</span></button>`;
            }).join('')}
          </div>
          <div class="els-match-col" id="els-mt-right">
            ${rightList.map((it,i)=>{
              const isDone=matched.has(it.w);
              const isSel=pickRight===i;
              return `<button type="button" class="els-match-item${isDone?' matched':''}${isSel?' selected':''}" data-ri="${i}"${isDone?' disabled':''}>${escHtml(it.vi)}</button>`;
            }).join('')}
          </div>
        </div>`;

      stageEl.querySelector('#els-mt-again')?.addEventListener('click',()=>renderMatchGame(allWords));

      const tryCheck=()=>{
        if(pickLeft===null||pickRight===null)return;
        const lItem=leftList[pickLeft],rItem=rightList[pickRight];
        if(lItem.w===rItem.w){
          matched.add(lItem.w);
          pickLeft=null;pickRight=null;
          if(matched.size===roundWords.length){
            window.ELS_PLAY_SFX('win');
            window.ELS_FIREWORKS();
          }else{
            window.ELS_PLAY_SFX('correct');
          }
          draw();
        }else{
          mistakes++;
          window.ELS_PLAY_SFX('wrong');
          const lBtn=stageEl.querySelector(`[data-li="${pickLeft}"]`);
          const rBtn=stageEl.querySelector(`[data-ri="${pickRight}"]`);
          lBtn?.classList.add('shake');rBtn?.classList.add('shake');
          pickLeft=null;pickRight=null;
          setTimeout(()=>draw(),380);
        }
      };

      stageEl.querySelectorAll('[data-li]').forEach(btn=>btn.onclick=()=>{
        const i=Number(btn.dataset.li);
        window.ELS_SPEAK_EN(leftList[i].w,0.92);
        pickLeft=(pickLeft===i)?null:i;
        draw();
        tryCheck();
      });
      stageEl.querySelectorAll('[data-ri]').forEach(btn=>btn.onclick=()=>{
        const i=Number(btn.dataset.ri);
        pickRight=(pickRight===i)?null:i;
        draw();
        tryCheck();
      });
    }
    draw();
  }

  /* --- MODE 3: XẾP CHỮ THÀNH TỪ --- */
  function renderScrambleGame(allWords){
    const eligible=allWords.filter(x=>{
      const letters=x.w.replace(/[^A-Za-z]/g,'');
      return letters.length>=3&&letters.length<=14&&/^[A-Za-z\s\-]+$/.test(x.w);
    });
    const basePool=eligible.length?eligible:allWords;
    const pool=shuffleArr(basePool).slice(0,Math.min(6,basePool.length));
    let qIdx=0,score=0,results=[];

    function setupWord(){
      if(qIdx>=pool.length){
        const pct=Math.round(score*100/Math.max(1,pool.length));
        if(pct>=80){window.ELS_PLAY_SFX('win');window.ELS_FIREWORKS();}
        stageEl.innerHTML=`<div style="text-align:center;padding:20px">
          <div style="font-size:24px;font-weight:850;color:#115e3b;margin-bottom:8px">🏆 Hoàn thành Xếp chữ: ${score}/${pool.length} từ (${pct}%)</div>
          <p style="color:#4f635e;margin:0 0 14px">Luyện viết mặt chữ đều đặn giúp em nhớ chính tả chuẩn xác trong bài kiểm tra.</p>
          <button type="button" id="els-scr-restart" class="els-v2-btn primary">▶ Chơi lượt mới</button>
        </div>`;
        stageEl.querySelector('#els-scr-restart').onclick=()=>renderScrambleGame(allWords);
        return;
      }
      const item=pool[qIdx];
      const targetChars=[...item.w].filter(c=>/[A-Za-z]/.test(c));
      const targetLower=targetChars.join('').toLowerCase();
      let tiles=shuffleArr(targetChars.map((ch,i)=>({id:i,ch:ch.toLowerCase()})));
      if(tiles.map(t=>t.ch).join('')===targetLower&&tiles.length>1)tiles.reverse();
      const picked=[];
      let status='';

      function drawWord(){
        const curStr=picked.map(id=>tiles.find(t=>t.id===id)?.ch||'').join('');
        let charPos=0;
        const slotsHtml=[...item.w].map(ch=>{
          if(!/[A-Za-z]/.test(ch))return `<span class="els-scr-space">${ch==='-'?'-':''}</span>`;
          const filledCh=curStr[charPos]||'';
          const myPos=charPos;
          charPos++;
          return `<button type="button" class="els-scr-slot${filledCh?' filled':''}${status?' '+status:''}" data-slot="${myPos}"${!filledCh||status==='ok'?' disabled':''}>${escHtml(filledCh)}</button>`;
        }).join('');

        stageEl.innerHTML=`
          <div class="els-quiz-segs-wrap">
            <div class="els-quiz-segs">${pool.map((_,i)=>`<span class="els-quiz-seg${results[i]==='ok'?' ok':results[i]==='bad'?' bad':i===qIdx?' current':''}"></span>`).join('')}</div>
            <span class="els-quiz-seg-badge">${qIdx+1}/${pool.length}</span>
          </div>
          <div style="text-align:center">
            <div style="font-size:13px;font-weight:700;color:#187e78;text-transform:uppercase;letter-spacing:.04em">Sắp xếp chữ cái thành từ đúng (${escHtml(item.pos||'vocab')})</div>
            <div style="font-size:clamp(20px,3.6vw,26px);font-weight:800;color:#1a3532;margin:6px 0">${escHtml(item.vi)}</div>
            <div class="els-vg-audio-row">
              <button type="button" id="els-scr-spk" class="els-vg-spk-btn">🔊 Nghe</button>
              <button type="button" id="els-scr-slow" class="els-vg-spk-btn slow">🐢 Chậm (0.7x)</button>
            </div>
          </div>
          <div class="els-scr-slots">${slotsHtml}</div>
          <div class="els-scr-tiles">
            ${tiles.map(t=>`<button type="button" class="els-scr-tile${picked.includes(t.id)?' used':''}" data-tid="${t.id}">${escHtml(t.ch)}</button>`).join('')}
          </div>
          <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:8px">
            <button type="button" id="els-scr-del" class="els-v2-btn"${!picked.length||status==='ok'?' disabled':''}>↺ Xóa chữ cuối</button>
            <button type="button" id="els-scr-hint" class="els-v2-btn"${status==='ok'?' disabled':''}>💡 Gợi ý 1 chữ</button>
            ${status==='ok'?`<button type="button" id="els-scr-next" class="els-v2-btn primary">Từ tiếp theo →</button>`:`<button type="button" id="els-scr-skip" class="els-v2-btn">Xem đáp án</button>`}
          </div>
          ${status==='ok'?`<div style="text-align:center;margin-top:10px;font-weight:750;color:#15803d">✓ Chính xác: ${escHtml(item.w)}!</div>`:''}
          ${status==='bad'?`<div style="text-align:center;margin-top:10px;font-weight:750;color:#b91c1c">✕ Chưa đúng chính tả — bấm "Xóa chữ cuối" để sửa lại nhé!</div>`:''}`;

        stageEl.querySelector('#els-scr-spk').onclick=ev=>window.ELS_SPEAK_EN(item.w,0.92,ev.currentTarget);
        stageEl.querySelector('#els-scr-slow').onclick=ev=>window.ELS_SPEAK_EN(item.w,0.68,ev.currentTarget);
        stageEl.querySelector('#els-scr-del').onclick=()=>{
          if(picked.length&&status!=='ok'){picked.pop();status='';drawWord();}
        };
        stageEl.querySelector('#els-scr-hint').onclick=()=>{
          if(status==='ok')return;
          status='';
          while(picked.length){
            const idxCheck=picked.length-1;
            const ch=tiles.find(t=>t.id===picked[idxCheck])?.ch;
            if(ch!==targetLower[idxCheck])picked.pop();
            else break;
          }
          const nextNeeded=targetLower[picked.length];
          const found=tiles.find(t=>t.ch===nextNeeded&&!picked.includes(t.id));
          if(found)picked.push(found.id);
          checkComplete();
          drawWord();
        };
        stageEl.querySelector('#els-scr-skip')?.addEventListener('click',()=>{
          results[qIdx]='bad';
          window.ELS_PLAY_SFX('wrong');
          picked.length=0;
          targetLower.split('').forEach(ch=>{
            const t=tiles.find(x=>x.ch===ch&&!picked.includes(x.id));
            if(t)picked.push(t.id);
          });
          status='ok';
          drawWord();
        });
        stageEl.querySelector('#els-scr-next')?.addEventListener('click',()=>{qIdx++;setupWord();});
        stageEl.querySelectorAll('[data-tid]').forEach(btn=>btn.onclick=()=>{
          if(status==='ok')return;
          const id=Number(btn.dataset.tid);
          if(picked.includes(id))return;
          status='';
          picked.push(id);
          window.ELS_PLAY_SFX('tap');
          checkComplete();
          drawWord();
        });
        stageEl.querySelectorAll('[data-slot]').forEach(btn=>btn.onclick=()=>{
          if(status==='ok')return;
          const p=Number(btn.dataset.slot);
          if(p<picked.length){picked.splice(p,1);status='';drawWord();}
        });
      }

      function checkComplete(){
        if(picked.length<targetChars.length)return;
        const ans=picked.map(id=>tiles.find(t=>t.id===id)?.ch||'').join('');
        if(ans===targetLower){
          status='ok';
          if(!results[qIdx]){results[qIdx]='ok';score++;}
          window.ELS_PLAY_SFX('correct');
          window.ELS_SPEAK_EN(item.w,0.92);
        }else{
          status='bad';
          window.ELS_PLAY_SFX('wrong');
        }
      }

      drawWord();
    }
    setupWord();
  }

  /* --- MODE 4: NGHE CHỌN ĐÚNG / SAI --- */
  function renderListenTF(allWords,distractorPool){
    const count=Math.min(8,allWords.length);
    const chosen=shuffleArr(allWords).slice(0,count);
    const poolForFalse=(distractorPool&&distractorPool.length>=allWords.length)?distractorPool:allWords;
    const qs=chosen.map(item=>{
      const isTrue=Math.random()<0.5||poolForFalse.length<2;
      let shownVi=item.vi;
      if(!isTrue){
        const others=poolForFalse.filter(x=>x.w!==item.w&&x.vi!==item.vi);
        shownVi=others.length?others[Math.floor(Math.random()*others.length)].vi:item.vi;
      }
      return {item,shownVi,isTrue:shownVi===item.vi};
    });
    let idx=0,score=0,marks=[],answered=null;

    function draw(){
      if(idx>=qs.length){
        const pct=Math.round(score*100/Math.max(1,qs.length));
        if(pct>=80){window.ELS_PLAY_SFX('win');window.ELS_FIREWORKS();}
        stageEl.innerHTML=`<div style="text-align:center;padding:20px">
          <div style="font-size:24px;font-weight:850;color:#115e3b;margin-bottom:8px">🎧 Kết quả Luyện nghe: ${score}/${qs.length} câu đúng (${pct}%)</div>
          <p style="color:#4f635e;margin:0 0 14px">Nghe phản xạ nhanh giúp em nhận diện từ vựng tốt hơn trong bài nghe SGK.</p>
          <button type="button" id="els-tf-again" class="els-v2-btn primary">▶ Chơi lượt mới</button>
        </div>`;
        stageEl.querySelector('#els-tf-again').onclick=()=>renderListenTF(allWords,distractorPool);
        return;
      }
      const q=qs[idx];
      const ok=answered!==null&&(answered===q.isTrue);
      stageEl.innerHTML=`
        <div class="els-quiz-segs-wrap">
          <div class="els-quiz-segs">${qs.map((_,i)=>`<span class="els-quiz-seg${marks[i]==='ok'?' ok':marks[i]==='bad'?' bad':i===idx?' current':''}"></span>`).join('')}</div>
          <span class="els-quiz-seg-badge">${idx+1}/${qs.length}</span>
        </div>
        <div style="text-align:center;font-size:14px;font-weight:700;color:#187e78">Nghe từ tiếng Anh rồi chọn nghĩa dưới đây là Đúng hay Sai</div>
        <div class="els-vg-audio-row">
          <button type="button" id="els-tf-spk" class="els-vg-spk-btn">🔊 Nghe</button>
          <button type="button" id="els-tf-slow" class="els-vg-spk-btn slow">🐢 Chậm (0.7x)</button>
        </div>
        <div class="els-tf-meaning-box">“${escHtml(q.shownVi)}”</div>
        <div class="els-tf-btns">
          <button type="button" id="els-tf-yes" class="els-tf-btn yes${answered===true?(ok?' correct':' wrong'):(answered===false&&q.isTrue?' correct':'')}"${answered!==null?' disabled':''}>✓ Đúng</button>
          <button type="button" id="els-tf-no" class="els-tf-btn no${answered===false?(ok?' correct':' wrong'):(answered===true&&!q.isTrue?' correct':'')}"${answered!==null?' disabled':''}>✕ Sai</button>
        </div>
        ${answered!==null?`
          <div style="margin-top:12px;padding:11px 14px;border-radius:10px;background:${ok?'#ecfdf5':'#fef2f2'};border:1px solid ${ok?'#a7f3d0':'#fecaca'};color:${ok?'#166534':'#991b1b'};font-size:14.5px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <span><strong>${ok?'✓ Chính xác!':'✕ Chưa đúng!'}</strong> Từ vừa đọc là <strong>${escHtml(q.item.w)}</strong> (${escHtml(q.item.pos)}) = <strong>${escHtml(q.item.vi)}</strong></span>
            <button type="button" id="els-tf-next" class="els-v2-btn primary">${idx+1<qs.length?'Câu tiếp →':'Xem kết quả'}</button>
          </div>
        `:''}`;

      const spkBtn=stageEl.querySelector('#els-tf-spk');
      spkBtn.onclick=()=>window.ELS_SPEAK_EN(q.item.w,0.92,spkBtn);
      stageEl.querySelector('#els-tf-slow').onclick=ev=>window.ELS_SPEAK_EN(q.item.w,0.68,ev.currentTarget);
      const answerWith=val=>{
        if(answered!==null)return;
        answered=val;
        const isRight=(val===q.isTrue);
        marks[idx]=isRight?'ok':'bad';
        if(isRight){score++;window.ELS_PLAY_SFX('correct');}
        else window.ELS_PLAY_SFX('wrong');
        draw();
      };
      stageEl.querySelector('#els-tf-yes').onclick=()=>answerWith(true);
      stageEl.querySelector('#els-tf-no').onclick=()=>answerWith(false);
      stageEl.querySelector('#els-tf-next')?.addEventListener('click',()=>{idx++;answered=null;draw();});

      if(answered===null){
        setTimeout(()=>window.ELS_SPEAK_EN(q.item.w,0.92,spkBtn),160);
      }
    }
    draw();
  }

  unitSel.onchange=()=>{
    selectedGroup=unitSel.value;
    populateLessons('all');
    renderMode();
  };
  lessonSel.onchange=()=>{
    selectedLesson=lessonSel.value;
    renderMode();
  };
  dlg.querySelector('#els-vg-shuffle').onclick=()=>renderMode();
  dlg.querySelectorAll('.els-vg-mode-btn').forEach(b=>b.onclick=()=>{
    activeMode=b.dataset.mode;
    renderMode();
  });

  populateLessons(selectedLesson);
  renderMode();
  dlg.showModal();
};

// Gắn nút 🎮 Luyện từ vựng trên Trang chủ + Thanh công cụ trong tiết học + Hồ sơ Học sinh + Phụ đề tiếng Việt thẻ Unit
(function wireV14HomeAndToolbar(){
  function attachClassroomVocabBtn(){
    const nav=D.querySelector('#classroom .simple-nav');
    if(!nav||nav.querySelector('#els-btn-vocab-game'))return;
    const btn=D.createElement('button');
    btn.id='els-btn-vocab-game';
    btn.type='button';
    btn.className='els-ttool';
    btn.textContent='🎮 Từ vựng';
    btn.title='Mở trò chơi & luyện từ vựng đúng theo Lesson đang mở (Thẻ lật · Nối cặp · Xếp chữ · Nghe Đúng/Sai)';
    btn.onclick=()=>{
      const cur=window.ELS_BRIDGE?.getCurrent?.();
      window.ELS_OPEN_VOCAB_STUDIO(cur?.unit||'1',cur?.lesson||'all');
    };
    const toolsBtn=nav.querySelector('#learning-tools');
    if(toolsBtn)toolsBtn.insertAdjacentElement('afterend',btn);
    else nav.appendChild(btn);
  }

  let welcomeChecked=false;
  const _origEnhanceHomeV14=window.ELS_ENHANCE_HOME;
  window.ELS_ENHANCE_HOME=()=>{
    _origEnhanceHomeV14?.();
    attachClassroomVocabBtn();
    const br=window.ELS_BRIDGE;
    if(!br)return;
    const root=D.getElementById('home-page');
    if(!root)return;
    const S=br.getState(),cfgAll=br.getConfig()||[];
    const sem=S.semester||'hk1';
    const cfgVis=cfgAll.filter(x=>sem==='all'||(x.semester||'hk1')===sem).sort((a,b)=>(a.order||a.n)-(b.order||b.n));

    // 1. Nút 🎮 Trò chơi / Luyện từ vựng theo từng Lesson trên Trang chủ
    const actRow=root.querySelector('.els-v2-actions');
    if(actRow&&!actRow.querySelector('#els-btn-vocab-home')){
      const bVocab=D.createElement('button');
      bVocab.id='els-btn-vocab-home';
      bVocab.type='button';
      bVocab.className='els-v2-btn primary';
      bVocab.style.background='#0f766e';
      bVocab.textContent=br.ROLE==='teacher'?'🎮 Trò chơi từ vựng':'🎮 Luyện từ vựng theo Lesson';
      bVocab.onclick=()=>{
        if(br.ROLE==='teacher'){
          const clsData=loadClasses();if(window.ELS_CLASSROOM)clsData.active=window.ELS_CLASSROOM.getActive();
          const activeCls=clsData.list.find(c=>c.name===clsData.active)||clsData.list[0];if(activeCls&&S.last)Object.assign(activeCls,S.last);
          window.ELS_OPEN_VOCAB_STUDIO(activeCls?.unit||S.last?.unit||'1',activeCls?.lesson||S.last?.lesson||'1');
        }else{
          window.ELS_OPEN_VOCAB_STUDIO(S.last?.unit||'1',S.last?.lesson||'1');
        }
      };
      actRow.insertBefore(bVocab,actRow.firstChild);
    }

    // 2. Phụ đề tiếng Việt gọn trên từng thẻ Unit
    const cards=root.querySelectorAll('#home-page .unit');
    cards.forEach((card,idx)=>{
      const u=cfgVis[idx];
      if(!u||card.querySelector('.els-unit-vi-sub'))return;
      const vi=UNIT_VI_SUBTITLES[u.n];
      if(!vi)return;
      const h=card.querySelector('h2,h3');
      if(h){
        const sub=D.createElement('div');
        sub.className='els-unit-vi-sub';
        sub.textContent=vi;
        h.insertAdjacentElement('afterend',sub);
      }
    });

    // 3. Thanh hồ sơ gọn đầu trang Học sinh + Khung chào lần đầu (CHỈ ở cổng Học sinh)
    if(br.ROLE==='student'){
      root.querySelectorAll('.els-stu-profile-bar').forEach(x=>x.remove());
      const bar=D.createElement('div');
      bar.className='els-stu-profile-bar';
      const hasName=!!String(S.name||'').trim();
      const hasCls=!!String(S.className||'').trim();
      const initial=(hasName?String(S.name).trim().split(/\s+/).pop()[0]:'E').toUpperCase();
      bar.innerHTML=`<div class="els-stu-profile-info">
          <span class="els-stu-avatar">${initial}</span>
          <div>
            <div style="font-weight:800;font-size:15.5px">${hasName?String(S.name).replace(/</g,'&lt;'):'Chưa nhập họ tên'} ${hasCls?`<span style="color:#187e78">· Lớp ${String(S.className).replace(/</g,'&lt;')}</span>`:''}</div>
            <div style="font-size:12.5px;color:#526964">${hasName&&hasCls?'Thông tin tự động điền khi nộp bài Google Sheets & báo cáo Zalo':'Nhập Tên & Lớp 1 lần để lưu tiến độ và nộp bài nhanh'}</div>
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" id="els-stu-edit-btn" class="els-v2-btn" style="padding:7px 13px;font-size:13.5px">${hasName&&hasCls?'✏️ Đổi tên':'👤 Nhập tên & lớp'}</button>
          <button type="button" id="els-stu-xfer-btn" class="els-v2-btn" style="padding:7px 12px;font-size:13px;background:#eef7f6;border-color:#9fc9be;color:#125c58" title="Sao chép mã tiến độ để chuyển từ điện thoại sang máy tính (hoặc ngược lại)">🔄 Chuyển máy / Mã tiến độ</button>
        </div>`;
      bar.querySelector('#els-stu-edit-btn').onclick=()=>openStudentProfileModal(false);
      bar.querySelector('#els-stu-xfer-btn').onclick=()=>window.ELS_OPEN_PROGRESS_TRANSFER?.();
      root.insertBefore(bar,root.firstChild);

      // Hiện khung chào lần đầu nếu chưa có Tên/Lớp, chưa bỏ qua, và không mở thẳng bằng deep link
      const classroom=D.getElementById('classroom');
      const sp=new URLSearchParams(location.search);
      const isDeepLink=location.hash.includes('v16=')||sp.has('unit')||sp.has('u');
      const skipped=(()=>{try{return sessionStorage.getItem('els7-welcome-skipped')==='1';}catch{return false;}})();
      if(!welcomeChecked&&(!hasName||!hasCls)&&!skipped&&!isDeepLink&&classroom?.hidden){
        welcomeChecked=true;
        setTimeout(()=>openStudentProfileModal(true),220);
      }
    }
  };
  window.ELS_ENHANCE_HOME_V2_REFRESH=()=>window.ELS_ENHANCE_HOME?.();

  if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',attachClassroomVocabBtn);
  else setTimeout(attachClassroomVocabBtn,80);
})();


/* ========== 22. KÉO THẢ VÀO ĐÚNG VỊ TRÍ CHỖ TRỐNG + CHUẨN HÓA CÂU ĐIỀN TỪ >= 2 CHỖ TRỐNG (V14.2) ========== */
(function initDragDropAndMultiBlankPolish(){
  const BOX_HEAD_RE=/\b(from the box|in the box|words? below|verbs? below|phrases? below|word bank)\b/i;

  function makePlaceholder(count){
    if(count===2)return 'first blank / second blank';
    return Array.from({length:count},(_,i)=>'blank '+(i+1)).join(' / ');
  }

  function enhanceDoc(doc){
    if(!doc||!doc.body)return;

    if(!doc.getElementById('els-v142-dd-multi-style')){
      const st=doc.createElement('style');
      st.id='els-v142-dd-multi-style';
      st.textContent=`
        /* A. GHIM CỐ ĐỊNH MỌI KHUNG TỪ KÉO THẢ (HKI + HKII + Review 1–4) để không phải cuộn tìm từ */
        html[data-els-layout="unit3"] body #screen .els-auto-wordbank,
        html[data-els-layout="unit3"] body #screen .wordbank:not(.question .wordbank),
        html[data-els-layout="unit3"] body #screen .meaning-word-bank,
        html[data-els-layout="unit3"] body #screen .skills1-word-bank{
          position:sticky !important;
          top:var(--els-wb-top, var(--els-sticky-top, 52px)) !important;
          z-index:14 !important;
          display:flex !important;
          flex-wrap:wrap !important;
          align-items:center !important;
          gap:7px 8px !important;
          padding:8px 11px !important;
          margin:6px 0 12px !important;
          border-radius:10px !important;
          background:#eef8f5 !important;
          border:1.5px solid #9fd0c2 !important;
          box-shadow:0 4px 12px rgba(16,62,58,0.11) !important;
          max-height:28vh !important;
          overflow-y:auto !important;
          overscroll-behavior:contain !important;
        }
        /* Nếu khung từ nằm trong cột bài tập của lưới 2 cột (có bài đọc bên trái) vẫn ghim chuẩn */
        html[data-els-layout="unit3"] body #screen .review-exercise-grid .wordbank{
          position:sticky !important;
          top:var(--els-wb-top, var(--els-sticky-top, 52px)) !important;
          z-index:14 !important;
        }
        /* Không ghim wordbank nhỏ bên trong từng câu sắp xếp (ordering - Unit 11) và tránh cuộn 2 lớp ở Unit 4–5 (.g7-reference) */
        html[data-els-layout="unit3"] body #screen .question .wordbank,
        html[data-els-layout="unit3"] body #screen .g7-reference .skills1-word-bank{
          position:static !important;
          top:auto !important;
          z-index:auto !important;
          max-height:none !important;
          overflow:visible !important;
          box-shadow:none !important;
          border:none !important;
          background:transparent !important;
          padding:4px 0 !important;
          margin:2px 0 !important;
        }
        html[data-els-layout="unit3"] body #screen details.g7-reference:has(.skills1-word-bank){
          position:sticky !important;
          top:var(--els-wb-top, var(--els-sticky-top, 52px)) !important;
          z-index:14 !important;
          background:#eef8f5 !important;
          border:1.5px solid #9fd0c2 !important;
          border-radius:10px !important;
          box-shadow:0 4px 12px rgba(16,62,58,0.11) !important;
        }
        #screen .wordbank:not(.question .wordbank) .token{
          padding:5px 11px !important;
          border-radius:8px !important;
          border:1.5px solid #95bfb3 !important;
          background:#ffffff !important;
          color:#153d39 !important;
          font-size:14.5px !important;
          font-weight:700 !important;
          box-shadow:0 2px 0 #c6ded7 !important;
        }
        #screen .wordbank:not(.question .wordbank) .token:hover{
          border-color:#187e78 !important;
          background:#f4fbf9 !important;
          transform:translateY(-1px) !important;
        }
        #screen .wordbank:not(.question .wordbank) .token.selected{
          background:#187e78 !important;
          color:#ffffff !important;
          border-color:#12635f !important;
          box-shadow:0 2px 0 #0e4a47 !important;
        }
        #screen .els-wb-pin-hint{
          width:100% !important;
          font-family:"Segoe UI",system-ui,Arial,sans-serif !important;
          font-size:12px !important;
          font-weight:750 !important;
          color:#12635f !important;
          margin:0 0 2px !important;
          line-height:1.25 !important;
        }
        #screen .els-auto-wb-hint{
          width:100% !important;
          font-size:12.5px !important;
          font-weight:700 !important;
          color:#12635f !important;
          margin:0 0 2px !important;
          line-height:1.3 !important;
        }
        #screen .els-auto-wordbank .token,
        #screen .wordbank .token,
        #screen .meaning-word-bank .token,
        #screen .skills1-word-bank button{
          cursor:grab !important;
          user-select:none !important;
          transition:transform .12s, background .15s, border-color .15s, box-shadow .15s !important;
        }
        #screen .els-auto-wordbank .token{
          padding:6px 12px !important;
          border-radius:8px !important;
          border:1.5px solid #95bfb3 !important;
          background:#ffffff !important;
          color:#153d39 !important;
          font-size:15px !important;
          font-weight:700 !important;
          box-shadow:0 2px 0 #c6ded7 !important;
        }
        #screen .els-auto-wordbank .token:hover{
          border-color:#187e78 !important;
          background:#f4fbf9 !important;
          transform:translateY(-1px) !important;
        }
        #screen .els-auto-wordbank .token.selected{
          background:#187e78 !important;
          color:#ffffff !important;
          border-color:#12635f !important;
          box-shadow:0 2px 0 #0e4a47 !important;
        }
        #screen .els-auto-wordbank .token.used{
          opacity:0.55 !important;
          text-decoration:line-through !important;
        }
        #screen .els-drop-target{
          border:1.5px dashed #187e78 !important;
          background:#f7fcfb !important;
          border-radius:7px !important;
          transition:background .15s, border-color .15s, box-shadow .15s !important;
        }
        #screen input.bank-blank{
          min-width:6.5ch !important;
          max-width:min(100%,30ch) !important;
          text-align:center !important;
          font-weight:700 !important;
          color:#145854 !important;
          padding:2px 8px !important;
          cursor:pointer !important;
        }
        #screen .els-drop-over{
          background:#dcfce7 !important;
          border:2px solid #16a34a !important;
          box-shadow:0 0 0 3px rgba(22,163,74,0.22) !important;
          transform:scale(1.02) !important;
        }

        /* B. Chuẩn hóa câu điền từ có >= 2 chỗ trống (giống Câu 5 trong hình) */
        #screen .els-multi-entry-row{
          display:flex !important;
          align-items:center !important;
          flex-wrap:wrap !important;
          gap:8px 10px !important;
          margin:8px 0 4px !important;
          width:100% !important;
        }
        #screen .els-multi-entry-row input.els-multi-entry,
        #screen .entry-line > input.els-multi-entry{
          flex:1 1 320px !important;
          width:auto !important;
          min-width:220px !important;
          max-width:100% !important;
          padding:9px 13px !important;
          border:1.5px solid #b5cbc5 !important;
          border-radius:8px !important;
          background:#ffffff !important;
          color:#1c3330 !important;
          font-size:clamp(16px,1.55vw,20px) !important;
          line-height:1.35 !important;
          box-sizing:border-box !important;
        }
        #screen .els-multi-entry-row input.els-multi-entry::placeholder{
          color:#6b7e79 !important;
          opacity:0.9 !important;
        }
        #screen .els-multi-entry-row input.els-multi-entry:focus{
          outline:none !important;
          border-color:#187e78 !important;
          box-shadow:0 0 0 3px rgba(24,126,120,0.16) !important;
        }
        #screen .els-multi-entry-row input.els-multi-entry.correct{
          border-color:#16a34a !important;
          background:#ecfdf5 !important;
          color:#166534 !important;
          font-weight:700 !important;
        }
        #screen .els-multi-entry-row input.els-multi-entry.wrong{
          border-color:#dc2626 !important;
          background:#fef2f2 !important;
          color:#991b1b !important;
        }
        #screen .els-multi-entry-row > button{
          font-size:14.5px !important;
          line-height:1.2 !important;
          padding:7px 14px !important;
          min-height:36px !important;
          border-radius:8px !important;
          font-weight:700 !important;
        }
        #screen .els-multi-entry-row > details.answer{
          margin:0 !important;
          display:inline-block !important;
        }
        #screen .els-multi-entry-row > details.answer > summary{
          font-size:13.5px !important;
          padding:5px 9px !important;
          margin:0 !important;
        }
        #screen .els-hidden-native-blank{
          display:none !important;
        }
      `;
      (doc.head||doc.body).appendChild(st);
    }

    const panelSelectedWord=new WeakMap();

    function autoSizeBankInput(inp){
      if(!inp||!inp.classList.contains('bank-blank'))return;
      const len=Math.max(6,Math.min(28,(inp.value||'').trim().length+3));
      inp.style.width=len+'ch';
    }

    function setInputValueAndNotify(inp,val){
      if(!inp)return;
      inp.value=val;
      inp.classList.remove('correct','wrong');
      if(typeof inp.oninput==='function')inp.oninput();
      inp.dispatchEvent(new Event('input',{bubbles:true}));
      inp.dispatchEvent(new Event('change',{bubbles:true}));
      autoSizeBankInput(inp);
      window.ELS_PLAY_SFX?.('tap');
    }

    // 1. Nâng cấp các hộp từ tĩnh (VD: "pick up · clean · donate · recycle · help") trong bài điền từ có khung từ thành Word Bank kéo thả được
    function upgradePlainWordBoxes(){
      const root=doc.getElementById('screen');
      if(!root)return;
      root.querySelectorAll('.panel').forEach(panel=>{
        if(panel.dataset.elsAutoWbChecked)return;
        if(panel.querySelector('.wordbank,.meaning-word-bank,.skills1-word-bank,.els-auto-wordbank'))return;
        const head=panel.querySelector(':scope > h2, :scope > h3, :scope > h4');
        if(!head||!BOX_HEAD_RE.test(head.textContent||''))return;
        if(!panel.querySelector('.question input[type="text"], .question input.entry, .question input.year-inline'))return;

        const directPs=[...panel.querySelectorAll(':scope > p')];
        const boxP=directPs.find(p=>{
          const t=(p.textContent||'').trim();
          if(!t.includes('·')||t.length>220)return false;
          if(/→|Track|SGK|Aim:|Example:|Teacher \/ Student/i.test(t))return false;
          const parts=t.split(/\s*·\s*/).map(x=>x.trim()).filter(Boolean);
          return parts.length>=3&&parts.length<=12&&parts.every(x=>x.length<=36);
        });
        panel.dataset.elsAutoWbChecked='1';
        if(!boxP)return;

        const words=boxP.textContent.split(/\s*·\s*/).map(x=>x.trim()).filter(Boolean);
        const wb=doc.createElement('div');
        wb.className='els-auto-wordbank no-print';
        const hint=doc.createElement('div');
        hint.className='els-auto-wb-hint';
        hint.textContent='🖐 Kéo từ thả vào chỗ trống (hoặc bấm chọn từ rồi bấm vào ô trống):';
        wb.appendChild(hint);

        const refreshTokens=()=>{
          const sel=panelSelectedWord.get(panel)||null;
          const vals=[...panel.querySelectorAll('.question input')].map(i=>(i.value||'').trim().toLowerCase());
          wb.querySelectorAll('.token').forEach(b=>{
            const w=b.dataset.word||'';
            b.classList.toggle('selected',sel===w);
            b.classList.toggle('used',vals.includes(w.toLowerCase()));
          });
        };

        words.forEach(w=>{
          const b=doc.createElement('button');
          b.type='button';
          b.className='token';
          b.dataset.word=w;
          b.textContent=w;
          b.draggable=true;
          b.title='Kéo hoặc bấm để thả "'+w+'" vào chỗ trống';
          b.addEventListener('dragstart',ev=>{
            panelSelectedWord.set(panel,w);
            ev.dataTransfer?.setData('text/plain',w);
            refreshTokens();
          });
          b.addEventListener('click',()=>{
            const cur=panelSelectedWord.get(panel);
            panelSelectedWord.set(panel,cur===w?null:w);
            refreshTokens();
          });
          wb.appendChild(b);
        });

        boxP.replaceWith(wb);
        panel._elsRefreshAutoWb=refreshTokens;
        refreshTokens();
      });
    }

    // 2. Nâng cấp cảm giác kéo-thả trực tiếp vào vị trí chỗ trống cho MỌI bài kéo thả
    function enhanceDragDropTargets(){
      const root=doc.getElementById('screen');
      if(!root)return;

      // Highlight vùng thả khi kéo qua bất kỳ drop target nào
      // Gắn dòng hướng dẫn ngắn trên các khung từ kéo thả gốc (HKII / Review) đang được ghim
      root.querySelectorAll('.wordbank:not(.question .wordbank), .meaning-word-bank').forEach(wb=>{
        if(wb.querySelector('.els-wb-pin-hint'))return;
        const h=doc.createElement('div');
        h.className='els-wb-pin-hint no-print';
        h.textContent='📌 Từ gợi ý đã ghim — kéo thả vào chỗ trống (hoặc bấm chọn từ rồi bấm vào ô):';
        wb.insertBefore(h,wb.firstChild);
      });

      const dropSelectors='.meaning-drop-target, .skills1-drop-list button, .sort-drop, .matching-row button, input.bank-blank, .wordbank ~ .question input.entry, .wordbank ~ .question input.inline-blank, .wordbank ~ table td button, .els-auto-wordbank ~ .question input.entry, .els-auto-wordbank ~ .question input.year-inline';
      root.querySelectorAll(dropSelectors).forEach(target=>{
        target.classList.add('els-drop-target');
        if(target.tagName==='INPUT'&&target.classList.contains('bank-blank'))autoSizeBankInput(target);
        if(target.dataset.elsDropEnhanced)return;
        target.dataset.elsDropEnhanced='1';

        target.addEventListener('dragenter',ev=>{
          ev.preventDefault();
          target.classList.add('els-drop-over');
        });
        target.addEventListener('dragover',ev=>{
          ev.preventDefault();
          target.classList.add('els-drop-over');
        });
        target.addEventListener('dragleave',()=>{
          target.classList.remove('els-drop-over');
        });
        target.addEventListener('drop',ev=>{
          target.classList.remove('els-drop-over');
          const panel=target.closest('.panel');
          // Với auto-wordbank (Unit 1/3/6) hoặc input.year-inline nằm trong panel có wordbank
          if(panel&&panel.querySelector('.els-auto-wordbank')&&target.tagName==='INPUT'){
            ev.preventDefault();
            const w=(ev.dataTransfer?.getData('text/plain')||panelSelectedWord.get(panel)||'').trim();
            if(w){
              setInputValueAndNotify(target,w);
              panelSelectedWord.set(panel,null);
              panel._elsRefreshAutoWb?.();
            }
          }else if(target.tagName==='INPUT'&&target.classList.contains('bank-blank')){
            setTimeout(()=>{autoSizeBankInput(target);window.ELS_PLAY_SFX?.('tap');},10);
          }
        });

        // Click vào ô trống trong auto-wordbank để đặt từ đang chọn
        if(target.tagName==='INPUT'){
          const panel=target.closest('.panel');
          if(panel&&panel.querySelector('.els-auto-wordbank')){
            target.addEventListener('click',()=>{
              const sel=panelSelectedWord.get(panel);
              if(sel){
                setInputValueAndNotify(target,sel);
                panelSelectedWord.set(panel,null);
                panel._elsRefreshAutoWb?.();
              }
            });
            target.addEventListener('input',()=>panel._elsRefreshAutoWb?.());
          }
          // Với input.bank-blank (Units 7-12): bấm vào ô đã điền khi không chọn token mới sẽ xóa nhanh để chọn lại
          if(target.classList.contains('bank-blank')){
            target.title='Kéo từ thả vào đây, hoặc bấm chọn từ trên khung rồi bấm vào đây (bấm lại để xóa)';
            target.addEventListener('click',()=>{
              const hostPanel=target.closest('.panel');
              const hasSel=!!hostPanel?.querySelector('.wordbank .token.selected');
              if(!hasSel&&target.value.trim()){
                setInputValueAndNotify(target,'');
              }else{
                setTimeout(()=>autoSizeBankInput(target),15);
              }
            });
          }
        }
      });
    }

    // 3. Chuẩn hóa MỌI câu điền từ (KHÔNG phải kéo thả) có >= 2 chỗ trống thành 1 ô nhập rộng bên dưới giống Câu 5 trong hình
    function isInsideDragExercise(q){
      if(q.querySelector('.bank-blank,.meaning-drop-target,.skills1-drop-list'))return true;
      const panel=q.closest('.panel');
      if(!panel)return false;
      return !!panel.querySelector('.wordbank,.meaning-word-bank,.skills1-word-bank,.els-auto-wordbank');
    }

    function normalizeMultiBlankTyping(){
      const root=doc.getElementById('screen');
      if(!root)return;

      root.querySelectorAll('.question').forEach(q=>{
        if(q.dataset.elsMultiNormalized==='1')return;
        if(isInsideDragExercise(q))return;

        // --- TRƯỜNG HỢP A: Engine HKI (yearInline với >= 2 input.year-inline[data-year-proxy="1"] + hidden input.year-aggregate) ---
        const proxies=[...q.querySelectorAll('input.year-inline[data-year-proxy="1"]')];
        const agg=q.querySelector('input.year-aggregate');
        if(proxies.length>=2&&proxies.length<=3&&agg){
          const prompt=q.querySelector('.prompt');
          const controls=q.querySelector('.year-inline-controls');
          if(!prompt||!controls)return;
          q.dataset.elsMultiNormalized='1';

          const n=proxies.length;
          // Trả lại câu văn nguyên vẹn có ___ tại mỗi chỗ trống
          controls.remove();
          proxies.forEach(p=>p.replaceWith(doc.createTextNode('___')));
          prompt.normalize();
          prompt.classList.remove('year-inline-sentence');

          // Khôi phục ô nhập gốc (agg) thành ô rộng đẹp nằm bên dưới câu hỏi
          agg.type='text';
          agg.hidden=false;
          agg.removeAttribute('hidden');
          agg.classList.remove('year-aggregate','year-inline');
          agg.classList.add('entry','els-multi-entry');
          agg.placeholder=makePlaceholder(n);
          agg.setAttribute('aria-label','Điền '+n+' chỗ trống cách nhau bởi dấu /');

          const row=doc.createElement('div');
          row.className='entry-line els-multi-entry-row';
          row.appendChild(agg);

          // Đưa nút Check và feedback từ controls sang ngay bên phải ô nhập
          [...controls.children].forEach(ch=>{
            if(ch===agg)return;
            if(ch.tagName==='LABEL'&&!ch.querySelector('input:not([type="hidden"]),select,textarea'))return;
            row.appendChild(ch);
          });

          // Đưa nút Show answer (details.answer) lên gọn ngay cùng hàng nếu có
          const ansDet=q.querySelector(':scope > details.answer, details.answer');
          if(ansDet&&!row.contains(ansDet))row.appendChild(ansDet);

          prompt.insertAdjacentElement('afterend',row);
          return;
        }

        // --- TRƯỜNG HỢP B: Engine HKII & Review (inline-sentence với >= 2 input.inline-blank không phải bank-blank) ---
        const inlineBlanks=[...q.querySelectorAll('input.inline-blank:not(.bank-blank)')];
        if(inlineBlanks.length>=2&&inlineBlanks.length<=3){
          const prompt=q.querySelector('.prompt');
          const controls=q.querySelector('.question-controls');
          if(!prompt)return;
          q.dataset.elsMultiNormalized='1';

          const n=inlineBlanks.length;
          if(controls)controls.remove();

          // Giữ các input gốc (ẩn đi) để hàm check() và S.answers gốc hoạt động 100% chính xác
          const hiddenBox=doc.createElement('span');
          hiddenBox.className='els-hidden-native-blank';
          hiddenBox.hidden=true;
          inlineBlanks.forEach(inp=>{
            inp.replaceWith(doc.createTextNode('___'));
            hiddenBox.appendChild(inp);
          });
          prompt.normalize();
          prompt.classList.remove('inline-sentence');
          q.appendChild(hiddenBox);

          // Tạo 1 ô nhập rộng duy nhất giống hệt Câu 5 trong hình
          const combined=doc.createElement('input');
          combined.type='text';
          combined.className='entry els-multi-entry';
          combined.autocomplete='off';
          combined.spellcheck=false;
          combined.placeholder=makePlaceholder(n);
          combined.setAttribute('aria-label','Điền '+n+' chỗ trống cách nhau bởi dấu /');

          const initVals=inlineBlanks.map(x=>(x.value||'').trim());
          if(initVals.some(Boolean))combined.value=initVals.join(' / ');
          if(inlineBlanks[0].classList.contains('correct'))combined.classList.add('correct');
          else if(inlineBlanks[0].classList.contains('wrong'))combined.classList.add('wrong');

          const syncToNative=()=>{
            const raw=combined.value;
            const parts=raw.split(/\s*\/\s*|\s*\.\.\.\s*/);
            inlineBlanks.forEach((inp,i)=>{
              inp.value=(parts[i]||'').trim();
            });
            combined.classList.remove('correct','wrong');
            if(typeof inlineBlanks[0].oninput==='function')inlineBlanks[0].oninput();
          };
          const mirrorState=()=>{
            combined.classList.toggle('correct',inlineBlanks[0].classList.contains('correct'));
            combined.classList.toggle('wrong',inlineBlanks[0].classList.contains('wrong'));
          };

          combined.addEventListener('input',syncToNative);
          const checkBtn=controls?.querySelector('button');
          combined.addEventListener('keydown',ev=>{
            if(ev.key==='Enter'){
              ev.preventDefault();
              syncToNative();
              checkBtn?.click();
              setTimeout(mirrorState,20);
            }
          });
          if(checkBtn){
            checkBtn.addEventListener('click',()=>{
              syncToNative();
              setTimeout(mirrorState,20);
            });
          }

          const row=doc.createElement('div');
          row.className='entry-line els-multi-entry-row';
          row.appendChild(combined);
          if(controls){
            [...controls.children].forEach(ch=>row.appendChild(ch));
          }
          const ansDet=q.querySelector(':scope > details.answer, details.answer');
          if(ansDet&&!row.contains(ansDet))row.appendChild(ansDet);

          prompt.insertAdjacentElement('afterend',row);
          return;
        }

        // --- TRƯỜNG HỢP C: Câu đã sẵn kiểu Câu 5 (có >= 2 '___' trong prompt + sẵn .entry-line) -> căn đều cùng hàng ---
        const prompt=q.querySelector('.prompt');
        const entryLine=q.querySelector('.entry-line');
        const mainInput=entryLine?.querySelector('input.entry:not(.year-inline)');
        if(prompt&&entryLine&&mainInput){
          const blanks=(prompt.textContent||'').match(/_{2,}/g)||[];
          if(blanks.length>=2&&blanks.length<=3){
            q.dataset.elsMultiNormalized='1';
            entryLine.classList.add('els-multi-entry-row');
            mainInput.classList.add('els-multi-entry');
            if(!mainInput.placeholder||mainInput.placeholder==='Your answer'){
              mainInput.placeholder=makePlaceholder(blanks.length);
            }
            const ansDet=q.querySelector(':scope > details.answer');
            if(ansDet&&!entryLine.contains(ansDet))entryLine.appendChild(ansDet);
          }
        }
      });
    }

    function runAll(){
      upgradePlainWordBoxes();
      normalizeMultiBlankTyping();
      enhanceDragDropTargets();
    }

    runAll();
    if(!doc.body.dataset.elsV142Obs){
      doc.body.dataset.elsV142Obs='1';
      let raf=false;
      const mo=new MutationObserver(()=>{
        if(raf)return;
        raf=true;
        requestAnimationFrame(()=>{raf=false;runAll();});
      });
      mo.observe(doc.body,{childList:true,subtree:true});
    }
  }

  registerLessonEnhancer(enhanceDoc);
})();



/* ========== 23. HIỂN THỊ NGÀY THỰC TẾ TRỰC TIẾP TRONG TIẾT HỌC & TRANG CHỦ + NÚT SỔ GHI NHẬN GV (V15) ========== */
(function initAlwaysVisibleRealDate(){
  function injectLessonLiveDate(doc){
    if(!doc||!doc.body)return;
    if(!doc.getElementById('els-v15-date-eval-style')){
      const st=doc.createElement('style');
      st.id='els-v15-date-eval-style';
      st.textContent=`
        .els-lesson-date-bar{
          display:flex;align-items:center;justify-content:flex-end;
          margin:0 0 8px;
        }
        .els-live-date-pill{
          display:inline-flex !important;align-items:center !important;gap:6px !important;
          padding:5px 13px !important;border-radius:999px !important;
          border:1.5px solid #a7d5cb !important;
          background:linear-gradient(135deg,#eef9f6,#fffdf7) !important;
          color:#125652 !important;
          font-family:"Segoe UI",system-ui,Arial,sans-serif !important;
          font-size:15px !important;font-weight:800 !important;line-height:1.3 !important;
          cursor:pointer !important;box-shadow:0 2px 8px rgba(18,86,82,0.08) !important;
          white-space:nowrap !important;
        }
        .els-live-date-pill:hover{background:#e1f5f0 !important;border-color:#187e78 !important}
        body.projecting .els-live-date-pill,
        body.els-is-fullscreen .els-live-date-pill{
          font-size:17px !important;padding:6px 15px !important;
        }
        /* Style cho bảng ghi bài chỉnh sửa trực tiếp trong Full Screen */
        .els-board-date-btn{
          align-self:flex-start !important;font-size:14.5px !important;
          padding:3px 11px !important;background:rgba(255,255,255,.15) !important;
          color:#fff !important;border-color:rgba(255,255,255,.35) !important;
        }
        .els-board-overlay.light .els-board-date-btn{
          background:#fff !important;color:#125652 !important;border-color:#9fc9be !important;
        }
        .els-board-body.is-editing .els-board-card{
          outline:2px dashed #f59e0b !important;
          background:rgba(255,255,255,.11) !important;
        }
        .els-board-overlay.light .els-board-body.is-editing .els-board-card{
          background:#fffef2 !important;
        }
        /* Style cho khung đánh giá HS trong Gọi tên (Full Screen) */
        .els-pk-eval-box{
          background:#f3faf8;border:1.5px solid #b5dad0;border-radius:11px;
          padding:9px 10px;margin:0 0 9px;color:#1b3431;
          font-family:"Segoe UI",system-ui,Arial,sans-serif;
        }
        .els-ev-row{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin:4px 0}
        .els-ev-lbl{font-size:12px;font-weight:750;color:#2c4d49;min-width:62px}
        .els-ev-chip{
          padding:3px 8px;border-radius:999px;border:1px solid #b9d2ca;
          background:#fff;color:#24433f;font-size:12px;font-weight:700;cursor:pointer;
        }
        .els-ev-chip.active{background:#15803d;color:#fff;border-color:#166534}
        .els-ev-chip.active.warn{background:#d97706;color:#fff;border-color:#b45309}
        .els-ev-chip.active.bad{background:#dc2626;color:#fff;border-color:#b91c1c}
        .els-ev-scope{padding:3px 8px;border-radius:999px;border:1px solid #a9cfc5;background:#fff;color:#185550;font-size:11.5px;font-weight:750;cursor:pointer}
        .els-ev-scope.active{background:#187e78;color:#fff;border-color:#12635f}
        .els-board-word{color:#ffd166;font-weight:800;margin-right:4px}
        .els-board-overlay.light .els-board-word{color:#0f5e59}
        .els-board-ipa{color:#93e5d7;font-weight:600;font-size:.9em}
        .els-board-overlay.light .els-board-ipa{color:#2c6e68}
        @media print{.els-lesson-date-bar{display:flex !important;}}
      `;
      (doc.head||doc.body).appendChild(st);
    }

    function placeDateBadge(){
      const titleBox=doc.querySelector('#screen .classroom-title');
      if(!titleBox)return;
      if(titleBox.querySelector('.els-live-date-pill'))return;
      const pill=doc.createElement('button');
      pill.type='button';
      pill.className='els-live-date-pill';
      pill.textContent='📅 '+formatLiveDateLabel();
      pill.title='Ngày thực tế chuẩn ghi bảng (bấm để bật/tắt kèm ngày Việt)';
      pill.onclick=toggleDateDualMode;
      const firstCol=titleBox.firstElementChild;
      if(firstCol){
        const row=doc.createElement('div');
        row.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:4px';
        const eyebrow=firstCol.querySelector('.eyebrow');
        if(eyebrow){
          eyebrow.replaceWith(row);
          row.append(eyebrow,pill);
        }else{
          row.append(pill);
          firstCol.insertBefore(row,firstCol.firstChild);
        }
      }else{
        titleBox.insertBefore(pill,titleBox.firstChild);
      }
    }

    placeDateBadge();
    if(!doc.body.dataset.elsDateObs){
      doc.body.dataset.elsDateObs='1';
      let raf=false;
      new MutationObserver(()=>{
        if(raf)return;raf=true;
        requestAnimationFrame(()=>{raf=false;placeDateBadge();});
      }).observe(doc.body,{childList:true,subtree:true});
    }
  }

  registerLessonEnhancer(injectLessonLiveDate);

  // Hiển thị ngày thực tế gọn trên Header trang chủ + nút 📊 Sổ ghi nhận ở trang chủ GV
  const _origEnhanceV15=window.ELS_ENHANCE_HOME;
  window.ELS_ENHANCE_HOME=()=>{
    _origEnhanceV15?.();
    const br=window.ELS_BRIDGE;
    const hero=D.querySelector('#home-page .simple-hero');
    if(hero&&!hero.querySelector('.els-live-date-pill')){
      const pill=D.createElement('button');
      pill.type='button';
      pill.className='els-live-date-pill';
      pill.style.marginBottom='8px';
      pill.textContent='📅 '+formatLiveDateLabel();
      pill.title='Ngày thực tế hôm nay (bấm để bật/tắt kèm ngày Việt)';
      pill.onclick=toggleDateDualMode;
      hero.insertBefore(pill,hero.firstChild);
    }
    if(br?.ROLE==='teacher'){
      const actRow=D.querySelector('#home-page .els-v2-actions');
      if(actRow&&!actRow.querySelector('#els-btn-log-home')){
        const cnt=currentEvalRows().filter(x=>x.isoDate===getIsoDateStr()).length;
        const bLog=D.createElement('button');
        bLog.id='els-btn-log-home';
        bLog.type='button';
        bLog.className='els-v2-btn';
        bLog.textContent=`📊 Sổ ghi nhận HS${cnt?' ('+cnt+' hôm nay)':''}`;
        bLog.onclick=()=>window.ELS_OPEN_CLASS_LOG('all');
        actRow.appendChild(bLog);
      }
      if(actRow&&!actRow.querySelector('#els-btn-mysheet-home')){
        const prof=getTeacherSheetProfile();
        const bSh=D.createElement('button');
        bSh.id='els-btn-mysheet-home';
        bSh.type='button';
        bSh.className='els-v2-btn';
        bSh.style.cssText=prof?'background:#e7f7ef;border-color:#9ad9b8;color:#115e3b':'background:#eef7f6;border-color:#9fc9be;color:#125c58';
        bSh.textContent=prof?'☁️ Mở Google Sheets của tôi':'Sổ Google Sheets';
        bSh.onclick=()=>window.ELS_CONFIG_SHEETS();
        actRow.appendChild(bSh);
      }
    }
  };
  window.ELS_ENHANCE_HOME_V2_REFRESH=()=>window.ELS_ENHANCE_HOME?.();
})();



/* ========== 24. BÚT GẠCH CHÂN / KHOANH TRÒN TRỰC TIẾP TRÊN MÀN HÌNH (HIGHLIGHT & DRAW · V15.2) ========== */
(function initHighlightAndDrawTool(){
  if(D.body.dataset.audience!=='teacher')return;

  const COLORS=[
    {id:'red',hex:'#dc2626',label:'Đỏ'},
    {id:'yellow',hex:'#facc15',label:'Vàng dạ quang'},
    {id:'blue',hex:'#2563eb',label:'Xanh dương'},
    {id:'green',hex:'#16a34a',label:'Xanh lá'},
    {id:'dark',hex:'#111827',label:'Đen'}
  ];

  let drawDoc=null,canvas=null,ctx=null,bar=null;
  let tool='pen';
  let color='#dc2626';
  let passthrough=false;
  let drawing=false;
  let strokes=[];
  let activeStroke=null;

  function syncDrawButtons(isOpen){
    const topBtn=D.getElementById('els-btn-draw');
    if(topBtn){
      topBtn.classList.toggle('active',!!isOpen);
      topBtn.textContent=isOpen?'🖍️ Đang bật bút':'🖍️ Bút vẽ';
    }
    const idoc=getLessonDoc();
    const fsBtn=idoc?.getElementById('els-fs-btn-draw');
    if(fsBtn){
      fsBtn.classList.toggle('active',!!isOpen);
      fsBtn.textContent=isOpen?'🖍️ Tắt bút':'🖍️ Bút vẽ';
    }
  }

  function redrawAll(){
    if(!canvas||!ctx||!drawDoc)return;
    const win=drawDoc.defaultView||window;
    const dpr=Math.min(win.devicePixelRatio||1,2);
    const w=win.innerWidth||drawDoc.documentElement.clientWidth||800;
    const h=win.innerHeight||drawDoc.documentElement.clientHeight||600;
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr);
      canvas.height=Math.round(h*dpr);
      canvas.style.width=w+'px';
      canvas.style.height=h+'px';
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);
    for(const s of strokes){
      if(!s.points.length)continue;
      ctx.save();
      ctx.lineCap='round';
      ctx.lineJoin='round';
      ctx.strokeStyle=s.color;
      ctx.lineWidth=s.width;
      ctx.globalAlpha=s.alpha;
      ctx.beginPath();
      if(s.points.length===1){
        ctx.arc(s.points[0].x,s.points[0].y,s.width/2,0,Math.PI*2);
        ctx.fillStyle=s.color;
        ctx.fill();
      }else{
        ctx.moveTo(s.points[0].x,s.points[0].y);
        for(let i=1;i<s.points.length;i++){
          ctx.lineTo(s.points[i].x,s.points[i].y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function closeDraw(){
    drawing=false;activeStroke=null;strokes=[];passthrough=false;
    if(drawDoc?.defaultView){
      drawDoc.defaultView.removeEventListener('resize',redrawAll);
    }
    if(canvas){canvas.remove();canvas=null;ctx=null;}
    if(bar){bar.remove();bar=null;}
    drawDoc=null;
    syncDrawButtons(false);
  }

  function injectDrawStyle(doc){
    if(doc.getElementById('els-draw-tool-style'))return;
    const st=doc.createElement('style');
    st.id='els-draw-tool-style';
    st.textContent=`
      .els-draw-canvas{
        position:fixed;inset:0;z-index:2147483635;
        touch-action:none;cursor:crosshair;
      }
      .els-draw-canvas.passthrough{
        pointer-events:none !important;cursor:default !important;
      }
      .els-draw-bar{
        position:fixed;top:12px;left:50%;transform:translateX(-50%);
        z-index:2147483639;
        display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;
        padding:6px 10px;border-radius:999px;
        background:rgba(16,41,36,0.94);color:#fff;
        border:1px solid rgba(255,255,255,0.22);
        box-shadow:0 10px 28px rgba(0,0,0,0.32);
        backdrop-filter:blur(6px);
        font-family:"Segoe UI",system-ui,Arial,sans-serif;
        max-width:calc(100vw - 24px);
      }
      .els-draw-bar button{
        padding:5px 10px !important;border-radius:999px !important;
        border:1px solid rgba(255,255,255,0.24) !important;
        background:rgba(255,255,255,0.12) !important;color:#fff !important;
        font:700 12.5px/1.2 "Segoe UI",system-ui,Arial,sans-serif !important;
        cursor:pointer;white-space:nowrap;
      }
      .els-draw-bar button:hover{background:rgba(255,255,255,0.25) !important}
      .els-draw-bar button.active{background:#f59e0b !important;color:#1b1b1b !important;border-color:#fbbf24 !important}
      .els-draw-swatch{
        width:22px !important;height:22px !important;padding:0 !important;
        border-radius:50% !important;border:2px solid rgba(255,255,255,0.75) !important;
        transition:transform .12s;
      }
      .els-draw-swatch.active{
        transform:scale(1.22);border-color:#fff !important;
        box-shadow:0 0 0 2px #f59e0b !important;
      }
      @media print{.els-draw-canvas,.els-draw-bar{display:none !important;}}
    `;
    (doc.head||doc.body).appendChild(st);
  }

  function openDraw(forceDoc){
    const targetDoc=(forceDoc&&forceDoc.body)?forceDoc:(getLessonDoc()||D);
    if(canvas&&drawDoc===targetDoc){
      closeDraw();
      return;
    }
    if(canvas)closeDraw();
    drawDoc=targetDoc;
    injectDrawStyle(drawDoc);

    canvas=drawDoc.createElement('canvas');
    canvas.className='els-draw-canvas no-print';
    ctx=canvas.getContext('2d');
    drawDoc.body.appendChild(canvas);

    bar=drawDoc.createElement('div');
    bar.className='els-draw-bar no-print';
    bar.innerHTML=`
      <button type="button" id="els-dr-pen" class="active" title="Bút vẽ khoanh tròn / gạch chân nét rõ">✏️ Bút</button>
      <button type="button" id="els-dr-hi" title="Bút dạ quang tô sáng từ khóa">🖍️ Dạ quang</button>
      <span style="display:inline-flex;align-items:center;gap:5px;padding:0 4px">
        ${COLORS.map(c=>`<button type="button" class="els-draw-swatch${c.hex===color?' active':''}" data-col="${c.hex}" title="${c.label}" style="background:${c.hex} !important"></button>`).join('')}
      </span>
      <button type="button" id="els-dr-pass" title="Tạm tắt vẽ để cuộn trang hoặc bấm bài (vẫn giữ nét vẽ trên màn hình)">👆 Cuộn/Bấm</button>
      <button type="button" id="els-dr-undo" title="Hoàn tác nét vừa vẽ">↩️ Hoàn tác</button>
      <button type="button" id="els-dr-clear" title="Xóa sạch tất cả nét vẽ">🗑️ Xóa hết</button>
      <button type="button" id="els-dr-close" style="background:#dc2626 !important;border-color:#ef4444 !important" title="Đóng bút vẽ (Esc)">✕ Đóng</button>
    `;
    drawDoc.body.appendChild(bar);

    const bPen=bar.querySelector('#els-dr-pen');
    const bHi=bar.querySelector('#els-dr-hi');
    const bPass=bar.querySelector('#els-dr-pass');

    function syncBarUI(){
      bPen.classList.toggle('active',tool==='pen'&&!passthrough);
      bHi.classList.toggle('active',tool==='highlighter'&&!passthrough);
      bPass.classList.toggle('active',passthrough);
      bPass.textContent=passthrough?'✏️ Vẽ tiếp':'👆 Cuộn/Bấm';
      canvas.classList.toggle('passthrough',passthrough);
      bar.querySelectorAll('.els-draw-swatch').forEach(sw=>{
        sw.classList.toggle('active',sw.dataset.col===color);
      });
    }

    bPen.onclick=()=>{tool='pen';passthrough=false;if(color==='#facc15')color='#dc2626';syncBarUI();};
    bHi.onclick=()=>{tool='highlighter';passthrough=false;if(color==='#111827'||color==='#dc2626')color='#facc15';syncBarUI();};
    bPass.onclick=()=>{passthrough=!passthrough;syncBarUI();};
    bar.querySelectorAll('.els-draw-swatch').forEach(sw=>sw.onclick=()=>{
      color=sw.dataset.col;
      passthrough=false;
      syncBarUI();
    });
    bar.querySelector('#els-dr-undo').onclick=()=>{strokes.pop();redrawAll();};
    bar.querySelector('#els-dr-clear').onclick=()=>{strokes=[];redrawAll();};
    bar.querySelector('#els-dr-close').onclick=closeDraw;

    const getPt=(ev)=>{
      const rect=canvas.getBoundingClientRect();
      return {x:ev.clientX-rect.left,y:ev.clientY-rect.top};
    };
    canvas.addEventListener('pointerdown',ev=>{
      if(passthrough)return;
      if(ev.button!==undefined&&ev.button!==0&&ev.pointerType==='mouse')return;
      ev.preventDefault();
      canvas.setPointerCapture?.(ev.pointerId);
      drawing=true;
      activeStroke={
        tool,
        color,
        width:tool==='highlighter'?22:4,
        alpha:tool==='highlighter'?0.36:1,
        points:[getPt(ev)]
      };
      strokes.push(activeStroke);
      redrawAll();
    });
    canvas.addEventListener('pointermove',ev=>{
      if(!drawing||!activeStroke||passthrough)return;
      ev.preventDefault();
      activeStroke.points.push(getPt(ev));
      redrawAll();
    });
    const endDraw=()=>{drawing=false;activeStroke=null;};
    canvas.addEventListener('pointerup',endDraw);
    canvas.addEventListener('pointercancel',endDraw);

    (drawDoc.defaultView||window).addEventListener('resize',redrawAll);
    syncBarUI();
    redrawAll();
    syncDrawButtons(true);
    window.ELS_TOAST('🖍️ Đã bật Bút vẽ! Kéo chuột để gạch chân / khoanh tròn, bấm "👆 Cuộn/Bấm" khi cần lướt trang.','info',3000);
  }

  window.ELS_TOGGLE_DRAW=openDraw;

  function attachTopDrawBtn(){
    const nav=D.querySelector('#classroom .simple-nav');
    if(!nav||nav.querySelector('#els-btn-draw'))return;
    const btn=D.createElement('button');
    btn.id='els-btn-draw';
    btn.type='button';
    btn.className='els-ttool';
    btn.textContent='🖍️ Bút vẽ';
    btn.title='Bật bút gạch chân / khoanh tròn trực tiếp trên màn hình (Phím tắt: D)';
    btn.onclick=()=>openDraw();
    const boardBtn=nav.querySelector('#els-btn-board');
    if(boardBtn)boardBtn.insertAdjacentElement('afterend',btn);
    else nav.appendChild(btn);
  }

  window.addEventListener('keydown',ev=>{
    if(D.getElementById('classroom')?.hidden)return;
    const tag=(ev.target?.tagName||'').toLowerCase();
    if(['input','textarea','select'].includes(tag)||ev.target?.isContentEditable)return;
    if(ev.key==='Escape'&&canvas){closeDraw();return;}
    if(!ev.ctrlKey&&!ev.metaKey&&!ev.altKey&&ev.key.toLowerCase()==='d'){
      ev.preventDefault();
      openDraw();
    }
  });

  registerLessonEnhancer(()=>{
    if(canvas&&drawDoc&&!drawDoc.body?.contains(canvas)){
      closeDraw();
    }
  });

  if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',()=>setTimeout(attachTopDrawBtn,80));
  else setTimeout(attachTopDrawBtn,80);
})();



/* ========== 25. BỘ TRA IPA + MÃ QR OFFLINE + CHUYỂN TIẾN ĐỘ HS + GOM GỌN THANH CÔNG CỤ GV (V15.4) ========== */
(function initV154Upgrades(){
  const _ipaMap=new Map();
  try{
    Object.values(ELS_VOCAB_LESSONS||{}).forEach(rows=>{
      (rows||[]).forEach(r=>{
        const w=String(r[0]||'').trim().toLowerCase();
        const ipa=String(r[3]||'').trim();
        if(w&&ipa&&!_ipaMap.has(w))_ipaMap.set(w,ipa);
      });
    });
  }catch{}
  window.ELS_LOOKUP_IPA=(word)=>{
    const k=String(word||'').trim().toLowerCase().replace(/[.,!?;:]+$/,'');
    return _ipaMap.get(k)||_ipaMap.get(k.replace(/'/g,'’'))||'';
  };

  /* 25B. Bộ tạo mã QR chuẩn ISO/IEC 18004 (Byte mode, ECC L, Ver 1–14) — chạy 100% OFFLINE */
  const QR_L_CAP=[0,17,32,53,78,106,134,154,192,230,271,321,367,425,458];
  const QR_L_BLOCKS=[
    null,
    [[1,26,19]],[[1,44,34]],[[1,70,55]],[[1,100,80]],[[1,134,108]],
    [[2,86,68]],[[2,98,78]],[[2,121,97]],[[2,146,116]],[[2,86,68],[2,87,69]],
    [[4,101,81]],[[2,116,92],[2,117,93]],[[4,133,107]],[[3,145,115],[1,146,116]]
  ];
  const QR_ALIGN=[
    [],[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],
    [6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66]
  ];
  const GF_EXP=new Uint8Array(512),GF_LOG=new Uint8Array(256);
  {let x=1;for(let i=0;i<255;i++){GF_EXP[i]=x;GF_LOG[x]=i;x<<=1;if(x&256)x^=0x11d;}for(let i=255;i<512;i++)GF_EXP[i]=GF_EXP[i-255];}
  function gfMul(a,b){return (a&&b)?GF_EXP[GF_LOG[a]+GF_LOG[b]]:0;}
  function rsGenPoly(deg){
    let p=[1];
    for(let i=0;i<deg;i++){
      const np=new Array(p.length+1).fill(0);
      for(let j=0;j<p.length;j++){np[j]^=p[j];np[j+1]^=gfMul(p[j],GF_EXP[i]);}
      p=np;
    }
    return p;
  }
  function rsEncode(data,ecLen){
    const gen=rsGenPoly(ecLen);
    const out=new Uint8Array(data.length+ecLen);
    out.set(data);
    for(let i=0;i<data.length;i++){
      const coef=out[i];
      if(coef!==0){for(let j=0;j<gen.length;j++)out[i+j]^=gfMul(gen[j],coef);}
    }
    return out.slice(data.length);
  }
  function makeQrMatrix(text){
    const bytes=new TextEncoder().encode(String(text||''));
    let ver=1;
    while(ver<=14&&bytes.length>QR_L_CAP[ver])ver++;
    if(ver>14)ver=14;
    const maxDataBytes=QR_L_BLOCKS[ver].reduce((s,[cnt,tot,dc])=>s+cnt*dc,0);
    const payload=bytes.slice(0,QR_L_CAP[ver]);
    const bits=[];
    const pushBits=(val,len)=>{for(let i=len-1;i>=0;i--)bits.push((val>>i)&1);};
    pushBits(0b0100,4);
    pushBits(payload.length,ver<10?8:16);
    for(const b of payload)pushBits(b,8);
    const totalDataBits=maxDataBytes*8;
    const term=Math.min(4,totalDataBits-bits.length);
    for(let i=0;i<term;i++)bits.push(0);
    while(bits.length%8!==0)bits.push(0);
    const dataCw=[];
    for(let i=0;i<bits.length;i+=8){
      let b=0;for(let j=0;j<8;j++)b=(b<<1)|bits[i+j];
      dataCw.push(b);
    }
    let padToggle=0;
    while(dataCw.length<maxDataBytes){dataCw.push(padToggle?0x11:0xec);padToggle^=1;}
    const blocks=[],ecs=[];
    let offset=0;
    for(const [cnt,tot,dc] of QR_L_BLOCKS[ver]){
      const ecLen=tot-dc;
      for(let c=0;c<cnt;c++){
        const blk=dataCw.slice(offset,offset+dc);
        offset+=dc;
        blocks.push(blk);
        ecs.push(rsEncode(blk,ecLen));
      }
    }
    const finalCw=[];
    const maxDc=Math.max(...blocks.map(b=>b.length));
    for(let i=0;i<maxDc;i++)for(const b of blocks)if(i<b.length)finalCw.push(b[i]);
    const maxEc=Math.max(...ecs.map(e=>e.length));
    for(let i=0;i<maxEc;i++)for(const e of ecs)if(i<e.length)finalCw.push(e[i]);

    const size=ver*4+17;
    const mat=Array.from({length:size},()=>new Int8Array(size));
    const func=Array.from({length:size},()=>new Uint8Array(size));
    const setF=(r,c,v)=>{if(r>=0&&r<size&&c>=0&&c<size){mat[r][c]=v?1:0;func[r][c]=1;}};
    const drawFinder=(r0,c0)=>{
      for(let dr=-1;dr<=7;dr++)for(let dc=-1;dc<=7;dc++){
        const r=r0+dr,c=c0+dc;
        if(r<0||r>=size||c<0||c>=size)continue;
        const on=(dr>=0&&dr<=6&&dc>=0&&dc<=6)&&(dr===0||dr===6||dc===0||dc===6||(dr>=2&&dr<=4&&dc>=2&&dc<=4));
        setF(r,c,on?1:0);
      }
    };
    drawFinder(0,0);drawFinder(0,size-7);drawFinder(size-7,0);
    for(let i=8;i<size-8;i++){setF(6,i,(i&1)===0);setF(i,6,(i&1)===0);}
    const ap=QR_ALIGN[ver];
    for(let i=0;i<ap.length;i++)for(let j=0;j<ap.length;j++){
      if((i===0&&j===0)||(i===0&&j===ap.length-1)||(i===ap.length-1&&j===0))continue;
      const ar=ap[i],ac=ap[j];
      for(let dr=-2;dr<=2;dr++)for(let dc=-2;dc<=2;dc++){
        setF(ar+dr,ac+dc,Math.max(Math.abs(dr),Math.abs(dc))!==1);
      }
    }
    for(let i=0;i<9;i++){if(!func[8][i])setF(8,i,0);if(!func[i][8])setF(i,8,0);}
    for(let i=0;i<8;i++){setF(8,size-1-i,0);setF(size-1-i,8,0);}
    setF(size-8,8,1);
    if(ver>=7){
      let rem=ver;
      for(let i=0;i<12;i++)rem=(rem<<1)^(((rem>>11)&1)?0x1f25:0);
      const vBits=(ver<<12)|rem;
      for(let i=0;i<18;i++){
        const bit=(vBits>>i)&1;
        setF(Math.floor(i/3),size-11+(i%3),bit);
        setF(size-11+(i%3),Math.floor(i/3),bit);
      }
    }
    let bitIdx=0;
    const totalStreamBits=finalCw.length*8;
    for(let right=size-1;right>=1;right-=2){
      if(right===6)right=5;
      const upward=(((right+1)>>1)&1)===0;
      for(let step=0;step<size;step++){
        const r=upward?(size-1-step):step;
        for(let j=0;j<2;j++){
          const c=right-j;
          if(func[r][c])continue;
          let bit=0;
          if(bitIdx<totalStreamBits){
            bit=(finalCw[bitIdx>>3]>>(7-(bitIdx&7)))&1;
            bitIdx++;
          }
          if(((r+c)&1)===0)bit^=1;
          mat[r][c]=bit;
        }
      }
    }
    const fmt=0x77c4;
    for(let i=0;i<6;i++)mat[8][i]=(fmt>>(14-i))&1;
    mat[8][7]=(fmt>>8)&1;mat[8][8]=(fmt>>7)&1;mat[7][8]=(fmt>>6)&1;
    for(let i=9;i<15;i++)mat[14-i][8]=(fmt>>(14-i))&1;
    for(let i=0;i<8;i++)mat[size-1-i][8]=(fmt>>(14-i))&1;
    for(let i=8;i<15;i++)mat[8][size-15+i]=(fmt>>(14-i))&1;
    return mat;
  }

  window.ELS_DRAW_QR=(canvas,text,px=120)=>{
    if(!canvas)return;
    const mat=makeQrMatrix(text);
    const n=mat.length,quiet=2,cells=n+quiet*2;
    const scale=Math.max(2,Math.floor(px/cells));
    const dim=cells*scale;
    canvas.width=dim;canvas.height=dim;
    const c2d=canvas.getContext('2d');
    c2d.fillStyle='#ffffff';c2d.fillRect(0,0,dim,dim);
    c2d.fillStyle='#102924';
    for(let r=0;r<n;r++){
      for(let c=0;c<n;c++){
        if(mat[r][c])c2d.fillRect((c+quiet)*scale,(r+quiet)*scale,scale,scale);
      }
    }
  };

  /* 25C. Chuyển tiếp tiến trình học tập cho Học sinh (Xuất / Nhập mã tiến độ ngắn) */
  function b64EncodeUnicode(str){
    const bytes=new TextEncoder().encode(str);
    let bin='';bytes.forEach(b=>bin+=String.fromCharCode(b));
    return btoa(bin);
  }
  function b64DecodeUnicode(b64){
    const bin=atob(b64);
    const bytes=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  window.ELS_OPEN_PROGRESS_TRANSFER=()=>{
    const br=window.ELS_BRIDGE;
    if(!br)return;
    const S=br.getState();
    const packObj={
      v:1,
      name:S.name||'',
      className:S.className||'',
      sessions:S.sessions||{},
      quizzes:S.quizzes||{},
      wrong:getWrongBank(),
      mastered:getMasteredMap()
    };
    const codeStr='ELS7-'+b64EncodeUnicode(JSON.stringify(packObj));

    const dlg=D.createElement('dialog');
    dlg.className='els-v2-dlg';
    dlg.style.maxWidth='560px';
    dlg.innerHTML=`<div class="els-dlg-head">
        <h3>🔄 Chuyển máy / Sao lưu mã tiến độ</h3>
        <button type="button" class="els-dlg-close">×</button>
      </div>
      <div class="els-dlg-body">
        <div style="background:#f3faf8;border:1.5px solid #b8dcd2;border-radius:12px;padding:12px 14px;margin-bottom:14px">
          <strong style="font-size:14px;color:#125c58">1. Lấy mã tiến độ từ máy hiện tại</strong>
          <p style="font-size:12.5px;color:#4f635e;margin:4px 0 8px">Sao chép mã dưới đây gửi vào Zalo cá nhân (Cloud của tôi), rồi dán sang điện thoại hoặc máy tính mới.</p>
          <textarea id="els-tr-out" readonly style="width:100%;height:68px;padding:7px 9px;border:1px solid #b9cbc4;border-radius:8px;font-size:11.5px;font-family:monospace;box-sizing:border-box">${codeStr}</textarea>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
            <button type="button" id="els-tr-copy" class="els-v2-btn primary" style="padding:7px 12px;font-size:13px">📋 Chép mã tiến độ</button>
            <button type="button" id="els-tr-dl" class="els-v2-btn" style="padding:7px 12px;font-size:13px">💾 Tải tệp sao lưu (.json)</button>
          </div>
        </div>
        <div style="background:#fffdf7;border:1.5px solid #e2d5b5;border-radius:12px;padding:12px 14px">
          <strong style="font-size:14px;color:#784a12">2. Khôi phục tiến độ trên máy mới</strong>
          <p style="font-size:12.5px;color:#5a6965;margin:4px 0 8px">Dán mã bắt đầu bằng <code>ELS7-...</code> vào ô dưới rồi bấm Khôi phục.</p>
          <textarea id="els-tr-in" placeholder="Dán mã tiến độ ELS7-... vào đây" style="width:100%;height:68px;padding:7px 9px;border:1px solid #d5c7a1;border-radius:8px;font-size:11.5px;font-family:monospace;box-sizing:border-box"></textarea>
          <div id="els-tr-err" style="font-size:12.5px;color:#b91c1c;min-height:16px;margin-top:5px"></div>
          <button type="button" id="els-tr-restore" class="els-v2-btn primary" style="margin-top:4px;padding:8px 14px;font-size:13.5px">📥 Khôi phục tiến độ ngay</button>
        </div>
      </div>`;
    D.body.appendChild(dlg);
    const closeDlg=()=>{dlg.close();dlg.remove();};
    dlg.querySelector('.els-dlg-close').onclick=closeDlg;

    dlg.querySelector('#els-tr-copy').onclick=async()=>{
      if(await copyTextSafe(codeStr))window.ELS_TOAST('📋 Đã sao chép mã tiến độ! Em dán vào Zalo để chuyển sang máy khác nhé.','ok',3400);
    };
    dlg.querySelector('#els-tr-dl').onclick=()=>{
      const blob=new Blob([JSON.stringify(packObj,null,2)],{type:'application/json'});
      const url=URL.createObjectURL(blob);
      const a=D.createElement('a');
      a.href=url;
      a.download=`TienDo_TiengAnh7_${(S.name||'HocSinh').replace(/\s+/g,'_')}.json`;
      a.click();
      setTimeout(()=>URL.revokeObjectURL(url),1500);
      window.ELS_TOAST('💾 Đã tải tệp sao lưu tiến độ!','ok',2600);
    };
    dlg.querySelector('#els-tr-restore').onclick=()=>{
      const raw=(dlg.querySelector('#els-tr-in').value||'').trim();
      const err=dlg.querySelector('#els-tr-err');
      if(!raw){err.textContent='Em hãy dán mã tiến độ vào ô trên trước nhé.';return;}
      try{
        const obj=raw.startsWith('ELS7-')?JSON.parse(b64DecodeUnicode(raw.slice(5))):JSON.parse(raw);
        if(!obj||typeof obj!=='object'||(!obj.sessions&&!obj.quizzes))throw new Error('Mã không hợp lệ');
        if(obj.name)S.name=obj.name;
        if(obj.className)S.className=obj.className;
        if(obj.sessions)S.sessions={...(S.sessions||{}),...obj.sessions};
        if(obj.quizzes)S.quizzes={...(S.quizzes||{}),...obj.quizzes};
        br.save();
        if(Array.isArray(obj.wrong))saveWrongBank(obj.wrong);
        if(obj.mastered&&typeof obj.mastered==='object')saveMasteredMap(obj.mastered);
        window.ELS_ENHANCE_HOME_V2_REFRESH?.();
        window.ELS_PLAY_SFX?.('win');
        window.ELS_TOAST('🎉 Đã khôi phục toàn bộ tiến độ, điểm số và từ vựng đã thuộc!','ok',3800);
        closeDlg();
      }catch{
        err.textContent='Mã tiến độ chưa đúng hoặc bị thiếu ký tự. Em hãy sao chép lại đủ toàn bộ mã nhé.';
      }
    };
    dlg.showModal();
  };

  /* 25D. Gom gọn thanh công cụ Giáo viên (⚙️ Tiện ích ▾) — mở tức thì 0ms, không lặp MutationObserver */
  if(D.body.dataset.audience==='teacher'){
    const SECONDARY_IDS=['learning-tools','export-lesson-button','els-btn-sheet-cfg','els-btn-copy-link','els-btn-vocab-game','els-btn-draw'];
    let moreMenu=null;
    let lastToggleTs=0;
    let isMutatingNav=false;

    function closeMoreMenu(){
      if(moreMenu){moreMenu.remove();moreMenu=null;}
      const b=D.getElementById('els-btn-more-tools');
      if(b)b.setAttribute('aria-expanded','false');
    }

    function openMoreMenu(moreBtn){
      closeOtherTeacherPops(closeMoreMenu);
      moreMenu=D.createElement('div');
      moreMenu.id='els-more-menu';
      moreMenu.className='els-more-menu';
      moreMenu.setAttribute('role','menu');

      const items=[
        {id:'els-btn-copy-link',label:'🔗 Chép link & Mã QR cho HS'},
        {id:'els-btn-sheet-cfg',label:'☁️ Sổ Google Sheets & Đồng bộ'},
        {id:'export-lesson-button',label:'📤 Xuất học liệu (Word / PDF / HTML)'},
        {id:'els-btn-vocab-game',label:'Trò chơi từ vựng'},
        {id:'els-btn-draw',label:'Bút vẽ'}
      ];

      items.forEach(it=>{
        if(window.ELS_CLASSROOM?.mode!=='real'&&it.id==='els-btn-sheet-cfg')return;const src=D.getElementById(it.id);
        if(!src)return;
        const b=D.createElement('button');
        b.type='button';
        b.setAttribute('role','menuitem');
        b.textContent=it.label;
        const triggerItem=(ev)=>{
          ev.preventDefault();
          ev.stopPropagation();
          closeMoreMenu();
          src.click();
        };
        b.addEventListener('click',triggerItem);
        moreMenu.appendChild(b);
      });

      D.body.appendChild(moreMenu);
      moreBtn.setAttribute('aria-expanded','true');
      const rect=moreBtn.getBoundingClientRect();
      const menuW=moreMenu.offsetWidth||265;
      const leftPos=Math.max(10,Math.min(rect.right-menuW,window.innerWidth-menuW-10));
      moreMenu.style.top=Math.round(rect.bottom+6)+'px';
      moreMenu.style.left=Math.round(leftPos)+'px';
      moreMenu.style.right='auto';
      moreMenu.addEventListener('keydown',ev=>{const items=[...moreMenu.querySelectorAll('button')],idx=items.indexOf(D.activeElement);if(ev.key==='Escape'){ev.preventDefault();closeMoreMenu();moreBtn.focus();}else if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){ev.preventDefault();items[(idx+(ev.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus();}});
      moreMenu.querySelector('button')?.focus({preventScroll:true});
    }

    function toggleMoreMenu(moreBtn){
      const now=Date.now();
      if(now-lastToggleTs<140)return;
      lastToggleTs=now;
      if(moreMenu){
        closeMoreMenu();
      }else{
        openMoreMenu(moreBtn);
      }
    }

    function compactTeacherToolbar(){
      const nav=D.querySelector('#classroom .simple-nav');
      if(!nav||isMutatingNav)return;
      isMutatingNav=true;
      try{
        SECONDARY_IDS.forEach(id=>{
          const el=D.getElementById(id);
          if(el&&el.parentElement===nav&&!el.classList.contains('els-sec-tool-hidden')){
            el.classList.add('els-sec-tool-hidden');
          }
        });
        let moreBtn=D.getElementById('els-btn-more-tools');
        if(!moreBtn){
          moreBtn=D.createElement('button');
          moreBtn.id='els-btn-more-tools';
          moreBtn.type='button';
          moreBtn.className='els-ttool';
          moreBtn.setAttribute('aria-haspopup','menu');
          moreBtn.setAttribute('aria-expanded','false');
          moreBtn.textContent='⚙️ Tiện ích ▾';
          moreBtn.title='Xuất học liệu, Sổ Google Sheets, Chép link & QR cho HS, Trò chơi, Bút vẽ';
          moreBtn.addEventListener('click',ev=>{
            ev.preventDefault();
            ev.stopPropagation();
            toggleMoreMenu(moreBtn);
          });
          nav.appendChild(moreBtn);
        }else if(moreBtn.parentElement===nav&&nav.lastElementChild!==moreBtn){
          nav.appendChild(moreBtn);
        }
      }finally{
        isMutatingNav=false;
      }
    }

    D.addEventListener('pointerdown',ev=>{
      if(!moreMenu)return;
      if(moreMenu.contains(ev.target))return;
      if(ev.target?.closest?.('#els-btn-more-tools'))return;
      closeMoreMenu();
    },true);

    window.addEventListener('blur',()=>{if(moreMenu)closeMoreMenu();});
    window.addEventListener('resize',()=>{if(moreMenu)closeMoreMenu();});
    registerPopCloser(closeMoreMenu);

    const obsNav=()=>{
      const nav=D.querySelector('#classroom .simple-nav');
      if(!nav)return;
      compactTeacherToolbar();
      if(!nav.dataset.elsCompactObs){
        nav.dataset.elsCompactObs='1';
        new MutationObserver(()=>{
          if(!isMutatingNav)compactTeacherToolbar();
        }).observe(nav,{childList:true});
      }
    };
    if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',()=>setTimeout(obsNav,100));
    else setTimeout(obsNav,100);
  }
})();


// v15.7: narrow adapters; student pages never receive roster or classroom records.
window.ELS_LEARNING_DATA=Object.freeze({
 vocab:()=>structuredClone(ELS_VOCAB_LESSONS),
 classes:()=>{if(!teacherMode()||!window.ELS_TEACHER_AUTH)throw Error('Chức năng dành cho giáo viên.');return structuredClone(loadClasses());},
 rosters:()=>{if(!teacherMode()||!window.ELS_TEACHER_AUTH)throw Error('Chức năng dành cho giáo viên.');return structuredClone(loadAllClassRosters());},
 logs:()=>{if(!teacherMode()||!window.ELS_TEACHER_AUTH)throw Error('Chức năng dành cho giáo viên.');return structuredClone(currentEvalRows());}
});
// v16.1 · One authoritative lesson on the laptop. The display is passive.
(function presenter(){
  if(D.body?.dataset.audience!=='teacher'||!D.getElementById('lesson-frame'))return;
  const frame=D.getElementById('lesson-frame'),room=D.getElementById('classroom');
  const nav=room?.querySelector('.simple-nav');
  if(!nav||D.getElementById('els-present'))return;
  const by=id=>D.getElementById(id);
  const style=D.createElement('style');
  style.textContent=`
    body[data-audience=teacher].learning #classroom:not([hidden]){display:flex!important;flex-direction:column;height:100dvh!important;min-height:0}
    body[data-audience=teacher].learning #classroom>.bar{height:auto!important;min-height:0!important;max-height:28vh;overflow:auto;flex-shrink:0;padding:6px 10px!important}
    body[data-audience=teacher].learning #classroom .simple-nav{gap:5px;align-items:center}
    body[data-audience=teacher].learning #classroom .simple-nav button{font-size:clamp(12px,1vw,15px)!important;padding:7px 9px!important;min-height:34px;line-height:1.2}
    body[data-audience=teacher].learning #classroom #lesson-frame:not(:fullscreen){flex:1 1 0!important;width:100%;min-height:0!important;height:auto!important}
    #classroom #els-present{background:#d5eeff!important;border:1px solid #9ecbe4!important;color:#10476e!important}
    #classroom #els-present[aria-pressed=true]{background:#fff0d1!important;color:#774403!important;border-color:#e5c884!important}
    #ep-tools{display:flex;align-items:center;flex-wrap:wrap;gap:6px;background:#eaf6f2;color:#174b49;padding:6px 10px;border-bottom:1px solid #badbd3;font:600 14px/1.35 system-ui;flex-shrink:0;max-height:25vh;overflow:auto}
    #ep-tools[hidden],#ep-tools [hidden]{display:none!important}
    #ep-tools button{border:1px solid #b0d2cc;border-radius:9px;color:#154641;background:white;cursor:pointer;font:650 14px/1.25 system-ui;padding:7px 11px;min-height:34px}
    #ep-tools button:disabled{opacity:.53;cursor:default}
    #ep-tools button:not(:disabled):hover{border-color:#19746a;box-shadow:0 1px 3px #0f645933}
    #ep-tools button[aria-pressed=true],#ep-tools #ep-live{color:white;background:#136d66;border-color:#136d66}
    #ep-tools #ep-laser[aria-pressed=true]{background:#b52032;border-color:#991828;color:#fff}
    #ep-tools #ep-cover{color:#723e07;background:#fff5e0;border-color:#ebcaa1}
    #ep-tools #ep-stop{color:#893933;margin-left:auto}
    #ep-state{display:inline-flex;align-items:center;gap:7px;padding:4px 8px;min-width:98px}
    #ep-state:before{content:"";width:9px;height:9px;border-radius:50%;background:#ba771d}
    #ep-tools[data-mode=live] #ep-state:before{background:#08825f;box-shadow:0 0 0 3px #c7e8da}
    #ep-pointer{position:fixed;z-index:2147483640;pointer-events:none!important;box-sizing:border-box;transform:translate(-50%,-50%);border:2px solid white;border-radius:50%;background:#eb2027;width:15px;height:15px;box-shadow:0 0 0 4px #df20204d,0 1px 5px #610808ab}
    #ep-pointer[hidden]{display:none!important}
    #ep-pick{position:fixed;z-index:2147483641;touch-action:none;cursor:crosshair;background:#17494612;overflow:hidden}
    #ep-pick div{position:absolute;box-shadow:0 0 0 5000px #112c4299;border:3px solid #fff;outline:2px solid #147a71;box-sizing:border-box}
    /* Only change the teacher chrome during a presenter session. */
    body[data-audience=teacher].learning #classroom[data-ep]>.bar{display:block!important;padding:3px 8px!important;overflow:hidden!important;max-height:none!important;min-height:0!important}
    body[data-audience=teacher].learning #classroom[data-ep=mini]>.bar,
    #classroom[data-ep]>.bar>:not(.simple-nav),
    #classroom[data-ep] .simple-nav>:not(#tc-lesson-class,#ep-unit,#tc-review,#els-btn-timer,#els-btn-picker,#els-btn-board,#els-btn-more-tools),
    #classroom:not([data-ep]) #ep-unit{display:none!important}
    body[data-audience=teacher].learning #classroom[data-ep] .simple-nav{display:flex!important;flex-wrap:nowrap!important;justify-content:flex-start!important;gap:5px!important;overflow-x:auto;scrollbar-width:thin}
    body[data-audience=teacher].learning #classroom[data-ep] .simple-nav button,
    body.learning #classroom #ep-tools button{font:650 13px/1.2 system-ui!important;padding:5px 9px!important;min-height:30px!important;height:auto!important;white-space:nowrap;flex:0 0 auto!important;width:auto!important;margin:0!important;border-radius:8px!important}
    #classroom[data-ep] #tc-lesson-class{order:-3}
    #ep-unit{order:-2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:650 13px system-ui;color:#215c5a;flex:1 1 140px;min-width:0;padding-inline:4px}
    #classroom[data-ep] #els-btn-picker{order:-1}
    #classroom #ep-tools{display:flex;flex-wrap:nowrap;gap:5px;padding:4px 8px;max-height:none;overflow-x:auto;overflow-y:hidden;scrollbar-width:thin;white-space:nowrap;box-sizing:border-box;min-width:0;align-items:center}
    #ep-tools #ep-state{min-width:0;flex:none;padding:0 4px;font-size:12px}
    #ep-tools #ep-stop,#ep-tools #ep-move,#ep-tools #ep-quick,#ep-tools #ep-class{display:none}
    #classroom[data-ep=mini] #ep-quick,#classroom[data-ep=mini] #ep-class{display:inline-flex}
    #ep-class{color:#144d4b;max-width:82px;overflow:hidden;white-space:nowrap;font-size:13px}
    #ep-size{display:inline-flex;gap:2px;align-items:center;flex:none;background:#fff;border:1px solid #9fcac1;border-radius:9px;color:#165551}
    body.learning #classroom #ep-size button{border:none!important;min-height:28px!important;padding:4px 7px!important;font-variant-numeric:tabular-nums}
    #ep-size #ep-percent{color:#155f57}
    #ep-size #ep-percent:not(:disabled):hover{background:#dbf4e9}
    #classroom #ep-connect,#classroom #ep-tools #ep-phone{background:#e9e5ff!important;border:1px solid #b7a9e7!important;color:#493488!important}
    #classroom #ep-connect:before,#ep-tools #ep-phone:before{content:"";display:inline-block;width:7px;height:12px;border:1.6px solid currentColor;border-bottom-width:3px;border-radius:3px;vertical-align:-.17em;margin-right:5px}
    #classroom[data-ep] #ep-connect{display:none!important}
    #ep-tools #ep-phone{order:-4}
    #ep-tools #ep-more{order:2}#ep-tools #ep-fold{order:3}
    #ep-tools #ep-gap{flex:1 1 16px;min-width:0}
    #ep-panel{position:fixed;z-index:2147483642;display:grid;grid-template-columns:1fr;gap:3px;overflow:auto;overscroll-behavior:contain;max-width:min(310px,96vw);padding:7px;border:1px solid #b7d8cf;background:#fffefa;box-shadow:0 8px 26px #143e3830;border-radius:13px}
    #ep-panel button{border:none;background:transparent;color:#164f49;cursor:pointer;text-align:left;font:600 14px/1.3 system-ui;padding:8px 12px;border-radius:8px;min-height:32px}
    #ep-panel button:hover,#ep-panel button:focus-visible{background:#e3f4ee}
    #ep-panel button:disabled{opacity:.55;cursor:default}
    #ep-panel button:last-child{color:#973c39;border-top:1px solid #ead7cd}
    #ep-panel[hidden],#ep-box[hidden]{display:none!important}
    #ep-box{position:fixed;z-index:9000;pointer-events:none;box-sizing:border-box;box-shadow:inset 0 0 0 2px #08866e,inset 0 0 0 3px #ffffffad;border-radius:5px}
    #ep-handle{position:absolute;pointer-events:auto;touch-action:none;cursor:move;top:0;left:0;border:1px solid white;box-shadow:0 1px 3px #163e3d44;border-radius:5px;background:#116f61;color:white;width:23px;height:23px;padding:0;font:700 16px/1 system-ui;display:grid;place-items:center}
    @media(max-width:1040px){
      body[data-audience=teacher].learning #classroom[data-ep] .simple-nav button,
      body.learning #classroom #ep-tools button{font-size:12px!important;padding:4px 6px!important;min-height:28px!important}
      #classroom #ep-tools{gap:4px;padding:3px 5px}
      #ep-tools #ep-state{font-size:0;gap:0}
    }
    @media(max-width:850px){
      #ep-tools #ep-gap,#ep-tools #ep-zoom,#ep-tools #ep-fit{display:none}
      #classroom[data-ep] #els-btn-board{display:none!important}
    }
    @media(max-width:680px){
      #classroom[data-ep] #els-btn-timer,#classroom[data-ep] #tc-review,#classroom[data-ep] #els-btn-more-tools,#classroom[data-ep] #ep-tools #ep-quick,#ep-tools #ep-state{display:none!important}
      #classroom #ep-tools{gap:3px;padding:3px}
      #ep-tools #ep-more{order:-3}
      #classroom[data-ep=mini] #ep-class{display:none}
    }
    @media(max-width:440px){#ep-tools #ep-freeze{display:none}}
    html:fullscreen body.learning #classroom[data-ep] #lesson-frame:not(:fullscreen){position:static!important;inset:auto!important}
    @media print{#ep-box,#ep-panel{display:none!important}}
    #classroom #ep-note{flex:none;max-height:3.1em;overflow:auto;background:#eaf6f2;padding:1px 10px 4px;font:500 12px/1.35 system-ui;color:#22554f}
    #classroom #ep-note[hidden]{display:none!important}
    @media print{#ep-tools,#els-present,#ep-pointer,#ep-pick{display:none!important}}
  `;
  D.head.append(style);
  const start=D.createElement('button');
  start.id='els-present';start.type='button';start.className='els-ttool';start.textContent='▣ Diễn giả';
  start.title='Chế độ diễn giả · Windows + P → Mở rộng';start.setAttribute('aria-pressed','false');
  (by('back-hk1')||nav.firstElementChild).after(start);
  const bar=D.createElement('div');bar.id='ep-tools';bar.hidden=true;bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Điều khiển màn hình học sinh');
  bar.innerHTML=`<span id="ep-state" role="status"></span>
    <span id="ep-class"></span>
    <button type="button" id="ep-quick">Gọi tên</button>
    <button type="button" id="ep-live">Chiếu bài</button>
    <button type="button" id="ep-freeze">Giữ hình</button>
    <button type="button" id="ep-cover" title="Che màn hình lớp">Che</button>
    <button type="button" id="ep-laser" title="Bật rồi rê chuột trên nội dung bài học" aria-pressed="false">◉ Laser</button>
    <button type="button" id="ep-fit" aria-pressed="true">Vừa TV</button>
    <div id="ep-size" role="group" aria-label="Kích thước riêng trên tivi">
      <button type="button" id="ep-minus" aria-label="Thu nhỏ trên tivi" title="Thu nhỏ trên tivi">−</button>
      <button type="button" id="ep-percent" title="Đưa tivi về 100%">TV 100%</button>
      <button type="button" id="ep-plus" aria-label="Phóng to trên tivi" title="Phóng to riêng trên tivi">+</button>
    </div>
    <button type="button" id="ep-zoom" aria-pressed="false" title="Kéo chuột chọn một vùng trên bài">Khoanh vùng</button>
    <span id="ep-gap"></span>
    <button type="button" id="ep-more" aria-expanded="false" aria-controls="ep-panel" aria-label="Thêm thao tác" title="Thêm thao tác">•••</button>
    <button type="button" id="ep-fold" aria-expanded="true" title="Thu gọn thanh công cụ">▲ Thu gọn</button>
    <button type="button" id="ep-move">Chuyển sang TV</button>
    <button type="button" id="ep-stop">Kết thúc chiếu</button>
`;
  frame.before(bar);
  const note=D.createElement('div');note.id='ep-note';note.hidden=true;note.setAttribute('role','status');frame.before(note);
  // Keep the laptop marker outside the lesson so it never triggers a repaint.
  const pointer=D.createElement('div');
  pointer.id='ep-pointer';pointer.hidden=true;pointer.setAttribute('aria-hidden','true');
  D.body.append(pointer);
  const audiencePage=`<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>English Learning Studio 7 · Màn hình lớp</title>
  <style>
   *{box-sizing:border-box}html,body{width:100%;height:100%;margin:0;background:#fffefa;color:#fff;font:600 20px/1.4 system-ui;overflow:hidden;user-select:none}
   [hidden]{display:none!important}#surface{position:absolute;inset:0;overflow:hidden}
   #mirror{position:absolute;top:0;left:0;border:none;transform-origin:0 0;pointer-events:none;background:#fffefa}
   #veil{position:fixed;inset:0;background:radial-gradient(ellipse at 17% 12%,#286968,transparent 56%),linear-gradient(145deg,#16404b,#0a2635);display:grid;place-content:center;justify-items:center;text-align:center;padding:5vw}
   #veil small{color:#afe7d4;letter-spacing:.24em;font-size:clamp(13px,1.4vw,26px)}
   #veil strong{font-size:clamp(38px,5.4vw,100px);line-height:1.14;letter-spacing:-.04em;margin:24px 0}
   #veil span{color:#d4eae9;font-weight:450;font-size:clamp(18px,2vw,34px)}
   #dot{position:fixed;z-index:20;width:clamp(19px,1.3vw,36px);height:clamp(19px,1.3vw,36px);border:3px solid white;border-radius:50%;background:#e43b32;box-shadow:0 0 0 6px #ed433563,0 1px 8px #8b0b06;transform:translate(-50%,-50%);pointer-events:none}
   #name,#clock{position:fixed;background:#0d655ff5;border:2px solid #c7f3e7;box-shadow:0 12px 48px #0a322c44;color:#fff;border-radius:1em}
   #name{left:50%;bottom:9%;transform:translateX(-50%);padding:.45em 1em;text-align:center;max-width:94vw;width:max-content;font-size:clamp(26px,4vw,82px);overflow-wrap:anywhere}
   #clock{right:2%;top:3%;font-size:clamp(25px,3vw,64px);font-variant-numeric:tabular-nums;padding:.15em .65em}
   #full{position:fixed;bottom:18px;right:18px;font:650 17px system-ui;background:#e5f8f3;color:#064b47;border:1px solid #cbece7;padding:13px 20px;border-radius:14px;cursor:pointer;box-shadow:0 3px 20px #102a4030}
  </style></head><body>
    <div id="surface" hidden><iframe id="mirror" sandbox="allow-same-origin" tabindex="-1" title="Bài học"></iframe><div id="dot" hidden></div></div><div id="name" hidden></div><div id="clock" hidden></div>
    <div id="veil"><small>ENGLISH LEARNING STUDIO 7</small><strong>Ready to learn?</strong><span>Let’s get started together.</span></div>
    <button type="button" id="full">⛶ Toàn màn hình</button>
  </body></html>`;
  let s=null;
  const allowedDoc=doc=>!!doc?.body&&['lesson','weekly-practice'].includes(doc.body.dataset.view)&&
    !doc.documentElement.hasAttribute('data-els-locked')&&!!doc.getElementById('screen')?.childElementCount;
  function valid(){
    try{return !!s&&!s.win.closed&&s.win.document===s.out&&!!s.out.body;}catch{return false;}
  }
  const display=id=>s.out.getElementById(id);
  function help(msg){note.textContent=msg;note.hidden=!msg;}
  const levels=[100,110,125,150,175,200];
  const unitTag=D.createElement('span');unitTag.id='ep-unit';start.after(unitTag);
  const panel=D.createElement('div');panel.id='ep-panel';panel.hidden=true;
  const box=D.createElement('div');box.id='ep-box';box.hidden=true;
  const handle=D.createElement('button');handle.id='ep-handle';handle.type='button';handle.textContent='✥';
  handle.title='Kéo để di chuyển vùng lớp đang xem hoặc dùng phím mũi tên';
  handle.setAttribute('aria-label',handle.title);box.append(handle);D.body.append(box,panel);
  const put=(el,value)=>{if(el.textContent!==value)el.textContent=value};
  function refreshTag(){
    if(!s)return;
    const c=window.ELS_BRIDGE?.getCurrent?.();
    const cls=by('tc-lesson-class')?.textContent||'';
    put(by('ep-class'),cls);
    const title=c?(window.ELS_BRIDGE.shortLabel?.(c.unit)||'Unit '+c.unit)+' · '+(window.ELS_BRIDGE.getConfig?.()?.find(u=>u.n===c.unit)?.lessons?.[c.lesson-1]||'Tiết '+c.lesson):'';
    put(unitTag,title);if(unitTag.title!==title)unitTag.title=title;
    const quick=by('ep-quick'),picker=by('els-btn-picker');
    const hide=!picker||!!picker.hidden;
    if(quick.hidden!==hide)quick.hidden=hide;
    quick.disabled=!!picker?.disabled;
  }
  function closePanel(){
    panel.hidden=true;by('ep-more').setAttribute('aria-expanded','false');
  }
  function press(id){
    const b=by(id);
    if(b&&!b.disabled&&!b.hidden)b.click();
  }
  function more(){
    if(!s)return;
    if(!panel.hidden){closePanel();return;}
    const m=by('ep-more'),r=m.getBoundingClientRect();
    panel.replaceChildren();
    const add=(id,label,always=false)=>{
      const b=by(id);
      if(!b||b.hidden||(!always&&b.getClientRects().length))return;
      const action=D.createElement('button');action.type='button';
      action.textContent=label||b.textContent;action.disabled=b.disabled;
      action.onclick=()=>{closePanel();press(id);};
      panel.append(action);
    };
    add('ep-phone',null,true);
    add('ep-freeze');add('ep-fit');add('ep-zoom');
    add('els-btn-picker','Gọi tên');add('els-btn-timer');add('tc-review');add('els-btn-board');
    add('direct-quiz','Kiểm tra cuối tiết',true);add('els-hub-lesson','Learning Hub',true);
    add('els-btn-more-tools','Tiện ích');add('ep-move',null,true);
    add('els-present','Mở cửa sổ lớp',true);add('tc-end',null,true);add('back-hk1',null,true);
    add('ep-stop',null,true);
    panel.hidden=false;m.setAttribute('aria-expanded','true');
    panel.style.top=(r.bottom+4)+'px';
    panel.style.maxHeight=Math.max(90,window.innerHeight-r.bottom-14)+'px';
    panel.style.right=Math.max(6,window.innerWidth-r.right)+'px';
    panel.querySelector('button:not(:disabled)')?.focus?.({preventScroll:true});
  }
  function fold(mini){
    if(!s)return;
    room.setAttribute('data-ep',mini?'mini':'open');
    const b=by('ep-fold');
    b.setAttribute('aria-expanded',String(!mini));
    b.title=mini?'Mở rộng thanh công cụ':'Thu gọn thanh công cụ';
    b.textContent=mini?'▼ Mở':'▲ Thu gọn';
    closePanel();refreshTag();
    if(s.mode==='live'){clearPoint();showBox();schedule();}
  }
  // Coordinates are relative to the actual audience viewport, including TV fitting and heading.
  function tvLens(z=1,cx=.5,cy=.5){
    if(!valid())return;
    const el=display('surface');
    z=Math.min(4,Math.max(1,z));
    const edge=n=>Math.max(0,Math.min(1-1/z,n-.5/z));
    s.lens=z>1?{z,x:edge(cx),y:edge(cy)}:null;
    el.style.transformOrigin='0 0';
    el.style.transform=s.lens?'scale('+z+') translate('+(-100*s.lens.x)+'%,'+(-100*s.lens.y)+'%)':'';
    sizeUi();
  }
  function audienceFrame(){
    if(!active()||!s.copy?.body||!s.geom||display('surface').hidden||s.mode==='cover'||!display('veil').hidden)return null;
    const doc=s.copy,w=s.win.innerWidth,h=s.win.innerHeight;
    const {k,dx:x,dy:y}=s.geom,a=doc.defaultView;
    if(!a||!w||!h||!doc.getElementById('screen'))return null;
    const lens=s.lens||{x:0,y:0,z:1};
    // Some lessons repaint unchanged content every few milliseconds. Advance the
    // frame only when the lesson actually changes, so all chunks can arrive.
    if(s.checkedFrame!==s.frameNo){
      const fields=[...doc.querySelectorAll('input,select,textarea,details,[aria-pressed],[aria-selected],canvas,img')];
      const content=JSON.stringify([s.frameActivity,doc.body.innerText,doc.body.scrollHeight,
        fields.map(el=>[el.tagName,el.value,el.checked,el.open,el.className?.baseVal||el.className,
          el.getAttribute('aria-pressed'),el.getAttribute('aria-selected'),el.getAttribute('src')?.length]),
        [...doc.querySelectorAll('#screen [class]')].map(el=>el.getAttribute('class'))]);
      if(content!==s.previewContent){
        s.previewContent=content;s.previewNo=(s.previewNo||0)+1;
      }
      s.checkedFrame=s.frameNo;
    }
    const id=[s.previewNo,w,h,k,x,y,a.scrollX,a.scrollY,lens.x,lens.y,lens.z,s.mode].join('/');
    return {doc,w,h,k,x,y,lens,crop:s.visibleCrop,id};
  }
  function focusPhone(value){
    if(s.mode!=='live'||s.pick)return 'Chỉ chỉnh vùng khi đang chiếu bài.';
    if(value?.reset===true){tvLens();scaleTV(0);return ''}
    const f=audienceFrame();
    if(!f||value?.id!==f.id)return 'Hình đã đổi. Chọn lại trên ảnh mới.';
    const {x,y,z}=value;
    if(![x,y,z].every(Number.isFinite)||x<0||y<0||x>1||y>1||z<1||z>4)return 'Hãy chọn trong khung hình.';
    clearPoint();tvLens(z,x,y);controls();showBox();return '';
  }
  function sizeUi(){
    if(!s)return;
    const busy=s.mode!=='live'||!!s.pick;
    by('ep-minus').disabled=busy||(!s.lens&&!s.crop&&s.mag===100);
    by('ep-plus').disabled=busy||(s.lens?s.lens.z>=4:!s.crop&&s.mag===200);
    by('ep-percent').disabled=busy;
    put(by('ep-percent'),s.lens?'TV ×'+Number(s.lens.z.toFixed(1)):s.crop?'Đặt lại':'TV '+s.mag+'%');
    by('ep-fold').disabled=!!s.pick;
  }
  function scaleTV(direction){
    if(!valid()||s.mode!=='live'||s.pick)return;
    if(s.lens){
      if(direction){
        const {x,y,z}=s.lens;tvLens(z+direction*.25,x+.5/z,y+.5/z);showBox();return;
      }
      tvLens();
    }
    const n=s.crop?0:levels.indexOf(s.mag);
    s.mag=direction?levels[Math.max(0,Math.min(levels.length-1,n+direction))]:100;
    s.crop=s.visibleCrop=null;s.autoFit=true;
    if(s.mag===100){s.pan=.5;s.shift=0;}
    clearPoint();help('');controls();fit();
  }
  function showBox(){
    box.hidden=true;
    if(!s||s.mode!=='live'||s.pick||!s.geom||!s.box||(!s.lens&&!s.visibleCrop&&s.mag===100))return;
    const {k,dx}=s.geom;
    const act=s.geom.focus&&s.src.querySelector('#screen .classroom-content');
    const copy=act&&s.twins.get(act);
    const top=copy?act.getBoundingClientRect().top-copy.getBoundingClientRect().top:
      s.copy.defaultView.scrollY-s.src.defaultView.scrollY;
    const v=s.lens?{x:(s.lens.x*s.win.innerWidth-dx)/k,y:top+(s.lens.y*s.win.innerHeight-s.geom.dy)/k,w:s.win.innerWidth/k/s.lens.z,h:s.win.innerHeight/k/s.lens.z}:s.visibleCrop||{x:-dx/k,y:top,w:s.win.innerWidth/k,h:s.win.innerHeight/k};
    const r=frame.getBoundingClientRect(),sx=r.width/frame.offsetWidth||1,sy=r.height/frame.offsetHeight||1;
    const x=Math.max(0,v.x),y=Math.max(0,v.y),w=Math.min(s.box.w,v.x+v.w)-x,h=Math.min(s.box.h,v.y+v.h)-y;
    if(!(w>2&&h>2))return;
    Object.assign(box.style,{left:r.left+(frame.clientLeft+x)*sx+'px',top:r.top+(frame.clientTop+y)*sy+'px',width:w*sx+'px',height:h*sy+'px'});
    box.hidden=false;
  }
  function panBy(x,y){
    if(!valid()||s.mode!=='live'||box.hidden)return;
    clearPoint();
    if(s.lens){
      const l=s.lens;tvLens(l.z,l.x+.5/l.z+x*s.geom.k/s.win.innerWidth,l.y+.5/l.z+y*s.geom.k/s.win.innerHeight);showBox();return;
    }
    if(s.crop){
      const c=s.crop;
      c.x=Math.min(s.box.w-c.w,Math.max(0,c.x+x));c.y=Math.min(s.box.h-c.h,Math.max(0,c.y+y));
    }else{
      const tv=s.copy.defaultView;
      s.pan=Math.max(0,Math.min(1,s.pan+x/Math.max(1,s.geom.travel)));
      const end=Math.max(0,(s.copy.scrollingElement?.scrollHeight||0)-tv.innerHeight);
      s.shift+=Math.min(end,Math.max(0,tv.scrollY+y))-tv.scrollY;
    }
    fit();
  }
  let drag=null;
  handle.onpointerdown=e=>{
    if(e.button!==0)return;
    e.preventDefault();handle.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY};
  };
  handle.onpointermove=e=>{
    if(!drag)return;
    panBy(e.clientX-drag.x,e.clientY-drag.y);
    drag={x:e.clientX,y:e.clientY};
  };
  handle.onlostpointercapture=handle.onpointerup=handle.onpointercancel=()=>{drag=null};
  handle.onkeydown=e=>{
    const step=e.shiftKey?60:18;
    const d={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[e.key];
    if(d){e.preventDefault();panBy(...d);}
  };
  by('ep-minus').onclick=()=>scaleTV(-1);
  by('ep-plus').onclick=()=>scaleTV(1);
  by('ep-percent').onclick=()=>scaleTV(0);
  by('ep-quick').onclick=()=>press('els-btn-picker');
  by('ep-fold').onclick=()=>fold(room.getAttribute('data-ep')!=='mini');
  by('ep-more').onclick=more;

  function controls(){
    if(!s)return;
    const live=s.mode==='live',held=s.mode==='hold';
    bar.dataset.mode=s.mode;
    if(!live){box.hidden=true;drag=null;closePanel();}
    sizeUi();refreshTag();
    by('ep-state').textContent=live?'Đang chiếu':held?'Đang giữ hình':'Đang che';
    const freeze=by('ep-freeze');
    freeze.hidden=s.mode==='cover';
    freeze.textContent=held?'Bỏ giữ hình':'Giữ hình';
    freeze.title=held?'Cho lớp xem bài đang mở trên laptop':'Giữ hình hiện tại cho lớp để xem riêng trên laptop';
    freeze.setAttribute('aria-pressed',String(held));
    by('ep-live').hidden=s.mode!=='cover';
    by('ep-cover').disabled=s.mode==='cover';
    const fitButton=by('ep-fit');
    fitButton.disabled=!live||!!(s.pick||s.crop);
    fitButton.setAttribute('aria-pressed',String(!!s.autoFit));
    fitButton.title=s.mag>100?'Đưa tivi về 100%':s.autoFit?'Đang căn bài theo tivi. Bấm để xem cả trang.':'Đang xem cả trang. Bấm để căn bài theo tivi.';
    by('ep-laser').disabled=!live;by('ep-zoom').disabled=!live;
    by('ep-laser').setAttribute('aria-pressed',String(s.laser));
    by('ep-zoom').setAttribute('aria-pressed',String(!!(s.crop||s.pick)));
    by('ep-zoom').textContent=s.pick?'Hủy chọn vùng':s.crop?'Bỏ khoanh':'Khoanh vùng';
    by('ep-move').hidden=typeof window.getScreenDetails!=='function';
    start.textContent=live?'▣ Đang chiếu':'▣ Diễn giả';
  }
  function clearPick(){
    s?.pick?.remove();if(s)s.pick=null;
  }
  function release(){
    if(!s)return;
    clearPoint();
    const previous=by('els-ev-history');if(previous)previous.open=false;
    room.removeAttribute('data-ep');box.hidden=true;drag=null;help('');closePanel();
    const prev=s;s=null;
    phone?.stop('Đã kết thúc chiếu.');
    prev.pick?.remove();prev.watch?.disconnect();prev.events.abort();prev.listeners?.abort();
    clearInterval(prev.pulse);clearTimeout(prev.paint);clearTimeout(prev.imageFit);clearTimeout(prev.nameTimer);
    try{if(!prev.win.closed&&prev.win.document===prev.out)prev.win.close();}catch{}
    bar.hidden=true;start.setAttribute('aria-pressed','false');start.textContent='▣ Diễn giả';
  }
  function shield(message=''){
    if(!valid()){release();return;}
    tvLens();s.previewContent=null;clearPoint();s.mode='cover';clearPick();s.crop=null;s.laser=false;
    display('veil').hidden=false;display('surface').hidden=true;
    display('dot').hidden=true;display('clock').hidden=true;display('name').hidden=true;
    display('name').textContent='';
    if(s.copy?.body)s.copy.body.replaceChildren();
    controls();help(message);
  }
  function hold(){
    if(!valid()||s.mode!=='live')return;
    clearPoint();s.mode='hold';clearPick();s.laser=false;
    display('dot').hidden=true;display('name').hidden=true;display('clock').hidden=true;
    controls();help('Lớp vẫn thấy hình cũ. Đóng phần muốn giữ riêng trước khi bấm Bỏ giữ hình. Âm thanh vẫn phát từ laptop.');
  }
  // Mirror only the lesson. Never clone the teacher page, its tools or dialogs.
  const omitted='script,style,noscript,link,meta,base,iframe,object,embed,audio,video,source,track,dialog,template,foreignObject,form[hidden],input[type=password],input[type=file],input[type=hidden],.els-picker-pop,.els-fs-dock,.els-timer-pop,.els-board-overlay,.els-toast-wrap,.els-draw-bar,.els-v2-dlg,.tc-dialog,.tc-note,.teacher-guide,.els-stu-profile-bar,#hub-in-lesson,[data-private],[data-els-private]';
  const answers='details.answer,details.weekly-key,details.compact-writing-model,.weekly-key:not(details),.week11-model,.answer-pane';
  function answerKind(el){
    return el.matches(answers)||(el.tagName==='DETAILS'&&/answer|đáp án|xem mẫu|suggested model/i.test(el.querySelector('summary')?.textContent||''));
  }
  function safeTree(node,to,scrolls){
    if(node.nodeType===3)return to.createTextNode(node.data);
    if(node.nodeType!==1||node.matches(omitted))return null;
    const key=answerKind(node);
    if(!key&&node.matches('.teacher-only,.u4-teacher-only'))return null;
    if(key&&node.hidden)return null;
    const out=to.importNode(node,false);
    s.twins.set(node,out);
    for(const a of [...out.attributes]){
      if(/^on|^data-(?:key|answer|correct|solution|student|teacher|email|token)|^(?:href|xlink:href|autofocus|srcdoc|formaction|action|target|srcset|contenteditable|nonce)$/i.test(a.name)||
         (a.name==='src'&&(node.tagName!=='IMG'||!/^data:image\/|^blob:/i.test(a.value))))out.removeAttribute(a.name);
    }
    for(const child of node.childNodes){
      if(node.tagName==='DETAILS'&&!node.open&&child.nodeName!=='SUMMARY')continue;
      const mirror=safeTree(child,to,scrolls);
      if(mirror)out.append(mirror);
    }
    if(node.tagName==='INPUT'){out.value=node.value;out.checked=node.checked;}
    if(node.tagName==='TEXTAREA'||node.tagName==='SELECT')out.value=node.value;
    if(node.tagName==='CANVAS')try{out.getContext('2d')?.drawImage(node,0,0);}catch{}
    if(node.scrollTop||node.scrollLeft)scrolls.push([node,out]);
    return out;
  }
  // Project a copybook heading on the audience copy, never on the teacher's form.
  function headingLines(src){
    const sample=src.defaultView?.ELS_SAMPLE,bridge=window.ELS_BRIDGE;
    const cur=bridge?.getCurrent?.();
    const n=Number(sample?.unit?.()||cur?.unit);
    const i=Number(src.getElementById('lessonPicker')?.value||sample?.lesson?.()||cur?.lesson);
    const unit=bridge?.getConfig?.()?.find(u=>u.n===n),label=unit?.lessons?.[i-1];
    if(!label||!Number.isInteger(i))return null;
    const title=unit.review?unit.title:'Unit '+unit.n+': '+unit.title;
    const lesson=/^Buổi 2\b/i.test(label)?label:'Lesson '+i+': '+label;
    return [getEnglishBoardDate(),title.toUpperCase(),lesson];
  }
  function makeHeading(src,to,screen){
    const lines=headingLines(src),activity=screen.querySelector('.classroom-content');
    if(!lines||!activity)return null;
    const node=to.createElement('div');
    node.className='ep-copybook';
    for(const line of lines){
      const row=to.createElement('div');row.textContent=line;node.append(row);
    }
    activity.prepend(node);
    const title=screen.querySelector('.classroom-title');
    if(title){
      title.classList.add('ep-heading-host');
      title.append(node.cloneNode(true));
    }
    return lines[0];
  }
  const headingCSS=`
    #screen .ep-copybook{display:none!important;box-sizing:border-box;position:static!important;
      padding:.08em .25em;margin:0;gap:0;background:#edf8f4;border:1px solid #c3e5db;border-radius:12px;
      color:#153f48;text-align:center;overflow-wrap:anywhere;line-height:1.04;
      font-family:"Segoe UI",Arial,sans-serif;font-weight:650;letter-spacing:normal;text-transform:none}
    #screen .ep-copybook>div{margin:0!important;padding:0!important;min-height:0;font:inherit;color:inherit}
    #screen .ep-copybook>div:first-child{font-size:.84em;color:#246358}
    #screen .ep-copybook>div:nth-child(2){font-size:1.19em;color:#0a655e;font-weight:800;line-height:1.02}
    html[data-ep-activity] body #screen .classroom-content>.ep-copybook{display:block!important}
    html:not([data-ep-activity]) #screen .ep-heading-host{position:relative!important}
    html:not([data-ep-activity]) #screen .ep-heading-host>:not(.ep-copybook){visibility:hidden!important}
    html:not([data-ep-activity]) #screen .ep-heading-host>.ep-copybook{
      display:flex!important;position:absolute!important;inset:0;flex-direction:column;justify-content:center;
      padding:0 3px;line-height:1.04}
  `;
  function sizeHeading(focus,activity){
    const head=s.copy.querySelector(focus?'.classroom-content>.ep-copybook':'.ep-heading-host>.ep-copybook');
    if(!head)return 0;
    const ratio=Math.min(.036,1.14/Math.max(1,head.children[1].textContent.length));
    if(!focus){
      const r=head.parentElement.getBoundingClientRect();
      head.style.fontSize=Math.max(10,Math.min(r.width*ratio,(r.height-6)/3.7,34))+'px';
      return 0;
    }
    // At 100% the heading follows the activity. Zoom keeps it inside the visible column.
    const w=activity.clientWidth,span=w*100/s.mag;
    head.style.width=span+'px';head.style.marginLeft=(w-span)*s.pan+'px';
    head.style.fontSize=Math.min(42,span*ratio)+'px';
    return head.getBoundingClientRect().height;
  }
  function projectedScroll(y,top,last,end,heading){
    if(y<=0)return 0;
    const start=Math.max(0,top||(heading>0?heading:0));
    if(last>0&&last<=start)return end*Math.min(1,y/last);
    if(start>0&&y<start)return Math.min(end,heading*y/start);
    let aligned=Math.max(0,y-start);
    if(Number.isFinite(end)&&last>0){
      const range=last-start,rest=Math.max(0,end-heading);
      const tail=Math.min(range,Math.max(120,3*Math.abs(rest-range)));
      if(tail>0&&aligned>range-tail)aligned+=(rest-range)*(aligned-range+tail)/tail;
    }
    return Math.max(0,Math.min(end,heading+aligned));
  }
  // v16.3 · Vừa TV. Keep the lesson's line wrapping, but use the audience
  // window's own height. Only the sanitised copy is laid out on resize.
  function fit(){
    if(!valid()||!s.box||s.mode==='cover')return;
    const b=s.box,W=s.win.innerWidth,H=s.win.innerHeight,mirror=display('mirror');
    if(!(W>0&&H>0))return;
    const auto=s.autoFit&&!s.visibleCrop,root=s.copy.documentElement;
    const activity=auto&&s.copy.querySelector('#screen .classroom-content');
    const rect=activity&&activity.getBoundingClientRect();
    const focus=rect&&rect.width>=b.w*.45&&rect.left>=0&&rect.right<=b.w+1&&rect.height>0;
    if(focus)root.setAttribute('data-ep-activity','');
    else root.removeAttribute('data-ep-activity');
    const heading=sizeHeading(!!focus,activity);
    let k,dx,dy,travel=0,clip='none';
    if(auto){
      // Keep the complete question column, with a small margin for its border.
      const r=focus&&activity.getBoundingClientRect();
      const left=r?Math.max(0,r.left-6):0,right=r?Math.min(b.w,r.right+6):b.w;
      k=W/(right-left);dx=-left*k;dy=0;
      // When a short lesson fits entirely on the laptop there is no scroll
      // gesture to reveal the last line. Leave paper margins if needed.
      if(r&&s.position?.end===0&&r.height>0&&r.height+r.top+s.copy.defaultView.scrollY>H/k){
        k=H/(r.height+r.top+s.copy.defaultView.scrollY+2);dx=(W-(right+left)*k)/2;
      }
      if(s.mag>100){
        k*=s.mag/100;
        travel=Math.max(0,right-left-W/k);
        dx=travel?-(left+travel*s.pan)*k:(W-(left+right)*k)/2;
      }
      mirror.style.height=Math.ceil(H/k)+'px';
    }else{
      // Manual region and full-page view retain the laptop coordinates.
      mirror.style.height=b.h+'px';
      const v=s.visibleCrop||{x:0,y:0,w:b.w,h:b.h};
      k=Math.min(W/v.w,H/v.h);
      const x=Math.max(0,(W-k*v.w)/2),y=Math.max(0,(H-k*v.h)/2);
      dx=x-k*v.x;dy=y-k*v.y;clip='inset('+y+'px '+x+'px)';
    }
    s.geom={k,dx,dy,auto,travel,focus:!!focus,heading};
    mirror.style.transform='translate('+dx+'px,'+dy+'px) scale('+k+')';
    display('surface').style.clipPath=clip;
    syncScroll();
  }
  function syncScroll(){
    if(!valid()||!s.copy||!s.geom||s.mode==='cover')return;
    const target=s.copy.defaultView;
    if(!target)return;
    // A frozen screen must never read a later activity or private scroll.
    if(s.mode==='live'&&s.copySource===s.src){
      const a=s.src.defaultView;
      if(!a)return;
      const block=s.src.querySelector('#screen .classroom-content');
      s.position={x:a.scrollX,y:a.scrollY,top:block?block.getBoundingClientRect().top+a.scrollY:0,
        end:Math.max(0,(s.src.scrollingElement?.scrollHeight??Infinity)-a.innerHeight)};
    }
    const p=s.position;if(!p)return;
    let y=p.y;
    if(s.geom.auto){
      const from=s.geom.focus?p.top:0;
      const end=Math.max(0,(s.copy.scrollingElement?.scrollHeight??Infinity)-target.innerHeight);
      y=projectedScroll(y,from,p.end,end,s.geom.heading);
    }
    if(s.geom.auto&&s.mag>100){
      const end=Math.max(0,(s.copy.scrollingElement?.scrollHeight??Infinity)-target.innerHeight);
      const adjusted=Math.max(0,Math.min(end,y+s.shift));
      s.shift=adjusted-y;y=adjusted;
    }
    target.scrollTo(p.x,y);
    if(s.laser)drawPoint();
    showBox();
  }
  function paint(){
    if(!valid()||s.mode!=='live')return;
    const src=s.src;
    if(!evalTeacher()||room.hidden||!allowedDoc(src)||src!==getLessonDoc()){
      shield('Mở một hoạt động trong bài rồi bấm Chiếu bài.');return;
    }
    try{
      const view=display('mirror'),to=view.contentDocument;
      const activityKey=JSON.stringify([window.ELS_BRIDGE.getCurrent(),src.querySelector('#screen .subtabs > button.active,#screen .week11-tabs > button.active,#screen .subtabs > [aria-selected="true"],#screen .subtabs > [aria-pressed="true"]')?.textContent]);
      if(s.lens&&s.frameActivity!==activityKey)tvLens();
      s.frameActivity=activityKey;s.frameNo=(s.frameNo||0)+1;
      if(!to?.body)throw Error('display');
      const width=src.defaultView.innerWidth,height=src.defaultView.innerHeight;
      if(!(width&&height))throw Error('size');
      if(s.box&&(width!==s.box.w||height!==s.box.h)&&s.crop){
        if(s.crop.x+s.crop.w>width||s.crop.y+s.crop.h>height)s.crop=null;
      }
      view.style.width=width+'px';
      s.box={w:width,h:height};s.visibleCrop=s.crop;controls();
      const sheet=[...src.head.querySelectorAll('style')].map(n=>n.textContent).join('\n');
      if(s.sheet!==sheet||s.copy!==to){
        const css=to.createElement('style');
        css.textContent=sheet+'\nhtml,body{scroll-behavior:auto!important}*{transition:none!important;caret-color:transparent!important}html{pointer-events:none}::-webkit-scrollbar{background:transparent}'+
          '\nhtml[data-ep-activity] body>header.top,html[data-ep-activity] body #screen .classroom-title{display:none!important}'+
          'html[data-ep-activity] body #screen .classroom-rail{visibility:hidden!important}'+
          'html[data-ep-activity] body>main.wrap,html[data-ep-activity] body #screen{padding-top:0!important}'+headingCSS;
        to.head.replaceChildren(css);s.sheet=sheet;
      }
      if(s.copy!==to){
        const session=s;
        to.addEventListener('load',e=>{
          if(s!==session||s.copy!==to||e.target.tagName!=='IMG'||!e.target.isConnected||s.imageFit)return;
          s.imageFit=setTimeout(()=>{
            session.imageFit=0;
            if(s===session&&s.copy===to&&s.mode==='live')fit();
          },30);
        },{capture:true,signal:s.events.signal});
      }
      s.copy=to;s.copySource=src;
      for(const [a,b] of [[src.documentElement,to.documentElement],[src.body,to.body]]){
        b.className=a.className;b.style.cssText=a.style.cssText;
        for(const k of ['data-view','data-els-layout','data-tc-full','lang','dir']){
          if(a.hasAttribute(k))b.setAttribute(k,a.getAttribute(k));else b.removeAttribute(k);
        }
      }
      const top=src.querySelector('body > header.top'),screen=src.getElementById('screen'),main=to.createElement('main');
      main.className=screen.closest('main')?.className||'wrap';
      const nodes=[],scrolls=[];
      s.twins=new WeakMap();
      if(top){
        const banner=to.createElement('header');banner.className='top';
        const pad=to.createElement('div');pad.className='wrap';
        const brand=top.querySelector('.brand');
        if(brand)pad.append(safeTree(brand,to,scrolls));
        banner.append(pad);banner.style.cssText='box-sizing:border-box;overflow:hidden;height:'+top.getBoundingClientRect().height+'px';
        nodes.push(banner);
      }
      const copy=safeTree(screen,to,scrolls);if(!copy)throw Error('screen');
      s.headingDate=makeHeading(src,to,copy);
      main.append(copy);nodes.push(main);to.body.replaceChildren(...nodes);
      display('surface').hidden=false;
      for(const [a,b] of scrolls){b.scrollTop=a.scrollTop;b.scrollLeft=a.scrollLeft;}
      s.position={end:Math.max(0,(src.scrollingElement?.scrollHeight??Infinity)-height)};
      fit();
      display('veil').hidden=true;
      syncExtras();
    }catch{shield('Không vẽ được bài. Thử mở lại Diễn giả trong Chrome hoặc Edge.');}
  }
  function schedule(){
    if(!s||s.mode!=='live'||s.paint)return;
    const current=s;
    current.paint=setTimeout(()=>{current.paint=0;if(current===s)paint();},50);
  }
  function syncExtras(){
    if(!valid()||s.mode!=='live')return;
    const clock=display('clock');clock.hidden=!timerId;
    if(timerId)clock.textContent=fmtTime(timerSec);
  }
  function showName(name,final){
    if(!valid()||s.mode!=='live'||!evalTeacher())return;
    const box=display('name');box.textContent=(final?'🎉 ':'')+name;box.hidden=false;
    clearTimeout(s.nameTimer);s.nameTimer=setTimeout(()=>{box.hidden=true;box.textContent='';},final?4800:550);
  }
  function hidePoint(){
    pointer.hidden=true;
    if(valid())display('dot').hidden=true;
  }
  function clearPoint(){
    if(s)s.point=null;
    hidePoint();
  }
  function point(e){
    if(!valid()||s.mode!=='live'||!s.laser||s.pick)return;
    s.point={x:e.clientX,y:e.clientY,tv:e.currentTarget===s.out,target:e.target};
    drawPoint();
  }
  function drawPoint(){
    if(!valid()||!s.point||s.mode!=='live'||!s.laser||!s.geom||s.pick||s.src!==s.copySource){
      hidePoint();return;
    }
    const p=s.point,{dx,dy,k,focus,auto}=s.geom,dot=display('dot');
    let x=p.x,y=p.y;
    if(!p.tv){
      // Re-hit-test after scrolling or replacing nodes, even with a stationary mouse.
      const src=s.src;
      let node=src.elementFromPoint?src.elementFromPoint(x,y):p.target;
      if(node?.matches?.('.els-draw-canvas')){
        node=src.elementsFromPoint(x,y).find(n=>!n.matches('.els-draw-canvas'));
      }
      if(!node||node.closest?.(omitted)){
        hidePoint();return;
      }
      // Use the nearest rendered pair when the pointer is over a nested span
      // or the current frame is waiting for a newly opened answer to be copied.
      let pair=s.twins?.get(node);
      while(!pair&&node.parentElement){
        if(node.matches?.('.teacher-only,.u4-teacher-only'))break;
        node=node.parentElement;pair=s.twins?.get(node);
      }
      if(focus&&!pair?.closest('.classroom-content')){
        hidePoint();return;
      }
      const crop=s.visibleCrop;
      if(crop&&(x<crop.x||y<crop.y||x>crop.x+crop.w||y>crop.y+crop.h)){
        hidePoint();return;
      }
      if(auto&&pair){
        const origin=node.getBoundingClientRect(),dest=pair.getBoundingClientRect();
        if(pair.getClientRects().length===0){hidePoint();return;}
        x+=dest.left-origin.left;y+=dest.top-origin.top;
        // A tall laptop can see a line below the TV viewport. Follow the
        // pointer on the audience copy only, leaving the teacher's scroll alone.
        const tv=s.copy.defaultView,vh=s.win.innerHeight/k;
        if((y<0||y>=vh)&&tv&&Number.isFinite(tv.scrollY)){
          const before=tv.scrollY,edge=Math.min(36,vh/5);
          tv.scrollTo(tv.scrollX,before+y-(y<0?edge:vh-edge));
          y+=pair.getBoundingClientRect().top-dest.top;
          if(s.mag>100)s.shift+=tv.scrollY-before;
          showBox();
        }
      }
      if(auto&&s.geom.travel&&(dx+x*k<0||dx+x*k>s.win.innerWidth)){
        const delta=(dx+x*k-(dx+x*k<0?24:s.win.innerWidth-24))/k;
        const old=s.pan;
        s.pan=Math.max(0,Math.min(1,old+delta/s.geom.travel));
        s.geom.dx-=(s.pan-old)*s.geom.travel*k;
        if(focus&&s.geom.heading)sizeHeading(true,s.copy.querySelector('#screen .classroom-content'));
        display('mirror').style.transform='translate('+s.geom.dx+'px,'+dy+'px) scale('+k+')';
        showBox();
      }
      x=s.geom.dx+x*k;y=dy+y*k;
    }
    if(!Number.isFinite(x+y)||x<0||y<0||x>s.win.innerWidth||y>s.win.innerHeight){
      hidePoint();return;
    }
    if(!p.tv){
      const rect=frame.getBoundingClientRect();
      const sx=rect.width/frame.offsetWidth||1,sy=rect.height/frame.offsetHeight||1;
      pointer.style.left=(rect.left+(frame.clientLeft+p.x)*sx)+'px';
      pointer.style.top=(rect.top+(frame.clientTop+p.y)*sy)+'px';
    }
    pointer.hidden=p.tv;
    dot.style.left=x+'px';dot.style.top=y+'px';dot.hidden=false;
  }
  function leavePoint(e){
    if(s?.point&&s.point.tv===(e.currentTarget===s.out)&&!e.relatedTarget)clearPoint();
  }
  function bindSource(){
    if(!s)return;
    const doc=getLessonDoc();if(doc===s.src)return;
    s.watch?.disconnect();s.listeners?.abort();
    tvLens();clearPoint();s.src=doc;s.crop=null;s.shift=0;s.pan=.5;box.hidden=true;
    if(!doc?.body)return;
    const events=s.listeners=new AbortController();
    const on=(target,type,fn)=>target.addEventListener(type,fn,{capture:true,signal:events.signal});
    on(doc,'pointermove',point);
    on(doc,'pointerdown',point);on(doc,'pointerdown',closePanel);
    on(doc,'pointercancel',clearPoint);
    on(doc,'pointerup',e=>{if(e.pointerType==='touch')clearPoint();});
    on(doc,'keydown',e=>{if(e.key==='Escape'&&s?.pick){e.stopImmediatePropagation();e.preventDefault();clearPick();controls();help('');}});
    on(doc,'pointerout',leavePoint);
    on(doc,'scroll',e=>{if(e.target===doc)syncScroll();else schedule();});
    on(doc.defaultView,'resize',schedule);
    on(doc,'input',schedule);on(doc,'change',schedule);on(doc,'load',e=>{if(e.target.tagName==='IMG')schedule();});
    on(doc.defaultView,'click',e=>{
      const b=e.target.closest?.('button,summary,a,[role=button]');
      if(!b||!s)return;
      if(b.id==='fullscreen'){
        e.preventDefault();e.stopImmediatePropagation();
        help('Bấm Toàn màn hình ở cửa sổ lớp. Kết thúc chiếu để dùng Full Screen trên laptop.');return;
      }
    });
    // Mirror open/hidden changes on the live lesson. Only the teacher's freeze control pauses updates.
    on(doc,'toggle',schedule);
    s.watch=new MutationObserver(()=>{
      if(!s||s.src!==doc||s.mode!=='live')return;
      if(!allowedDoc(doc)){shield('Đã che khi rời bài học. Bấm Chiếu bài khi trở lại.');return;}
      schedule();
    });
    s.watch.observe(doc.body,{childList:true,subtree:true,attributes:true,characterData:true});
    s.watch.observe(doc.documentElement,{attributes:true});
    s.watch.observe(doc.head,{childList:true,subtree:true,characterData:true});
  }
  function live(){
    if(!valid()||!evalTeacher()){release();return;}
    if(s.mode==='cover'&&window.screen.isExtended===false&&!confirm('Chưa phát hiện màn hình mở rộng. Nếu đang Nhân đôi, cả lớp có thể thấy nhận xét trên laptop. Chỉ tiếp tục khi đã kiểm tra hai màn hình hoặc đang thử một mình.'))return;
    bindSource();
    if(!allowedDoc(s.src)){shield('Hãy mở đúng bài học rồi bấm Chiếu bài.');return;}
    s.mode='live';s.crop=null;clearPick();controls();help('');
    paint();
  }
  function zoom(){
    if(!valid()||s.mode!=='live')return;
    if(s.lens)tvLens();
    if(s.pick||s.crop){clearPick();s.crop=null;s.visibleCrop=null;fit();controls();help('');return;}
    box.hidden=true;help('');
    const over=s.pick=D.createElement('div');over.id='ep-pick';over.title='Kéo khoanh vùng để phóng to. Nhấn Esc để hủy.';
    const rect=frame.getBoundingClientRect();
    Object.assign(over.style,{left:(rect.left+frame.clientLeft)+'px',top:(rect.top+frame.clientTop)+'px',width:frame.clientWidth+'px',height:frame.clientHeight+'px'});
    const mark=D.createElement('div');mark.hidden=true;over.append(mark);D.body.append(over);
    let origin=null,area=null;
    const pos=e=>({x:Math.max(0,Math.min(over.clientWidth,e.clientX-over.getBoundingClientRect().left)),y:Math.max(0,Math.min(over.clientHeight,e.clientY-over.getBoundingClientRect().top))});
    over.onpointerdown=e=>{if(e.button!==0)return;origin=pos(e);over.setPointerCapture(e.pointerId);};
    over.onpointermove=e=>{
      if(!origin)return;
      const p=pos(e);
      area={x:Math.min(origin.x,p.x),y:Math.min(origin.y,p.y),w:Math.abs(p.x-origin.x),h:Math.abs(p.y-origin.y)};
      mark.hidden=false;Object.assign(mark.style,{left:area.x+'px',top:area.y+'px',width:area.w+'px',height:area.h+'px'});
    };
    over.onpointercancel=()=>{clearPick();controls();help('');showBox();};
    over.onpointerup=e=>{
      if(!origin)return;
      over.onpointermove(e);clearPick();
      if(area.w>=42&&area.h>=28){s.crop=area;s.visibleCrop=area;fit();}
      controls();help('');showBox();
    };
    controls();clearPoint();
    const r=frame.getBoundingClientRect();over.style.top=(r.top+frame.clientTop)+'px';
  }
  async function move(){
    if(!valid()||!window.getScreenDetails)return;
    const session=s;
    try{
      const info=await window.getScreenDetails();
      if(session!==s||!valid())return;
      const screens=info.screens.filter(x=>x!==info.currentScreen);
      const other=screens.find(x=>!x.isPrimary)||screens[0];
      if(!other){help('Chưa thấy màn hình thứ hai. Nhấn Windows + P → Mở rộng rồi thử lại.');return;}
      if(!s.screens){
        s.screens=info;
        info.addEventListener('screenschange',()=>{if(s===session)shield('Kết nối màn hình vừa thay đổi. Kiểm tra lại tivi rồi bấm Chiếu bài.');},{signal:s.events.signal});
      }
      if(s.out.fullscreenElement)await s.out.exitFullscreen();
      if(session!==s||!valid())return;
      s.win.moveTo(other.availLeft??other.left,other.availTop??other.top);
      s.win.resizeTo(other.availWidth,other.availHeight);
      help('Kiểm tra cửa sổ lớp trên tivi. Nếu cửa sổ chưa chuyển, kéo sang tivi rồi bấm Toàn màn hình tại đó.');
    }catch{if(session===s)help('Kéo cửa sổ lớp sang tivi rồi bấm Toàn màn hình tại cửa sổ đó.');}
  }
  function launch(){
    if(!evalTeacher()||room.hidden)return;
    if(valid()){s.win.focus();return;}
    if(s)release();
    const win=window.open('','_blank','popup=yes,width=1060,height=700,resizable=yes,scrollbars=no');
    if(!win){window.ELS_TOAST('Cho phép trang này mở cửa sổ bật lên rồi bấm Diễn giả lần nữa.','warn',6000);return;}
    try{
      const out=win.document;
      out.open();out.write(audiencePage);out.close();
      const current=s={win,out,mag:100,pan:.5,shift:0,autoFit:true,mode:'cover',events:new AbortController(),src:null,laser:false};
      const options={signal:s.events.signal};
      start.setAttribute('aria-pressed','true');bar.hidden=false;bar.scrollLeft=0;
      fold(window.innerHeight<520);
      D.addEventListener('pointerdown',ev=>{
        if(!panel.hidden&&!panel.contains(ev.target)&&!by('ep-more').contains(ev.target))closePanel();
      },{...options,capture:true});
      window.addEventListener('blur',closePanel,options);
      const full=display('full');
      // The fullscreen button belongs to the audience window for a genuine user gesture.
      const resizeDisplay=()=>{full.hidden=!!out.fullscreenElement||(win.innerHeight>=win.screen.height-2&&win.innerWidth>=win.screen.width-2);fit();};
      full.onclick=async()=>{
        try{await out.documentElement.requestFullscreen();}catch{full.textContent='Nhấn F11 để toàn màn hình';}
      };
      out.addEventListener('fullscreenchange',resizeDisplay,options);
      out.addEventListener('pointermove',point,options);
      out.addEventListener('pointerout',leavePoint,options);
      out.addEventListener('pointercancel',clearPoint,options);
      win.addEventListener('resize',resizeDisplay,options);
      win.addEventListener('pagehide',()=>{if(s===current)release();},options);
      window.addEventListener('pagehide',release,options);
      frame.addEventListener('load',()=>{if(s===current){bindSource();if(s.mode==='live')schedule();}},options);
      window.addEventListener('resize',()=>{closePanel();if(s?.pick){clearPick();help('');controls();}schedule();},options);
      const escape=e=>{
        if(e.key!=='Escape')return;
        if(!panel.hidden){e.preventDefault();closePanel();by('ep-more').focus();return;}
        if(s?.pick){e.stopImmediatePropagation();e.preventDefault();clearPick();controls();help('');showBox();}
      };
      window.addEventListener('keydown',escape,{...options,capture:true});
      const topology=()=>{
        if(s!==current)return;
        const previous=by('els-ev-history');if(previous)previous.open=false;
        if(window.screen.isExtended===false)shield('Kiểm tra chế độ Mở rộng trước khi tiếp tục.');
      };
      window.screen.addEventListener?.('change',topology,options);
      shield('Windows + P → Mở rộng. Chuyển cửa sổ lớp sang tivi, bấm Toàn màn hình ở đó rồi bấm Chiếu bài trên laptop.');
      bindSource();
      if(typeof window.getScreenDetails==='function'&&navigator.permissions){
        navigator.permissions.query({name:'window-management'}).then(p=>{
          if(s===current&&s.mode==='cover'&&p.state==='granted')move();
        }).catch(()=>{});
      }
      s.pulse=setInterval(()=>{
        if(s!==current)return;
        if(!valid()||!evalTeacher()||room.hidden||!D.body.classList.contains('learning')){release();return;}
        if(s.src!==getLessonDoc()){bindSource();if(s.mode==='live')schedule();}
        if(s.mode==='live'&&s.copy?.defaultView){
          const a=s.src?.defaultView;
          if(a&&(a.innerWidth!==s.box.w||a.innerHeight!==s.box.h))schedule();
        }
        if(s.mode==='live'&&s.headingDate&&s.headingDate!==getEnglishBoardDate()){
          s.headingDate=null;refreshAllDateBadges();schedule();
        }
        refreshTag();syncExtras();
      },250);
    }catch{try{win.close();}catch{}release();window.ELS_TOAST('Không mở được cửa sổ lớp. Thử lại với Chrome hoặc Edge trên máy tính.','warn',5000);}
  }
  start.onclick=launch;
  by('ep-live').onclick=live;
  by('ep-freeze').onclick=()=>s?.mode==='hold'?live():hold();
  by('ep-cover').onclick=()=>shield('Màn hình lớp đang che. Bấm Chiếu bài khi sẵn sàng.');
  by('ep-laser').onclick=()=>{if(!valid()||s.mode!=='live')return;s.laser=!s.laser;clearPoint();controls();};
  by('ep-fit').onclick=()=>{
    if(!valid()||s.mode!=='live'||s.pick||s.crop)return;
    if(s.lens||s.mag>100){scaleTV(0);return;}
    s.autoFit=!s.autoFit;controls();fit();
  };
  by('ep-zoom').onclick=zoom;
  by('ep-stop').onclick=release;
  by('ep-move').onclick=move;
  // The phone has no generic click, selector, URL, script, roster or storage access.
  let picked=null;
  const active=()=>valid()&&evalTeacher()&&!room.hidden&&D.body.classList.contains('learning')&&!!window.ELS_BRIDGE?.getCurrent();
  const owner=()=>JSON.stringify([window.ELS_CLASSROOM?.mode,getCurrentPickerClass(),getActiveSheetId()]);
  const shown=n=>!!n?.getClientRects().length&&!n.closest('[hidden],dialog,[data-private]')&&n.ownerDocument.defaultView.getComputedStyle(n).visibility!=='hidden';
  const onScreen=n=>{
    const r=n.getBoundingClientRect();
    return r.bottom>0&&r.top<n.ownerDocument.defaultView.innerHeight;
  };
  const selection=n=>n.getAttribute('aria-pressed')==='true'||n.getAttribute('aria-selected')==='true'||n.classList.contains('active');
  function view(){
    const doc=getLessonDoc(),root=doc?.getElementById('screen'),cur=window.ELS_BRIDGE.getCurrent();
    if(!active()||!allowedDoc(doc)||doc!==s.src||!root||!cur||doc.defaultView.ELS_SAMPLE?.unit()!==cur.unit||
        doc.defaultView.ELS_SAMPLE?.lesson()!==cur.lesson)return null;
    const find=selector=>[...root.querySelectorAll(selector)].filter(shown);
    const stages=find('.sequence-nav button');
    const stage=stages.findIndex(selection);
    const tabs=find('.subtabs > button,.week11-tabs > button').filter(b=>!b.disabled);
    const tab=tabs.findIndex(selection);
    const sounds=find('audio[data-track],.pinned-audio audio,.audio audio').filter(a=>a.src&&!a.src.startsWith('blob:'));
    const answers=find('details > summary,button').filter(b=>{
      if(b.tagName==='SUMMARY')return answerKind(b.parentElement);
      return /^(show|hide) (?:the )?(?:answers?|answer key|model|suggested answer)|^(?:xem|ẩn) (?:mẫu|đáp án)/i.test(b.textContent.trim());
    });
    const questions=find('fieldset.question,fieldset.weekly-question,[data-qid],.question,.meaning-drop-row,.prompt')
      .filter(q=>!q.closest('details,.teacher-only,.answer-pane')&&!q.parentElement.closest('fieldset.question,fieldset.weekly-question,[data-qid],.question,.meaning-drop-row'));
    return {doc,root,cur,stages,stage,tabs,tab,sounds,answers,questions};
  }
  function course(){
    return window.ELS_BRIDGE.getConfig().slice().sort((a,b)=>(a.order||a.n)-(b.order||b.n))
       .flatMap(u=>u.lessons.map((label,i)=>({unit:u.n,lesson:i+1,label:window.ELS_BRIDGE.shortLabel(u.n)+' · '+label})));
  }
  const isOpen=b=>b.tagName==='SUMMARY'?b.parentElement.open:/^(?:hide|ẩn)/i.test(b.textContent.trim());
  const binding=cur=>JSON.stringify([owner(),cur.unit,cur.lesson,window.ELS_CLASSROOM.evalTag?.(getCurrentPickerClass())?.visit162]);
  function phoneStatus(){
    const c=window.ELS_BRIDGE.getCurrent(),list=course(),idx=list.findIndex(x=>x.unit===c.unit&&x.lesson===c.lesson);
    const v=view();
    if(picked&&picked.binding!==binding(c))picked=null;
    const tc=window.ELS_CLASSROOM;
    return {unit:c.unit,lesson:c.lesson,title:list[idx]?.label,prev:list[idx-1]?.label,next:list[idx+1]?.label,
      stage:v?.stage>=0?v.stage:c.stage,tab:v?.tab??-1,tabs:v?.tabs.length||0,mode:s.mode,
      ready:!!v&&!s.pick&&!D.querySelector('dialog[open]')&&!v.doc.querySelector('dialog[open]'),
      time:fmtTime(timerSec),running:!!timerId,zoom:!!s.lens||!!s.crop||s.mag>100,lens:s.lens||null,
      sounds:v?.sounds.length||0,playing:v?.sounds.some(a=>!a.paused)||false,
      answers:v?.answers.length||0,opened:v?.answers.filter(isOpen).length||0,
      questions:v?.questions.length||0,pick:picked?.token||'',number:picked?.number||0,
      real:tc.mode==='real'&&!tc.conflict&&!!tc.evalTag(getCurrentPickerClass())?.visit162};
  }
  function callStudent(v,info){
    if(!info.real)return 'Gọi tên chỉ dùng trong lớp dạy thật.';
    if(s.mode!=='live')return 'Bấm Chiếu bài để lớp thấy tên.';
    if(pickerPop||pickerSpinTimer!=null)return 'Đóng bảng Gọi tên trên laptop trước.';
    const cls=getCurrentPickerClass(),names=getRosterForClass(cls).split(/\r?\n/).map(n=>n.trim()).filter(Boolean);
    if(!names.length)return 'Chưa có danh sách lớp trên laptop.';
    const used=getPickedSetForClass(cls);
    let pool=names.filter(n=>!used.has(n));
    if(!pool.length){used.clear();pool=names}
    pool=evalPool(pool,cls,'few');
    const student=pool[Math.floor(Math.random()*pool.length)];
    if(names.indexOf(student)!==names.lastIndexOf(student))return 'Có tên trùng. Hãy phân biệt tên trên laptop.';
    used.add(student);
    picked={student,number:names.indexOf(student)+1,token:uid('pick'),binding:binding(v.cur)};
    showName(student,true);window.ELS_TOAST('Gọi tên · '+student,'info',4000);
    return 'Đã gọi số '+picked.number;
  }
  function saveStudent(v,info,value){
    if(!info.real||!picked||picked.binding!==binding(v.cur)||value?.pick!==picked.token)return 'Hãy gọi lại đúng học sinh.';
    const cls=getCurrentPickerClass(),names=getRosterForClass(cls).split(/\r?\n/).map(n=>n.trim()).filter(Boolean);
    if(names[picked.number-1]!==picked.student)return 'Danh sách đã đổi. Hãy gọi lại.';
    const reply=Number.isInteger(value.reply)?EV_REPLY[value.reply]||'':'';
    const participation=Number.isInteger(value.part)?EV_PART[value.part]||'':'';
    if(!reply&&!participation)return 'Chọn tiêu chí trước khi lưu.';
    const now=new Date(),n=picked.number;
    addClassEvalLog({isoDate:getIsoDateStr(now),viDate:getViDateStr(now),enDate:getEnglishBoardDate(now),
      className:cls,student:picked.student,...window.ELS_CLASSROOM.evalTag(cls),lesson:info.title,
      thuoc:'',doc:'',viet:'',reply,participation,note:''});
    picked=null;window.ELS_CLASSROOM.refreshReview?.();
    return 'Đã lưu trên laptop · Số '+n;
  }
  // Use the existing Cần ôn form so its duplicate, conflict, quota and save checks remain authoritative.
  function phoneMark(q){
    const tc=window.ELS_CLASSROOM;
    const button=by('tc-review');
    const manual='Dùng Cần ôn trên laptop để kiểm tra lại.';
    if(!evalTeacher()||tc.mode!=='real'||tc.conflict||!tc.evalTag(getCurrentPickerClass())?.visit162||
       !q?.isConnected||q.ownerDocument!==getLessonDoc()||!button||button.disabled||D.querySelector('dialog[open]'))return manual;
    const copy=(q.querySelector('.prompt,.question-text')||q).cloneNode(true);
    copy.querySelectorAll('button,input,textarea,select,.choices,.feedback,.correct,.wrong,.answer,.teacher-only,.weekly-key,details,script,style,[hidden],[data-private]').forEach(n=>n.remove());
    const text=copy.textContent.replace(/\s+/g,' ').trim().slice(0,380);
    if(!text)return manual;
    button.click();
    const dlg=D.querySelector('dialog.tc-dialog[open]');
    if(!dlg)return manual;
    try{
      const input=dlg.querySelector('.tc-form textarea');
      const submit=[...dlg.querySelectorAll('.tc-actions button')].find(b=>b.textContent.trim()==='Lưu câu cần ôn');
      if(!input||!submit)return manual;
      input.value=text;submit.click();
      if(!input.isConnected)return 'Đã lưu vào Cần ôn.';
      return 'Chưa lưu. Kiểm tra câu trùng, giới hạn và bộ nhớ trên laptop.';
    }finally{dlg.close()}
  }
  async function phoneAction(action,value,info){
    if(!active())return;
    if(action==='cover'){shield('Đang che màn hình lớp.');return 'Đã che màn hình'}
    if(!info.ready)return 'Chờ mở bài hoặc đóng hộp thoại trên laptop.';
    const v=view();if(!v)return 'Bài đang chuyển.';
    if(s.lens&&s.mode==='live'&&['stage','lesson','prev','next','locate','answer','hide'].includes(action))tvLens();
    const chosen=(items,i)=>Number.isInteger(i)&&i>=0?items[i]:null;
    const move=step=>{
      const target=v.tabs[v.tab+step];
      if(v.tab!==-1&&target){target.click();schedule();return ''}
      const next=v.stages[v.stage+step];
      if(!next)return step===1?'Đã ở cuối tiết.':'Đã ở đầu tiết.';
      next.click();schedule();return '';
    };
    switch(action){
      case 'prev':return move(-1);
      case 'next':return move(1);
      case 'stage':chosen(v.stages,value)?.click();schedule();break;
      case 'lesson':{
        if(![-1,1].includes(value))return;
        if(window.ELS_CLASSROOM.conflict||pickerPop)return 'Đóng Gọi tên và kiểm tra sổ trên laptop trước.';
        if(!window.ELS_BRIDGE.save())return 'Không thể lưu tiến độ. Kiểm tra laptop.';
        const items=course(),idx=items.findIndex(c=>c.unit===v.cur.unit&&c.lesson===v.cur.lesson),next=items[idx+value];
        if(!next||idx<0)return 'Không có tiết liền kề.';
        picked=null;shield('Đã đổi tiết. Kiểm tra nội dung trước khi chiếu.');
        window.ELS_BRIDGE.openLesson(next.unit,next.lesson,'teacher',0);return 'Đã chuyển tiết. Bấm Chiếu bài khi sẵn sàng.';
      }
      case 'live':live();break;
      case 'hold':hold();break;
      case 'up':case 'down':{
        const w=v.doc.defaultView,step=Math.min(w.innerHeight,s.win.innerHeight/(s.geom?.k||1));
        w.scrollBy({top:(action==='up'?-1:1)*step*.65,behavior:'smooth'});break;
      }
      case 'focusTV':return focusPhone(value);
      case 'zoom':{
        if(s.lens){scaleTV(0);break}
        if(s.mode!=='live')return 'Chỉ phóng to khi đang chiếu.';
        if(s.crop){zoom();break}
        if(s.mag>100){scaleTV(0);break}
        const {innerWidth:w,innerHeight:h}=v.doc.defaultView;
        const target=[...v.root.querySelectorAll('.classroom-content>section')].find(shown)?.getBoundingClientRect();
        const ratio=s.win.innerWidth/Math.max(1,s.win.innerHeight)||w/h;
        const width=Math.min((target?.width||w)*.72,w*.72,h*.88*ratio),height=width/ratio;
        const midX=target?.width?target.left+target.width/2:w/2;
        const midY=target&&target.top>0&&target.top<h?(h+target.top)/2:h/2;
        s.crop={x:Math.max(0,Math.min(w-width,midX-width/2)),y:Math.max(0,Math.min(h-height,midY-height/2)),w:width,h:height};
        s.visibleCrop=s.crop;fit();controls();break;
      }
      case 'answer':case 'hide':{
        if(!v.answers.length)return 'Hoạt động này chưa có nút đáp án.';
        if(action==='hide'){for(const b of v.answers)if(isOpen(b))b.click()}
        else{
          const b=chosen(v.answers,value)||v.answers.find(x=>onScreen(x)&&!isOpen(x))||v.answers.find(x=>!isOpen(x));
          if(!b)return 'Đã mở hết đáp án trong hoạt động.';
          if(!isOpen(b))b.click();
          b.parentElement.scrollIntoView({block:'center',behavior:'instant'});
        }
        schedule();break;
      }
      case 'play':{
        const a=chosen(v.sounds,value)||v.sounds.find(onScreen)||v.sounds[0];
        if(!a)return 'Không có audio SGK trong hoạt động này.';
        let deadline;
        try{
          await Promise.race([a.play(),new Promise((_,fail)=>{deadline=setTimeout(()=>fail(Error('audio')),4500)})]);
        }catch{a.pause();return 'Bấm phát một lần trên laptop rồi thử lại.'}
        finally{clearTimeout(deadline)}
        break;
      }
      case 'pause':for(const a of v.doc.querySelectorAll('audio'))a.pause();v.doc.defaultView.ELS_NATIVE_READER?.stop?.();break;
      case 'timer':if([30,60,120,180,300].includes(value)){stopTimer();timerSec=value;startTimer()}break;
      case 'timerToggle':if(timerId)stopTimer();else startTimer();break;
      case 'timerEnd':stopTimer();timerSec=180;updateTimerUI();break;
      case 'pick':return callStudent(v,info);
      case 'repeat':if(picked)showName(picked.student,true);break;
      case 'save':return saveStudent(v,info,value);
      case 'locate':case 'mark':{
        const q=chosen(v.questions,value);
        if(!q)return 'Chưa chọn câu. Dùng Cần ôn trên laptop nếu bài không có số câu.';
        if(action==='mark')return phoneMark(q);
        q.scrollIntoView({block:'center',behavior:'instant'});
        q.animate?.([{outline:'3px solid #ff9e28'},{outline:'3px solid transparent'}],1500);
        return 'Kiểm tra câu ở giữa màn hình trước khi lưu.';
      }
      default:return 'Lệnh không được hỗ trợ.';
    }
  }
  const phone=window.ELS_REMOTE?.mount({active,owner,audienceFrame,status:phoneStatus,execute:phoneAction,clear:()=>{picked=null}});
  // Both entries open the same teacher-only pairing panel. No connection until QR creation.
  const connect=D.createElement('button');
  connect.type='button';connect.id='ep-connect';connect.className='els-ttool';
  connect.textContent='Điện thoại';connect.title='Mở Diễn giả và kết nối điện thoại';
  connect.setAttribute('aria-haspopup','dialog');
  start.after(connect);
  const missingRemote=()=>window.ELS_TOAST('Chưa tải được điều khiển điện thoại. Kiểm tra mạng rồi tải lại trang bằng Ctrl + F5.','warn',6000);
  if(!by('ep-phone')){
    const fallback=D.createElement('button');
    fallback.type='button';fallback.id='ep-phone';fallback.textContent='Điện thoại';
    fallback.onclick=missingRemote;bar.prepend(fallback);
  }
  const phoneButton=by('ep-phone');
  phoneButton.title='Kết nối điện thoại bằng mã QR hoặc ngắt điều khiển';
  phoneButton.setAttribute('aria-haspopup','dialog');
  connect.onclick=()=>{
    if(!evalTeacher()||room.hidden||!window.ELS_BRIDGE?.getCurrent())return;
    if(!phone)return missingRemote();
    if(!valid())launch();
    if(!active())return;
    window.focus?.();
    press('ep-phone');
  };
  classroomDisplayName=showName;
  const version=[...D.querySelectorAll('button.brand span')].find(n=>n.textContent.includes('GIÁO VIÊN · v16.0'));
  if(version)version.textContent='GIÁO VIÊN · v16.3';
})();
})();
