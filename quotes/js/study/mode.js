// Self-education mode bar at the bottom of the app. Off (default): this bar is the only change; no other Copy-book file runs.
// On: loads css/study.css and js/study/*.js from this site (all precached), then shows the Copy-book controls.
(()=>{const d=document,html=d.documentElement,KEY='qc-study';
const CSS=['css/study-fonts.css','css/study.css'],JS=['js/study/fonts.js','js/study/db.js','js/study/clean.js','js/study/sheet.js','js/study/png1.js','js/study/pdfout.js','js/study/files.js','js/study/ui.js'];
const bar=d.createElement('footer');bar.id='modeBar';
bar.innerHTML='<button type="button" id="modeSw" role="switch" aria-checked="false"><span class="mb-l">SELF-EDUCATION MODE</span><b class="mb-s" id="modeSt">OFF</b></button><p class="mb-on" id="modeLine" hidden>Copy-book and print tools are on.</p>';
const live=d.getElementById('live');if(live)live.before(bar);else d.body.appendChild(bar);
const sw=bar.querySelector('#modeSw'),st=bar.querySelector('#modeSt'),line=bar.querySelector('#modeLine');
let loading=null;
function load(){if(loading)return loading;
 loading=(async()=>{for(const h of CSS){const l=d.createElement('link');l.rel='stylesheet';l.href=h;d.head.appendChild(l)}
  for(const s of JS)await new Promise((ok,bad)=>{const e=d.createElement('script');e.src=s;e.onload=ok;e.onerror=()=>bad(new Error(s));d.body.appendChild(e)})})();
 loading.catch(()=>{loading=null});return loading}
function set(on,byUser){html.dataset.study=on?'1':'0';sw.setAttribute('aria-checked',String(on));st.textContent=on?'ON':'OFF';line.hidden=!on;
 if(byUser){try{localStorage.setItem(KEY,on?'1':'0')}catch(_){}}
 if(on)load().then(()=>window.STUDY&&STUDY.on(byUser)).catch(()=>{line.hidden=false;line.textContent='Copy-book could not load. Reload the page.'});
 else if(window.STUDY)STUDY.off()}
sw.addEventListener('click',()=>{const on=html.dataset.study!=='1';set(on,true);if(live)live.textContent=on?'Self-education mode on. Copy-book added to the box controls.':'Self-education mode off. Your notes are kept.'});
// Hide the bar on full-screen views, the pack-opening stage, QR send/receive panes and open dialogs; and while typing in a field.
const hid=s=>{const e=d.querySelector(s);return !e||e.hidden};let typing=false;
function check(){const pack=!hid('#packView')&&!hid('#packOpen'),h=typing||!hid('#fs')||!hid('#burnAsk')||!hid('#sendView')||pack;if(bar.hidden!==h)bar.hidden=h} // assign only on change, so the observer does not re-trigger itself
new MutationObserver(check).observe(d.body,{subtree:true,attributes:true,attributeFilter:['hidden']});
d.addEventListener('focusin',e=>{const t=e.target;typing=!!(t&&t.matches&&t.matches('.study-el textarea,.study-el input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file])'));check()});
d.addEventListener('focusout',()=>{typing=false;setTimeout(check,0)});
check();set(html.dataset.study==='1',false)})();
