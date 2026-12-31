/* English Learning Studio 7 · v16.3. WebRTC is only started by an explicit pairing action.
   The 256-bit key stays in the QR fragment. Only an opaque channel ID is shared with the selected transport.
   After confirmation, packets can also carry an encrypted miniature of the student lesson frame. */
(()=>{
'use strict';
const D=document,by=id=>D.getElementById(id),enc=new TextEncoder(),dec=new TextDecoder();
const random=n=>crypto.getRandomValues(new Uint8Array(n));
const b64=a=>btoa(String.fromCharCode(...a)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const bytes=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
const hex=a=>Array.from(a,n=>n.toString(16).padStart(2,'0')).join('');
const validKey=s=>/^[A-Za-z0-9_-]{43}$/.test(s);
let library;
function loadPeer(){
 if(!window.isSecureContext||!crypto.subtle||!window.RTCPeerConnection)throw Error('Hãy mở website HTTPS bằng Chrome, Edge hoặc Safari.');
 if(window.Peer)return Promise.resolve();
 if(!library)library=new Promise((ok,fail)=>{
   const tag=D.createElement('script');tag.src='peer-1.5.5.min.js';tag.onload=ok;
   tag.onerror=()=>{library=null;fail(Error('Không tải được thành phần ghép đôi. Kiểm tra mạng và tải lại trang.'))};
   D.head.append(tag);
 });
 return library;
}
async function session(secret,host){
 if(!validKey(secret))throw Error('Mã không hợp lệ. Hãy quét lại mã trên laptop.');
 const raw=bytes(secret);
 const id='els7-'+hex(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)).slice(0,18));
 const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
 const build=(iv,fromHost)=>({name:'AES-GCM',iv,additionalData:enc.encode(fromHost?'ELS7-host-v1':'ELS7-mobile-v1')});
 let seq=0,last=0;
 return {id,async seal(data){
   const iv=random(12),message=enc.encode(JSON.stringify({seq:++seq,data}));
   const buf=await crypto.subtle.encrypt(build(iv,host),key,message);
   return b64(iv)+b64(new Uint8Array(buf));
 },async open(packet){
   if(typeof packet!=='string'||packet.length>16384||packet.length<40)throw Error('invalid');
   const buf=await crypto.subtle.decrypt(build(bytes(packet.slice(0,16)),!host),key,bytes(packet.slice(16)));
   const msg=JSON.parse(dec.decode(buf));
   if(!Number.isSafeInteger(msg.seq)||msg.seq<=last||!msg.data)throw Error('stale');
   last=msg.seq;return msg.data;
 }};
}
// No queued classroom commands across connections. A slow or lost link retires the QR.
function connect(secret,host,handlers,relay=false){
 let peer,conn,channel,closed=false,verified=false,previous=Date.now(),opened=false;
 let phase='signal',since=Date.now();
 const expiry=Date.now()+120000,limit=Date.now()+90*60000;
 const expired='Mã ghép đôi đã hết hạn. Hãy tạo mã mới trên laptop và quét lại.';
 const signalling='Không liên lạc được với dịch vụ ghép đôi. Kiểm tra Internet trên cả hai máy, thử mạng khác rồi tạo mã QR mới.';
 const direct='Chưa mở được đường truyền trực tiếp. Chọn QR dự phòng · 5G trên laptop và quét mã mới.';
 const relayError='Không mở được kênh dự phòng. Kiểm tra Internet trên cả hai máy rồi tạo mã mới hoặc thử kết nối trực tiếp.';
 const relayLost='Mất liên lạc với thiết bị kia. Giữ cả hai trang mở và tạo QR dự phòng mới trên laptop.';
 const missing='Không tìm thấy laptop. Giữ cửa sổ ghép đôi trên laptop mở và quét mã mới bằng camera, sau đó mở trong Safari hoặc Chrome.';
 function stage(name){phase=name;since=Date.now();handlers.progress?.(name)}
 let out=Promise.resolve(),input=Promise.resolve();
 const network='Mất kết nối. Laptop vẫn hoạt động. Hãy tạo mã mới trên laptop và quét lại.';
 const fail=()=>stop(relay?(opened?relayLost:relayError):opened?network:phase==='link'?direct:signalling);
 function stop(reason){
   if(closed)return;
   closed=true;clearInterval(pulse);
   window.removeEventListener('pagehide',fail);
   try{conn?.close()}catch{}try{peer?.destroy()}catch{}
   handlers.end(reason||'Đã ngắt điều khiển.');
 }
 function send(data){
   if(closed||!conn?.open)return;
   return out=out.then(async()=>{
     const packet=await channel.seal(data);
     if(!closed&&conn.open)conn.send(packet);
   }).catch(fail);
 }
 const api={send,stop,confirm(){verified=true;previous=Date.now()},get active(){return !closed}};
 function receive(packet){
   input=input.then(async()=>{
     if(closed)return;
     const m=await channel.open(packet);
     if(closed)return;
     if(!verified&&Date.now()>expiry)return stop(expired);
     if(Date.now()>limit)return stop('Đã hết phiên 90 phút. Hãy ghép lại nếu cần.');
     previous=Date.now();
     if(m.type==='bye')return stop('Thiết bị kia đã ngắt kết nối.');
     if(relay&&host&&!opened){
       if(m.type!=='hello')return;
       opened=true;
     }
     if(m.type!=='ping')await handlers.receive(m,api);
   }).catch(fail);
 }
 // Opt-in transport. The QR fragment is never part of the socket URL.
 // Only the encrypted payload goes on the wire. Never queue commands for reconnection.
 function openRelay(){
   const socket=new window.WebSocket('wss://router.metapage.io/'+channel.id);
   conn={
     get open(){return socket.readyState===1},
     send(packet){
       if(socket.bufferedAmount>262144)return fail();
       socket.send('E7.'+packet);
     },
     close(){socket.close()}
   };
   socket.onerror=socket.onclose=fail;
   socket.onmessage=e=>{
     if(closed||typeof e.data!=='string'||!e.data.startsWith('E7.')||e.data.length>16387)return;
     receive(e.data.slice(3));
   };
   socket.onopen=()=>{
     if(closed)return;
     if(Date.now()>expiry)return stop(expired);
     if(host){stage('waiting');handlers.show();return}
     opened=true;previous=Date.now();handlers.ready(api);
   };
 }
 function wire(c){
   if(!c)return stop(direct);
   if(closed||conn||c.serialization!=='json'){c.close();return}
   conn=c;
   if(Date.now()>expiry)return stop(expired);
   // Waiting for the teacher to scan is separate from negotiating a data channel.
   stage('link');
   c.on('error',fail);c.on('close',fail);
   c.on('data',receive);
   function onOpen(){
     if(closed||opened)return;
     if(Date.now()>expiry)return stop(expired);
     opened=true;previous=Date.now();handlers.ready(api);
   }
   c.on('open',onOpen);
   if(c.open)onOpen();
 }
 const pulse=setInterval(()=>{
   const now=Date.now();
   if(!verified&&now>expiry)return stop(expired);
   if(now>limit)return stop('Đã hết phiên 90 phút. Hãy ghép lại nếu cần.');
   if(relay&&!opened&&phase==='signal'&&now-since>15000)return stop(relayError);
   if(!opened&&phase==='signal'&&now-since>24000){if(!window.Peer)library=null;return stop(signalling)}
   if(!opened&&phase==='link'&&now-since>30000)return stop(direct);
   if(opened&&now-previous>13000)return fail();
   if(opened)send({type:'ping'});
   handlers.tick?.(api,verified);
 },1600);
 window.addEventListener('pagehide',fail);
 (async()=>{
   if(relay){
     if(!window.isSecureContext||!crypto.subtle||!window.WebSocket)return stop('Mở Hub 7 trên trang HTTPS bằng Chrome hoặc Safari.');
     channel=await session(secret,host);
     if(!closed)openRelay();
     return;
   }
   await loadPeer();channel=await session(secret,host);
   if(closed)return;
   peer=new window.Peer(host?channel.id:'elsphone-'+hex(random(18)),{secure:true,debug:0});
   peer.on('error',err=>{
     if(opened)return;
     if(err?.type==='peer-unavailable')return stop(missing);
     if(err?.type==='browser-incompatible')return stop('Hãy quét mã mới và mở bằng Chrome hoặc Safari trên điện thoại.');
     stop(err?.type==='webrtc'?direct:signalling);
   });
   peer.on('disconnected',()=>{if(!opened)stop(signalling)});
   peer.on('connection',c=>{if(host)wire(c);else c.close()});
   peer.on('open',()=>{
     if(closed||conn)return;
     if(host){stage('waiting');handlers.show();return}
     try{wire(peer.connect(channel.id,{reliable:true,serialization:'json'}))}catch{stop(direct)}
   });
 })().catch(e=>stop(relay?relayError:(e.message||network)));
 return api;
}
const replies=['Đúng','Chưa đầy đủ','Chưa đúng','Chưa trả lời'];
const participation=['Chủ động','Hợp tác','Cần khuyến khích','Cần nhắc nhở'];
const steps=['Warm-up','Explore','Practice','Application','Wrap-up'];
function button(text,fn,kind=''){
 const b=D.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;b.className=kind;return b;
}
// Rasterise the sanitised student frame only. No desktop capture, source markup or external resources.
async function tvImage(v){
 const {doc,w,h,k,x,y,crop}=v,a=doc.defaultView;
 const page=doc.documentElement.cloneNode(true);
 for(const n of page.querySelectorAll('script,iframe,dialog,[data-private],object,embed,video,audio,link,base,meta'))n.remove();
 // Preserve sticky bars at their actual on-screen positions after scrolling.
 if(a.scrollY||a.scrollX){
   const nodes=doc.body.querySelectorAll('*'),copies=page.querySelectorAll('body *');
   for(let i=0;i<nodes.length;i++){
     const o=nodes[i],e=copies[i];
     if(!e||!o.getClientRects().length||a.getComputedStyle(o).position!=='sticky')continue;
     const actual=o.getBoundingClientRect(),original=o.getAttribute('style');
     let natural;
     try{o.style.setProperty('position','static','important');natural=o.getBoundingClientRect()}
     finally{if(original===null)o.removeAttribute('style');else o.setAttribute('style',original)}
     e.style.setProperty('position','relative','important');
     e.style.setProperty('top',(actual.top-natural.top)+'px','important');
     e.style.setProperty('left',(actual.left-natural.left)+'px','important');
   }
 }
 const src=doc.querySelectorAll('input,textarea,select,canvas,img');
 page.querySelectorAll('input,textarea,select,canvas,img').forEach((e,i)=>{
   const o=src[i];if(!o||o.tagName!==e.tagName)return;
   if(e.tagName==='IMG'&&/^data:image\//i.test(e.src)){e.removeAttribute('loading');return}
   if(e.tagName==='IMG'||e.tagName==='CANVAS'){
     const r=o.getBoundingClientRect(),pic=page.ownerDocument.createElement('img');
     pic.style.cssText='width:'+r.width+'px;height:'+r.height+'px';
     try{
       if(r.width&&r.height){
         const c=D.createElement('canvas');c.width=Math.min(800,Math.ceil(r.width));c.height=Math.min(800,Math.ceil(r.height));
         c.getContext('2d').drawImage(o,0,0,c.width,c.height);pic.src=c.toDataURL('image/png');
       }
     }catch{}
     e.replaceWith(pic);
   }else if(e.tagName==='SELECT'){for(let j=0;j<e.options.length;j++)e.options[j].toggleAttribute('selected',o.selectedIndex===j)}
   else if(e.tagName==='TEXTAREA')e.textContent=o.value;
   else{e.setAttribute('value',o.value);e.toggleAttribute('checked',o.checked)}
 });
 const style=doc.createElement('style');
 style.textContent='html{overflow:hidden!important}*{animation:none!important;transition:none!important}';
 page.querySelector('head').append(style);
 const inner=new XMLSerializer().serializeToString(page);
 const xml='<svg xmlns="http://www.w3.org/2000/svg" width="'+a.innerWidth+'" height="'+a.innerHeight+'"><foreignObject x="'+(-a.scrollX)+'" y="'+(-a.scrollY)+'" width="'+a.innerWidth+'" height="'+Math.max(a.innerHeight,doc.scrollingElement.scrollHeight)+'">'+inner+'</foreignObject></svg>';
 const image=new Image();
 image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml);
 await image.decode();
 const c=D.createElement('canvas'),q=Math.min(864/w,760/h,1);
 c.width=Math.round(w*q);c.height=Math.round(h*q);
 const ctx=c.getContext('2d');ctx.scale(q,q);ctx.fillStyle='#152b33';ctx.fillRect(0,0,w,h);
 if(v.lens){ctx.scale(v.lens.z,v.lens.z);ctx.translate(-w*v.lens.x,-h*v.lens.y)}
 if(crop){ctx.beginPath();ctx.rect(x+crop.x*k,y+crop.y*k,crop.w*k,crop.h*k);ctx.clip()}
 ctx.fillStyle='#fffefa';ctx.fillRect(x,y,image.width*k,image.height*k);
 ctx.drawImage(image,x,y,image.width*k,image.height*k);
 let url=c.toDataURL('image/webp',.82);
 if(!url.startsWith('data:image/webp;')||url.length>115000)url=c.toDataURL('image/jpeg',.60);
 if(url.length>180000)url=c.toDataURL('image/jpeg',.32);
 if(url.length>180000)throw Error('size');
 return url;
}

function mount(host){
 if(D.body.dataset.audience!=='teacher'||!by('ep-tools')||by('ep-phone'))return;
 let link=null,dialog=null;
 const trigger=button('Điện thoại',show);trigger.id='ep-phone';
 by('ep-stop').before(trigger);
 function close(){dialog?.close();dialog?.remove();dialog=null}
 function stop(reason){link?.stop(reason);close()}
 function show(){
   if(!host.active())return;
   if(dialog)return;
   dialog=D.createElement('dialog');
   dialog.style.cssText='box-sizing:border-box;width:min(440px,94vw);max-height:90dvh;overflow:auto;background:white;color:#133e3b;padding:21px;border:1px solid #cee6df;border-radius:20px;text-align:center;font:16px/1.45 system-ui';
   D.body.append(dialog);
   dialog.addEventListener('cancel',e=>{e.preventDefault();if(link&&!link.paired)stop();else close()});
   dialog.showModal();
   if(link?.paired)return panel('Điện thoại đang điều khiển','Cô có thể ngắt ngay ở đây. Kết thúc chiếu cũng sẽ ngắt kết nối.',button('Tiếp tục dạy',close),button('Ngắt kết nối',()=>stop()));
   panel('Điều khiển bằng điện thoại','Chỉ hiện mã trên laptop riêng. Tạo mã QR để nối trực tiếp qua PeerJS (WebRTC). Nếu dùng 5G hoặc kết nối bị kẹt, chọn QR dự phòng. Sau khi xác nhận, điện thoại sẽ nhận ảnh thu nhỏ của bài chiếu.',button('Tạo mã QR',()=>pair(false),'primary'),backup(),button('Đóng',close));
 }
 function panel(title,text,...items){
   if(!dialog)return;
   const h=D.createElement('h2'),p=D.createElement('p');
   h.textContent=title;h.style.cssText='font-size:21px;margin:0';p.textContent=text;
   for(const el of items)el.style.margin='5px';
   dialog.replaceChildren(h,p,...items);
 }
 function backup(){
   return button('QR dự phòng · 5G',()=>{
     if(!host.active()||link)return;
     panel('Kết nối dự phòng','Dùng khi hai máy khó kết nối trực tiếp. Dịch vụ công cộng Metapage nhận địa chỉ IP và chuyển tiếp các gói đã mã hoá. Ảnh bài chiếu được mã hoá. Bảng gọi tên và sổ lớp ở lại laptop. Giữ kín mã QR, chỉ quét trên một điện thoại.',
       button('Tạo QR dự phòng',()=>pair(true),'primary'),button('Đóng',close));
   });
 }
 function pair(relay){
   if(!host.active()||link)return;
   if(!window.crypto?.getRandomValues)return panel('Cần kết nối an toàn','Mở trang giáo viên trên website chính thức.',button('Đóng',close));
   if(window.screen.isExtended===false&&!confirm('Máy chưa nhận diện màn hình mở rộng. Chỉ tiếp tục nếu học sinh không thấy màn hình laptop.'))return;
   const secret=b64(random(32)),cancel=button('Hủy ghép đôi',()=>stop());
   const base=location.protocol==='https:'?new URL('remote.html',location.href).href:'https://dophuc2407.github.io/english7/he_thong/remote.html';
   const sid=host.owner(),until=Date.now()+120000;
   let challenge='',last=0,paused=false,snapshot='',ticket='',stamp=0;
   let previousTicket='',oldUntil=0;
   const safe=()=>host.active()&&sid===host.owner();
   // Preview only after consent. Ignore stale renders and throttle the encrypted chunks.
   let lastImage='',captureTimer=0,busy=false,previewEnabled=false;
   async function preview(api){
     if(!previewEnabled||!api.paired||!api.active||busy||!safe())return;
     const f=host.audienceFrame?.();
     if(!f){lastImage='';return}
     if(lastImage===f.id)return;
     busy=true;
     const valid=()=>api.active&&safe()&&host.audienceFrame()?.id===f.id;
     try{
       const url=await tvImage(f);
       if(!valid())return;
       const total=Math.ceil(url.length/8500),mode=host.status().mode;
       for(let i=0;i<total;i++){
         if(!valid())return;
         await api.send({type:'frame',id:f.id,i,total,data:url.slice(i*8500,(i+1)*8500),lens:f.lens,mode});
         if(i+1<total)await new Promise(ok=>setTimeout(ok,18));
       }
       lastImage=f.id;
     }catch{if(valid()){lastImage=f.id;api.send({type:'frameError'})}}
     finally{busy=false}
   }
   function state(api,ack=0,note=''){
     if(!safe())return stop('Đã ngắt khi đổi lớp hoặc kết thúc chiếu.');
     const info=host.status();
     const rev=JSON.stringify([info.unit,info.lesson,info.stage,info.tab,info.pick,info.mode,info.ready]);
     if(snapshot!==rev||!ticket||Date.now()-stamp>5500){
       previousTicket=snapshot===rev?ticket:'';oldUntil=stamp+7500;
       ticket=b64(random(12));stamp=Date.now();snapshot=rev;
     }
     info.preview=typeof host.audienceFrame==='function';
     api.send({type:'state',info,ticket,ack,note});
   }
   panel('Đang tạo mã…','Giữ cửa sổ này mở.',cancel);
   link=connect(secret,true,{
     show(){
       if(!safe())return stop();
       const canvas=D.createElement('canvas');
       canvas.style.cssText='display:block;background:white;padding:10px;width:min(280px,70vw);max-width:100%;height:auto;margin:auto';
       window.ELS_DRAW_QR(canvas,base+(relay?'#r.':'#')+secret,360);
       panel(relay?'QR dự phòng · 5G':'Quét bằng camera điện thoại','Mã dùng một lần, có hiệu lực 2 phút. Trên điện thoại, bấm Kết nối.',canvas,cancel);
       canvas.style.margin='auto';
     },
     progress(name){if(name==='link')panel('Điện thoại đang kết nối','Giữ hai màn hình mở. Khi mã hiện ra, hãy so sánh bốn chữ số.',cancel)},
     ready(){panel('Đã nhận kết nối','Đang kiểm tra mã ghép đôi…',cancel)},
     tick(api,paired){
       if(!safe())return stop();
       if(paired&&!paused)state(api);
     },
     async receive(m,api){
       if(!safe())return stop();
       if(!api.paired){
         if(challenge||m.type!=='hello'||!/^\d{4}$/.test(m.code))return stop();
         challenge=m.code;
         panel('Xác nhận mã '+challenge,'Chỉ cho phép khi điện thoại của cô hiện đúng bốn số này.',
           button('Đúng mã · Cho phép',()=>{
             if(!api.active||!safe()||Date.now()>until)return stop('Mã đã hết hạn.');
             api.confirm();api.paired=true;close();trigger.textContent='● Điện thoại';state(api);
           },'primary'),cancel);
         return;
       }
       if(m.type==='preview'&&host.audienceFrame){
         lastImage='';
         if(!previewEnabled){
           previewEnabled=true;
           captureTimer=setInterval(()=>preview(api),480);
         }
         preview(api);return;
       }
       if(m.type!=='cmd'||!Number.isSafeInteger(m.id)||m.id<=last||typeof m.action!=='string')return;
       last=m.id;paused=true;
       const now=Date.now();
       let note='Bài đã thay đổi. Kiểm tra lại rồi bấm lại.';
       const info=host.status(),rev=JSON.stringify([info.unit,info.lesson,info.stage,info.tab,info.pick,info.mode,info.ready]);
       if((!relay&&m.action==='cover')||(rev===snapshot&&ticket&&((m.ticket===ticket&&now-stamp<7500)||(m.ticket===previousTicket&&previousTicket&&now<oldUntil)))){
         try{note=await host.execute(m.action,m.value,info)||''}catch{note='Không thực hiện được. Kiểm tra trên laptop.'}
       }
       paused=false;
       if(api.active)state(api,m.id,note);
     },
     end(message){
       clearInterval(captureTimer);previewEnabled=false;
       const paired=link?.paired;
       link=null;trigger.textContent='Điện thoại';host.clear();
       if(!host.active()||paired||!dialog){close();if(host.active())window.ELS_TOAST(message,'info',3800);return}
       panel('Ghép đôi đã dừng',message,button('Tạo mã mới',()=>pair(false),'primary'),backup(),button('Đóng',close));
     }
   },relay);
 }
 return {stop};
}
function phone(){
 let secret=location.hash.slice(1),link,info,ticket='',n=0,pending=0,sentAt=0,last=0,noteTimer;
 const relay=secret.startsWith('r.');
 if(secret)history.replaceState(null,'',location.pathname);
 if(relay)secret=secret.slice(2);
 const label=(k,v)=>by(k).textContent=v;
 const hide=(k,v)=>by(k).hidden=v;
 const cmd=(name,value)=>{
   if(!link?.active||!info||!ticket)return;
   if(pending&&name!=='cover')return notify('Đang chờ laptop…');
   if(Date.now()-last>5200)return notify('Chờ kết nối lại. Lệnh chưa gửi.');
   if(!info.ready&&name!=='cover')return notify('Chờ mở bài hoặc đóng hộp thoại trên laptop.');
   pending=++n;sentAt=Date.now();link.send({type:'cmd',id:n,ticket,action:name,value});
 };
 function notify(t){
   clearTimeout(noteTimer);label('notice',t);
   noteTimer=setTimeout(()=>label('notice',''),3800);
 }
 const choices={reply:-1,part:-1};
 function choose(key,i){
   choices[key]=i;
   Array.from(by(key).children).forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
   by('save').disabled=choices.reply<0&&choices.part<0;
 }
 for(const [k,list] of Object.entries({reply:replies,part:participation})){
   list.forEach((v,i)=>by(k).append(button(v,()=>choose(k,choices[k]===i?-1:i))));
 }
 for(const t of [30,60,120,180,300])by('times').append(button(t<60?t+' giây':t/60+' phút',()=>cmd('timer',t)));
 for(const b of D.querySelectorAll('[data-cmd]'))b.onclick=()=>cmd(b.dataset.cmd);
 steps.forEach((v,i)=>by('step').add(new Option((i+1)+'. '+v,i)));
 by('step').onchange=e=>{const stage=+e.target.value;if(info)e.target.value=String(info.stage);cmd('stage',stage)};
 by('cover').onclick=()=>cmd('cover');
 by('live').onclick=()=>info&&cmd(info.mode==='live'?'hold':'live');
 by('play').onclick=()=>cmd('play',+by('audio').value);
 by('reveal').onclick=()=>cmd('answer',+by('answer').value);
 by('pick').onclick=()=>{
   if(!info)return;
   if(info.pick&&!confirm('Gọi em khác và bỏ lượt chưa lưu?'))return;
   cmd('pick');
 };
 by('save').onclick=()=>info&&cmd('save',{...choices,pick:info.pick});
 by('locate').onclick=()=>cmd('locate',+by('question').value);
 by('mark').onclick=()=>cmd('mark',+by('question').value);
 function change(delta){
   if(!info)return;
   const name=delta===1?info.next:info.prev;
   if(name&&confirm('Chuyển sang '+name+'? Màn hình sẽ được che.'+(info.pick?' Lượt gọi chưa lưu sẽ bị bỏ.':'')))cmd('lesson',delta);
 }
 by('before').onclick=()=>change(-1);by('after').onclick=()=>change(1);
 function options(id,count,prefix,auto,reset){
   const sel=by(id);
   if(!reset&&sel.dataset.count===String(count))return;
   sel.dataset.count=count;sel.replaceChildren();
   if(!count)sel.add(new Option('Chưa có trong hoạt động này',-1));
   else{
     if(auto)sel.add(new Option(auto,-1));
     for(let i=0;i<count;i++)sel.add(new Option(prefix+(i+1),i));
   }
   sel.disabled=!count;
 }
 const panel=by('watch'),port=by('viewport'),shot=by('tvShot'),box=by('selection');
 let frame=null,buffer=null,drag=null,viewKey='',serial=0;
 function clearFrame(text){
   if(!panel)return;
   frame=buffer=drag=null;serial++;
   hide('tvShot',true);shot.removeAttribute('src');hide('selection',true);
   label('waiting',text);hide('waiting',false);port.classList.remove('interactive');
 }
 function controls(){
   if(!panel||!info)return;
   const live=info.mode==='live',ok=live&&info.ready&&frame&&frame.mode==='live'&&!pending&&Date.now()-last<=5200;
   port.classList.toggle('interactive',!!ok);
   const z=frame?.lens.z||1;
   by('less').disabled=!ok||z<=1;
   by('moreZoom').disabled=!ok||z>=4;
   by('fitTV').disabled=!live||!info.ready||!!pending;
   by('reloadFrame').disabled=info.mode==='cover'||!!pending;
   label('factor',info.mode==='cover'?'Đang che':info.mode==='hold'?'Giữ hình':z>1?'×'+Number(z.toFixed(2)):info.zoom?'Đã phóng':'Toàn cảnh');
   label('hint',!live?(info.mode==='hold'?'Bỏ giữ hình để chỉnh vùng chiếu':'Bấm Chiếu bài để xem nội dung'):z>1?'Kéo để di chuyển · Chạm để phóng tiếp':'Chạm để phóng · Kéo để khoanh vùng');
 }
 function receiveFrame(m){
   if(!panel||!info||info.mode==='cover')return;
   if(m.type==='frameError'){clearFrame('Chưa lấy được hình. Bấm ↻ để thử lại.');controls();return}
   if(m.mode!==info.mode||!Number.isInteger(m.total)||m.total<1||m.total>22||typeof m.data!=='string'||m.data.length>8500)return;
   if(m.i===0)buffer={id:m.id,parts:[]};
   if(!buffer||m.id!==buffer.id||buffer.parts.length!==m.i)return;
   buffer.parts.push(m.data);
   if(buffer.parts.length!==m.total)return;
   const url=buffer.parts.join('');buffer=null;
   if(!/^data:image\/(webp|jpeg);base64,[a-zA-Z0-9+/=]+$/.test(url))return;
   const tmp=new Image(),token=++serial;
   tmp.onload=()=>{
     if(token!==serial||!info||info.mode!==m.mode)return;
     frame={id:m.id,lens:m.lens,mode:m.mode};drag=null;hide('selection',true);
     port.style.aspectRatio=tmp.width+'/'+tmp.height;shot.src=url;
     hide('tvShot',false);hide('waiting',true);controls();
   };
   tmp.onerror=()=>{if(token===serial){clearFrame('Không đọc được ảnh. Bấm ↻ để thử lại.');controls()}};
   tmp.src=url;
 }
 if(panel){
   const clamp=x=>Math.max(0,Math.min(1,x));
   const point=e=>{const r=port.getBoundingClientRect();return {x:clamp((e.clientX-r.left)/r.width),y:clamp((e.clientY-r.top)/r.height)}};
   const focus=(x,y,z)=>{
     if(!frame||!port.classList.contains('interactive'))return;
     cmd('focusTV',{id:frame.id,x:clamp(x),y:clamp(y),z:Math.max(1,Math.min(4,z))});controls();
   };
   const scale=d=>{if(frame){const {x,y,z}=frame.lens;focus(x+.5/z,y+.5/z,z+d)}};
   by('less').onclick=()=>scale(-.5);by('moreZoom').onclick=()=>scale(.5);
   by('fitTV').onclick=()=>cmd('focusTV',{reset:true});
   by('reloadFrame').onclick=()=>{link?.send({type:'preview'});notify('Đang lấy lại hình…')};
   port.onpointerdown=e=>{
     if(!e.isPrimary||!frame||!port.classList.contains('interactive'))return;
     port.setPointerCapture(e.pointerId);drag={...point(e),pointer:e.pointerId};
   };
   port.onpointermove=e=>{
     if(!drag||drag.pointer!==e.pointerId||frame.lens.z>1)return;
     const p=point(e);
     Object.assign(box.style,{left:100*Math.min(p.x,drag.x)+'%',top:100*Math.min(p.y,drag.y)+'%',width:100*Math.abs(p.x-drag.x)+'%',height:100*Math.abs(p.y-drag.y)+'%'});
     hide('selection',false);
   };
   port.onpointerup=e=>{
     if(!drag||drag.pointer!==e.pointerId)return;
     const p=point(e),dx=p.x-drag.x,dy=p.y-drag.y,{x,y,z}=frame.lens;
     const size=Math.max(Math.abs(dx),Math.abs(dy));
     drag=null;hide('selection',true);
     if(size<.04)focus(x+p.x/z,y+p.y/z,z*2);
     else if(z>1)focus(x+(.5-dx)/z,y+(.5-dy)/z,z);
     else focus(p.x-dx/2,p.y-dy/2,.96/size);
   };
   port.onlostpointercapture=port.onpointercancel=()=>{drag=null;hide('selection',true)};
 }
 function refresh(m){
   const x=m.info;
   const reset=['unit','lesson','stage','tab'].some(k=>info?.[k]!==x[k]);
   if(x.pick!==info?.pick){choose('reply',-1);choose('part',-1)}
   if(!info){hide('intro',true);hide('pad',false);link.confirm();label('pending','');secret=''}
   const first=!info;
   last=Date.now();info=x;ticket=m.ticket;
   if(panel){
     panel.hidden=!x.preview;by('zoom').hidden=!!x.preview;
     const key=x.mode==='hold'?'hold':JSON.stringify([x.mode,x.unit,x.lesson,x.stage,x.tab]);
     if(x.mode==='cover'||(key!==viewKey&&x.mode!=='hold'))clearFrame(x.mode==='cover'?'Màn hình lớp đang che':'Đang lấy hình…');
     if(x.preview&&(first||key!==viewKey)&&x.mode!=='cover')link.send({type:'preview'});
     viewKey=key;
   }
   if(m.ack===pending){pending=0;if(m.note)notify(m.note)}
   label('mode',({cover:'Đang che',live:'Đang chiếu',hold:'Đang giữ hình'})[x.mode]);
   if(reset){label('title',x.title);by('step').value=String(x.stage)}
   label('tab',x.tab>=0?'Hoạt động '+(x.tab+1)+' / '+x.tabs:'Bước '+(x.stage+1)+' / 5');
   label('classMode',x.real?'Dạy thật':'Không ghi sổ');
   label('live',x.mode==='live'?'Giữ hình':x.mode==='hold'?'Bỏ giữ hình':'Chiếu bài');
   by('cover').disabled=x.mode==='cover';by('zoom').disabled=x.mode!=='live';label('zoom',x.zoom?'Thu nhỏ':'Phóng to');
   options('audio',x.sounds,'Audio ',null,reset);hide('audio',x.sounds<2);
   label('play',x.playing?'Đang phát':x.sounds?'▶ Phát audio':'Không có audio');by('play').disabled=!x.sounds;
   options('answer',x.answers,'Đáp án / mẫu ','Tiếp theo trên màn hình',reset);hide('answer',x.answers<2);
   label('count',x.answers?x.opened+' / '+x.answers+' đã mở':'Chưa có ở mục này');
   by('hide').disabled=!x.opened;by('reveal').disabled=x.answers===x.opened;
   label('number',x.number?'Số thứ tự '+x.number:'Gọi học sinh');
   by('pick').disabled=!x.real||x.mode!=='live';
   label('pickerHelp',!x.real?'Gọi tên và ghi nhận chỉ dùng khi đang dạy thật.':x.mode!=='live'?'Chiếu bài để gọi tên.':'Theo thứ tự trong danh sách Gọi tên. Chỉ tên được chiếu, kết quả giữ riêng.');
   hide('record',!x.pick);label('clock',x.time);label('timerToggle',x.running?'Tạm dừng':'Tiếp tục');
   options('question',x.questions,'Câu ',null,reset);
   by('locate').disabled=!x.questions;by('mark').disabled=!x.questions||!x.real;
   by('before').disabled=!x.prev;by('after').disabled=!x.next;
   signal();
 }
 function signal(){
   if(!info)return;
   if(relay&&pending&&Date.now()-sentAt>8500)return link.stop('Laptop chưa xác nhận lệnh. Kiểm tra trên laptop trước khi ghép lại và thao tác tiếp.');
   const stale=Date.now()-last>5200;
   label('network',stale?'Đang mất tín hiệu':pending?'Đang gửi…':info.ready?(relay?'Đã nối · Dự phòng':'Đã kết nối'):'Chờ laptop');
   by('network').classList.toggle('off',stale);controls();
 }
 by('disconnect').onclick=()=>link?.stop();
 if(!validKey(secret)){
   if(secret)label('explain','Mã không hợp lệ. Hãy lấy mã mới trên laptop.');
   return;
 }
 hide('guide',true);hide('join',false);
 if(relay)label('headline','Kết nối dự phòng · 5G');
 label('explain',relay?'Chỉ tiếp tục nếu cô vừa chọn QR dự phòng trên laptop. Metapage chuyển tiếp các gói đã mã hoá và nhận địa chỉ IP.':'Chỉ kết nối nếu cô vừa quét mã từ laptop của mình.');
 by('join').onclick=()=>{
   hide('join',true);hide('disconnect',false);label('headline','Đang kết nối…');
   label('explain',relay?'Đang mở kênh dự phòng…':'Đang liên hệ dịch vụ ghép đôi…');
   const code=String(1000+crypto.getRandomValues(new Uint16Array(1))[0]%9000);
   link=connect(secret,false,{
     progress(name){if(name==='link')label('explain','Đang mở đường truyền tới laptop. Giữ trang này mở…')},
     ready(api){
       label('headline','Xác nhận trên laptop');label('explain','So sánh mã rồi bấm Đúng mã · Cho phép trên laptop.');label('pending',code);
       api.send({type:'hello',code});
     },
     receive(m){if(m.type==='state'&&m.info&&m.ticket)refresh(m);else if(m.type==='frame'||m.type==='frameError')receiveFrame(m)},
     tick:signal,
     end(reason){
       clearFrame('');info=null;ticket='';secret='';hide('intro',false);hide('guide',false);hide('pad',true);hide('disconnect',true);
       label('headline','Đã ngắt kết nối');label('pending','');label('explain',reason);
       window.scrollTo(0,0);
     }
   },relay);
 };
}
if(D.body.dataset.remote==='phone')phone();
else if(D.body.dataset.audience==='teacher')window.ELS_REMOTE=Object.freeze({mount});
})();
