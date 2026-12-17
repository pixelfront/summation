// Self-education switch, in SET under EXPERIMENTAL. Off (default): this file and head.js and css/setmode.css are the only Copy-book files that run.
// On: loads css/study.css and js/study/*.js from this site (all precached), then shows the Copy-book controls.
(()=>{const d=document,html=d.documentElement,KEY='qc-study';
const CSS=['css/study-fonts.css','css/study.css'],JS=['js/study/fonts.js','js/study/dlg.js','js/study/zid.js','js/study/db.js','js/study/clean.js','js/study/sheet.js','js/study/png1.js','js/study/pdfout.js','js/study/files.js','js/study/photo.js','js/study/isearch.js','js/study/ui.js'];
const sec=d.createElement('div');sec.id='expSec';sec.setAttribute('role','group');sec.setAttribute('aria-labelledby','expH');
sec.innerHTML='<h2 id="expH">EXPERIMENTAL</h2><button type="button" id="modeSw" class="mu" role="switch" aria-checked="false"><span>Self-education mode (Copy-book)</span> <b class="mu-st" id="modeSt">OFF</b></button><p class="note" id="modeNote">Turns on the Copy-book and label printing. Your notes stay on this phone if you turn it off.</p>';
const set=d.getElementById('setView'),done=d.getElementById('setClose'),row=done&&done.closest('.row');
if(set){if(row&&row.parentElement===set)row.before(sec);else set.appendChild(sec)}else d.body.appendChild(sec);
const live=d.getElementById('live'),sw=sec.querySelector('#modeSw'),st=sec.querySelector('#modeSt'),note=sec.querySelector('#modeNote'),NOTE=note.textContent;
let loading=null;
function load(){if(loading)return loading;
 loading=(async()=>{for(const h of CSS){const l=d.createElement('link');l.rel='stylesheet';l.href=h;d.head.appendChild(l)}
  for(const s of JS)await new Promise((ok,bad)=>{const e=d.createElement('script');e.src=s;e.onload=ok;e.onerror=()=>bad(new Error(s));d.body.appendChild(e)})})();
 loading.catch(()=>{loading=null});return loading}
function set_(on,byUser){html.dataset.study=on?'1':'0';sw.setAttribute('aria-checked',String(on));st.textContent=on?'ON':'OFF';note.textContent=NOTE;
 if(byUser){try{localStorage.setItem(KEY,on?'1':'0')}catch(_){}}
 if(on)load().then(()=>window.STUDY&&STUDY.on(byUser)).catch(()=>{note.textContent='Copy-book could not load. Reload the page.'});
 else if(window.STUDY)STUDY.off()}
sw.addEventListener('click',()=>{const on=html.dataset.study!=='1';set_(on,true);if(live)live.textContent=on?'Self-education mode on. Copy-book added to the box controls.':'Self-education mode off. Your notes are kept.'});
set_(html.dataset.study==='1',false)})();
