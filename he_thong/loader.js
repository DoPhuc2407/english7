// Pages v15.9.1: reuse the existing audio and picture bundles. Apply the
// shared template changes synchronously before any lesson or export reads them.
// Standalone unit pages use the same loader. Already-current templates are left intact.
(function(){
 const edits=[
 "<!doctype html><html data-els-layout=\"unit3\" lang=\"en\"><head><script>window.ELS_TEACHER_SESSION=new URLSearchParams(window.ELS_EXPORT_HASH||location.hash.slice(1)).get(\"audience\")!==\"student\";</script><meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>English 7 · Review 1 · Units 1–3</title><style>\n",
 "function addLockButton(){if(D.getElementById('teacher-signout'))return;const b=D.createElement('button');b.id='teacher-signout';b.type='button';b.textContent='Khóa giao diện GV';b.style.cssText='position:fixed;bottom:12px;right:12px;z-index:9999;padding:9px 14px;border-radius:8px;background:#fff7e9;color:#364442;border:1px solid #b8c7c1';b.onclick=()=>{try{sessionStorage.removeItem(KEY);sessionStorage.removeItem('els7-canam-teacher-session-v6')}catch{}granted=false;window.ELS_TEACHER_AUTH=false;location.reload()};D.body.append(b)}\n",
 "window.addEventListener('message',ev=>{const m=ev.data;if(m?.channel!=='els7-teacher-gate')return;if(m.type==='request'&&granted&&!student&&!UNIT){const frame=D.getElementById('lesson-frame');if(ev.source===frame?.contentWindow)ev.source.postMessage({channel:'els7-teacher-gate',type:'approved'},'*')}if(m.type==='approved'&&UNIT&&ev.source===window.parent&&window.parent!==window){try{if(ev.origin===location.origin&&window.parent.ELS_TEACHER_AUTH===true&&window.parent.document.body.dataset.audience==='teacher')unlock(false)}catch{}}});\n",
 "<!doctype html><html data-els-layout=\"unit3\" lang=\"en\"><head><script>window.ELS_TEACHER_SESSION=new URLSearchParams(window.ELS_EXPORT_HASH||location.hash.slice(1)).get(\"audience\")!==\"student\";</script><meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>English 7 · Review 2 · Units 4–6</title><style>\n",
 "<html data-els-layout=\"unit3\" data-els-locked=\"true\" lang=\"en\"><head><script>window.ELS_TEACHER_SESSION=new URLSearchParams(window.ELS_EXPORT_HASH||location.hash.slice(1)).get(\"audience\")!==\"student\";</script>\n",
 "let teachingLesson=null;function resetTeachingLesson(){teachingLesson=state.lesson;}function render(){resetTeachingLesson();stop();document.body.dataset.view='lesson';document.body.classList.toggle('teacher',state.teacher);document.body.classList.toggle('student',!state.teacher);D.documentElement.style.setProperty('--lesson-font',state.font+'px');$('u12-mode').textContent=state.teacher?'Teacher View':'Student View';const header=e('header','','classroom-title'),copy=e('div');copy.append(e('p','ENGLISH 7 · UNIT 1 · '+('SGK pp. '+lessonMeta[state.lesson-1][2]),'eyebrow'),e('h1',lessonMeta[state.lesson-1][0]),e('p',lessonMeta[state.lesson-1][1]));const picker=e('label','Switch lesson','lesson-picker'),select=e('select');select.id='lessonPicker';lessonMeta.forEach(([name],i)=>{const o=e('option',(i<7?(i+1)+'. ':'')+name);o.value=String(i+1);select.append(o)});select.value=String(state.lesson);select.onchange=()=>{state.lesson=Number(select.value);state.stage=0;save();render();};picker.append(select);header.append(copy,picker);const shell=e('div','','classroom-shell'),rail=e('aside','','classroom-rail'),nav=e('nav','','lesson-mode-nav sequence-nav'),body=e('div','','classroom-content'),toolbar=e('div','','step-toolbar'),status=e('p','Stage '+(state.stage+1)+'/5 · '+stageNames[state.stage],'step-status'),actions=e('div','','row');stageNames.forEach((name,i)=>{const b=btn((i+1)+'. '+name,()=>{state.stage=i;save();render();window.scrollTo?.(0,0)},'choice');b.setAttribute('aria-pressed',String(i===state.stage));nav.append(b);});rail.append(nav,btn('← All Lessons',home,'outline-home'));const prev=btn('← Back',()=>{state.stage--;save();render()},'secondary'),next=btn(state.stage===4?'Lesson complete':'Next →',()=>{state.stage++;save();render()},'primary');prev.disabled=state.stage===0;next.disabled=state.stage===4;actions.append(prev,next);const tvPicker=e('select','','tv-stage-picker');tvPicker.id='tvStagePicker';tvPicker.setAttribute('aria-label','Choose lesson stage in TV Mode');stageNames.forEach((name,i)=>{const o=e('option',(i+1)+'. '+name);o.value=String(i);tvPicker.append(o)});tvPicker.value=String(state.stage);tvPicker.onchange=()=>{state.stage=Number(tvPicker.value);save();render();window.scrollTo?.(0,0)};toolbar.append(status,tvPicker,actions);const section=e('section');section.id=['stage-warmup','stage-discover','lesson-live','lesson-checkpoint','stage-wrapup'][state.stage];section.append(content(state.stage));body.append(toolbar,section);shell.append(rail,body);$('screen').replaceChildren(header,shell);requestAnimationFrame(offsets);}\n",
 "let teachingLesson=null;function resetTeachingLesson(){teachingLesson=state.lesson;}function render(){resetTeachingLesson();stop();document.body.dataset.view='lesson';document.body.classList.toggle('teacher',state.teacher);document.body.classList.toggle('student',!state.teacher);D.documentElement.style.setProperty('--lesson-font',state.font+'px');$('u12-mode').textContent=state.teacher?'Teacher View':'Student View';const header=e('header','','classroom-title'),copy=e('div');copy.append(e('p','ENGLISH 7 · UNIT 2 · '+('SGK pp. '+lessonMeta[state.lesson-1][2]),'eyebrow'),e('h1',lessonMeta[state.lesson-1][0]),e('p',lessonMeta[state.lesson-1][1]));const picker=e('label','Switch lesson','lesson-picker'),select=e('select');select.id='lessonPicker';lessonMeta.forEach(([name],i)=>{const o=e('option',(i<7?(i+1)+'. ':'')+name);o.value=String(i+1);select.append(o)});select.value=String(state.lesson);select.onchange=()=>{state.lesson=Number(select.value);state.stage=0;save();render();};picker.append(select);header.append(copy,picker);const shell=e('div','','classroom-shell'),rail=e('aside','','classroom-rail'),nav=e('nav','','lesson-mode-nav sequence-nav'),body=e('div','','classroom-content'),toolbar=e('div','','step-toolbar'),status=e('p','Stage '+(state.stage+1)+'/5 · '+stageNames[state.stage],'step-status'),actions=e('div','','row');stageNames.forEach((name,i)=>{const b=btn((i+1)+'. '+name,()=>{state.stage=i;save();render();window.scrollTo?.(0,0)},'choice');b.setAttribute('aria-pressed',String(i===state.stage));nav.append(b);});rail.append(nav,btn('← All Lessons',home,'outline-home'));const prev=btn('← Back',()=>{state.stage--;save();render()},'secondary'),next=btn(state.stage===4?'Lesson complete':'Next →',()=>{state.stage++;save();render()},'primary');prev.disabled=state.stage===0;next.disabled=state.stage===4;actions.append(prev,next);const tvPicker=e('select','','tv-stage-picker');tvPicker.id='tvStagePicker';tvPicker.setAttribute('aria-label','Choose lesson stage in TV Mode');stageNames.forEach((name,i)=>{const o=e('option',(i+1)+'. '+name);o.value=String(i);tvPicker.append(o)});tvPicker.value=String(state.stage);tvPicker.onchange=()=>{state.stage=Number(tvPicker.value);save();render();window.scrollTo?.(0,0)};toolbar.append(status,tvPicker,actions);const section=e('section');section.id=['stage-warmup','stage-discover','lesson-live','lesson-checkpoint','stage-wrapup'][state.stage];section.append(content(state.stage));body.append(toolbar,section);shell.append(rail,body);$('screen').replaceChildren(header,shell);requestAnimationFrame(offsets);}\n",
 "<html data-els-layout=\"unit3\" lang=\"en\"><head><script>window.ELS_TEACHER_SESSION=new URLSearchParams(window.ELS_EXPORT_HASH||location.hash.slice(1)).get(\"audience\")!==\"student\";</script>\n",
 "let teachingLesson=null;function resetTeachingLesson(){teachingLesson=state.lesson;}function render(){resetTeachingLesson();state.teacher=false;if(window.ELS_EXPORT_SCOPE)state.lesson=window.ELS_EXPORT_SCOPE.lesson;if(window.ELS_EXPORT_SCOPE&&!window.ELS_EXPORT_SCOPE.stages.includes(state.stage))state.stage=window.ELS_EXPORT_SCOPE.stages[0];stop();document.body.dataset.view='lesson';document.body.classList.toggle('teacher',state.teacher);document.body.classList.toggle('student',!state.teacher);D.documentElement.style.setProperty('--lesson-font',state.font+'px');$('u12-mode').textContent=state.teacher?'Teacher View':'Student View';const header=e('header','','classroom-title'),copy=e('div');copy.append(e('p','ENGLISH 7 · UNIT 3 · '+('SGK pp. '+lessonMeta[state.lesson-1][2]),'eyebrow'),e('h1',lessonMeta[state.lesson-1][0]),e('p',lessonMeta[state.lesson-1][1]));const picker=e('label','Switch lesson','lesson-picker'),select=e('select');select.id='lessonPicker';lessonMeta.forEach(([name],i)=>{if(window.ELS_EXPORT_SCOPE&&i!==window.ELS_EXPORT_SCOPE.lesson-1)return;const o=e('option',(i<7?(i+1)+'. ':'')+name);o.value=String(i+1);select.append(o)});select.value=String(state.lesson);select.onchange=()=>{state.lesson=Number(select.value);state.stage=0;save();render();};picker.append(select);header.append(copy,picker);const shell=e('div','','classroom-shell'),rail=e('aside','','classroom-rail'),nav=e('nav','','lesson-mode-nav sequence-nav'),body=e('div','','classroom-content'),toolbar=e('div','','step-toolbar'),status=e('p','Stage '+(state.stage+1)+'/5 · '+stageNames[state.stage],'step-status'),actions=e('div','','row');stageNames.forEach((name,i)=>{const b=btn((i+1)+'. '+name,()=>{state.stage=i;save();render();window.scrollTo?.(0,0)},'choice');b.setAttribute('aria-pressed',String(i===state.stage));if(window.ELS_EXPORT_SCOPE&&!window.ELS_EXPORT_SCOPE.stages.includes(i))b.hidden=true;nav.append(b);});rail.append(nav,btn('← All Lessons',home,'outline-home'));const prev=btn('← Back',()=>{state.stage=window.ELS_EXPORT_SCOPE?window.ELS_EXPORT_SCOPE.stages.filter(n=>n<state.stage).at(-1):state.stage-1;save();render()},'secondary'),next=btn(state.stage===4?'Lesson complete':'Next →',()=>{state.stage=window.ELS_EXPORT_SCOPE?window.ELS_EXPORT_SCOPE.stages.find(n=>n>state.stage):state.stage+1;save();render()},'primary');prev.disabled=window.ELS_EXPORT_SCOPE?state.stage===window.ELS_EXPORT_SCOPE.stages[0]:state.stage===0;next.disabled=window.ELS_EXPORT_SCOPE?state.stage===window.ELS_EXPORT_SCOPE.stages.at(-1):state.stage===4;actions.append(prev,next);const tvPicker=e('select','','tv-stage-picker');tvPicker.id='tvStagePicker';tvPicker.setAttribute('aria-label','Choose lesson stage in TV Mode');stageNames.forEach((name,i)=>{if(window.ELS_EXPORT_SCOPE&&!window.ELS_EXPORT_SCOPE.stages.includes(i))return;const o=e('option',(i+1)+'. '+name);o.value=String(i);tvPicker.append(o)});tvPicker.value=String(state.stage);tvPicker.onchange=()=>{state.stage=Number(tvPicker.value);save();render();window.scrollTo?.(0,0)};toolbar.append(status,tvPicker,actions);const section=e('section');section.id=['stage-warmup','stage-discover','lesson-live','lesson-checkpoint','stage-wrapup'][state.stage];section.append(content(state.stage));body.append(toolbar,section);shell.append(rail,body);$('screen').replaceChildren(header,shell);if(window.ELS_EXPORT_SCOPE&&!window.ELS_EXPORT_SCOPE.parts.some(p=>p.stage===1&&[0,1].some(i=>p.id==='explore-'+state.lesson+':'+i)||(state.lesson===2&&p.id==='explore-2:2')))D.querySelectorAll('button').forEach(b=>{if(b.textContent==='Print lesson notes')b.hidden=true});requestAnimationFrame(offsets);}\n",
 "function snapshotStage(n){\n const old=current().stage;selectStage(n);\n const host=[...document.querySelectorAll('.classroom-content>section')].find(n=>!n.hidden);\n if(!host){selectStage(old);return document.createElement('section')}tabProgress();\n // Materialize lazy tabs for notes/export without altering the restored lesson view.\n function complete(node){\n  const clone=node.cloneNode(true);\n  const originals=[...node.querySelectorAll('[data-progress-group]')].filter(g=>!g.parentElement.closest('[data-progress-id]'));\n  for(const g of originals){\n   const key=g.dataset.progressGroup,nav=[...g.children].find(n=>n.matches('.subtabs,.week11-tabs'));if(!nav)continue;\n   const ids=JSON.parse(g.dataset.hkAllTabs||g.dataset.progressTabs||'[]'),buttons=[...nav.children];\n   const oldi=buttons.findIndex(b=>b.classList.contains('active')||b.getAttribute('aria-pressed')==='true');\n   const target=[...clone.querySelectorAll('[data-progress-group]')].find(x=>x.dataset.progressGroup===key);if(!target)continue;\n   const keep=[...target.children].find(n=>n.matches('.subtabs,.week11-tabs'));target.replaceChildren();if(keep)target.append(keep);\n   buttons.forEach((b,i)=>{b.click();const p=[...g.querySelectorAll('[data-progress-id]')].find(p=>p.dataset.progressId===ids[i]);if(p){const copy=complete(p);copy.hidden=false;target.append(copy)}});\n   buttons[Math.max(0,oldi)]?.click();\n  }\n  return clone;\n }\n window.ELS_YEAR_ENHANCE?.refresh?.();const clone=complete(host);clone.hidden=false;selectStage(old);return clone;\n}\nwindow.ELS_SAMPLE={unit:()=>unit,lesson:()=>current().lesson,title:()=>current().title,\n assets:()=>{const out={};for(const el of document.querySelectorAll('script[type=\"application/json\"]')){if(/^(u\\d+-assets|assets|shell-assets|review-data|hk1-voices)$/.test(el.id))try{out[el.id]=JSON.parse(el.textContent)}catch{}}Object.assign(out,window.ELS_LIVE_BLOCKS||{});return JSON.parse(JSON.stringify(out))},stage:snapshotStage};\n\n",
 "let teachingLesson=null;function resetTeachingLesson(){teachingLesson=state.lesson;}function render(){resetTeachingLesson();stop();document.body.dataset.view='lesson';document.body.classList.toggle('teacher',state.teacher);document.body.classList.toggle('student',!state.teacher);D.documentElement.style.setProperty('--lesson-font',state.font+'px');$('u12-mode').textContent=state.teacher?'Teacher View':'Student View';const header=e('header','','classroom-title'),copy=e('div');copy.append(e('p','ENGLISH 7 · UNIT 3 · '+('SGK pp. '+lessonMeta[state.lesson-1][2]),'eyebrow'),e('h1',lessonMeta[state.lesson-1][0]),e('p',lessonMeta[state.lesson-1][1]));const picker=e('label','Switch lesson','lesson-picker'),select=e('select');select.id='lessonPicker';lessonMeta.forEach(([name],i)=>{if(window.ELS_EXPORT_SCOPE&&i!==window.ELS_EXPORT_SCOPE.lesson-1)return;const o=e('option',(i<7?(i+1)+'. ':'')+name);o.value=String(i+1);select.append(o)});select.value=String(state.lesson);select.onchange=()=>{state.lesson=Number(select.value);state.stage=0;save();render();};picker.append(select);header.append(copy,picker);const shell=e('div','','classroom-shell'),rail=e('aside','','classroom-rail'),nav=e('nav','','lesson-mode-nav sequence-nav'),body=e('div','','classroom-content'),toolbar=e('div','','step-toolbar'),status=e('p','Stage '+(state.stage+1)+'/5 · '+stageNames[state.stage],'step-status'),actions=e('div','','row');stageNames.forEach((name,i)=>{const b=btn((i+1)+'. '+name,()=>{state.stage=i;save();render();window.scrollTo?.(0,0)},'choice');b.setAttribute('aria-pressed',String(i===state.stage));nav.append(b);});rail.append(nav,btn('← All Lessons',home,'outline-home'));const prev=btn('← Back',()=>{state.stage--;save();render()},'secondary'),next=btn(state.stage===4?'Lesson complete':'Next →',()=>{state.stage++;save();render()},'primary');prev.disabled=state.stage===0;next.disabled=state.stage===4;actions.append(prev,next);const tvPicker=e('select','','tv-stage-picker');tvPicker.id='tvStagePicker';tvPicker.setAttribute('aria-label','Choose lesson stage in TV Mode');stageNames.forEach((name,i)=>{const o=e('option',(i+1)+'. '+name);o.value=String(i);tvPicker.append(o)});tvPicker.value=String(state.stage);tvPicker.onchange=()=>{state.stage=Number(tvPicker.value);save();render();window.scrollTo?.(0,0)};toolbar.append(status,tvPicker,actions);const section=e('section');section.id=['stage-warmup','stage-discover','lesson-live','lesson-checkpoint','stage-wrapup'][state.stage];section.append(content(state.stage));body.append(toolbar,section);shell.append(rail,body);$('screen').replaceChildren(header,shell);requestAnimationFrame(offsets);}\n",
 "let teachingLesson=null;function resetTeachingLesson(){teachingLesson=state.lesson;}function render(){resetTeachingLesson();stop();document.body.dataset.view='lesson';document.body.classList.toggle('teacher',state.teacher);document.body.classList.toggle('student',!state.teacher);D.documentElement.style.setProperty('--lesson-font',state.font+'px');$('u12-mode').textContent=state.teacher?'Teacher View':'Student View';const header=e('header','','classroom-title'),copy=e('div');copy.append(e('p','ENGLISH 7 · UNIT 6 · '+(state.lesson>=8?'SECOND SESSION · WEEK '+currentB2Week():'SGK pp. '+lessonMeta[state.lesson-1][2]),'eyebrow'),e('h1',lessonMeta[state.lesson-1][0]),e('p',lessonMeta[state.lesson-1][1]));const picker=e('label','Switch lesson','lesson-picker'),select=e('select');select.id='lessonPicker';lessonMeta.forEach(([name],i)=>{const o=e('option',(i<7?(i+1)+'. ':'')+name);o.value=String(i+1);select.append(o)});select.value=String(state.lesson);select.onchange=()=>{state.lesson=Number(select.value);state.stage=0;save();render();};picker.append(select);header.append(copy,picker);const shell=e('div','','classroom-shell'),rail=e('aside','','classroom-rail'),nav=e('nav','','lesson-mode-nav sequence-nav'),body=e('div','','classroom-content'),toolbar=e('div','','step-toolbar'),status=e('p','Stage '+(state.stage+1)+'/5 · '+stageNames[state.stage],'step-status'),actions=e('div','','row');stageNames.forEach((name,i)=>{const b=btn((i+1)+'. '+name,()=>{state.stage=i;save();render();window.scrollTo?.(0,0)},'choice');b.setAttribute('aria-pressed',String(i===state.stage));nav.append(b);});rail.append(nav,btn('← All Lessons',home,'outline-home'));const prev=btn('← Back',()=>{state.stage--;save();render()},'secondary'),next=btn(state.stage===4?'Lesson complete':'Next →',()=>{state.stage++;save();render()},'primary');prev.disabled=state.stage===0;next.disabled=state.stage===4;actions.append(prev,next);const tvPicker=e('select','','tv-stage-picker');tvPicker.id='tvStagePicker';tvPicker.setAttribute('aria-label','Choose lesson stage in TV Mode');stageNames.forEach((name,i)=>{const o=e('option',(i+1)+'. '+name);o.value=String(i);tvPicker.append(o)});tvPicker.value=String(state.stage);tvPicker.onchange=()=>{state.stage=Number(tvPicker.value);save();render();window.scrollTo?.(0,0)};toolbar.append(status,tvPicker,actions);const section=e('section');section.id=['stage-warmup','stage-discover','lesson-live','lesson-checkpoint','stage-wrapup'][state.stage];section.append(content(state.stage));body.append(toolbar,section);shell.append(rail,body);$('screen').replaceChildren(header,shell);requestAnimationFrame(offsets);}\n"
];
 const changes={"13": {"native": [3986999367, [[178022, 178420, 2], [176395, 176873, 1], [0, 821, 0]]], "nativeTeacher": [3986999367, [[178022, 178420, 2], [176395, 176873, 1], [0, 821, 0]]]}, "14": {"native": [379757660, [[178022, 178420, 2], [176395, 176873, 1], [0, 821, 3]]], "nativeTeacher": [379757660, [[178022, 178420, 2], [176395, 176873, 1], [0, 821, 3]]]}, "15": {"native": [3481605161, [[167822, 168220, 2], [166195, 166673, 1]]], "nativeTeacher": [3481605161, [[167822, 168220, 2], [166195, 166673, 1]]]}, "16": {"native": [3018733321, [[169753, 170151, 2], [168126, 168604, 1]]], "nativeTeacher": [3018733321, [[169753, 170151, 2], [168126, 168604, 1]]]}, "1": {"native": [2549450922, [[240949, 243691, 5], [134595, 134993, 2], [132968, 133446, 1], [16, 703, 4]]], "nativeTeacher": [2549450922, [[240949, 243691, 5], [134595, 134993, 2], [132968, 133446, 1], [16, 703, 4]]]}, "10": {"native": [3574078492, [[168226, 168624, 2], [166599, 167077, 1]]], "nativeTeacher": [3574078492, [[168226, 168624, 2], [166599, 167077, 1]]]}, "11": {"native": [846780931, [[169199, 169597, 2], [167572, 168050, 1]]], "nativeTeacher": [846780931, [[169199, 169597, 2], [167572, 168050, 1]]]}, "12": {"native": [4174643133, [[169805, 170203, 2], [168178, 168656, 1]]], "nativeTeacher": [4174643133, [[169805, 170203, 2], [168178, 168656, 1]]]}, "2": {"native": [3853632963, [[236569, 239311, 6], [133075, 133473, 2], [131448, 131926, 1], [16, 703, 4]]], "nativeTeacher": [3853632963, [[236569, 239311, 6], [133075, 133473, 2], [131448, 131926, 1], [16, 703, 4]]]}, "3": {"native": [2742011218, [[283556, 283556, 9], [249160, 252967, 8], [16, 684, 7]]], "nativeTeacher": [941147916, [[285471, 285471, 9], [251754, 254568, 10], [132324, 132722, 2], [130697, 131175, 1], [16, 707, 4]]]}, "4": {"native": [2831445157, [[89618, 90016, 2], [87991, 88469, 1], [16, 713, 4]]], "nativeTeacher": [2831445157, [[89618, 90016, 2], [87991, 88469, 1], [16, 713, 4]]]}, "5": {"native": [3439580371, [[121046, 121444, 2], [119419, 119897, 1], [16, 730, 4]]], "nativeTeacher": [3439580371, [[121046, 121444, 2], [119419, 119897, 1], [16, 730, 4]]]}, "6": {"native": [975515651, [[248839, 251638, 11], [126488, 126886, 2], [124861, 125339, 1], [16, 703, 4]]], "nativeTeacher": [975515651, [[248839, 251638, 11], [126488, 126886, 2], [124861, 125339, 1], [16, 703, 4]]]}, "7": {"native": [2560257650, [[164878, 165276, 2], [163251, 163729, 1]]], "nativeTeacher": [2560257650, [[164878, 165276, 2], [163251, 163729, 1]]]}, "8": {"native": [3729644937, [[166006, 166404, 2], [164379, 164857, 1]]], "nativeTeacher": [3729644937, [[166006, 166404, 2], [164379, 164857, 1]]]}, "9": {"native": [2744650934, [[167878, 168276, 2], [166251, 166729, 1]]], "nativeTeacher": [2744650934, [[167878, 168276, 2], [166251, 166729, 1]]]}};
 // Keep the button in the template so the same control works in standalone exports.
 function exampleHeading(heading,examples){
   const lines=examples.filter(text=>typeof text==='string'&&text.trim());
   if(!lines.length){heading.hidden=true;return heading}
   const audio=document.createElement('button');
   audio.type='button';
   audio.className='els-example-speaker no-print';
   audio.title='Nghe các câu ví dụ trong mục này';
   audio.setAttribute('aria-label',audio.title);
   audio.textContent='🔊';
   audio.style.cssText='font-size:1em!important;line-height:1!important;padding:3px!important;min-width:28px!important;min-height:28px!important;border:0!important;background:transparent!important;box-shadow:none!important;vertical-align:middle;cursor:pointer';
   audio.addEventListener('click',()=>{
     const reader=window.ELS_NATIVE_READER;
     reader.stop();
     let index=0;
     const next=()=>{
       if(audio.isConnected && index<lines.length)reader.speak(lines[index++],'A',next);
     };
     next();
   });
   heading.append(' ',audio);
   return heading;
 }
 function tidyUsefulLanguage(html){
   // Match only the label constructors, preserving grammar tables and example buttons.
   return html
     .replace(/left\.append\(el?\('(?:p|h5)','Structure \/ Key points'(?:,'(?:u[45]-)?useful-label')?\)\);/g,'')
     .replaceAll("structure.append(e('p','Structure','useful-label'));",'')
     .replace(/(el?\('(?:p|h5)',)'Examples · Click to listen'((?:,'(?:u[45]-)?useful-label')?\))/g,
       (_,start,end)=>'('+exampleHeading.toString()+')('+start+"'Examples'"+end+',examples)');
 }
 window.ELS_MODULES=new Proxy({},{
   set(registry,id,lesson){
     const templates=changes[id];
     if(templates && lesson){
       for(const key of ['native','nativeTeacher']){
         let html=lesson[key];
         if(typeof html!=='string')continue;
         const [original,splices]=templates[key];
         let hash=2166136261;
         for(const ch of html) hash=Math.imul(hash^ch.codePointAt(0),16777619);
         if((hash>>>0)!==original)continue;
         // End to start so offsets in the original string remain stable.
         for(const [start,end,n] of splices){
           html=html.slice(0,start)+edits[n]+html.slice(end);
         }
         lesson[key]=html;
       }
     }
     if(lesson){
       for(const key of ['native','nativeTeacher']){
         if(typeof lesson[key]==='string')lesson[key]=tidyUsefulLanguage(lesson[key]);
       }
     }
     registry[id]=lesson;
     return true;
   }
 });
})();
window.ELS_TEMPLATES=new Proxy({},{get:(_,k)=>window.ELS_MODULES[window.ELS_ACTIVE_UNIT]?.[k]});
window.ELS_FILL_NATIVE=(T,blocks)=>T.native.replace(/@@BLOCK:([^@]+)@@/g,(_,id)=>JSON.stringify(blocks[id]||{}).replace(/</g,'\\u003c'));
// Each generated HTML/SCORM page carries its own guards, including the inner lesson.
// Leave the directory tiles in place: the native bridge uses their order to start a lesson.
window.ELS_TASK_STYLE='<style id="assigned-portal">html body #home-page,html body #footer,html body #back-hk1,html body #home-button,html body #standalone,html body #lesson-switch,html body label:has(>#lesson-switch),html body #backup-button,html body #els-btn-vocab-game{display:none!important}</style>';
function guardAssignment(lesson){
 const forbidden='#home,#teacher,#start,#u12-before,#launch-challenge,.outline-home,#lessonPicker,.lesson-picker';
 function other(button){
   if(!button)return false;
   const name=button.textContent.trim();
   return /^(?:←\s*)?All lessons\b|^(?:Next lesson|(?:Next:\s*)?Buổi 2\s*[–-]\s*Tuần)/i.test(name);
 }
 function block(event){
   const node=event.target;
   if(!node?.closest)return;
   const tile=node.closest('.lesson-tile');
   if(node.closest(forbidden)||other(node.closest('button'))||
       (tile&&tile!==document.getElementById('lessons')?.children[lesson-1])){
     event.preventDefault();event.stopImmediatePropagation();
   }
 }
 for(const type of ['click','change','input'])document.addEventListener(type,block,true);
 function clean(){
   const home=document.getElementById('home');
   if(home&&!home.disabled){home.disabled=true;home.tabIndex=-1}
   const picker=document.getElementById('lessonPicker');
   if(picker){
     picker.disabled=true;
     for(const opt of Array.from(picker.options))if(Number(opt.value)!==lesson)opt.remove();
   }
   for(const b of document.querySelectorAll('#screen button')){
     if(other(b))b.setAttribute('data-other-lesson','');
     else b.removeAttribute('data-other-lesson');
   }
 }
 document.addEventListener('DOMContentLoaded',()=>{
   clean();
   const screen=document.getElementById('screen');
   if(screen)new MutationObserver(clean).observe(screen,{childList:true,subtree:true,characterData:true});
 },{once:true});
}
window.ELS_LIMIT_LESSON=(source,lesson)=>{
 if(!Number.isInteger(lesson)||lesson<1||lesson>9)throw Error('Số tiết không hợp lệ.');
 const head='<style id="assigned-lesson">html body #screen .classroom-title h1::after{content:"Bài được giao";display:inline-block;vertical-align:middle;white-space:nowrap;margin:3px 0 3px 12px;padding:5px 10px;border-radius:9px;background:#dff4eb;color:#0c584e;font:600 15px/1.3 system-ui;letter-spacing:normal;text-transform:none}html[data-els-layout] body #screen label.lesson-picker,html body #screen .classroom-title .lesson-picker,html body :is(#teacher,#hero,#start,#directory,.lesson-directory,.revision-history,#lessons,#nav-title,#lessonPicker,.lesson-picker,.outline-home,#u12-before,#launch-challenge,[data-other-lesson]),body:not([data-view="lesson"]):not([data-view="weekly-practice"]) #screen{display:none!important}</style>'+
   '<script>('+guardAssignment.toString()+')('+lesson+');<\/script>';
 // Units 4 and 5 switch views. Other units render from state.lesson or S.lesson.
 const view="if((view==='weekly-practice'?8:view)!=="+lesson+")return;";
 return source.replace('<head>',()=>'<head>'+head)
  .replace('function selectLesson(n){',m=>m+'if(n!=='+lesson+')return false;')
  .replace(/function (?:home|teacherGuide6|guide)\(\)\{/g,m=>m+'return;')
  .replace('function render(){resetTeachingLesson();','function render(){state.lesson='+lesson+';resetTeachingLesson();')
  .replace(/function render\(\)\{(?=stop\(\);D.body.dataset.view=|if\(window.ELS_TEACHER_SESSION)/,m=>m+'S.lesson='+lesson+';')
  .replace(/(?:function openView|openView=function)\(view,focus=true,\w+=0\)\{/g,m=>m+view)
  .replace('openView=function(...args){',m=>m+'const view=args[0];'+view)
  .replace(/button\('Next: '\+lessons\[n\]\[0\]\+' →',\(\)=>openView\(n\+1\),'primary'\)/g,"document.createTextNode('')");
};
let loadSerial=0;
window.ELS_LOAD_LESSON=async(frame,url)=>{const request=++loadSerial;const match=url.match(/(?:unit|review)(\d+)\.html/),review=/review\d+\.html/.test(url),id=review?12+Number(match[1]):Number(match[1]);const hash=url.slice(url.indexOf('#')+1);
 const task=window.ELS_ASSIGNED,params=new URLSearchParams(hash);
 if(task&&(task.unit!==id||task.lesson!==Number(params.get('lesson'))||params.get('audience')!=='student'))return;
 window.ELS_ACTIVE_UNIT=id;frame.removeAttribute('src');
 if(!window.ELS_MODULES[id]){frame.srcdoc='<html lang="vi"><body style="font:20px system-ui;padding:30px">Đang mở nội dung tiết học…</body></html>';await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='modules/'+(review?'review':'unit')+match[1]+'.js';s.onload=resolve;s.onerror=()=>{frame.srcdoc='<p>Không tìm thấy tệp bài học. Hãy giải nén đầy đủ thư mục he_thong rồi mở index.html.</p>';reject(Error('Thiếu tệp bài học'))};document.head.append(s)})}
 if(request!==loadSerial)return;const T=window.ELS_MODULES[id],lead='<script>window.ELS_EXPORT_HASH='+JSON.stringify(hash)+';<\/script>';const isStudent=new URLSearchParams(hash).get('audience')==='student';const classroom=!isStudent&&window.ELS_CLASSROOM;
 // Bind the store once. A detached lesson cannot write into the newly selected class.
 let source=isStudent?T.native:T.nativeTeacher;
 if(task)source=window.ELS_LIMIT_LESSON(source,task.lesson);
 let addon='';
 if(classroom){
   source=source.replace(/\b(?:window\.)?localStorage\b/g,'window.ELS_UNIT_STORE');
   addon='<script>window.ELS_UNIT_STORE=parent.ELS_CLASSROOM.storage('+id+');<\/script>';
 }
 const css='<style id="tc-lesson-style">#hub-in-lesson{display:none!important}html:fullscreen #hub-in-lesson,:fullscreen #hub-in-lesson,html[data-tc-full] #hub-in-lesson{display:inline-flex!important;background:#e1f3ec;color:#144d45;font-weight:bold;border-radius:9px;padding:6px 12px;border:1px solid #a2cabd} @media(min-width:900px){body>header.top{padding-block:8px!important}.classroom-title{padding-block:8px!important;margin-bottom:10px!important}.classroom-title h1{font-size:clamp(26px,2.4vw,40px)!important}} </style>';
 frame.srcdoc=window.ELS_FILL_NATIVE({...T,native:source},T.assets).replace('<head>','<head>'+lead+addon).replace('</head>',css+'</head>');
};
