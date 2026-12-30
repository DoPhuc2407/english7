/* English Learning Studio 7 · v16.3. A teaching session belongs to one class.
   The teacher's previous shared workspace stays read-only. Student keys are untouched. */
(() => {
'use strict';
if (document.body.dataset.audience !== 'teacher') return;
const d=document, by=id=>d.getElementById(id), cfg=JSON.parse(by('course-config').textContent);
const classesKey='els7-canam-teacher-classes-v1', oldKey='els7-canam-20261205-portal-v1-teacher';
const prefix='els7-teaching-v158:', own=name=>prefix+encodeURIComponent(name)+':', key=name=>own(name)+'portal';
const stepNames=['Warm-up','Explore','Practice','Application','Wrap-up'];
const count=cfg.reduce((n,u)=>n+u.lessons.length,0), id=(u,l)=>'u'+u+'l'+l;
const unit=n=>cfg.find(u=>u.n===n), valid=(u,l)=>Number.isInteger(l)&&!!unit(u)?.lessons[l-1];
const courseName=u=>unit(u)?.review?'Review '+unit(u).review:'Unit '+u;
const node=(tag,cls,text)=>{const el=d.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el;};
function button(label,fn,cls=''){const b=node('button',cls,label);b.type='button';b.addEventListener('click',fn);return b;}
const now=()=>new Date().toISOString(), bridge=()=>window.ELS_BRIDGE;
const error=msg=>{let box=by('tc-error');if(!box){box=node('div','tc-error');box.id='tc-error';box.setAttribute('role','alert');d.body.append(box);}box.replaceChildren(node('span','',msg),button('Đóng',()=>box.remove()));};
function requireTeacher(){if(!window.ELS_TEACHER_AUTH)throw Error('Cần mở khóa giao diện giáo viên.');}
function read(k){try{return localStorage.getItem(k);}catch{error('Thiết bị đang chặn lưu dữ liệu.');return null;}}
function json(s,fallback=null){try{return JSON.parse(s)??fallback;}catch{return fallback;}}
function write(k,value,previous){
 if(previous!==undefined&&read(k)!==previous){error('Dữ liệu đã thay đổi ở cửa sổ khác. Hãy tải lại để xem bản mới. Chưa ghi đè.');return false;}
 try{localStorage.setItem(k,value);return true;}catch{error('Chưa lưu được trên máy. Hãy sao lưu và kiểm tra dung lượng trước khi đóng.');return false;}
}
function classes(){
 requireTeacher();
 const data=json(read(classesKey));
 if(data&&Array.isArray(data.list)&&data.list.length)return data;
 const roster=Object.keys(json(read('els7-canam-rosters-by-class-v2'),'')||{});
 const names=roster.length?roster:read('els7-canam-student-roster-v1')?['7A1']:['7B1','7B2','7B3','7B4'];
 const fresh={active:names[0],list:names.map(name=>({name,unit:1,lesson:1,note:''}))};
 if(read(classesKey)==null)write(classesKey,JSON.stringify(fresh),null);
 else error('Danh sách cũ cần kiểm tra. Ứng dụng chưa thay thế dữ liệu gốc.');
 return fresh;
}
let active='',mode='real',prior=null,conflict=false,mem=new Map(),host,seq=0;
const findClass=name=>classes().list.find(c=>c.name===name);
function getActive(){if(!active){const c=classes();active=(c.list.find(r=>r.name===c.active)||c.list[0]).name;}return active;}
function source(){requireTeacher();const raw=read(key(getActive()));prior=raw;conflict=false;return mode==='old'?read(oldKey):mode==='trial'?null:raw;}
function state(name){return name===active&&mode==='real'&&bridge()?bridge().getState():json(read(key(name)),{});}
function save(s){
 requireTeacher();
 if(mode!=='real')return true;
 if(conflict)return false;
 if(prior&&(!json(prior)||host&&!host.validate(json(prior)))){conflict=true;error('Dữ liệu cũ chưa đọc được. Ứng dụng đã chặn ghi đè.');return false;}
 const raw=JSON.stringify(s);
 if(prior===raw)return true;
 if(!write(key(getActive()),raw,prior)){conflict=read(key(active))!==prior;return false;}
 prior=raw;return true;
}
function activate(name,kind='real'){
 pickerCancel?.();lastBadge='';announced='';
 requireTeacher();
 if(!findClass(name))return false;
 const raw=read(classesKey),all=classes();
 if(kind==='real'&&all.active!==name){all.active=name;if(!write(classesKey,JSON.stringify(all),raw))return false;}
 active=name;mode=kind;mem=new Map();seq++;
 host.load(source(),name);return true;
}
function storage(u) {
 requireTeacher();
 const name=getActive(),kind=mode,stamp=seq,tmp=mem,previous=new Map();
 const path=k=>own(name)+'native:'+u+':'+k;
 const shared=k=>/^(els7-voice-prefs|music-arts-week11|.*voice.pref)/i.test(k);
 function getItem(k){
   if(!window.ELS_TEACHER_AUTH||stamp!==seq)return null;
   if(shared(k))return tmp.has(k)?tmp.get(k):read(k);
   if(kind==='old')return tmp.has(path(k))?tmp.get(path(k)):read(k);
   if(kind==='trial')return tmp.get(path(k))??null;
   const val=read(path(k));previous.set(k,val);
   if(val===null&&/^(phuc-g7-unit|els7-review|phuc-english7-week)/.test(k)){
     const legacy=json(read(k)),settings={};
     for(const field of ['worksheetEdits','font','voiceA','voiceB','references','rate'])if(legacy?.[field]!==undefined)settings[field]=legacy[field];
     if(Object.keys(settings).length)return JSON.stringify(settings);
   }
   return val;
 }
 function setItem(k,v){
   if(!window.ELS_TEACHER_AUTH||stamp!==seq)return;
   v=String(v);
   if(kind!=='real'){tmp.set(shared(k)?k:path(k),v);return;}
   if(shared(k)){write(k,v);return;}
   if(!previous.has(k))getItem(k);
   if(write(path(k),v,previous.get(k)))previous.set(k,v);
 }
 return {getItem,setItem,removeItem(k){if(kind!=='real')tmp.set(path(k),null);else if(stamp===seq&&previous.has(k)&&read(path(k))===previous.get(k)){localStorage.removeItem(path(k));previous.set(k,null);}}};
}
// v16.2 · teaching visits are independent of the student's progress and trial lessons.
const book=()=>String(window.ELS_V16_IO?.sid?.()||'');
const day=()=>{const t=new Date();return [t.getFullYear(),String(t.getMonth()+1).padStart(2,'0'),String(t.getDate()).padStart(2,'0')].join('-');};
const real=()=>mode==='real'&&window.ELS_TEACHER_AUTH===true&&d.body.dataset.audience==='teacher';
const lessonTitle=cur=>courseName(cur.unit)+' · '+unit(cur.unit).lessons[cur.lesson-1];
const toast=(msg,warn=false)=>window.ELS_TOAST?.(msg,warn?'warn':'info',4000);
const cleanText=v=>String(v||'').replace(/\s+/g,' ').trim().slice(0,380);
let announced='',lastBadge='',pickerCancel=null;
function trackVisit(it,cur){
 if(!real()||!valid(cur.unit,cur.lesson))return;
 const date=day(),sid=book();
 let v=it.visit162;
 if(!v||v.date!==date||v.book!==sid||v.cls!==active){
  const code=crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
  const marks=v&&v.book===sid&&v.cls===active&&Array.isArray(v.marks)?v.marks:[];
  v=it.visit162={id:'visit-'+code,cls:active,date,book:sid,stages:[],marks};
 }
 if(stepNames[cur.stage]&&!v.stages.includes(cur.stage))v.stages.push(cur.stage);
 return v;
}
function context(){
 if(!real())return null;
 const cur=bridge()?.getCurrent();if(!cur||!valid(cur.unit,cur.lesson))return null;
 const it=bridge().getState().sessions[id(cur.unit,cur.lesson)],v=it?.visit162;
 return v&&v.cls===active&&v.book===book()&&v.date===day()?{cur,it,v}:null;
}
function evalTag(cls){
 const ctx=context();
 return ctx&&ctx.v.cls===cls?{visit162:ctx.v.id,unit162:ctx.cur.unit,lesson162:ctx.cur.lesson}:{};
}
function totals162(v){
 const rows=window.ELS_LEARNING_DATA.logs().filter(x=>x.visit162===v.id&&x.className===v.cls&&x.isoDate===v.date&&(!x.sheetId||x.sheetId===v.book));
 const students=new Set(rows.map(x=>x.student).filter(Boolean));
 const frequencies=key=>Object.fromEntries([...new Set(rows.map(r=>r[key]).filter(Boolean))].map(k=>[k,rows.filter(r=>r[key]===k).length]));
 return {students:students.size,turns:rows.length,steps:v.stages.length,reply:frequencies('reply'),participation:frequencies('participation')};
}
function summary162(v,stats=totals162(v)){
 const line=(key,labels)=>labels.map(label=>[label,stats[key][label]||0]).filter(([,n])=>n).map(([label,n])=>label+' '+n).join(' · ');
 const reply=line('reply',['Đúng','Chưa đầy đủ','Chưa đúng','Chưa trả lời']);
 const participation=line('participation',['Chủ động','Hợp tác','Cần khuyến khích','Cần nhắc nhở']);
 const lines=['Đã mở '+v.stages.length+'/5 bước · '+v.stages.map(i=>stepNames[i]).join(', '),
   stats.turns?stats.students+' học sinh · '+stats.turns+' lượt ghi nhận':'Chưa lưu lượt ghi nhận học sinh.'];
 if(reply)lines.push('Trả lời theo lượt · '+reply);
 if(participation)lines.push('Tham gia theo lượt · '+participation);
 if(v.marks.length)lines.push(v.marks.length+' nội dung cần ôn.');
 return lines.join('\n');
}
function nextStudents(cls){
 const newest=new Map(),list=window.ELS_LEARNING_DATA.logs();
 for(const r of list){
  if(!r.visit162||r.className!==cls||!r.student)continue;
  if(!newest.has(r.student))newest.set(r.student,{});
  const status=newest.get(r.student);
  for(const k of ['reply','participation','doc','thuoc','viet'])if(!status[k]&&r[k])status[k]=r[k];
 }
 const roster=String(window.ELS_V16_IO?.roster?.(cls)||'').split(/\r?\n/).map(t=>t.trim()).filter(Boolean);
 return [...newest].filter(([name,x])=>(!roster.length||roster.includes(name))&&
  (['Chưa đầy đủ','Chưa đúng','Chưa trả lời'].includes(x.reply)||['Cần khuyến khích','Cần nhắc nhở'].includes(x.participation)||x.doc==='Chưa'||x.doc==='Cần rèn'||x.thuoc==='Chưa'||x.viet==='Thiếu')).map(([name])=>name);
}
function reminders(ctx){
 const cls=ctx.v.cls,records=window.ELS_HUB.journals().filter(x=>x.className===cls),items=[];
 for(const entry of records){
  if(!Array.isArray(entry.review162))continue;
  entry.review162.forEach((mark,i)=>{if(mark?.text&&!mark.reviewed)items.push({entry,i,mark});});
 }
 const note=findClass(cls)?.note||'';
 const pupils=nextStudents(cls);
 return {items,note,pupils,count:items.length+ctx.v.marks.length+Number(!!note)+pupils.length};
}
function updateBadge(first=false){
 const ctx=context(),b=by('tc-review');
 if(!b||!ctx)return;
 try{
  const r=reminders(ctx);
  b.textContent='📌 Cần ôn'+(r.count?' · '+r.count:'');
  b.title='Nhắc việc, học sinh cần hỗ trợ và câu cần ôn';
  if(first&&r.count&&announced!==ctx.v.id)toast(ctx.v.cls+' · Mở 📌 Cần ôn để xem lời nhắc riêng.');
  announced=lastBadge=ctx.v.id;
 }catch{b.textContent='📌 Cần ôn';}
}
function installReview(ready){
 let b=by('tc-review');
 if(!b){
  b=button('📌 Cần ôn',()=>openReview(),'els-ttool');b.id='tc-review';by('tc-end').after(b);
 }
 b.hidden=!real();b.disabled=!ready||!real();b.style.display=b.hidden?'none':'';
 const ctx=context();if(!ctx||!ready){lastBadge='';b.textContent='📌 Cần ôn';return;}
 if(lastBadge!==ctx.v.id){pickerCancel?.();updateBadge(true);}
}
function promptOf(target){
 const q=target.closest?.('fieldset.question,fieldset.weekly-question,[data-qid],.question,.meaning-drop-row,tr,.prompt,li,p,h3,h4');
 if(!q||!q.closest('#screen')||q.closest('details.answer,.teacher-only,.weekly-key,.answer-pane,[data-private]'))return '';
 const box=q.closest('fieldset.question,fieldset.weekly-question,[data-qid]')||q;
 const prompt=box.querySelector('.prompt,.question-text')||box;
 const cut=prompt.cloneNode(true);
 cut.querySelectorAll('button,input,textarea,select,.choices,.feedback,.correct,.wrong,.answer,.teacher-only,.weekly-key,details,script,style,[hidden],[data-private]').forEach(n=>n.remove());
 return cleanText(cut.textContent);
}
function chooseQuestion(ctx,dlg,input){
 const doc=by('lesson-frame')?.contentDocument;
 if(!doc?.getElementById('screen')){toast('Hãy nhập nội dung cần ôn vào ô trống.',true);return;}
 pickerCancel?.();
 const ctrl=new AbortController(),signal=ctrl.signal;
 dlg.close();
 const banner=node('button','tc-pick-banner','Chọn câu trong bài · Bấm đây để hủy');
 banner.type='button';banner.style.cssText='position:fixed;right:15px;bottom:62px;z-index:2147483646;padding:12px;background:#146d63;color:white;border-radius:12px;border:2px solid white';
 d.body.append(banner);
 function stop(){ctrl.abort();banner.remove();pickerCancel=null;}
 pickerCancel=stop;
 function cancel(){stop();if(context()?.v.id===ctx.v.id)openReview(input.value);}
 banner.onclick=cancel;
 const opts={capture:true,signal};
 doc.defaultView.addEventListener('click',e=>{
  if(!e.target.closest?.('#screen')){stop();return;}
  e.preventDefault();e.stopImmediatePropagation();
  const t=promptOf(e.target);stop();
  if(context()?.v.id===ctx.v.id)openReview(t||input.value);
 },opts);
 for(const w of [window,doc.defaultView])w.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();cancel();}},opts);
 doc.defaultView.addEventListener('pagehide',stop,{signal});
}
function openReview(prefill){
 const ctx=context();if(!ctx)return;
 if(prefill===undefined){
  const doc=by('lesson-frame')?.contentDocument;
  const selection=doc?.getSelection?.();
  const anchor=selection?.anchorNode?.parentElement;
  prefill=anchor?.closest('#screen')&&!anchor.closest('.teacher-only,.weekly-key,.answer')?cleanText(selection.toString()):'';
 }
 const dlg=dialog(ctx.v.cls+' · Nhắc việc và câu cần ôn');
 const root=node('div','tc-form');dlg.append(root);
 const current=()=>context()?.v.id===ctx.v.id&&!conflict;
 function draw(text=''){
  if(!current()){dlg.close();return;}
  const r=reminders(ctx),input=node('textarea'),label=node('label','','Thêm câu hỏi hoặc lỗi phổ biến');
  input.placeholder='Ví dụ, phân biệt How far và How long…';input.rows=2;input.maxLength=380;input.value=text;
  label.append(input);
  const info=node('div','tc-muted');
  const action=node('div','tc-actions');
  const saveMarks=next=>{
   if(!current()){info.textContent='Lớp đã đổi. Hãy mở lại Cần ôn.';return;}
   const before=ctx.v.marks;ctx.v.marks=next;
   if(!host.save()){ctx.v.marks=before;info.textContent='Chưa lưu được. Kiểm tra dung lượng hoặc tab khác.';return;}
   updateBadge();draw();
  };
  action.append(button('Chọn câu trong bài',()=>chooseQuestion(ctx,dlg,input)),button('Lưu câu cần ôn',()=>{
   const t=cleanText(input.value);
   if(!t){input.focus();info.textContent='Chọn một câu hoặc nhập nội dung.';return;}
   if(ctx.v.marks.some(x=>x.text.toLowerCase()===t.toLowerCase())){info.textContent='Tiết này đã đánh dấu câu đó.';return;}
   if(ctx.v.marks.length>=25){info.textContent='Đã có 25 mục cho tiết này. Gộp các lỗi tương tự trước khi thêm.';return;}
   saveMarks([...ctx.v.marks,{text:t,stage:stepNames[ctx.cur.stage]}]);
  },'primary'));
  root.replaceChildren();
  const box=(title,desc)=>{
   const block=node('div');block.style.cssText='margin:9px 0;padding:11px 13px;background:#eff8f5;border-radius:12px;line-height:1.45';
   block.append(node('strong','',title));const detail=node('div','',desc);detail.style.whiteSpace='pre-line';block.append(detail);root.append(block);return block;
  };
  if(r.note)box('Lời nhắc của lớp',r.note);
  if(r.pupils.length){
   const names=node('details');names.style.margin='12px 0';
   names.append(node('summary','','🔒 Gợi ý gọi lại · '+r.pupils.length+' học sinh'),node('p','',r.pupils.join(' · ')));
   root.append(names);
  }
  root.append(label,action,info);
  ctx.v.marks.forEach((mark,i)=>{
   const block=box('Tiết này · '+mark.stage,mark.text);
   block.append(button('Bỏ đánh dấu',()=>saveMarks(ctx.v.marks.filter((_,j)=>j!==i))));
  });
  if(r.items.length)root.append(node('h3','','Từ các tiết trước'));
  for(const {entry,mark,i} of r.items){
   const row=box(entry.date+' · '+entry.lesson,mark.text);
   const done=button('Đã ôn',async()=>{
    if(!current())return;
    done.disabled=true;
    try{
     await window.ELS_HUB.reviewed(entry,i,true);updateBadge();draw(input.value);
    }catch(e){done.disabled=false;info.textContent=e.message;}
   });
   row.append(done);
  }
  if(!r.count)root.append(node('p','tc-muted','Chưa có lời nhắc. Có thể bôi đen câu trong bài trước khi mở Cần ôn.'));
  if(text)input.focus();
 }
 try{draw(prefill);}catch{root.replaceChildren(node('p','','Chưa đọc được nhật ký. Giữ nguyên dữ liệu cũ và kiểm tra lại bộ nhớ máy.'));}
}
function tick(item,cur){
 trackVisit(item,cur);
 if(item.stage!==cur.stage||!item.touched){item.stage=cur.stage;item.touched=now();}
 const s=bridge().getState();
 if(s.last){s.last.touched=now();}
}
function locationFor(c,s){
 const m=s.last&&valid(s.last.unit,s.last.lesson)?s.last:valid(c.unit,c.lesson)?c:{unit:1,lesson:1};
 const it=s.sessions?.[id(m.unit,m.lesson)];
 return {unit:m.unit,lesson:m.lesson,stage:it?.stage??m.stage??0,it};
}
function stats(c){
 const s=state(c.name),m=locationFor(c,s),done=Object.values(s.sessions||{}).filter(x=>x.taught===true);
 return {...m,done:done.length,inUnit:done.filter(x=>x.unit===m.unit).length,total:unit(m.unit).lessons.length};
}
function resume(name,kind='real',chosen){
 const c=findClass(name);
 if(!c||!activate(name,kind))return;
 const s=bridge().getState(),m=chosen||locationFor(c,s);
 bridge().openLesson(m.unit,m.lesson,'teacher',m.stage||0);
}
function choose(name){if(activate(name))host.render();}
function dialog(title){
 const dlg=node('dialog','tc-dialog'),row=node('div','tc-heading');
 row.append(node('h2','',title),button('Đóng',()=>dlg.close()));dlg.append(row);d.body.append(dlg);
 dlg.onclose=()=>dlg.remove();dlg.showModal();return dlg;
}
function editor(name){
 const c=name&&findClass(name),dlg=dialog(c?'Lớp '+name+' · Mốc dạy và ghi chú':'Thêm lớp dạy');
 const f=node('form','tc-form');dlg.append(f);
 const input=node('input');input.value=name||'';input.maxLength=48;input.required=true;input.placeholder='Ví dụ 7B5';
 const m=c?stats(c):{unit:1,lesson:1},memo=node('textarea');memo.rows=3;memo.maxLength=1500;memo.value=c?.note||'';
 function field(label,control){const box=node('label','',label);box.append(control);f.append(box);}
 if(!c)field('Tên lớp',input);
 const u=node('select'),l=node('select');
 for(const x of [...cfg].sort((a,b)=>(a.order||a.n)-(b.order||b.n)))u.add(new Option(x.review?x.title:courseName(x.n)+' · '+x.title,x.n));
 u.value=m.unit;function fill(){l.replaceChildren();unit(+u.value).lessons.forEach((s,i)=>l.add(new Option(s,i+1)));}
 fill();l.value=m.lesson;u.onchange=fill;
 field('Bài',u);field('Tiết / phần học',l);field('Ghi chú cho lần dạy sau',memo);
 const bar=node('div','tc-actions'),saveBtn=node('button','primary','Lưu');saveBtn.type='submit';bar.append(saveBtn);
 if(c&&classes().list.length>1)bar.append(button('Gỡ khỏi danh sách',()=>{
   if(!confirm('Gỡ '+name+' khỏi bảng tiến độ? Dữ liệu lớp vẫn lưu trên máy. Thêm lại đúng tên để mở lại.'))return;
   const all=classes();all.list=all.list.filter(x=>x.name!==name);if(!all.list.length)return;
   if(all.active===name)all.active=all.list[0].name;
   if(write(classesKey,JSON.stringify(all))){dlg.close();choose(all.active);window.ELS_PROGRESS?.changed();}
 }));
 const status=node('p','tc-muted');f.append(status,bar);
 f.onsubmit=e=>{
   e.preventDefault();const nm=input.value.trim(),all=classes();
   if(!nm||['__proto__','prototype','constructor'].includes(nm)||/[\u0000-\u001f]/.test(nm)){status.textContent='Kiểm tra lại tên lớp.';return;}
   if(!c&&all.list.some(x=>x.name.trim().toLowerCase()===nm.toLowerCase())){status.textContent='Tên lớp đã có.';return;}
   const target=c?all.list.find(x=>x.name===nm):{name:nm};
   if(!target||c&&target.note!==c.note){status.textContent='Ghi chú ở cửa sổ khác đã thay đổi. Mở lại để xem.';return;}
   Object.assign(target,{unit:+u.value,lesson:+l.value,note:memo.value.trim(),noteUpdated:now()});if(!c)all.list.push(target);
   if(!write(classesKey,JSON.stringify(all))||!activate(nm))return;
   const s=bridge().getState();
   if((c&&(m.unit!==target.unit||m.lesson!==target.lesson))||(!c&&!s.last)){
    s.last={unit:target.unit,lesson:target.lesson,stage:s.sessions[id(target.unit,target.lesson)]?.stage||0,touched:now()};host.save();
   }
   dlg.close();host.render();window.ELS_PROGRESS?.changed();
 };
}
// v16.3 · Closing a real teaching visit. Drafts are scoped to the existing visit,
// not to a class name alone. Nothing is persisted before the normal finish action.
const visitDrafts=new WeakMap();
const quickGroups=[
 ['Khó khăn của học sinh',[
   ['Chưa nhớ từ vựng','chưa nhớ từ vựng'],
   ['Nhầm ngữ pháp','còn nhầm cấu trúc ngữ pháp'],
   ['Phát âm chưa chính xác','phát âm chưa chính xác'],
   ['Khó vận dụng','còn lúng túng khi vận dụng kiến thức trong ngữ cảnh mới'],
   ['Ít chủ động','chưa chủ động tham gia hoạt động']
 ]],
 ['Biện pháp đã thực hiện',[
   ['Nhận diện lỗi','hướng dẫn học sinh nhận diện lỗi'],
   ['Tự sửa lỗi','cho học sinh tự sửa lỗi'],
   ['Luyện theo cặp, nhóm','tổ chức luyện tập theo cặp hoặc nhóm'],
   ['Phân hóa nhiệm vụ','giao nhiệm vụ theo khả năng của học sinh']
 ]],
 ['Điều chỉnh ở tiết sau',[
   ['Ôn lại','ôn lại nội dung còn vướng'],
   ['Đổi ngữ cảnh','kiểm tra lại bằng câu hỏi trong ngữ cảnh mới'],
   ['Hỗ trợ cá nhân','hỗ trợ riêng những học sinh còn gặp khó khăn'],
   ['Giao thêm bài','giao bài tự học bổ sung']
 ]]
];
function quickJournal(dlg,v,previous){
 const priorDraft=visitDrafts.get(v);
 const state=priorDraft?.previous===previous?priorDraft:{
   previous,chosen:new Set(),fields:[{text:'',base:''},{text:previous,base:previous}]
 };
 visitDrafts.set(v,state);
 const style=node('style');
 style.textContent=`
 .tc-dialog.tj-end{width:min(900px,96vw);max-height:94vh;padding:15px 18px 0;font:14px/1.4 system-ui;box-sizing:border-box;overscroll-behavior:contain}
 .tj-end .tc-heading{margin-bottom:6px}.tj-end .tc-heading h2{font-size:18px}
 .tj-end .tc-muted{font-size:13px;margin:5px 0}
 .tj-end .tj-grid{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(0,1fr);gap:17px;margin:10px 0 6px}
 .tj-end .tj-group{margin:0 0 11px;min-width:0;padding:0;border:0}
 .tj-end legend,.tj-end .tj-caption{display:block;padding:0;margin:0 0 6px;font-weight:720;color:#174d49;font-size:14px}
 .tj-end .tj-pills{display:flex;flex-wrap:wrap;gap:5px}
 .tj-end button.tj-choice{font:550 14px/1.25 system-ui;padding:6px 8px;min-height:31px;border:1px solid #c4d9d6;border-radius:9px;display:inline-flex;gap:6px;align-items:center;text-align:left;background:#fff}
 .tj-end .tj-choice:before{content:'';flex:none;width:13px;height:13px;line-height:13px;text-align:center;border:1px solid #9cbfb9;border-radius:4px;font-weight:800}
 .tj-end .tj-choice[aria-pressed=true]:before{content:'✓';color:white;background:#126d65;border-color:#126d65}
 .tj-end button.tj-choice[aria-pressed=true]{background:#ddf4ec;color:#11574d;border-color:#52a49a}
 .tj-end .tj-editor{min-width:0}
 .tj-end textarea.tj-input{font:14px/1.45 system-ui;color:#173f3c;padding:9px 10px;width:100%;box-sizing:border-box;background:white;resize:vertical;margin:0 0 7px;display:block}
 .tj-end .tj-preview{padding:8px 10px;background:#fff3d8;border-radius:9px;margin:0 0 10px;color:#684513;font:13px/1.4 system-ui;white-space:pre-wrap}
 .tj-end .tj-preview button{margin:5px 5px 0 0;font-size:13px;padding:5px 8px}
 .tj-end .tj-actions{position:sticky;bottom:0;background:#fffefa;z-index:2;border-top:1px solid #cfe1dc;padding:8px 0;display:flex;gap:8px;justify-content:flex-end}
 .tj-end .tj-actions button{font-size:14px}
 .tj-end .tj-feedback{color:#285952;margin:6px 0;font-size:13px}
 .tj-end .tj-feedback[role=alert]{font-weight:650;color:#923b17}
 .tj-end .tj-preview[hidden]{display:none!important}
 @media(max-width:730px){
  .tc-dialog.tj-end{padding:11px 12px 0}.tj-end .tj-grid{grid-template-columns:minmax(0,1fr);gap:2px}
  .tj-end .tj-actions button{flex:1;padding:7px 6px;white-space:normal}
  .tj-end textarea.tj-input{font-size:16px}
 }
 `;
 dlg.classList.add('tj-end');
 const grid=node('div','tj-grid'),options=node('div'),editors=node('div','tj-editor');
 grid.append(options,editors);
 const fields=state.fields.map((saved,i)=>{
   const title=node('label','tj-caption',i?'Ghi chú cho tiết sau':'Nhận xét trong tiết');
   const input=node('textarea','tj-input');
   input.id=i?'tj-next':'tj-result';title.htmlFor=input.id;
   input.rows=i?4:5;input.maxLength=i?1500:3000;input.value=saved.text;
   input.placeholder=i?'Ví dụ, ôn lại cách dùng in và on trong Review 2.':'Chọn những việc đã diễn ra hoặc viết trực tiếp. Có thể sửa lại câu chữ trước khi lưu.';
   const preview=node('div','tj-preview');preview.hidden=true;
   preview.setAttribute('aria-live','polite');
   editors.append(title,input,preview);
   const set=t=>{input.value=t;saved.text=input.value;};
   const update=text=>{
     if(saved.base===text)return;
     const untouched=input.value===saved.base;
     saved.base=text;preview.hidden=true;
     if(text.length>input.maxLength){
       preview.textContent='Gợi ý quá dài nên chưa được thêm. Có thể viết trực tiếp vào ô trên.';
       preview.hidden=false;return;
     }
     if(untouched){set(text);return;}
     if(input.value===text)return;
     // A new selection must never silently replace text edited by the teacher.
     preview.replaceChildren(node('div','',text?'Gợi ý mới · '+text:'Đã bỏ hết lựa chọn. Vẫn giữ nội dung đã sửa.'));
     if(text){
       preview.append(button('Dùng gợi ý',()=>{
         const original=input.value;set(text);
         preview.replaceChildren(node('div','','Đã dùng gợi ý.'),button('Hoàn tác',()=>{set(original);preview.hidden=true;}));
       }));
     }
     preview.append(button('Giữ bản đã sửa',()=>{preview.hidden=true;}));preview.hidden=false;
   };
   input.addEventListener('input',()=>{saved.text=input.value;preview.hidden=true;});
   return {input,update};
 });
 function sentence(i,intro){
   const parts=quickGroups[i][1].filter((_,n)=>state.chosen.has(i+'-'+n)).map(x=>x[1]);
   if(!parts.length)return '';
   const tail=parts.pop(),text=intro+(parts.length?parts.join(', ')+' và ':'')+tail;
   return text.charAt(0).toUpperCase()+text.slice(1)+'.';
 }
 function refresh(){
   fields[0].update([sentence(0,'Một số học sinh '),sentence(1,'Đã ')].filter(Boolean).join(' '));
   const plan=sentence(2,'');
   const keep=previous.trim();
   fields[1].update(plan&&!keep.includes(plan)?[keep,plan].filter(Boolean).join('\n'):previous);
 }
 quickGroups.forEach(([heading,items],i)=>{
   const group=node('fieldset','tj-group'),pills=node('div','tj-pills');
   group.append(node('legend','',heading),pills);
   items.forEach(([label,detail],n)=>{
     const key=i+'-'+n;
     const choice=button(label,()=>{
       if(state.chosen.has(key))state.chosen.delete(key);else state.chosen.add(key);
       choice.setAttribute('aria-pressed',String(state.chosen.has(key)));refresh();
     },'tj-choice');
     choice.title=detail;choice.setAttribute('aria-pressed',String(state.chosen.has(key)));pills.append(choice);
   });
   options.append(group);
 });
 return {grid,style,result:fields[0].input,note:fields[1].input};
}
function control(){
 pickerCancel?.();host.capturePosition();
 if(mode!=='real'){host.home();return;}
 const cur=bridge().getCurrent();if(!cur)return;
 const s=bridge().getState(),it=s.sessions[id(cur.unit,cur.lesson)],c=findClass(active);
 if(!it||!c)return;
 const v=trackVisit(it,cur);
 if(!v||!window.ELS_HUB?.insertVisit){error('Chưa tải đủ chức năng nhật ký. Hãy tải lại trang.');return;}
 const dlg=dialog(active+' · '+lessonTitle(cur));
 const report=node('div','',summary162(v));
 report.style.cssText='background:#eaf7f3;white-space:pre-line;padding:8px 11px;border-radius:10px;font-size:13px;line-height:1.4;margin:6px 0';
 const preview=node('div');
 if(v.marks.length){
   const details=node('details');details.append(node('summary','','Xem câu cần ôn'));
   v.marks.forEach(x=>details.append(node('p','',x.text)));preview.append(details);
 }
 let finished=false;
 const form=node('div','tc-form'),quick=quickJournal(dlg,v,c.note||''),note=quick.note;
 const feedback=node('p','tj-feedback'),desc=node('p','tc-muted','Đang ở '+stepNames[cur.stage]+'. Chọn mục phù hợp hoặc bỏ qua. Bấm lại để bỏ chọn.');
 feedback.setAttribute('role','status');
 feedback.textContent='Nhật ký sẽ lưu nội dung hai ô trên và tổng kết của tiết. Số liệu chỉ tính các lượt đã lưu.';
 function finish(value){
   if(finished)return;
   feedback.setAttribute('role','alert');
   if(note.value.length>note.maxLength||quick.result.value.length>quick.result.maxLength){
     feedback.textContent='Nội dung vượt giới hạn. Hãy rút gọn trước khi lưu.';return;
   }
   if(context()?.v.id!==v.id){feedback.textContent='Tiết hoặc sổ đã thay đổi. Hãy mở lại.';return;}
   const all=classes(),target=all.list.find(x=>x.name===active);
   if(!target||target.note!==c.note){feedback.textContent='Ghi chú đã thay đổi. Hãy mở lại để kiểm tra.';return;}
   if(conflict||read(key(active))!==prior){feedback.textContent='Lớp này đã được cập nhật ở tab khác. Chưa ghi đè.';return;}
   target.note=note.value.trim();target.noteUpdated=now();target.unit=cur.unit;target.lesson=cur.lesson;
   const before=read(classesKey),original=structuredClone(it),prevLast=s.last;
   const stats162=totals162(v);
   const result=(value?'Đã dạy xong':'Dạy tiếp lần sau')+' · '+stepNames[cur.stage]+'\n'+summary162(v,stats162)+(quick.result.value.trim()?'\n'+quick.result.value.trim():'');
   const entry={id:v.id,className:v.cls,lesson:lessonTitle(cur),date:v.date,auto162:true,book162:v.book,
     result,stats162,finished162:value,next:target.note,review162:v.marks,unit162:cur.unit,lesson162:cur.lesson};
   let undo=null,updated=false;
   try{
     undo=window.ELS_HUB.insertVisit(entry);
     if(!write(classesKey,JSON.stringify(all),before))throw Error('Không lưu được thông tin lớp.');
     updated=true;it.memo=target.note;it.taught=value;it.touched=now();delete it.visit162;s.last={...cur,touched:it.touched};
     if(!host.save())throw Error('Không lưu được tiến độ.');
     finished=true;visitDrafts.delete(v);
   }catch(e){
     if(updated){
       // Restore in place so a retry in the same modal updates the real session.
       for(const k of Object.keys(it))if(!(k in original))delete it[k];
       Object.assign(it,original);s.last=prevLast;
       if(!write(classesKey,before,JSON.stringify(all)))feedback.textContent='Cần kiểm tra lại ghi chú của lớp.';
     }
     try{undo?.();}catch{feedback.textContent='Hãy kiểm tra mục vừa ghi trong Nhật ký. Không bấm lưu lần nữa.';return;}
     feedback.textContent='Chưa kết thúc tiết. '+e.message;return;
   }
   dlg.close();host.home();toast('Đã lưu Nhật ký · '+v.cls+' · '+lessonTitle(cur));
 }
 const buttons=node('div','tc-actions');
 buttons.append(button(it.taught?'Mở lại tiết này':'Dạy tiếp lần sau',()=>finish(false)),button(it.taught?'Giữ trạng thái đã dạy':'Đã dạy xong tiết',()=>finish(true),'primary'));
 buttons.classList.add('tj-actions');
 form.append(quick.grid,feedback,buttons);dlg.append(quick.style,desc,report,preview,form);
}
function toolbar(cur,ready){
 const nav=d.querySelector('#classroom .simple-nav');
 if(!nav)return;
 let tag=by('tc-lesson-class'),end=by('tc-end');
 if(!tag){tag=button('',host.home,'tc-tag');tag.id='tc-lesson-class';tag.title='Về bảng tiến độ để đổi lớp';by('back-hk1').after(tag);}
 if(!end){end=button('',control,'tc-end');end.id='tc-end';tag.after(end);}
 tag.textContent=mode==='trial'?'Dạy thử':mode==='old'?'Dữ liệu cũ':active;
 const it=bridge().getState().sessions[id(cur.unit,cur.lesson)];
 end.disabled=!ready;end.textContent=mode!=='real'?'Thoát xem thử':it?.taught?'✓ Đã dạy':'Kết thúc tiết';
 by('back-hk1').textContent='← Các lớp';
 d.body.dataset.teaching=mode;
 installReview(ready);
 if(mode!=='real')tag.title='Không lưu tiến độ vào lớp. Bấm để thoát.';
}
function dashboard(){
 if(!bridge()?.getCurrent()){pickerCancel?.();lastBadge='';announced='';}
 const root=by('home-page');if(!host||!root||bridge().getCurrent())return;
 const list=classes().list;
 if(!list.some(c=>c.name===active))activate(list[0].name);
 const current=list.find(c=>c.name===active)||list[0],m=stats(current),wrap=root.querySelector('.els-v2-injected');
 if(!wrap)return;
 root.querySelector('.tc-board')?.remove();
 const board=node('section','tc-board'),title=node('div','tc-heading'),lead=node('div','tc-top');
 const h=node('div','tc-line');
 h.append(node('span','tc-overline','LỚP '+active+'   ·   '+m.done+'/'+count+' TIẾT ĐÃ DẠY'),node('h1','',courseName(m.unit)+' · '+unit(m.unit).lessons[m.lesson-1]),node('div','tc-detail',unit(m.unit).title+'   ·   '+(m.it?.taught?'Đã dạy xong':stepNames[m.stage])));
 const actions=node('div','tc-actions');actions.append(button('Dạy thử',()=>resume(active,'trial',{unit:m.unit,lesson:m.lesson,stage:0}),'tc-preview'),button(m.it?.taught?'Mở lại tiết':m.it?'Tiếp tục dạy →':'Mở tiết dạy →',()=>resume(active),'primary tc-resume'));
 lead.append(h,actions);board.append(lead);
 const cloud=button('☁ Sổ Google Sheets',()=>window.ELS_CONFIG_SHEETS(),'tc-cloud');cloud.id='tc-cloud';cloud.setAttribute('aria-live','polite');board.append(cloud);
 const buttons=node('div','tc-actions'),toggle=button('Hiện ghi chú',()=>{board.classList.toggle('tc-notes-on');toggle.textContent=board.classList.contains('tc-notes-on')?'Ẩn ghi chú':'Hiện ghi chú';});
 buttons.append(toggle,button('+ Thêm lớp',()=>editor()));title.append(node('h2','','Tiến độ từng lớp'),buttons);board.append(title);
 const grid=node('div','tc-list'),titles=node('div','tc-row tc-label');
 for(const t of ['Lớp','Tiết gần nhất','Trong bài','Trạng thái',''])titles.append(node('span','',t));grid.append(titles);
 for(const c of list){
   const x=stats(c),row=node('div','tc-row'+(c.name===active?' tc-active':''));
   row.dataset.classroom=c.name;
   const btn=button(c.name,()=>choose(c.name),'tc-name');btn.setAttribute('aria-pressed',String(c.name===active));btn.title='Chọn lớp để mở bài khác';
   const lesson=node('div','tc-info');lesson.append(node('strong','',courseName(x.unit)+' · '+unit(x.unit).lessons[x.lesson-1]));
   if(c.note)lesson.append(node('div','tc-note',c.note));
   const p=node('div','tc-progress'),bar=node('progress');bar.max=x.total;bar.value=x.inUnit;bar.setAttribute('aria-label','Số tiết đã dạy trong '+courseName(x.unit));p.append(bar,node('span','',x.inUnit+'/'+x.total));
   const status=node('span','tc-state '+(x.it?.taught?'tc-done':x.it?'tc-open':''),x.it?.taught?'✓ Đã dạy xong':x.it?stepNames[x.stage]:'Chưa bắt đầu');
   const tools=node('div','tc-actions');tools.append(button('Chỉnh',()=>editor(c.name),'tc-edit'),button(x.it?.taught?'Xem lại':x.it?'Dạy tiếp':'Mở tiết',()=>resume(c.name),'tc-go'));
   row.append(btn,lesson,p,status,tools);grid.append(row);
 }
 board.append(grid);root.insertBefore(board,wrap);window.ELS_PROGRESS?.display();
 const bar=wrap.querySelector('.els-v2-actions');
 if(bar&&!bar.querySelector('.tc-journal'))bar.prepend(button('Nhật ký',()=>window.ELS_HUB?.open('journal'),'els-v2-btn tc-journal'),button('Chia nhóm',()=>window.ELS_HUB?.open('groups'),'els-v2-btn'));
 if(bar&&!bar.querySelector('.tc-legacy')&&(read(oldKey)||Object.keys(localStorage).some(k=>/^(phuc-g7-unit|els7-review).*teacher$/.test(k))))bar.append(button('Xem dữ liệu cũ',()=>{const raw=json(read(oldKey));resume(active,'old',valid(raw?.last?.unit,raw?.last?.lesson)?raw.last:m);},'els-v2-btn tc-legacy'));
 const sem=bridge().getState().semester;
 const visible=cfg.filter(x=>sem==='all'||x.semester===sem).sort((a,b)=>(a.order||a.n)-(b.order||b.n));
 root.querySelectorAll('.unit').forEach((card,i)=>{
   const u=visible[i],sel=card.querySelector('select'),main=card.querySelector('button.primary');if(!u||!sel||!main)return;
   main.textContent='Dạy lớp '+active;
   if(!card.querySelector('.tc-card-preview'))main.after(button('Dạy thử',()=>resume(active,'trial',{unit:u.n,lesson:+sel.value,stage:0}),'tc-card-preview'));
 });
 const back=by('results-button');back.textContent='Tiến độ lớp';by('learning-tools').textContent='Ghi chú và kết thúc';
}
function overview(){
 const dlg=dialog('Tiến độ giảng dạy · '+active),s=state(active);
 const rows=node('div','tc-report');
 for(const u of [...cfg].sort((a,b)=>(a.order||a.n)-(b.order||b.n))){
   const items=u.lessons.map((title,i)=>({title,i,row:s.sessions?.[id(u.n,i+1)]}));
   const details=node('details'),n=items.filter(i=>i.row?.taught).length;
   details.append(node('summary','',courseName(u.n)+' · '+u.title+'   '+n+'/'+items.length));
   details.open=u.n===s.last?.unit;
   for(const {title,i,row} of items){
    const b=button(title+'  ·  '+(row?.taught?'✓ Đã dạy xong':row?stepNames[row.stage||0]:'Chưa dạy'),()=>{dlg.close();bridge().openLesson(u.n,i+1,'teacher');});
    details.append(b);if(row?.memo)details.append(node('p','tc-memo',row.memo));
   }rows.append(details);
 }
 dlg.append(rows,button('Phân tích và xuất CSV',()=>{dlg.close();window.ELS_HUB.open('analytics');},'primary'));
}
function restoreReal(){if(mode!=='real')activate(active);}
function activateCurrent(){if(!bridge().getCurrent())choose(classes().active);}
// Only portable teaching milestones go into teacher config. Local exercise data stays on the device.
function snapshot(){
 requireTeacher();
 const data=JSON.parse(localStorage.getItem(classesKey)||'null');
 if(!data?.list?.length||conflict)throw Error('Kiểm tra danh sách lớp trên máy trước khi đồng bộ.');
 for(const c of data.list){
   const raw=localStorage.getItem(key(c.name)),s=raw===null?{}:JSON.parse(raw);
   if(raw!==null&&!host.validate(s))throw Error('Chưa đọc được dữ liệu lớp '+c.name+'. Đã dừng đồng bộ.');
   const m=locationFor(c,s);
   c.unit=m.unit;c.lesson=m.lesson;
   c.teaching={last:s.last||null,marks:Object.values(s.sessions||{}).filter(it=>it.touched).map(it=>({unit:it.unit,lesson:it.lesson,stage:it.stage,touched:it.touched,taught:!!it.taught,memo:it.memo||''}))};
 }
 return data;
}
function planImport(data){
 requireTeacher();
 if(bridge().getCurrent())throw Error('Về bảng tiến độ trước khi tải cấu hình để giữ bài đang mở.');
 const changes=[],seen=new Set(),check=m=>valid(m.unit,m.lesson)&&Number.isInteger(m.stage)&&m.stage>=0&&m.stage<5&&Number.isFinite(Date.parse(m.touched));
 const reject=()=>{throw Error('Mốc dạy không hợp lệ. Đã dừng nhập.');};
 for(const c of data.list){
   if(!valid(c.unit,c.lesson)||seen.has(c.name))reject();seen.add(c.name);
   const v=c.teaching;
   if(!v)continue;
   if(!Array.isArray(v.marks)||v.marks.length>count||v.last&&!check(v.last))reject();
   const k=key(c.name),old=read(k),s=old?json(old):{schema:2,courseId:'english7-full-year-v1',semester:'hk1',name:'',className:c.name,mode:'teacher',support:0,sessions:{},quizzes:{},last:null,uiVersion:3};
   if(!s||!host.validate(s))reject();
   for(const m of v.marks){
     if(!check(m)||typeof m.taught!=='boolean')reject();
     const code=id(m.unit,m.lesson),it=s.sessions[code];
     if(!it?.touched||Date.parse(m.touched)>Date.parse(it.touched))s.sessions[code]={visited:[],done:[],...it,unit:m.unit,lesson:m.lesson,stage:m.stage,touched:m.touched,taught:m.taught,memo:typeof m.memo==='string'?m.memo.slice(0,1500):''};
   }
   if(v.last&&(!s.last?.touched||Date.parse(v.last.touched)>Date.parse(s.last.touched))){
     const {unit,lesson,stage,touched}=v.last;s.last={unit,lesson,stage,touched};
   }
   changes.push([k,old,JSON.stringify(s)]);
   delete c.teaching;
 }
 return changes;
}

window.ELS_CLASSROOM={evalTag,refreshReview:updateBadge,snapshot,planImport,getActive,source,save,storage,tick,dashboard,overview,control,toolbar,restoreReal,activateCurrent,
 bind(h){host=h;getActive();},get mode(){return mode;},get conflict(){return conflict;}};
const before=window.ELS_ENHANCE_HOME;
window.ELS_ENHANCE_HOME=()=>{before?.();dashboard();};
})();
