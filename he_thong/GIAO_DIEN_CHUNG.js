(()=>{'use strict';const D=document;D.documentElement.dataset.elsLayout='unit3';
const mappings=[['.u4-content,.review-content','u5-content'],['.u4-word','word'],['.u4-vocab-row','vocab-row'],['.u4-vocab-top','vocab-top'],['.u4-forms','forms'],['.week11-tabs','subtabs'],['.u4-useful-topic,.review-useful-topic','useful-topic'],['.u4-useful-grid,.review-language-grid','useful-language-grid'],['.u4-useful-examples,.review-language-grid>div:last-child','useful-examples'],['.u4-useful-label','useful-label'],['.u4-dialogue-line','speaker-line'],['.u4-line-text','utterance'],['.weekly-question','question']];
function normalize(root){if(!root)return root;
 for(const [selector,alias]of mappings)for(const n of root.querySelectorAll(selector))if(!n.classList.contains(alias))n.classList.add(alias);
 if(root.matches?.('.u4-content,.review-content')&&!root.classList.contains('u5-content'))root.classList.add('u5-content');
 for(const section of root.querySelectorAll('.classroom-content>section')){
  const inner=[...section.children].find(n=>n.classList.contains('u5-content'));
  if(!inner)for(const n of section.children)if(n.matches('div:not(.els-tab-finish):not(.no-print)')&&n.querySelector('[data-progress-group],.panel,.subtabs')){if(!n.classList.contains('u5-content'))n.classList.add('u5-content')}
  if(!section.classList.contains('u5-content')&&!section.querySelector('.u5-content'))section.classList.add('u5-content');
 }
 for(const g of root.querySelectorAll('.useful-language-grid')){const right=g.lastElementChild;if(right&&!right.classList.contains('useful-examples'))right.classList.add('useful-examples')}
 for(const row of root.querySelectorAll('.speaker-line,.dialogue-line,.u4-dialogue-line,.mono-sentence-row')){const tools=[...row.children].find(n=>n.classList.contains('line-tools'));if(tools&&tools!==row.lastElementChild)row.append(tools)}
 for(const nav of root.querySelectorAll('.subtabs'))for(const b of nav.querySelectorAll('button'))if(!b.getAttribute('type'))b.type='button';
 // All native exercise engines retain their callbacks and original tab indices.
 return root;
}
function sync(){normalize(D.getElementById('screen'));const api=window.ELS_SAMPLE;if(api&&!api.layoutNormalized){const stage=api.stage;api.stage=n=>normalize(stage(n));api.layoutNormalized=true}}
let pending=false;const observer=new MutationObserver(records=>{if(!records.some(r=>r.type==='childList')||pending)return;pending=true;queueMicrotask(()=>{pending=false;sync()})});const screen=D.getElementById('screen');if(screen)observer.observe(screen,{childList:true,subtree:true});window.ELS_LAYOUT={normalize,sync,version:'unit3-v2'};sync();
})();
