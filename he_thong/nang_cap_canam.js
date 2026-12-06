(()=>{'use strict';
const D=document;
// Giáo viên có thể dán sẵn link Web App Google Apps Script vào dòng dưới đây trước khi gửi cho HS:
const DEFAULT_SHEET_WEBHOOK='https://script.google.com/macros/s/AKfycbyXCZUb3xQ87_lvdvoWsbVSGn7HMCCASKPZIfTPCfNMgTk2loB8LagueLwCDP5UBKLD/exec';
const SHEET_KEY='els7-canam-sheet-webhook-v1';
const LEGACY_SHEET_KEYS=['els7-hk1-sheet-webhook-v1','els7-hk2-sheet-webhook-v1'];

/* ---------- 1. TOAST NOTIFICATION TỰ ẨN ---------- */
let toastWrap=null;
function ensureToastWrap(){
  if(!toastWrap||!D.body.contains(toastWrap)){
    toastWrap=D.createElement('div');
    toastWrap.className='els-toast-wrap';
    toastWrap.setAttribute('aria-live','polite');
    D.body.appendChild(toastWrap);
  }
  return toastWrap;
}
window.ELS_TOAST=(msg,kind='info',ms=3200)=>{
  const w=ensureToastWrap();
  const el=D.createElement('div');
  el.className='els-toast '+(kind||'');
  el.textContent=msg;
  w.appendChild(el);
  requestAnimationFrame(()=>el.classList.add('show'));
  setTimeout(()=>{el.classList.remove('show');setTimeout(()=>el.remove(),260)},ms);
};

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
      if(l.startsWith('en-gb'))s+=30;
      else if(l.startsWith('en-us'))s+=25;
      else s+=10;
      if(/natural|neural|online|google|samantha|daniel|karen|serena|sonia|libby|aria|guy/.test(n))s+=40;
      if(/compact|espeak/.test(n))s-=20;
      if(v.localService)s+=5;
      return s;
    };
    const ranked=[...en].sort((a,b)=>scoreVoice(b)-scoreVoice(a));
    const voiceA=ranked[0]?.name||'';
    const voiceB=(ranked.find(v=>v.name!==voiceA&&v.lang!==ranked[0]?.lang)||ranked[1]||ranked[0])?.name||voiceA;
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
      const isDone=!!(S.sessions?.[k]?.done&&S.sessions[k].done.length>=totalSteps);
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
    // Tính số tiết đã hoàn thành trong Unit
    let doneCount=0;
    unit.lessons.forEach((_,j)=>{
      const k='u'+unit.n+'l'+(j+1);
      const sess=S.sessions?.[k];
      if(sess&&sess.done&&sess.done.length>=totalSteps)doneCount++;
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
      if(doneSteps>=totalSteps){b1.className='els-badge els-badge-done';b1.textContent='✓ Hoàn thành';}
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
    sel.addEventListener('change',updateBadge);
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
    window.ELS_FIREWORKS();
    window.ELS_TOAST(`Tuyệt vời! Em đạt ${quizResult.score}/${quizResult.total} câu đúng! 🎉`,'ok',4000);
  }else{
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
    window.ELS_FIREWORKS();
    window.ELS_TOAST('Chúc mừng! Đã hoàn thành trọn vẹn tiết học này! 🎉','ok',4000);
  }else{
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
    D.body.appendChild(ta);ta.select();D.execCommand('copy');ta.remove();
    return true;
  }catch{return false;}
}

window.ELS_COPY_ZALO=async(target)=>{
  const txt=buildZaloText(target);
  if(await copyTextSafe(txt))window.ELS_TOAST('Đã sao chép báo cáo! Dán (Ctrl+V / Dán) vào nhóm Zalo để gửi nhé.','ok',3600);
  else window.ELS_TOAST('Không thể tự sao chép, vui lòng dùng nút Xuất báo cáo.','warn');
};

function getSheetUrl(){
  try{
    const direct=localStorage.getItem(SHEET_KEY);
    if(direct&&direct.trim())return direct.trim();
    for(const k of LEGACY_SHEET_KEYS){
      const v=localStorage.getItem(k);
      if(v&&v.trim())return v.trim();
    }
    return (DEFAULT_SHEET_WEBHOOK||'').trim();
  }catch{return DEFAULT_SHEET_WEBHOOK;}
}

window.ELS_CONFIG_SHEETS=()=>{
  const cur=getSheetUrl();
  const dlg=D.createElement('dialog');
  dlg.style.cssText='max-width:520px;width:92vw;border:1px solid #cbd9d3;border-radius:14px;padding:18px;font-family:system-ui,Arial,sans-serif';
  dlg.innerHTML=`<h3 style="margin:0 0 8px">☁️ Kết nối Google Sheets thu bài</h3>
    <p style="font-size:14px;color:#4f635e;margin:0 0 10px">Dán đường dẫn Web App Google Apps Script (xem tệp <code>he_thong/GoogleSheets_ThuBai.gs</code> trong gói). Để trống nếu chỉ lưu ngoại tuyến.</p>
    <input id="els-sheet-in" type="url" placeholder="https://script.google.com/macros/s/.../exec" value="${cur.replace(/"/g,'&quot;')}" style="width:100%;padding:9px 11px;border:1px solid #b9cbc4;border-radius:8px;font-size:14px">
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px">
      <button id="els-sheet-cancel" style="padding:8px 14px;border-radius:8px;border:1px solid #cbd9d3;background:#f4f7f5;cursor:pointer">Đóng</button>
      <button id="els-sheet-save" style="padding:8px 14px;border-radius:8px;border:none;background:#187e78;color:#fff;font-weight:700;cursor:pointer">Lưu địa chỉ</button>
    </div>`;
  D.body.appendChild(dlg);
  dlg.querySelector('#els-sheet-cancel').onclick=()=>{dlg.close();dlg.remove()};
  dlg.querySelector('#els-sheet-save').onclick=()=>{
    const v=dlg.querySelector('#els-sheet-in').value.trim();
    try{localStorage.setItem(SHEET_KEY,v);}catch{}
    window.ELS_TOAST(v?'Đã lưu địa chỉ Google Sheets thu bài!':'Đã xóa địa chỉ Google Sheets.','ok');
    dlg.close();dlg.remove();
  };
  dlg.showModal();
};

const QUEUE_KEY='els7-canam-sheet-queue-v1';
let isSyncingQueue=false;

function getSheetQueue(){
  try{const arr=JSON.parse(localStorage.getItem(QUEUE_KEY)||'[]');return Array.isArray(arr)?arr:[];}catch{return [];}
}
function saveSheetQueue(arr){
  try{localStorage.setItem(QUEUE_KEY,JSON.stringify(arr));}catch{}
  window.ELS_UPDATE_NET_BADGE?.();
}
function enqueueSheetPayload(url,payload){
  const q=getSheetQueue();
  q.push({id:'q_'+Date.now()+'_'+Math.random().toString(36).slice(2,7),url,payload,createdAt:new Date().toISOString()});
  saveSheetQueue(q);
  return q.length;
}

window.ELS_SYNC_QUEUE=async(silent=false)=>{
  if(isSyncingQueue)return;
  const q=getSheetQueue();
  if(!q.length){
    if(!silent)window.ELS_TOAST('Không có kết quả nào đang chờ đồng bộ.','info',2200);
    return;
  }
  if(!navigator.onLine){
    if(!silent)window.ELS_TOAST(`Thiết bị đang ngoại tuyến. Còn ${q.length} kết quả đang chờ tự gửi khi có mạng!`,'warn',3400);
    return;
  }
  isSyncingQueue=true;
  window.ELS_UPDATE_NET_BADGE?.(true);
  const remain=[];
  let sent=0;
  for(const item of q){
    try{
      await fetch(item.url,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(item.payload)});
      sent++;
    }catch{
      remain.push(item);
    }
  }
  saveSheetQueue(remain);
  isSyncingQueue=false;
  window.ELS_UPDATE_NET_BADGE?.(false);
  if(sent>0){
    window.ELS_TOAST(`☁️ Đã tự động đồng bộ ${sent} kết quả chờ lên Google Sheets!`,'ok',4200);
  }else if(!silent&&remain.length){
    window.ELS_TOAST(`Chưa gửi được ${remain.length} kết quả chờ. Sẽ tự thử lại khi mạng ổn định.`,'warn',3600);
  }
};

