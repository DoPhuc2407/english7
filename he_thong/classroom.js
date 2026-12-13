/* English Learning Studio 7 · v15.9.1. A teaching session belongs to one class.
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
function tick(item,cur){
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
function control(){
 host.capturePosition();
 if(mode!=='real'){host.home();return;}
 const cur=bridge().getCurrent();if(!cur)return;
 const s=bridge().getState(),it=s.sessions[id(cur.unit,cur.lesson)],c=findClass(active);
 if(!it||!c)return;
 const dlg=dialog(active+' · '+courseName(cur.unit)+' · '+unit(cur.unit).lessons[cur.lesson-1]);
 const desc=node('p','tc-muted','Đang ở '+stepNames[cur.stage]+'. Vị trí và bài làm được giữ riêng cho lớp này.');
 const form=node('div','tc-form'),note=node('textarea'),label=node('label','','Ghi chú cho tiết sau');
 note.value=c.note||'';note.rows=3;note.maxLength=1500;note.placeholder='Ví dụ, ôn lại cách dùng how much và how many.';label.append(note);
 function finish(value){
   const all=classes(),target=all.list.find(x=>x.name===active);
   if(!target||target.note!==c.note){error('Ghi chú đã thay đổi. Hãy mở lại để kiểm tra.');return;}
   if(conflict||read(key(active))!==prior){error('Lớp này đã được cập nhật ở tab khác. Chưa ghi đè.');return;}
   target.note=note.value.trim();target.noteUpdated=now();target.unit=cur.unit;target.lesson=cur.lesson;
   const before=read(classesKey);if(!write(classesKey,JSON.stringify(all),before))return;
   const original=structuredClone(it);it.memo=target.note;it.taught=value;it.touched=now();s.last={...cur,touched:it.touched};
   if(!host.save()){write(classesKey,before,JSON.stringify(all));s.sessions[id(cur.unit,cur.lesson)]=original;return;}
   dlg.close();host.home();
 }
 const buttons=node('div','tc-actions');
 buttons.append(button(it.taught?'Mở lại tiết này':'Dạy tiếp lần sau',()=>finish(false)),button(it.taught?'Giữ trạng thái đã dạy':'Đã dạy xong tiết',()=>finish(true),'primary'));
 form.append(label,buttons);dlg.append(desc,form);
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
 if(mode!=='real')tag.title='Không lưu tiến độ vào lớp. Bấm để thoát.';
}
function dashboard(){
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

window.ELS_CLASSROOM={snapshot,planImport,getActive,source,save,storage,tick,dashboard,overview,control,toolbar,restoreReal,activateCurrent,
 bind(h){host=h;getActive();},get mode(){return mode;},get conflict(){return conflict;}};
const before=window.ELS_ENHANCE_HOME;
window.ELS_ENHANCE_HOME=()=>{before?.();dashboard();};
})();
