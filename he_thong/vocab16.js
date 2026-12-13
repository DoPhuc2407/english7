(()=>{
'use strict';
const BANK={"6": {"title": "A Visit to a School", "A": [["At break time, we play tag outside in the ___.", ["staffroom", "playground", "science laboratory"], "B"], ["I borrow storybooks from the ___.", ["school library", "gym", "school garden"], "A"], ["We grow carrots and tomatoes in the ___.", ["computer room", "staffroom", "school garden"], "C"], ["We learn to type on keyboards in the ___.", ["gym", "computer room", "playground"], "B"], ["We use microscopes to study cells in the ___.", ["science laboratory", "school library", "gym"], "A"]], "B": [["Every pupil can use a desktop PC in the ___.", ["playground", "school garden", "computer room"], "C"], ["The swings and slides in our ___ are popular at lunchtime.", ["playground", "staffroom", "school library"], "A"], ["We put on safety goggles to do an experiment in the ___.", ["school library", "science laboratory", "gym"], "B"], ["We water the flowers and pull up weeds in the ___.", ["school garden", "computer room", "staffroom"], "A"], ["I returned two books to the librarian in the ___.", ["gym", "playground", "school library"], "C"]], "words": ["playground", "school library", "school garden", "computer room", "science laboratory"], "order": [4, 1, 5, 3, 2]}, "7": {"title": "Traffic", "A": [["A person walking along the street is a ___.", ["passenger", "pedestrian", "driver"], "B"], ["The cars could hardly move because of a ___.", ["traffic jam", "cycle lane", "road sign"], "A"], ["Please walk on the ___ beside the road.", ["roof", "seatbelt", "pavement"], "C"], ["Mai is on the bus, but she is not driving it. She is a ___.", ["passenger", "pilot", "pedestrian"], "A"], ["The path marked with a bicycle symbol is a ___.", ["traffic jam", "cycle lane", "pavement"], "B"]], "B": [["Each ___ on this coach must wear a seatbelt.", ["pedestrian", "passenger", "cyclist"], "B"], ["The road is for cars. People on foot should stay on the raised ___ beside it.", ["pavement", "traffic jam", "seatbelt"], "A"], ["The driver stopped to let a ___ cross on foot.", ["pilot", "driver", "pedestrian"], "C"], ["Only bicycles are allowed in this part of the road. It is a ___.", ["cycle lane", "road sign", "traffic jam"], "A"], ["Hundreds of cars were stuck in a ___ for an hour.", ["pavement", "cycle lane", "traffic jam"], "C"]], "words": ["pedestrian", "traffic jam", "pavement", "passenger", "cycle lane"], "order": [4, 3, 1, 5, 2]}, "8": {"title": "Films", "A": [["The film was so ___ that I almost fell asleep from boredom.", ["moving", "dull", "gripping"], "B"], ["The ending was so ___ that we cried when the family met again.", ["moving", "dull", "confusing"], "A"], ["I could not follow the story. It was ___.", ["enjoyable", "gripping", "confusing"], "C"], ["The ghost was so ___ that I hid behind my sister.", ["dull", "frightening", "enjoyable"], "B"], ["The story held my attention every second. It was ___.", ["confusing", "dull", "gripping"], "C"]], "B": [["My little brother had nightmares after the ___ scene with the monster.", ["frightening", "enjoyable", "dull"], "A"], ["The film was so ___ that I could not take my eyes off the screen.", ["dull", "gripping", "confusing"], "B"], ["Nothing interesting happened, so we found the film ___.", ["moving", "gripping", "dull"], "C"], ["The film kept jumping between years. I found it ___ and got lost.", ["confusing", "enjoyable", "dull"], "A"], ["The old man’s goodbye brought tears to my eyes. It was ___.", ["dull", "moving", "confusing"], "B"]], "words": ["dull", "moving", "confusing", "frightening", "gripping"], "order": [4, 5, 1, 3, 2]}};
// Logic chung cho bản thử và cổng Sheets. Khóa lượt đầu theo lớp, bài, số thứ tự và bước.
function cycle16_(bank,log,d,teacher,now,codeFor,write){
 const fail=s=>{throw Object.assign(new Error(s),{elsPublic:true})};
 const {u,c,n,cmd}=d,b=bank[u],classes=['7B1','7B2','7B3','7B4'];
 if(![6,7,8].includes(u)||!classes.includes(c))fail('Chọn Unit 6–8 và lớp 7B1–7B4.');
 const all={};
 function apply(e){
   if(e.u!==u)return;
   if(e.k==='start'){all[e.c]={size:e.size,fp:e.fp,phase:'A',version:1,rows:{}};return}
   const s=all[e.c];
   if(!s)fail('Thiếu dòng mở lớp. Kiểm tra sổ gốc.');
   if(e.k==='phase'){s.phase=e.val;s.version++;return}
   const r=s.rows[e.n]||(s.rows[e.n]={});
   r[e.k]=e;
 }
 log.forEach(apply);
 let s=all[c];
 const add=(k,obj)=>{const e={u,c,k,t:now,...obj};write(e);apply(e);s=all[c]};
 const valid=()=>s&&Number.isInteger(n)&&n>0&&n<=s.size;
 if(teacher){
   if(cmd==='start'){
    if(s)fail('Lớp đã mở. Chọn Làm mới để xem, dữ liệu cũ vẫn giữ nguyên.');
    if(!Number.isInteger(d.size)||d.size<1||d.size>80||typeof d.fp!=='string'||!/^([a-f0-9]{8})?$/.test(d.fp))fail('Kiểm tra sĩ số (1–80).');
    add('start',{size:d.size,fp:d.fp});
   }else if(cmd==='phase'){
    if(!s||d.version!==s.version||!['A','pause','B','end'].includes(d.val))fail('Trạng thái đã đổi. Hãy làm mới.');
    if(s.phase!==d.val)add('phase',{val:d.val});
   }else if(cmd==='grade'){
    if(!valid()||!s.rows[n]?.W||![0,1,2].includes(d.val))fail('Chỉ chấm câu đã nộp theo thang 0–2.');
    if(s.rows[n].G?.val!==d.val){
      if((s.rows[n].G?.t||0)!==d.last)fail('Điểm vừa thay đổi. Hãy làm mới.');
      add('G',{n,val:d.val});
    }
   }else if(cmd!=='board')fail('Thao tác không hợp lệ.');
   if(s&&d.codes===true)s.codes=Array.from({length:s.size},(_,i)=>codeFor(i+1,s.fp));
   return {ok:true,all};
 }
 if(!valid()||typeof d.pin!=='string'||d.pin!==codeFor(n,s.fp))fail('Kiểm tra lớp, số thứ tự, mã riêng và đợt cô đã mở.');
 const r=s.rows[n]||(s.rows[n]={});
 const stage=()=>!r.A?'A':!r.S?'S':!r.B?'B':!r.W?'W':'done';
 const allowed=k=>s.phase===(k==='S'?'A':k==='W'?'B':k);
 const choices=k=>b[k].map(x=>x[2]).join('');
 const wrong=()=>b.words.filter((_,i)=>r.A.ans[i]!==choices('A')[i]);
 const eligible=()=>wrong().length?wrong():b.words;
 if(cmd!=='read'){
   if(!['A','B','S','W'].includes(cmd))fail('Bước không hợp lệ.');
   const obj={n};
   if(cmd==='A'||cmd==='B'){
     if(typeof d.ans!=='string'||!/^[ABC]{5}$/.test(d.ans))fail('Chọn đủ 5 câu.');
     obj.ans=d.ans;obj.score=[...d.ans].filter((x,i)=>x===choices(cmd)[i]).length;
   }else{
     const clean=(str,min,max)=>{if(typeof str!=='string'||str.trim().length<min||str.length>max)fail('Kiểm tra nội dung còn thiếu hoặc quá dài.');return str.trim()};
     if(!r.A)fail('Cần nộp A trước.');
     obj.word=cmd==='S'?d.word:r.S?.word;
     if(!eligible().includes(obj.word))fail('Chọn từ cần luyện.');
     if(cmd==='S')obj.clue=clean(d.clue,2,160);
     obj.sentence=clean(d.sentence,5,300);
     if(!new RegExp('\\b'+obj.word+'s?\\b','i').test(obj.sentence))fail('Em hãy dùng từ đã chọn trong câu tiếng Anh của mình.');
     if(cmd==='W'&&obj.sentence.toLowerCase().replace(/[^a-z]/g,'')===r.S.sentence.toLowerCase().replace(/[^a-z]/g,''))fail('Em hãy đặt một câu mới khác câu tự sửa.');
   }
   if(r[cmd]){
     if(Object.keys(obj).some(k=>r[cmd][k]!==obj[k]))fail('Đã giữ bài nộp lần đầu. Bấm Làm mới để xem.');
   }else{
     if(cmd!==stage()||!allowed(cmd))fail('Chưa mở lượt này hoặc lớp đã tạm dừng. Hãy làm mới.');
     add(cmd,obj);
   }
 }
 const k=stage(),res={ok:true,phase:s.phase,stage:k,row:r,open:allowed(k)};
 if(res.open&&['A','B'].includes(k))res.tasks=b[k].map(q=>q.slice(0,2));
 if(r.A&&k==='S'&&res.open)res.words=eligible();
 return res;
}
const io=window.ELS_V16_IO,classes=['7B1','7B2','7B3','7B4'],E=x=>String(x??'').replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]));
const opts=(a,v)=>a.map(x=>'<option '+(x===v?'selected':'')+'>'+E(x)+'</option>').join('');
const btn=(key,label,on=false)=>'<button type="button" data-v="'+key+'" class="'+(on?'go':'')+'">'+label+'</button>';
const panel=(s,cls='')=>'<section class="'+cls+'">'+s+'</section>',head=s=>'<h3>'+s+'</h3>';
const table=(h,rows)=>'<div class="scroll"><table><thead><tr>'+h.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const fmt=t=>t?new Date(t).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):'—',avg=(a,k)=>a.length?(a.reduce((v,r)=>v+r[k].score,0)/a.length).toFixed(2):'—';
const phase={A:'A · Tự sửa',pause:'Tạm dừng',B:'B · Viết câu',end:'Đã đóng'};
const num=i=>String(i).padStart(2,'0');
function fingerprint(list){let h=2166136261;for(const x of list.join('|').normalize('NFC').toLowerCase())h=Math.imul(h^x.charCodeAt(0),16777619);return list.length?(h>>>0).toString(16).padStart(8,'0'):''}
function csv(file,rows){
 const enc=v=>{let x=String(v??'');return '"'+(/^[\s]*[=+@-]/.test(x)?"'":'')+x.replace(/"/g,'""')+'"'};
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(enc).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));link.download=file+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
function analyse(s,b){
 const rows=Object.values(s.rows),p=rows.filter(r=>r.A&&r.B),count=k=>rows.filter(r=>r[k]).length;
 const at=(r,k,i)=>{const j=k==='A'?i:b.order.indexOf(i+1);return r[k]?r[k].ans[j]===b[k][j][2]:null};
 const words=b.words.map((w,i)=>{
  const sums=[0,0,0,0,0,0];
  p.forEach(r=>{const a=at(r,'A',i),z=at(r,'B',i);sums[a?(z?3:2):(z?0:1)]++;if(!a&&r.S?.word===w){sums[4]++;if(z)sums[5]++}});
  return [w,...sums];
 });
 const total=i=>words.reduce((n,r)=>n+r[i],0);
 const delay=r=>r.B?(r.B.t-r.A.t)/86400000:null;
 return {rows,p,count,words,total,delay,within:p.filter(r=>delay(r)>=7&&delay(r)<=10).length,a:avg(p,'A'),b:avg(p,'B'),delta:p.length?((p.reduce((v,r)=>v+r.B.score-r.A.score,0))/p.length).toFixed(2):'—'};
}
function open(){
 if(document.querySelector('#v16'))return;
 const teacher=window.ELS_BRIDGE?.ROLE==='teacher'||document.body.dataset.audience==='teacher';
 if(teacher&&!window.ELS_TEACHER_AUTH)return;
 let u=6,c=teacher?window.ELS_CLASSROOM?.getActive():'7B1',n=1,pin='',sid=teacher?io.sid():'',demo=false,asStudent=!teacher,log=[],all=null,student=null,review=null,busy=false,filter='all',warn='',codes=false,detail=0;
 if(!classes.includes(c))c=classes[0];
 function parse(h){const sp=new URLSearchParams(h.split('#').pop());if(!/^[\w-]{20,150}$/.test(sp.get('v16')||'')||!classes.includes(sp.get('c'))||![6,7,8].includes(+sp.get('u')))throw Error('Cần đường dẫn luyện từ cô gửi cho lớp.');sid=sp.get('v16');u=+sp.get('u');c=sp.get('c')}
 if(!teacher&&location.hash.includes('v16='))try{parse(location.hash)}catch(e){warn=e.message}
 const d=document.createElement('dialog');d.id='v16';d.setAttribute('aria-label','Từ vựng theo lớp');
 d.innerHTML='<div class="cap"><strong></strong>'+btn('close','Đóng ×')+'</div><div role="status"></div><div class="page"></div>';
 document.body.append(d);d.showModal();
 const $=q=>d.querySelector(q),page=$('.page'),msg=t=>{$('[role=status]').textContent=t||''};
 d.onclose=()=>{log=[];d.remove()};
 d.oncancel=e=>{if(busy)e.preventDefault()};
 const roster=()=>demo?['Bạn A','Bạn B','Bạn C']:io.roster(c).split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 const share=()=> (location.protocol==='file:'?'https://dophuc2407.github.io/english7/he_thong/student.html':new URL('student.html',location.href).href)+'#v16='+sid+'&u='+u+'&c='+c;
 async function ask(cmd,data={}){
  const body={cmd,c,u,n,...data};
  if(asStudent)body.pin=pin;
  if(demo)return cycle16_(BANK,log,body,!asStudent,Date.now(),()=> 'DEMO',e=>log.push(e));
  if(!sid)throw Error(asStudent?'Mở liên kết cô gửi.':'Hãy kết nối sổ Google Sheets của cô trước.');
  const result=await (asStudent?io.student({...body,sheetId:sid}):io.teacher({...body,sheetId:sid}));
  if(!result.ok)throw Error(result.error||'Chưa có xác nhận.');
  return result;
 }
 const bar=()=>'<div class="line"><label>Unit <select id="vu">'+opts([6,7,8],u)+'</select></label><label>Lớp <select id="vc">'+opts(classes,c)+'</select></label>'+btn('refresh','Làm mới',true)+(demo?btn('student','Thử vai học sinh'):btn('review','Ôn giữa kỳ · cuối kỳ'))+'</div>';
 function summary(){
  const b=BANK[u],s=all[c],rows=classes.map(x=>{
   const z=all[x];if(!z)return [btn('class'+x,x,x===c),'Chưa mở','—','—','—','—','—'];
   const m=analyse(z,b);return [btn('class'+x,x,x===c),phase[z.phase],m.count('A')+'/'+z.size,m.count('S'),m.p.length+' / '+z.size+' · '+Math.round(m.p.length/z.size*100)+'%<br><progress max="'+z.size+'" value="'+m.p.length+'"></progress>',m.a+' → '+m.b,m.delta]
  });
  let html=panel(head('Unit '+u+' · '+b.title)+table(['Lớp','Lượt mở','A','Tự sửa','Đủ A và B','TB /5','Thay đổi'],rows)+'<small>A và B tính trên thang 5. Chỉ so điểm của cùng học sinh đã nộp đủ A và B. Số lượt viết câu được tính riêng.</small>');
  const list=roster(),fp=fingerprint(list);
  if(!s)return html+panel(head('Mở lượt đầu cho '+c)+'<p>'+(list.length?'Đã lấy '+list.length+' dòng từ danh sách Gọi tên. Kiểm tra thứ tự trước khi mở.':'Chưa có danh sách Gọi tên. Có thể dùng số thứ tự trong sổ lớp.')+'</p><div class="line"><label>Sĩ số <input id="size" type="number" min="1" max="80" value="'+(list.length||'')+'" '+(list.length?'readonly':'')+'></label>'+btn('start','Mở lượt A',true)+'</div><small>Mỗi lớp chỉ mở một đợt cho mỗi Unit. Giữ nguyên thứ tự danh sách đến khi kết thúc.</small>','mint');
  const m=analyse(s,b),names=fp&&fp===s.fp?list:[],sel=detail?s.rows[detail]:null;
  html+=panel(head(c+' · '+phase[s.phase])+'<div class="line">'+Object.keys(phase).filter(k=>k!==s.phase).map(k=>btn('phase'+k,({A:'Mở lại A',B:'Mở lượt B',pause:'Tạm dừng',end:'Kết thúc'})[k])).join('')+'</div><p>A và tự sửa cùng buổi. Mở B và đặt câu mới sau 7–10 ngày. Mở lại một lượt để làm bù vẫn giữ bài đã nộp.</p>'+(demo?'':btn('copy','Chép link lớp',true)+btn('codes',codes?'Ẩn mã riêng':'Xem mã riêng')+btn('csv','Xuất CSV')+btn('print','In báo cáo'))+(codes&&s.codes?'<p>Chỉ gửi riêng từng mã. Không chiếu bảng này trước lớp.</p>'+table(['STT','Học sinh','Mã riêng'],s.codes.map((v,i)=>[num(i+1),E(names[i]),v])):'')+(s.fp&&!names.length?'<p>Danh sách khác lúc mở lớp. Chỉ hiển thị STT để tránh gán sai tên.</p>':''),'mint');
  html+=panel(head('Kết quả theo từ · '+m.p.length+' cặp')+'<div class="tiles">'+[['TB lượt A',m.a],['TB lượt B',m.b],['Từ tự sửa đã đúng ở B',m.total(6)+' / '+m.total(5)+(m.total(5)?' · '+Math.round(100*m.total(6)/m.total(5))+'%':'')],['Đúng 7–10 ngày',m.within+' / '+m.p.length],['Đã chấm câu',m.count('G')+' / '+m.count('W')]].map(([k,v])=>'<div>'+k+'<b>'+v+'</b></div>').join('')+'</div>'+'<p>Tăng điểm <b>'+m.p.filter(r=>r.B.score>r.A.score).length+'</b> · Không đổi <b>'+m.p.filter(r=>r.B.score===r.A.score).length+'</b> · Giảm <b>'+m.p.filter(r=>r.B.score<r.A.score).length+'</b></p><p>Chưa nộp A <b>'+(s.size-m.count('A'))+'</b> · Đã có A, thiếu B <b>'+(m.count('A')-m.p.length)+'</b> · Thiếu tự sửa sau A <b>'+(m.count('A')-m.count('S'))+'</b></p>'+table(['Từ','Sai → Đúng','Còn sai','Đúng → Sai','Giữ đúng','Đã tự sửa đúng ở B'],m.words.slice().sort((a,b)=>b[2]+b[3]-a[2]-a[3]).map(r=>[...r.slice(0,5),r[6]+' / '+r[5]]))+'<small>Ưu tiên các từ sai ở B. Mẫu số tự sửa chỉ tính từ sai ở A đã chọn luyện và có bài B. Không tính bài mở rộng.</small>');
  const rr=[];
  for(let i=1;i<=s.size;i++){
   const r=s.rows[i]||{},next=!r.A?'A':!r.S?'S':!r.B?'B':!r.W?'W':!r.G?'G':'done';
   if(filter!=='all'&&filter!==next)continue;
   rr.push([num(i)+' <span class="person">'+E(names[i-1])+'</span>',r.A?.score??'—',E(r.S?.word||'—'),r.B?.score??'—',r.B?m.delay(r).toFixed(1)+(m.delay(r)<7||m.delay(r)>10?' *':''):'—',r.G?.val??(r.W?'Chờ chấm':'—'),r.A?btn('detail'+i,detail===i?'Thu gọn':'Xem'):'Chưa nộp A']);
  }
  html+=panel(head('Học sinh · '+c)+'<label>Lọc theo bước <select id="filter">'+Object.entries({all:'Tất cả',A:'Chưa nộp A',S:'Chờ tự sửa',B:'Chờ B sau tự sửa',W:'Chờ viết câu',G:'Chờ chấm',done:'Đã chấm'}).map(([k,v])=>'<option value="'+k+'" '+(filter===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label><p>* Ngoài khoảng 7–10 ngày. Chưa nộp có thể do vắng hoặc thiếu thiết bị.</p>'+table(['STT','A /5','Từ chọn','B /5','Ngày','Viết /2','Chi tiết'],rr));
  if(sel)html+=panel('<div id="focus16">'+head(c+' · '+num(detail)+' '+E(names[detail-1]))+feedback(sel,true)+(sel.W?'<p>Chấm 1 điểm dùng đúng nghĩa, 1 điểm cho ngữ cảnh phù hợp và rõ ý.</p>'+[0,1,2].map(g=>btn('grade'+g,g+' điểm',sel.G?.val===g)).join(''):'')+'</div>','mint');
  return html;
 }
 function feedback(r,full){
  const b=BANK[u];
  return ['A','B'].filter(k=>r[k]&&(full||k==='A'||r.W)).map(k=>head('Lượt '+k+' · '+r[k].score+'/5')+'<small>'+fmt(r[k].t)+'</small>'+b[k].map(([q,a,key],i)=>{const v=r[k].ans[i];return '<p>'+(v===key?'✓ ':'✗ ')+q+' <b>'+a['ABC'.indexOf(v)]+'</b>'+(v===key?'':' → '+a['ABC'.indexOf(key)])+'</p>'}).join('')).join('')+(r.S?'<p><b>'+E(r.S.word)+'</b> · '+E(r.S.clue)+'<br>'+E(r.S.sentence)+'</p>':'')+(r.W?'<p>Câu mới · '+E(r.W.sentence)+' · '+(r.G?r.G.val+'/2':'Chờ cô chấm')+'</p>':'')
 }
 function report(){
  const block=(title,arr)=>panel(head(title)+table(['Lớp','Lượt nộp','Tên theo lớp','Chờ chấm','Thử','Trùng','Thiếu'],[...arr.map(r=>[r.c,r.count,r.unique,title.startsWith('Giữa')?'—':r.pending,r.tests,r.duplicates,r.missing]),['Tổng',...['count','unique','pending','tests','duplicates','missing'].map(k=>k==='pending'&&title.startsWith('Giữa')?'—':arr.reduce((n,r)=>n+r[k],0))]]));
  return panel(head('Ôn tập Tiếng Anh 7 · Phân hiệu 1 · HKI 2026–2027')+'<p>Đọc từ hai sổ gốc lúc '+fmt(review.at)+' (giờ Việt Nam). Lượt nộp loại dòng thử, trùng và thiếu tên hoặc thời điểm. Tên chuẩn hoá trong từng lớp có thể trùng người hoặc khác cách viết.</p>'+btn('review','Đọc lại')+btn('csv','Xuất CSV')+btn('print','In báo cáo')+btn('refresh','Về từ vựng'))+block('Giữa kỳ · Đã triển khai',review.mid)+block('Cuối kỳ · Đang triển khai',review.final)+'<p>Hai đợt có đề và điều kiện làm bài khác nhau. Chỉ dùng để minh chứng việc sử dụng sản phẩm. Đo tiến bộ riêng bằng các cặp A và B.</p>';
 }
 const key=()=>['els16',sid,c,u,n,fingerprint([pin]),student.stage].join(':');
 function draft(){try{return demo?{}:JSON.parse(sessionStorage.getItem(key())||'{}')}catch{return {}}}
 function save(){if(!student?.open||demo)return;try{sessionStorage.setItem(key(),JSON.stringify(Object.fromEntries(new FormData($('form')))))}catch{msg('Không lưu được bản nháp. Hãy giữ màn hình này đến khi nộp xong.')}}
 function card(){
  const w=$('[name=word]').value,x=window.ELS_HUB_DICTIONARY.find(v=>v.w===w);
  $('#card16').innerHTML=head(E(w))+(x?E(x.ipa)+' · '+E(x.vi):'')+btn('listen','Nghe Anh – Anh');
 }
 function task(){
  if(!student)return panel(head('Vào lớp luyện từ')+(sid?'<p>'+c+' · Unit '+u+' · '+BANK[u].title+'</p>':'<label>Dán liên kết lớp <input id="vlink"></label>')+'<div class="line"><label>Số thứ tự <input id="number" type="number" min="1" max="80"></label><label>Mã riêng <input id="pin" type="password" autocomplete="off" maxlength="10"></label>'+btn('enter','Vào bài',true)+'</div><p>Em dùng đúng số và mã cô gửi riêng. Không chia sẻ mã với bạn.</p>');
  const {row:r,stage:k,open,words,tasks}=student,old=draft();
  let html=panel(head(c+' · Số '+num(n)+' · Unit '+u+' · '+BANK[u].title)+'<div class="line">'+['A','S','B','W'].map((x,i)=>'<span class="'+(r[x]?'ok':'')+'">'+(r[x]?'✓ ':'')+['A','Tự sửa','B','Viết câu'][i]+'</span>').join('')+btn('refresh','Làm mới')+(!demo?btn('exit','Rời máy'):'')+'</div>','mint');
  if(k==='done')return html+panel(head('Đã nhận đủ bài của em')+feedback(r,false));
  if(!open)return html+panel(head('Lớp đang ở bước '+phase[student.phase])+'<p>'+(r.S&&!r.B?'Đã nhận phần tự sửa. Em quay lại bằng liên kết này khi cô mở B.':'Bước của em chưa mở. Báo cô nếu em cần làm bù.')+'</p>');
  if(k==='S')html+=panel(feedback(r,false));
  let form='';
  if(tasks)form=head('Lượt '+k+' · Chọn đáp án trong khoảng 3 phút')+'<p>Em tự làm cả 5 câu rồi nộp một lần. Chưa có gợi ý trong lượt này.</p>'+tasks.map(([q,a],i)=>'<fieldset><legend>'+(i+1)+'. '+q+'</legend>'+a.map((v,j)=>'<label><input required type="radio" name="q'+i+'" value="'+'ABC'[j]+'" '+(old['q'+i]==='ABC'[j]?'checked':'')+'> '+'ABC'[j]+'. '+v+'</label>').join('')+'</fieldset>').join('');
  else if(k==='S')form=head(r.A.score===5?'Luyện mở rộng · 5 phút':'Tự sửa một từ · 5 phút')+'<label>Chọn từ <select name="word">'+opts(words,old.word)+'</select></label><div id="card16"></div><label>Chi tiết nào giúp em chọn từ này?<input required name="clue" maxlength="160" minlength="2" value="'+E(old.clue)+'"></label>';
  else form=head('Đặt câu mới với “'+E(r.S.word)+'”')+'<p>Đã nhận bài B. Em dùng từ này trong một tình huống khác.</p>';
  if(!tasks)form+='<label>Câu tiếng Anh của em<textarea required name="sentence" maxlength="300" minlength="5">'+E(old.sentence)+'</textarea></label>';
  return html+panel('<form>'+form+'<p>Không ghi tên, địa chỉ hoặc số điện thoại. Nếu mạng yếu, giữ tab này và bấm nộp lại.</p><button class="go" type="submit">Nộp '+({S:'phần tự sửa',W:'câu mới'}[k]||'lượt '+k)+'</button></form>');
 }
 function paint(){
  $('.cap strong').textContent=(demo?'THỬ · ':'')+(asStudent?'Luyện từ theo lớp':'Phân tích học tập');
  page.innerHTML=(demo?'<div class="line">Dữ liệu thử tự xoá khi đóng. '+btn(asStudent?'teacher':'leave',asStudent?'Về vai giáo viên':'Thoát thử')+'</div>':'')+(asStudent?task():review?report():bar()+(all?summary():panel(head('Luyện từ qua hai lượt')+'<p>Chọn lớp rồi bấm Làm mới để đọc sổ đã xác minh. Mở A, cho học sinh tự sửa và mở B sau 7–10 ngày. Bảng lớp cho biết em nào cần làm bù.</p>','mint'))+(!demo?btn('demo','Thử quy trình, không ghi sổ'):''));
  if($('#card16'))card();page.scrollTop=0;
  if(detail&&$('#focus16'))$('#focus16').scrollIntoView({block:'center'});
 }
 function exportCsv(){
  if(review)return csv('OnTap_PH1_'+review.at,[['Chụp lúc','Đợt','Lớp','Lượt','Tên theo lớp','Chờ chấm','Thử','Trùng','Thiếu'],...['mid','final'].flatMap(k=>review[k].map(r=>[fmt(review.at),k==='mid'?'Giữa kỳ':'Cuối kỳ',r.c,r.count,r.unique,k==='mid'?'':r.pending,r.tests,r.duplicates,r.missing]))]);
  const s=all[c],b=BANK[u],m=analyse(s,b);
  const cols=['Lớp','Unit','STT','Giờ A','A /5','Đáp án A','Thời điểm tự sửa','Từ','Dấu hiệu','Câu tự sửa','Giờ B','B /5','Đáp án B','Ngày','Đúng 7–10 ngày','Giờ viết','Câu mới','Điểm viết /2','Giờ chấm',...b.words];
  const rows=Array.from({length:s.size},(_,i)=>{const r=s.rows[i+1]||{};return [c,u,num(i+1),fmt(r.A?.t),r.A?.score,r.A?.ans,fmt(r.S?.t),r.S?.word,r.S?.clue,r.S?.sentence,fmt(r.B?.t),r.B?.score,r.B?.ans,r.B?m.delay(r).toFixed(2):'',r.B?m.delay(r)>=7&&m.delay(r)<=10?'Có':'Không':'',fmt(r.W?.t),r.W?.sentence,r.G?.val,fmt(r.G?.t),...b.words.map((_,j)=>['A','B'].filter(k=>r[k]).map(k=>{const p=k==='A'?j:b.order.indexOf(j+1);return k+' '+(b[k][p][2]===r[k].ans[p]?'đúng':'sai')}).join(' → '))]});
  csv('TuVung_'+c+'_U'+u,[cols,...rows]);
 }
 async function act(a){
   if(busy)return;
   if(a==='close')return d.close();
   if(a==='csv')return exportCsv();
   if(a==='print'){codes=false;detail=0;filter='all';paint();return window.print()}
   if(a==='listen'){if(!window.speechSynthesis)return msg('Máy này chưa hỗ trợ giọng đọc.');const z=new SpeechSynthesisUtterance($('[name=word]').value);z.lang='en-GB';z.rate=.84;speechSynthesis.cancel();speechSynthesis.speak(z);return}
   if(a==='copy'){if(!await io.copy(share()))prompt('Sao chép đường dẫn',share());else msg('Đã chép link chung của lớp. Gửi mã riêng từng em.');return}
   msg('Đang xử lý…');busy=true;page.inert=true;
   try{
    if(a==='exit'){if(student?.open)try{sessionStorage.removeItem(key())}catch{};return d.close()}if(a==='leave')return d.close();
    if(a==='demo'){demo=true;log=[];all=null;review=null;codes=false;detail=0;filter='all';log.push({u,c,k:'start',size:3,fp:fingerprint(roster()),t:Date.now()})}
    if(a==='student'){if(!all[c])throw Error('Mở A cho lớp thử trước.');asStudent=true;n=1;pin='DEMO';student=null}
    if(a==='teacher'){asStudent=false;student=null}
    if(a==='enter'){if($('#vlink'))parse($('#vlink').value.trim());n=+$('#number').value;pin=$('#pin').value.trim().toUpperCase()}
    if(asStudent){
     if(a==='submit'){
      const data=Object.fromEntries(new FormData($('form'))),k=student.stage,id=key();
      if(k==='A'||k==='B')data.ans=[0,1,2,3,4].map(i=>data['q'+i]).join('');
      student=await ask(k,data);try{sessionStorage.removeItem(id)}catch{}
     }else student=await ask('read');
    }else if(a==='review'){codes=false;detail=0;paint();review=await ask('review')}
    else{
     review=null;
     let cmd='board',data={};
     if(a.startsWith('class')||a==='change'){
       u=+$('#vu').value;c=a==='change'?$('#vc').value:a.slice(5);filter='all';detail=0;codes=false;all=null;paint()
     }
     if(a==='start'){data={size:+$('#size').value,fp:fingerprint(roster())};if(!demo&&!confirm('Mở Unit '+u+' cho '+c+' với '+data.size+' học sinh? Sĩ số và thứ tự sẽ được cố định.'))return;cmd='start'}
     if(a.startsWith('phase')){cmd='phase';data={val:a.slice(5),version:all[c].version};if(!demo&&!confirm('Chuyển '+c+' sang '+phase[data.val]+'?'))return}
     if(a.startsWith('detail')){detail=+a.slice(6)===detail?0:+a.slice(6);paint();return}
     if(a.startsWith('grade')){cmd='grade';data={val:+a.slice(5),n:detail,last:all[c].rows[detail].G?.t||0}}
     codes=a==='codes'&&!codes;
     all=(await ask(cmd,{...data,codes})).all;
    }
    paint();if(a==='submit')warn=demo?'Đã nhận trong bản thử.':'Máy chủ đã xác nhận bài nộp.';
   }catch(e){warn=String(e.message||e);if(warn.includes('Failed to fetch'))warn='Chưa có xác nhận. Giữ nguyên bài, kiểm tra mạng và thử lại.';if(!navigator.onLine)warn='Đang ngoại tuyến. Giữ bản nháp trên tab này và thử lại khi có mạng.'}
   finally{busy=false;page.inert=false;msg(warn);warn=''}
 }
 d.onclick=e=>{const t=e.target.closest('[data-v]');if(t)act(t.dataset.v)};
 d.oninput=save;d.onchange=e=>{if(e.target.matches('#vu,#vc'))act('change');if(e.target.name==='word')card();if(e.target.id==='filter'){filter=e.target.value;detail=0;paint();$('#filter').scrollIntoView({block:'center'})}};
 d.onsubmit=e=>{e.preventDefault();act('submit')};paint();msg(warn);warn='';
}
window.ELS_V16={open};
function auto(){if(location.hash.includes('v16=')&&window.ELS_BRIDGE?.ROLE!=='teacher')open()}
window.addEventListener('load',()=>setTimeout(auto,320));window.addEventListener('hashchange',()=>{if(location.hash.includes('v16=')){const old=document.querySelector('#v16');if(old){old.close();old.remove()}auto()}});
})();