window.ELS_SUBMIT_SHEETS=async(target,quizResult)=>{
  const url=getSheetUrl();
  if(!url){
    window.ELS_TOAST('Chưa cấu hình đường dẫn Google Sheets. Hãy nhập địa chỉ Web App của giáo viên!','warn',4000);
    window.ELS_CONFIG_SHEETS();
    return;
  }
  const br=window.ELS_BRIDGE||window.ELS_HK1_BRIDGE;
  const S=br?.getState()||{};
  if(!S.name||!S.className){
    window.ELS_TOAST('Em hãy nhập Họ tên và Lớp ở trang chủ trước khi nộp bài nhé!','warn',3600);
  }
  const cfg=br?.getConfig()||[];
  const t=target||br?.getCurrent();
  const uObj=t?cfg.find(x=>x.n===t.unit):null;
  const semTag=uObj?(uObj.semester==='hk2'?'HK2':'HK1'):(S.semester==='hk2'?'HK2':S.semester==='hk1'?'HK1':'Cả năm');
  const uLabel=quizResult?.customLesson||(t?(br.shortLabel(t.unit)+' – '+(uObj?.lessons?.[t.lesson-1]||'')):'Tổng hợp Cả năm');
  const p=calcProgress(S,cfg);
  const payload={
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
  if(!navigator.onLine){
    const cnt=enqueueSheetPayload(url,payload);
    window.ELS_TOAST(`🟠 Đang ngoại tuyến! Đã đưa bài vào hàng đợi (${cnt} bài chờ) — sẽ tự gửi Google Sheets khi có mạng lại.`,'warn',4800);
    return;
  }
  try{
    window.ELS_TOAST('Đang gửi kết quả về Google Sheets…','info',1800);
    await fetch(url,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload)});
    window.ELS_TOAST('Đã gửi kết quả lên Google Sheets thành công! ☁️','ok',3800);
    if(getSheetQueue().length)window.ELS_SYNC_QUEUE(true);
  }catch{
    const cnt=enqueueSheetPayload(url,payload);
    window.ELS_TOAST(`Mạng chập chờn — đã lưu vào hàng đợi (${cnt} bài chờ) để tự gửi lại ngay khi có mạng!`,'warn',4600);
  }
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
function updateTimerUI(){
  if(timerBtn)timerBtn.textContent=timerId?('⏱ '+fmtTime(timerSec)):'⏱ Hẹn giờ';
  if(timerBtn)timerBtn.classList.toggle('active',!!timerId);
  const disp=timerPop?.querySelector('.els-timer-display');
  if(disp){disp.textContent=fmtTime(timerSec);disp.classList.toggle('urgent',timerSec>0&&timerSec<=10);}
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
function toggleTimerPop(){
  if(timerPop){timerPop.remove();timerPop=null;return;}
  timerPop=D.createElement('div');
  timerPop.className='els-timer-pop';
  timerPop.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:14px"><span>⏱ Đồng hồ hoạt động</span><button id="els-tm-x" style="border:none;background:none;font-size:18px;cursor:pointer">×</button></div>
    <div class="els-timer-display">${fmtTime(timerSec)}</div>
    <div class="els-timer-row">
      <button data-s="60">1 phút</button><button data-s="180">3 phút</button><button data-s="300">5 phút</button><button data-add="30">+30s</button>
    </div>
    <div class="els-timer-row">
      <button id="els-tm-go" class="primary">${timerId?'Tạm dừng':'Bắt đầu'}</button>
      <button id="els-tm-rs">Đặt lại</button>
    </div>`;
  D.body.appendChild(timerPop);
  timerPop.querySelector('#els-tm-x').onclick=()=>{timerPop.remove();timerPop=null};
  timerPop.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{stopTimer();timerSec=Number(b.dataset.s);updateTimerUI();});
  timerPop.querySelector('[data-add]').onclick=()=>{timerSec+=30;updateTimerUI();};
  timerPop.querySelector('#els-tm-go').onclick=(ev)=>{
    if(timerId){stopTimer();ev.target.textContent='Bắt đầu';}
    else{startTimer();ev.target.textContent='Tạm dừng';}
  };
  timerPop.querySelector('#els-tm-rs').onclick=()=>{stopTimer();timerSec=180;updateTimerUI();timerPop.querySelector('#els-tm-go').textContent='Bắt đầu';};
  updateTimerUI();
}

let boardOverlay=null,boardFS=24,boardLight=false;
function toggleBoardView(){
  if(boardOverlay){boardOverlay.remove();boardOverlay=null;return;}
  const frame=D.getElementById('lesson-frame');
  const doc=frame?.contentDocument;
  const title=D.getElementById('work-title')?.textContent||'Bảng ghi bài nhanh';
  boardOverlay=D.createElement('div');
  boardOverlay.className='els-board-overlay'+(boardLight?' light':'');
  boardOverlay.style.setProperty('--els-board-fs',boardFS+'px');
  let htmlParts=[];
  if(doc){
    // Ưu tiên lấy các bảng ghi bài, từ vựng, cấu trúc câu hoặc phần đang hiển thị
    const selectors=['.board-table','.useful-topic','.useful-language-grid','.vocab-list','.vocab-row','section:not([hidden]) .panel'];
    const seen=new Set();
    for(const sel of selectors){
      doc.querySelectorAll(sel).forEach(el=>{
        if(seen.size>=12)return;
        // Bỏ qua các phần tử đang bị ẩn
        if(el.closest('[hidden]')||el.offsetParent===null)return;
        const clone=el.cloneNode(true);
        clone.querySelectorAll('button,audio,input,select,.no-print,.els-tab-finish').forEach(x=>x.remove());
        const txt=clone.textContent.trim();
        if(txt.length>12&&!seen.has(txt.slice(0,80))){
          seen.add(txt.slice(0,80));
          htmlParts.push(`<div class="els-board-card">${clone.innerHTML}</div>`);
        }
      });
      if(htmlParts.length>=4)break;
    }
  }
  if(!htmlParts.length){
    htmlParts.push('<div class="els-board-card"><p>Hãy mở sang tab <strong>Explore (Từ vựng / Ngữ pháp)</strong> hoặc phần có nội dung ghi bài rồi bấm lại <strong>Bảng ghi bài</strong> để phóng to trình chiếu cho cả lớp.</p></div>');
  }
  boardOverlay.innerHTML=`<div class="els-board-head">
      <h2>📋 ${title}</h2>
      <div class="els-board-ctrl">
        <button id="els-bv-dec">A−</button>
        <button id="els-bv-inc">A+</button>
        <button id="els-bv-theme">${boardLight?'Bảng tối':'Nền sáng'}</button>
        <button id="els-bv-close">✕ Đóng (Esc)</button>
      </div>
    </div>
    <div class="els-board-body">${htmlParts.join('')}</div>`;
  D.body.appendChild(boardOverlay);
  boardOverlay.querySelector('#els-bv-dec').onclick=()=>{boardFS=Math.max(16,boardFS-2);boardOverlay.style.setProperty('--els-board-fs',boardFS+'px')};
  boardOverlay.querySelector('#els-bv-inc').onclick=()=>{boardFS=Math.min(42,boardFS+2);boardOverlay.style.setProperty('--els-board-fs',boardFS+'px')};
  boardOverlay.querySelector('#els-bv-theme').onclick=(ev)=>{boardLight=!boardLight;boardOverlay.classList.toggle('light',boardLight);ev.target.textContent=boardLight?'Bảng tối':'Nền sáng'};
  boardOverlay.querySelector('#els-bv-close').onclick=()=>{boardOverlay.remove();boardOverlay=null};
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
  sheetBtn.textContent='☁️ Link thu bài';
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
      if(timerPop){timerPop.remove();timerPop=null;return;}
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
  try{
    const sp=new URLSearchParams(location.search);
    const sUrl=(sp.get('sheet')||'').trim();
    if(sUrl&&/^https:\/\/script\.google\.com\//i.test(sUrl)){
      localStorage.setItem(SHEET_KEY,sUrl);
      setTimeout(()=>window.ELS_TOAST('Đã tự động kết nối link Google Sheets thu bài của giáo viên! ☁️','ok',4000),400);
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
        resBox.querySelector('#els-ex-sheet').onclick=()=>{
          window.ELS_SUBMIT_SHEETS(null,{score:correctCount,total:questions.length,customLesson:'Đề ôn: '+title});
        };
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
      if(questions.length&&ok/questions.length>=0.8)window.ELS_FIREWORKS();
      window.ELS_TOAST(`Hoàn thành! Đạt ${ok}/${questions.length} câu đúng.`,ok/questions.length>=0.8?'ok':'info',4000);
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
  stats.innerHTML=`
    <div class="els-stat-card"><span class="els-stat-lbl">Tiến độ cả năm</span><span class="els-stat-val">${p.allDone}/${p.allTotal} tiết</span><span class="els-stat-sub">HKI: ${p.hk1Done}/${p.hk1Total} · HKII: ${p.hk2Done}/${p.hk2Total}</span></div>
    <div class="els-stat-card"><span class="els-stat-lbl">Điểm TB kiểm tra</span><span class="els-stat-val">${avgScore}${avgScore!=='—'?' / 10':''}</span><span class="els-stat-sub">${allFullQuizzes.length} lượt làm bài đầy đủ</span></div>
    <div class="els-stat-card"><span class="els-stat-lbl">Kho câu cần ôn lại</span><span class="els-stat-val" style="color:${wrongCount?'#b25e09':'#16794c'}">${wrongCount} câu</span><span class="els-stat-sub">${wrongCount?'Tự động gom từ các bài sai':'Chưa có câu sai nào'}</span></div>`;
  wrap.appendChild(stats);

  const actRow=D.createElement('div');
  actRow.className='els-v2-actions';
  const bExam=D.createElement('button');
  bExam.className='els-v2-btn primary';
  bExam.textContent='📝 Đề ôn Giữa kỳ / Cuối kỳ';
  bExam.onclick=()=>window.ELS_OPEN_MOCK_EXAM('exam');

  const bWrong=D.createElement('button');
  bWrong.className='els-v2-btn'+(wrongCount?' warn':'');
  bWrong.textContent=`🎯 Luyện kho câu sai (${wrongCount})`;
  bWrong.onclick=()=>window.ELS_OPEN_MOCK_EXAM('wrong');

  actRow.append(bExam,bWrong);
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
  D.addEventListener('click',ev=>{if(!searchWrap.contains(ev.target))sRes.classList.remove('open');});
  wrap.appendChild(searchWrap);

  // C. Quản lý tiến độ từng lớp dạy (chỉ hiện ở bản Giáo viên)
  if(br.ROLE==='teacher'){
    const cPanel=D.createElement('details');
    cPanel.className='els-class-panel';
    const renderClassPanel=()=>{
      const data=loadClasses();
      let curCls=data.list.find(c=>c.name===data.active)||data.list[0];
      const uObj=cfg.find(x=>x.n===curCls.unit)||cfg[0];
      cPanel.innerHTML=`<summary>🏫 Sổ theo dõi tiến độ theo lớp dạy (${curCls.name}: ${br.shortLabel(curCls.unit)} – Tiết ${curCls.lesson})</summary>
        <div class="els-class-chips">
          ${data.list.map(c=>`<button type="button" class="els-class-chip ${c.name===curCls.name?'active':''}" data-cls="${c.name}">${c.name}</button>`).join('')}
          <button type="button" class="els-class-chip" id="els-cls-add">+ Thêm lớp</button>
        </div>
        <div class="els-class-form">
          <select id="els-cls-unit">${cfg.map(u=>`<option value="${u.n}" ${u.n===curCls.unit?'selected':''}>${br.shortLabel(u.n)}: ${u.title||''}</option>`).join('')}</select>
          <select id="els-cls-lesson">${(uObj?.lessons||[]).map((ln,j)=>`<option value="${j+1}" ${j+1===curCls.lesson?'selected':''}>${j+1}. ${ln}</option>`).join('')}</select>
          <textarea id="els-cls-note" placeholder="Ghi chú dặn dò / tiến độ của lớp ${curCls.name} cho tiết sau...">${(curCls.note||'').replace(/</g,'&lt;')}</textarea>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">
          <button type="button" id="els-cls-open" class="els-v2-btn primary">▶ Mở tiết đang dạy của ${curCls.name}</button>
          <button type="button" id="els-cls-save" class="els-v2-btn">💾 Lưu mốc lớp ${curCls.name}</button>
          ${data.list.length>1?`<button type="button" id="els-cls-del" class="els-v2-btn" style="color:#991b1b">Xóa lớp ${curCls.name}</button>`:''}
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
        window.ELS_TOAST(`Đã lưu mốc dạy lớp ${curCls.name}!`,'ok',2400);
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
let pickerPop=null;
const pickedByClass=new Map();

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

function getCurrentPickerClass(){
  const classes=getPickerClassOptions();
  try{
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

function setCurrentPickerClass(cls){
  try{localStorage.setItem(PICKER_ACTIVE_CLASS_KEY,cls);}catch{}
}

function getRosterForClass(cls){
  const map=loadAllClassRosters();
  if(Object.prototype.hasOwnProperty.call(map,cls)){
    return String(map[cls]||'');
  }
  return DEFAULT_SAMPLE_ROSTER;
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

function togglePickerPop(){
  if(pickerPop){pickerPop.remove();pickerPop=null;return;}
  let classes=getPickerClassOptions();
  let curClass=getCurrentPickerClass();
  const savedText=getRosterForClass(curClass);

  pickerPop=D.createElement('div');
  pickerPop.className='els-picker-pop';
  pickerPop.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;font-weight:750;font-size:14px;margin-bottom:8px">
      <span>🎲 Gọi tên ngẫu nhiên</span>
      <button id="els-pk-x" style="border:none;background:none;font-size:18px;cursor:pointer">×</button>
    </div>
    <div style="display:flex;align-items:center;gap:6px;margin-bottom:8px;flex-wrap:wrap">
      <label for="els-pk-class" style="font-size:12.5px;font-weight:700;color:#187e78">Lớp:</label>
      <select id="els-pk-class" style="flex:1;min-width:105px;padding:5px 8px;border-radius:8px;border:1px solid #b9cbc4;font-weight:700;font-size:13px;background:#fff;color:#1b2d29">
        ${classes.map(c=>`<option value="${c.replace(/"/g,'&quot;')}"${c===curClass?' selected':''}>Lớp ${c}</option>`).join('')}
      </select>
      <button id="els-pk-add-cls" type="button" class="els-v2-btn" style="padding:5px 9px;font-size:12px" title="Thêm tên lớp mới">+ Lớp</button>
      <button id="els-pk-del-cls" type="button" class="els-v2-btn" style="padding:5px 9px;font-size:12px;color:#991b1b;border-color:#fecaca;background:#fef2f2" title="Xóa lớp đang chọn">🗑 Xóa lớp</button>
    </div>
    <div id="els-pk-stage" class="els-picker-stage">Bấm Quay để chọn (Lớp ${curClass})</div>
    <div style="display:flex;gap:8px;margin-bottom:8px">
      <button id="els-pk-spin" class="els-v2-btn primary" style="flex:1;justify-content:center">🎲 Quay chọn HS</button>
      <button id="els-pk-reset" class="els-v2-btn" title="Đặt lại danh sách chưa gọi của lớp này">↺</button>
    </div>
    <label style="font-size:12px;display:flex;align-items:center;gap:6px;color:#4f635e;margin-bottom:6px">
      <input id="els-pk-nodup" type="checkbox" checked> Không gọi trùng học sinh đã gọi trong lượt
    </label>
    <details open>
      <summary id="els-pk-sum" style="font-size:13px;cursor:pointer;font-weight:700;color:#187e78">Danh sách lớp ${curClass} (mỗi dòng 1 tên)</summary>
      <textarea id="els-pk-list">${savedText.replace(/</g,'&lt;')}</textarea>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;gap:6px;flex-wrap:wrap">
        <span id="els-pk-count" style="font-size:11.5px;color:#5a6965"></span>
        <button id="els-pk-clear-sample" type="button" style="border:none;background:none;color:#187e78;font-size:11.5px;font-weight:700;cursor:pointer;text-decoration:underline">Xóa tên mẫu / Nhập mới</button>
      </div>
    </details>`;
  D.body.appendChild(pickerPop);

  const clsSel=pickerPop.querySelector('#els-pk-class');
  const stage=pickerPop.querySelector('#els-pk-stage');
  const ta=pickerPop.querySelector('#els-pk-list');
  const sumEl=pickerPop.querySelector('#els-pk-sum');
  const cntEl=pickerPop.querySelector('#els-pk-count');
  const noDup=pickerPop.querySelector('#els-pk-nodup');

  function rebuildSelect(targetClass){
    classes=getPickerClassOptions();
    if(targetClass&&!classes.includes(targetClass)){
      classes.unshift(targetClass);
    }
    curClass=targetClass&&classes.includes(targetClass)?targetClass:(classes[0]||'7A1');
    clsSel.innerHTML=classes.map(c=>`<option value="${c.replace(/"/g,'&quot;')}"${c===curClass?' selected':''}>Lớp ${c}</option>`).join('');
    setCurrentPickerClass(curClass);
    ta.value=getRosterForClass(curClass);
    stage.textContent=`Bấm Quay để chọn (Lớp ${curClass})`;
    updateCount();
  }

  function updateCount(){
    const list=ta.value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
    const called=getPickedSetForClass(curClass).size;
    sumEl.textContent=`Danh sách lớp ${curClass} (mỗi dòng 1 tên)`;
    cntEl.textContent=`Sĩ số: ${list.length} HS · Đã gọi lượt này: ${called}`;
  }

  function switchClass(nextCls){
    curClass=nextCls;
    setCurrentPickerClass(curClass);
    if(![...clsSel.options].some(o=>o.value===curClass)){
      const opt=D.createElement('option');
      opt.value=curClass;
      opt.textContent='Lớp '+curClass;
      clsSel.appendChild(opt);
    }
    clsSel.value=curClass;
    ta.value=getRosterForClass(curClass);
    stage.textContent=`Bấm Quay để chọn (Lớp ${curClass})`;
    updateCount();
  }

  updateCount();

  clsSel.addEventListener('change',()=>switchClass(clsSel.value));

  pickerPop.querySelector('#els-pk-add-cls').onclick=()=>{
    const entered=window.prompt('Nhập tên lớp cần thêm (ví dụ: 7A4 hoặc 7B1):','');
    const clean=(entered||'').trim();
    if(!clean)return;
    setRosterForClass(clean, getRosterForClass(clean));
    switchClass(clean);
    window.ELS_TOAST(`Đã chuyển sang danh sách lớp ${clean}!`,'ok',2200);
  };

  pickerPop.querySelector('#els-pk-del-cls').onclick=()=>{
    const target=clsSel.value||curClass;
    if(!target)return;
    const ok=window.confirm(`Xóa lớp "${target}" cùng danh sách tên học sinh của lớp này?`);
    if(!ok)return;
    deleteRosterForClass(target);
    const nextList=getPickerClassOptions();
    const nextCls=nextList[0]||'7A1';
    setRosterForClass(nextCls, getRosterForClass(nextCls));
    rebuildSelect(nextCls);
    window.ELS_TOAST(`Đã xóa lớp ${target} và chuyển sang lớp ${nextCls}!`,'info',2600);
  };

  pickerPop.querySelector('#els-pk-clear-sample').onclick=()=>{
    ta.value='';
    setRosterForClass(curClass,'');
    getPickedSetForClass(curClass).clear();
    stage.textContent=`Đã xóa danh sách lớp ${curClass}`;
    ta.focus();
    updateCount();
  };

  ta.addEventListener('input',()=>{
    setRosterForClass(curClass,ta.value);
    updateCount();
  });

  pickerPop.querySelector('#els-pk-x').onclick=()=>{pickerPop.remove();pickerPop=null;};

  pickerPop.querySelector('#els-pk-reset').onclick=()=>{
    getPickedSetForClass(curClass).clear();
    stage.textContent=`Đã đặt lại vòng mới (Lớp ${curClass})`;
    updateCount();
    window.ELS_TOAST(`Đã xóa lịch sử gọi tên lớp ${curClass} trong lượt này!`,'info',2000);
  };

  pickerPop.querySelector('#els-pk-spin').onclick=()=>{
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
    stage.classList.add('spinning');
    let ticks=0;
    const iv=setInterval(()=>{
      stage.textContent=pool[Math.floor(Math.random()*pool.length)];
      ticks++;
      if(ticks>=16){
        clearInterval(iv);
        const winner=pool[Math.floor(Math.random()*pool.length)];
        if(noDup.checked)calledSet.add(winner);
        stage.classList.remove('spinning');
        stage.textContent='🎉 '+winner;
        updateCount();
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
const MODULE_CACHE_NAME='els7-modules-v3';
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
    const m=await cache.match(urls[1],{ignoreSearch:true});
    return !!m;
  }catch{return false;}
}

async function cacheUnitAssets(u){
  if(!IS_WEB_MODE||!('caches' in window))return true;
  const cache=await caches.open(MODULE_CACHE_NAME);
  const urls=getUnitAssets(u);
  for(const url of urls){
    const hit=await cache.match(url,{ignoreSearch:true});
    if(!hit){
      const res=await fetch(url,{cache:'no-cache'});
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
      const hit=await cache.match(urls[1],{ignoreSearch:true});
      if(hit)set.add(u.n);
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
      const qLen=getSheetQueue().length;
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
  const qLen=getSheetQueue().length;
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
    el.title='Đang mất mạng. Kết quả được lưu an toàn trên máy và sẽ tự gửi khi có mạng lại.';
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
    if(navigator.onLine&&getSheetQueue().length)setTimeout(()=>window.ELS_SYNC_QUEUE(true),1500);
  });
}else{
  window.ELS_UPDATE_NET_BADGE(false);
  if(navigator.onLine&&getSheetQueue().length)setTimeout(()=>window.ELS_SYNC_QUEUE(true),1500);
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

    async function batchDownload(targets,label){
      if(busy)return;
      if(!navigator.onLine){window.ELS_TOAST('Cần có kết nối mạng để tải sẵn bài học!','warn');return;}
      busy=true;
      progWrap.hidden=false;
      let done=0,ok=0;
      for(const u of targets){
        statusEl.textContent=`Đang tải ${br.shortLabel(u.n)} (${done+1}/${targets.length})…`;
        progFill.style.width=Math.round((done/targets.length)*100)+'%';
        try{await cacheUnitAssets(u);ok++;}catch{}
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
    dlg.querySelector('#els-off-clear').onclick=async()=>{
      if(busy)return;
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
        const best=enVoices.find(v=>/en[-_](gb|us)/i.test(v.lang)&&/natural|neural|google|samantha|daniel|karen|aria/i.test(v.name))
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
      const mo=new MutationObserver(()=>decorate());
      mo.observe(doc.body,{childList:true,subtree:true});
    }
  }

  function hookIframe(){
    const frame=D.getElementById('lesson-frame');
    if(!frame)return;
    const attach=()=>{
      try{
        const idoc=frame.contentDocument;
        if(idoc&&idoc.body)enhanceDoc(idoc);
      }catch{}
    };
    frame.addEventListener('load',attach);
    setInterval(attach,800);
  }

  if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',hookIframe);
  else hookIframe();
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
    if(opts.stage!==undefined&&opts.stage!==null&&Number(opts.stage)>0){
      params.set('stage',String(Number(opts.stage)));
    }
    if(opts.includeSheet){
      const sUrl=getSheetUrl();
      if(sUrl&&/^https:\/\/script\.google\.com\//i.test(sUrl)){
        params.set('sheet',sUrl);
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

  function syncUrlWithLesson(unitNum,lessonNum){
    if(!IS_WEB_MODE)return;
    try{
      const url=new URL(location.href);
      url.searchParams.set('unit',String(unitNum));
      url.searchParams.set('lesson',String(lessonNum));
      url.searchParams.delete('u');
      url.searchParams.delete('l');
      url.searchParams.delete('stage');
      url.searchParams.delete('s');
      history.replaceState(null,'',url.pathname+url.search);
    }catch{}
  }

  function clearLessonFromUrl(){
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

  function toggleShareLinkPop(){
    if(linkPop){closeLinkPop();return;}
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
    const hasSheet=!!(getSheetUrl()&&/^https:\/\/script\.google\.com\//i.test(getSheetUrl()));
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
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button id="els-lk-copy" type="button" class="els-v2-btn primary" style="flex:1;justify-content:center">📋 Sao chép link</button>
        <button id="els-lk-zalo" type="button" class="els-v2-btn" style="flex:1;justify-content:center">💬 Chép tin Zalo</button>
      </div>`;
    D.body.appendChild(linkPop);

    const urlInput=linkPop.querySelector('#els-lk-url');
    const stageCb=linkPop.querySelector('#els-lk-stage');
    const sheetCb=linkPop.querySelector('#els-lk-sheet');

    function refreshLink(){
      const latest=br.getCurrent?.()||cur;
      const u=buildStudentLessonUrl(latest.unit,latest.lesson,{
        stage:stageCb.checked?Number(latest.stage||0):null,
        includeSheet:sheetCb.checked
      });
      urlInput.value=u;
      return u;
    }

    refreshLink();
    urlInput.addEventListener('click',()=>urlInput.select());
    stageCb.addEventListener('change',refreshLink);
    sheetCb.addEventListener('change',refreshLink);
    linkPop.querySelector('#els-lk-x').onclick=closeLinkPop;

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
    btn.title='Sao chép đường link riêng của tiết học này để gửi cho học sinh';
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
          const hasSheet=!!(getSheetUrl()&&/^https:\/\/script\.google\.com\//i.test(getSheetUrl()));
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

})();
