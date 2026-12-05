window.ELS_MODULES={};window.ELS_TEMPLATES=new Proxy({},{get:(_,k)=>window.ELS_MODULES[window.ELS_ACTIVE_UNIT]?.[k]});
window.ELS_FILL_NATIVE=(T,blocks)=>T.native.replace(/@@BLOCK:([^@]+)@@/g,(_,id)=>JSON.stringify(blocks[id]||{}).replace(/</g,'\\u003c'));
let loadSerial=0;
window.ELS_LOAD_LESSON=async(frame,url)=>{const request=++loadSerial;const match=url.match(/(?:unit|review)(\d+)\.html/),review=/review\d+\.html/.test(url),id=review?12+Number(match[1]):Number(match[1]);window.ELS_ACTIVE_UNIT=id;const hash=url.slice(url.indexOf('#')+1);frame.removeAttribute('src');
 if(!window.ELS_MODULES[id]){frame.srcdoc='<html lang="vi"><body style="font:20px system-ui;padding:30px">Đang mở nội dung tiết học…</body></html>';await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='modules/'+(review?'review':'unit')+match[1]+'.js';s.onload=resolve;s.onerror=()=>{frame.srcdoc='<p>Không tìm thấy tệp bài học. Hãy giải nén đầy đủ thư mục he_thong rồi mở index.html.</p>';reject(Error('Thiếu tệp bài học'))};document.head.append(s)})}
 if(request!==loadSerial)return;const T=window.ELS_MODULES[id],lead='<script>window.ELS_EXPORT_HASH='+JSON.stringify(hash)+';<\/script>';const isStudent=new URLSearchParams(hash).get('audience')==='student';frame.srcdoc=window.ELS_FILL_NATIVE({...T,native:isStudent?T.native:T.nativeTeacher},T.assets).replace('<head>','<head>'+lead);
};
