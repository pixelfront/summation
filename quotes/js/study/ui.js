// Copy-book UI: Copy-book home, New excerpt and Print sheet. Runs only after the self-education switch is turned on.
// Views sit beside the app's own views; opening one hides the box, and going back hands control to APP.show('box').
window.STUDY=(()=>{const d=document,$=s=>d.querySelector(s),P=new URLSearchParams(location.search);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const live=m=>{const l=$('#live');if(l)l.textContent=m};
const APPV=['#boxView','#cardView','#makeView','#sendView','#packView','#guessView'];
let built=false,notes=[],queue=[],prefs=SHEET.norm(SDB.getPrefs()),adhoc=null,cur=null,page=0;
const savePrefs=()=>SDB.setPrefs(prefs);
const today=()=>{const t=new Date(),p=n=>String(n).padStart(2,'0');return t.getFullYear()+'-'+p(t.getMonth()+1)+'-'+p(t.getDate())};
const stamp=()=>{const t=new Date(),p=n=>String(n).padStart(2,'0');return today()+'T'+p(t.getHours())+':'+p(t.getMinutes())+':'+p(t.getSeconds())};
const rid=()=>{const a=new Uint8Array(9);crypto.getRandomValues(a);return 'n'+[...a].map(x=>x.toString(16).padStart(2,'0')).join('')};
const pad=n=>'No. '+String(n||0).padStart(3,'0');
const KRUP='The best thing after reading a book is to draw up its \u201cplan\u201d in writing. But all that needs a lot of practice.';
// ---------- markup ----------
const HTML=`
<main id="nbView" class="study-el sv" hidden aria-labelledby="nbH">
<div class="vhead"><h2 id="nbH" tabindex="-1"><b>COPY</b>-BOOK</h2><button type="button" id="nbBack">&#9664; Box</button></div>
<div class="ctl sv-ctl">
 <div class="nb-top"><div class="nb-q"><label class="mk-lbl" for="nbQ">Search</label><input id="nbQ" type="search" autocomplete="off" spellcheck="false" placeholder="Words, author, tag"></div>
 <div class="nb-s"><label class="mk-lbl" for="nbSort">Sort</label><select id="nbSort"><option value="no">Number</option><option value="src">Source order</option><option value="read">Date read</option></select></div></div>
 <p class="note" id="nbCount"></p>
 <ul id="nbList" class="nb-list" aria-label="Notes"></ul>
 <div id="nbEmpty" class="nb-empty" hidden><p class="nb-k">${KRUP}</p><p class="note">N. K. Krupskaya. Tap New excerpt to start your copy-book.</p></div>
 <p class="note">Tick a note to put it on the print sheet and in Share. With nothing ticked, Print and Share use every note.</p>
</div>
<div class="row sv-bar"><button type="button" id="nbNew" class="pri">New excerpt</button><button type="button" id="nbPrint">Print (<span id="nbPn">0</span>)</button><button type="button" id="nbShare" aria-expanded="false" aria-controls="nbShareSheet">Share (<span id="nbSn">0</span>)</button><button type="button" id="nbFile" aria-expanded="false" aria-controls="nbFileSheet">File</button></div>
<section id="nbShareSheet" class="ctl" hidden aria-labelledby="nbShH"><h2 id="nbShH">SHARE NOTES AS A FILE</h2>
 <p class="note" id="nbShInfo"></p>
 <div class="row"><button type="button" id="shJson" class="pri">Notes file (.json, imports back)</button><button type="button" id="shTxt">Plain text (.txt)</button><button type="button" id="shClose">Close</button></div></section>
<section id="nbFileSheet" class="ctl" hidden aria-labelledby="nbFiH"><h2 id="nbFiH">FILE</h2>
 <div class="row"><label class="btn file" for="imFile">Import shared notes<input id="imFile" type="file" accept=".json,application/json"></label></div>
 <p class="note">Import only adds notes. A note that is already here is skipped, never overwritten.</p>
 <div class="row"><button type="button" id="bkMake">Back up copy-book</button><label class="btn file" for="bkFile">Restore backup<input id="bkFile" type="file" accept=".json,application/json"></label></div>
 <p class="note">A backup is one file with every note and your print settings. Keep it somewhere safe. Restore can add to what is here (Merge) or replace it.</p>
 <div id="fiAsk" hidden><p id="fiAskTxt" aria-live="polite"></p><div class="row"><button type="button" id="fiMerge" class="pri">Merge</button><button type="button" id="fiReplace" class="burnbtn" hidden>Replace everything</button><button type="button" id="fiCancel">Cancel</button></div></div>
 <p class="note" id="fiMsg" aria-live="polite"></p>
 <p class="note">Add to Home Screen. Safari can clear a website's data after a week of not opening it; the home-screen app is not cleared that way.</p>
 <p class="note"><a class="lic" href="fonts/copybook/licenses/FONTS-LICENSES.txt" target="_blank" rel="noopener">Copy-book fonts</a>: names, authors and licences.</p>
 <div class="row"><button type="button" id="fiClose">Close</button></div></section>
<section id="nbOut" class="ctl sv-out" hidden aria-labelledby="nbOutH"><h2 id="nbOutH">FILE READY</h2><ul class="out-list"></ul>
 <div class="row"><button type="button" class="pri out-share">Share</button><button type="button" class="out-close">Close</button></div><p class="note out-note"></p></section>
</main>
<main id="exView" class="study-el sv" hidden aria-labelledby="exH">
<div class="vhead"><h2 id="exH" tabindex="-1"><b>NEW</b> EXCERPT</h2><button type="button" id="exBack">&#9664; Copy-book</button></div>
<div class="ctl">
 <div><label class="mk-lbl" for="exText">Excerpt</label><textarea id="exText" rows="7" autocapitalize="sentences" spellcheck="true" placeholder="Paste or dictate the passage"></textarea>
  <div class="row ex-tools"><button type="button" id="exPaste">Paste</button><button type="button" id="exRead" aria-pressed="false">Read back</button><span class="ex-wc" id="exWc" aria-live="polite">0 words</span></div>
  <p class="note">Tap the microphone on your keyboard to dictate. Dictation is done by iOS, not by this app.</p></div>
 <div class="ex-clean"><span class="mk-lbl" id="clH">Clean up</span><div class="chips" id="exChips" role="group" aria-labelledby="clH"></div>
  <div class="row"><button type="button" id="exClean">Clean up</button><button type="button" id="exUndo" disabled>Undo cleanup</button></div>
  <p class="note" id="exSum" aria-live="polite"></p><ul class="ex-joins" id="exJoins" aria-label="Hyphen joins"></ul></div>
 <div class="ex-grid">
  <div class="ex-w"><label class="mk-lbl" for="exAuthor">Author</label><input id="exAuthor" type="text" list="exAuList" autocomplete="off" spellcheck="false"></div>
  <div class="ex-w"><label class="mk-lbl" for="exWork">Work</label><input id="exWork" type="text" autocomplete="off"></div>
  <div><label class="mk-lbl" for="exLoc">Page / chapter</label><input id="exLoc" type="text" autocomplete="off" placeholder="p. 12"></div>
  <div><label class="mk-lbl" for="exYear">Year published</label><input id="exYear" type="text" inputmode="numeric" autocomplete="off"></div>
  <div><label class="mk-lbl" for="exDate">Date read</label><input id="exDate" type="date"></div>
  <div><label class="mk-lbl" for="exEd">Edition</label><input id="exEd" type="text" autocomplete="off"></div>
  <div class="ex-w"><label class="mk-lbl" for="exRemind">Reminder line (what is this about?)</label><input id="exRemind" type="text" maxlength="40" autocomplete="off"></div>
  <div class="ex-w"><label class="mk-lbl" for="exTags">Theme tags (comma between)</label><input id="exTags" type="text" autocomplete="off" spellcheck="false"></div>
 </div>
 <datalist id="exAuList"></datalist>
 <div class="ex-prev"><span class="mk-lbl">Card preview</span>
  <div class="ex-pre" role="radiogroup" aria-label="Text size preset"><button type="button" role="radio" data-pre="compact">Compact</button><button type="button" role="radio" data-pre="standard">Standard</button><button type="button" role="radio" data-pre="roomy">Roomy</button></div>
  <canvas id="exCv" class="paper" role="img" aria-label="Preview of the printed card"></canvas><p class="note" id="exPv" aria-live="polite"></p></div>
 <div class="row"><button type="button" id="exSave" class="pri">Save</button><button type="button" id="exNext">Save + next from same source</button><button type="button" id="exQ">Add to print sheet</button><button type="button" id="exDel" class="burnbtn" hidden>Delete</button></div>
 <p class="note" id="exMsg" aria-live="polite"></p>
</div></main>
<main id="printView" class="study-el sv" hidden aria-labelledby="prH">
<div class="vhead"><h2 id="prH" tabindex="-1"><b>PRINT</b> SHEET</h2><button type="button" id="prBack">&#9664; Copy-book</button></div>
<div class="pr-pin"><div class="pr-frame" id="prFrame"><div class="pr-paper" id="prPaper"><canvas id="prCv" class="paper" role="img" aria-label="Print preview of the label"></canvas><canvas id="prOv" aria-hidden="true"></canvas></div></div>
 <div class="row pr-nav"><button type="button" id="prPrev" aria-label="Previous sheet">&#9664;</button><span id="prSheet">Sheet 1 of 1</span><button type="button" id="prNext" aria-label="Next sheet">&#9654;</button><button type="button" id="prZoom" aria-pressed="false">100%</button><label class="chk"><input type="checkbox" id="prGuides" checked>Guides</label></div>
 <p class="pr-status" id="prStatus" aria-live="polite"></p></div>
<div class="ctl pr-set">
 <p class="note" id="prSrc"></p>
 <details open><summary>Layout</summary>
  <div class="seg" role="radiogroup" aria-label="Layout" id="prLay"><button type="button" role="radio" data-v="2up">2-up &middot; two 4&times;3 cards</button><button type="button" role="radio" data-v="1up">1-up &middot; one 4&times;6 card</button></div>
  <div class="seg" role="radiogroup" aria-label="Printer resolution" id="prDpi"><button type="button" role="radio" data-v="203">203 dpi</button><button type="button" role="radio" data-v="300">300 dpi</button></div>
  <label class="chk"><input type="checkbox" id="prCont">Continue long notes on the next card</label>
  <p class="note">One page is one 4&times;6 label. Cut 2-up labels across at the ticks (3 in).</p></details>
 <details open><summary>Text</summary>
  <div class="seg" role="radiogroup" aria-label="Preset" id="prPre"><button type="button" role="radio" data-v="compact">Compact</button><button type="button" role="radio" data-v="standard">Standard</button><button type="button" role="radio" data-v="roomy">Roomy</button></div>
  <span class="mk-lbl" id="fpL">Font</span>
  <button type="button" class="fp-btn" id="fpBtn" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="fpL fpNm" aria-controls="fpList"><span class="fp-nm" id="fpNm">Roboto Condensed</span><span class="fp-car" aria-hidden="true">OPEN &#9662;</span></button>
  <div class="fp-wrap"><div role="listbox" id="fpList" tabindex="0" aria-labelledby="fpL" hidden></div></div>
  <div class="fp-sample" aria-live="polite"><div class="fp-tag" id="fpTag">SAMPLE</div><p class="fp-tx" id="fpTx">A notebook keeps what the day would otherwise lose.</p><p class="fp-src" id="fpSrc">Short notes, read again next week.</p></div>
  <div id="slText"></div>
  <div class="seg" role="radiogroup" aria-label="Weight" id="prWt"><button type="button" role="radio" data-v="400">Regular</button><button type="button" role="radio" data-v="700">Bold</button></div>
  <div class="seg" role="radiogroup" aria-label="Alignment" id="prAl"><button type="button" role="radio" data-v="left">Left</button><button type="button" role="radio" data-v="justify">Justified</button></div>
  <div class="seg" role="radiogroup" aria-label="Source line" id="prSrcM"><button type="button" role="radio" data-v="short">Source: short</button><button type="button" role="radio" data-v="full">Full</button><button type="button" role="radio" data-v="off">Off</button></div>
  <div id="slSrc"></div>
  <label class="chk"><input type="checkbox" id="prFit">Auto-fit long notes</label>
  <p class="note" id="prLeg"></p><p class="note">Fonts are bundled with the app and load from this site only. <a class="lic" href="fonts/copybook/licenses/FONTS-LICENSES.txt" target="_blank" rel="noopener">Copy-book fonts</a>: names, authors and licences.</p></details>
 <details><summary>Margins</summary><div id="slMar"></div></details>
 <details><summary>Cut marks</summary>
  <div class="seg" role="radiogroup" aria-label="Cut marks" id="prCut"><button type="button" role="radio" data-v="ticks">Ticks</button><button type="button" role="radio" data-v="dashed">Dashed</button><button type="button" role="radio" data-v="both">Both</button><button type="button" role="radio" data-v="none">None</button></div>
  <p class="note">Ticks are 2 px lines, 0.10 in long, on the cut line at both page edges. Nothing is printed in the gutter.</p></details>
 <details open><summary>Output</summary>
  <div class="row"><button type="button" id="prPdf" class="pri">Make PDF</button><button type="button" id="prPng">Make PNG</button><button type="button" id="prTest">Test label</button></div>
  <p class="note">Files are made on this phone. Then Share them to your printer's app, or Download. In the printer app choose Actual size / 100% and turn off Fit to page.</p>
  <section id="prOut" class="sv-out" hidden aria-labelledby="prOutH"><h2 id="prOutH">FILES READY</h2><ul class="out-list"></ul>
   <div class="row"><button type="button" class="pri out-share">Share</button><button type="button" class="out-close">Close</button></div><p class="note out-note"></p></section>
 </details>
</div></main>`;

// ---------- views ----------
const MY=()=>['#nbView','#exView','#printView'].map(s=>$(s)).filter(Boolean);
const CRUMB={nbView:'COPY-BOOK',exView:'COPY-BOOK \u00b7 NEW EXCERPT',printView:'COPY-BOOK \u00b7 PRINT SHEET'};
function open(id){if(window.SPEAK)SPEAK.stop();if(window.APP)APP.show('box');APPV.forEach(s=>{const e=$(s);if(e)e.hidden=true});
 MY().forEach(v=>{const h=v.id!==id;if(v.hidden!==h)v.hidden=h});cur=id;$('#crumb').textContent=CRUMB[id];window.scrollTo(0,0);const h=$('#'+id+' h2');if(h)setTimeout(()=>h.focus({preventScroll:true}),30)}
function closeAll(){const was=cur;MY().forEach(v=>v.hidden=true);cur=null;if(window.SPEAK)SPEAK.stop();if(was&&window.APP)APP.show('box')}
function watch(){new MutationObserver(()=>{if(!cur)return;if(APPV.some(s=>{const e=$(s);return e&&!e.hidden})){cur=null;MY().forEach(v=>{if(!v.hidden)v.hidden=true})}})
 .observe(d.body,{subtree:true,attributes:true,attributeFilter:['hidden']})}
// ---------- data ----------
async function reload(){notes=await SDB.all();const ids=new Set(notes.map(n=>n.id));queue=(await SDB.getQueue()).filter(x=>ids.has(x))}
const nextNo=()=>Math.max(0,...notes.map(n=>n.no||0))+1;
function sorted(list,k){const a=list.slice();const nat=(x,y)=>String(x||'').localeCompare(String(y||''),undefined,{numeric:true,sensitivity:'base'});
 if(k==='src')a.sort((x,y)=>nat(x.author,y.author)||nat(x.work,y.work)||nat(x.loc,y.loc)||x.no-y.no);
 else if(k==='read')a.sort((x,y)=>String(y.dateRead).localeCompare(String(x.dateRead))||x.no-y.no);else a.sort((x,y)=>x.no-y.no);return a}
const chosen=()=>queue.length?queue.map(id=>notes.find(n=>n.id===id)).filter(Boolean):sorted(notes,'no');
// ---------- home ----------
function renderHome(){const q=$('#nbQ').value.trim().toLowerCase(),k=$('#nbSort').value;
 const list=sorted(notes,k).filter(n=>!q||[n.text,n.author,n.work,n.remind,(n.tags||[]).join(' '),pad(n.no)].join(' ').toLowerCase().includes(q));
 $('#nbList').innerHTML=list.map(n=>{const t=n.remind||n.text.slice(0,40)+(n.text.length>40?'\u2026':''),s=[n.author,n.loc].filter(Boolean).join(', '),on=queue.includes(n.id);
  return '<li class="nb-row"><label class="nb-sel"><input type="checkbox" data-id="'+n.id+'"'+(on?' checked':'')+' aria-label="Print and share '+pad(n.no)+'"></label><button type="button" class="nb-open" data-id="'+n.id+'"><b>'+pad(n.no)+'</b> <span>'+esc(t)+'</span>'+(s?'<small>'+esc(s)+'</small>':'')+'</button></li>'}).join('');
 $('#nbEmpty').hidden=notes.length>0;$('#nbCount').textContent=notes.length?(list.length===notes.length?notes.length+' notes':list.length+' of '+notes.length+' notes')+(queue.length?' \u00b7 '+queue.length+' ticked':''):'';
 const n=queue.length||notes.length;$('#nbPn').textContent=n;$('#nbSn').textContent=n;$('#nbPrint').disabled=!notes.length;$('#nbShare').disabled=!notes.length}
async function toggleQ(id,on){queue=queue.filter(x=>x!==id);if(on)queue.push(id);await SDB.setQueue(queue);renderHome()}
// ---------- output panel (share or download) ----------
const urls=[];function freeUrls(){while(urls.length)URL.revokeObjectURL(urls.pop())}
function out(sec,files,note){freeUrls();const ul=sec.querySelector('.out-list');
 ul.innerHTML=files.map((f,i)=>'<li><a class="btn" data-i="'+i+'" download="'+esc(f.name)+'">Download '+esc(f.name)+' <small>('+Math.max(1,Math.round(f.size/1024))+' KB)</small></a></li>').join('');
 ul.querySelectorAll('a').forEach(a=>{const u=URL.createObjectURL(files[+a.dataset.i]);urls.push(u);a.href=u});
 const sh=sec.querySelector('.out-share'),can=!!(navigator.canShare&&navigator.share&&navigator.canShare({files}));sh.hidden=!can;
 sh.textContent=files.length>1?'Share '+files.length+' files':'Share';sh.onclick=async()=>{try{await navigator.share({files})}catch(e){if(e&&e.name!=='AbortError')sec.querySelector('.out-note').textContent='Share did not work here. Use Download.'}};
 sec.querySelector('.out-close').onclick=()=>{sec.hidden=true;freeUrls()};sec.querySelector('.out-note').textContent=note||'';sec.hidden=false;
 sec.scrollIntoView({block:'nearest'});(can?sh:ul.querySelector('a')).focus({preventScroll:true});live((files.length>1?files.length+' files':files[0].name)+' ready.')}
// ---------- share and file sheets ----------
function sheet(which){['#nbShareSheet','#nbFileSheet'].forEach(s=>$(s).hidden=s!==which);
 $('#nbShare').setAttribute('aria-expanded',String(!$('#nbShareSheet').hidden));$('#nbFile').setAttribute('aria-expanded',String(!$('#nbFileSheet').hidden))}
function shareInfo(){const n=chosen().length;$('#nbShInfo').textContent=n+(n===1?' note':' notes')+(queue.length?' (ticked)':' (all)')+'. The file has the excerpt, source, reminder, tags and the card back: your own words, agree or not, and your question. It leaves out the unedited paste, print settings and photos. Nothing is sent by this app: you choose where it goes.'}
let pending=null;
function ask(txt,canReplace,fn){pending=fn;$('#fiAskTxt').textContent=txt;$('#fiReplace').hidden=!canReplace;$('#fiAsk').hidden=false;$('#fiMerge').focus()}
async function onImport(f){$('#fiMsg').textContent='';try{const{notes:inc,bad}=await CBFILES.parseShare(f);const pl=CBFILES.plan(notes,inc);
  ask(inc.length+' notes from a file: '+pl.add.length+' new, '+pl.skip+' already here'+(pl.ren?', '+pl.ren+' get a new number because theirs is taken':'')+(bad?'. '+bad+' could not be read and are left out':'')+'.',false,async mode=>{
   if(pl.add.length){await SDB.putMany(pl.add.map(n=>CBFILES.note(Object.assign({},n,{raw:'',links:[],imageId:'',made:stamp(),edited:stamp()}),true)))}
   await reload();renderHome();$('#fiMsg').textContent=pl.add.length?pl.add.length+' notes added.':'Nothing new: every note was already here.'})}
 catch(e){$('#fiMsg').textContent=e.message}}
async function onRestore(f){$('#fiMsg').textContent='';try{const b=await CBFILES.parseBackup(f);const pl=CBFILES.plan(notes,b.notes);
  ask('Backup with '+b.notes.length+' notes. Merge adds '+pl.add.length+' and skips '+pl.skip+'. Replace deletes the '+notes.length+' notes here first.',true,async mode=>{
   if(mode==='replace'){if(!confirm('Replace all '+notes.length+' notes on this phone with the backup?'))return;await SDB.clear();await SDB.putMany(b.notes);await SDB.setQueue(b.queue);if(b.prefs){prefs=SHEET.norm(b.prefs);savePrefs();syncControls()}}
   else{await SDB.putMany(pl.add)}
   await reload();renderHome();$('#fiMsg').textContent=mode==='replace'?'Backup restored.':pl.add.length+' notes added from the backup.'})}
 catch(e){$('#fiMsg').textContent=e.message}}
// ---------- excerpt form ----------
let ed=null,raw='',cleaned=null,keep=new Set(),rules=CLEAN.defaults(),lastJoins=[];
const F=k=>$('#ex'+k);
function fillAuthors(){const s=new Set();notes.forEach(n=>n.author&&s.add(n.author));(window.AUTHORS||[]).forEach(a=>s.add(a.d||a.n));
 $('#exAuList').innerHTML=[...s].slice(0,800).map(n=>'<option value="'+esc(n)+'">').join('')}
function chips(){$('#exChips').innerHTML=CLEAN.RULES.map(([k,l])=>'<button type="button" data-k="'+k+'" aria-pressed="'+!!rules[k]+'">'+l+'</button>').join('')}
function edited(){return cleaned!=null&&F('Text').value!==cleaned}
function chipState(){const e=edited();$('#exChips').querySelectorAll('button').forEach(b=>b.disabled=e);if(e)$('#exSum').textContent='Edited by hand, so the rules are paused. Tap Clean up to run them on the text as it is now.'}
function runClean(){const r=CLEAN.clean(raw,rules,keep);F('Text').value=r.text;cleaned=r.text;lastJoins=r.joins;$('#exUndo').disabled=false;
 $('#exSum').textContent=CLEAN.summary(r.counts);
 $('#exJoins').innerHTML=r.joins.map((j,i)=>'<li><span>'+esc(j.a)+'-'+esc(j.b)+' \u2192 '+esc(keep.has(j.key)?j.a+'-'+j.b:j.a+j.b)+'</span><button type="button" data-i="'+i+'">'+(keep.has(j.key)?'Join':'Keep hyphen')+'</button></li>').join('');
 chipState();words();preview()}
function words(){const n=(F('Text').value.match(/\S+/g)||[]).length;$('#exWc').textContent=n+(n===1?' word':' words')+(n>60?'. Long. Fine for a quotation you will cite; otherwise try the thesis form.':'')}
function formNote(){const tags=F('Tags').value.split(',').map(t=>t.trim()).filter(Boolean);const base=ed||{};
 return CBFILES.note({id:base.id||rid(),no:base.no||nextNo(),kind:base.kind||'extract',text:F('Text').value.trim(),remind:F('Remind').value.trim(),author:F('Author').value.trim(),work:F('Work').value.trim(),
  loc:F('Loc').value.trim(),year:F('Year').value.trim(),dateRead:F('Date').value,edition:F('Ed').value.trim(),tags,mine:base.mine||'',agree:base.agree||'',why:base.why||'',question:base.question||'',back:base.back,
  raw:raw||base.raw||'',links:base.links||[],imageId:base.imageId||'',made:base.made||stamp(),edited:stamp()},true)}
function openForm(n,seed){ed=n||null;raw=n?n.raw||'':'';cleaned=null;keep=new Set();rules=CLEAN.defaults();chips();
 const v=n||seed||{};F('Text').value=v.text||'';F('Author').value=v.author||'';F('Work').value=v.work||'';F('Loc').value=v.loc||'';F('Year').value=v.year||'';
 F('Date').value=v.dateRead||today();F('Ed').value=v.edition||'';F('Remind').value=v.remind||'';F('Tags').value=(v.tags||[]).join(', ');
 $('#exH').innerHTML=n?'<b>EDIT</b> '+pad(n.no):'<b>NEW</b> EXCERPT';$('#exDel').hidden=!n;$('#exUndo').disabled=!raw;$('#exSum').textContent='';$('#exJoins').innerHTML='';$('#exMsg').textContent='';
 if(seed&&seed.text&&!n){raw=seed.text;runClean()}fillAuthors();words();open('exView');preview()}
async function save(then){const n=formNote();if(!n){$('#exMsg').textContent='Write or paste the excerpt first.';F('Text').focus();return null}
 await SDB.put(n);await reload();$('#exMsg').textContent='Saved as '+pad(n.no)+'.';live('Saved '+pad(n.no));
 if(then==='next'){const keepSrc={author:n.author,work:n.work,year:n.year,loc:n.loc,edition:n.edition,dateRead:n.dateRead};openForm(null,null);
  F('Author').value=keepSrc.author;F('Work').value=keepSrc.work;F('Year').value=keepSrc.year;F('Loc').value=keepSrc.loc;F('Ed').value=keepSrc.edition;F('Date').value=keepSrc.dateRead;
  $('#exMsg').textContent='Saved as '+pad(n.no)+'. Same source kept for the next one.';F('Loc').focus();F('Loc').select();return n}
 ed=n;$('#exH').innerHTML='<b>EDIT</b> '+pad(n.no);$('#exDel').hidden=false;return n}
// ---------- previews ----------
let ptimer=0;function preview(){clearTimeout(ptimer);ptimer=setTimeout(drawEx,120)}
let exTok=0;async function drawEx(){if(cur!=='exView')return;const t=++exTok,n=formNote()||{id:'preview',no:ed?ed.no:nextNo(),text:'',remind:'',tags:[]};
 await SHEET.fontsReady(prefs);if(t!==exTok)return;const pg=SHEET.paginate([n],prefs),src=SHEET.render(pg,0,scratch()),c=pg.g.cells[0],cv=$('#exCv');
 cv.width=c.w;cv.height=c.h;cv.getContext('2d').drawImage(src,c.x,c.y,c.w,c.h,0,0,c.w,c.h);const L=pg.cards[0]&&pg.cards[0].L;
 $('#exPv').textContent=(prefs.layout==='1up'?'1-up 4\u00d76 card':'2-up 4\u00d73 card')+' \u00b7 '+prefs.dpi+' dpi'+(L&&!L.ok?' \u00b7 too long for one card':'')+(L&&L.steps.length?' \u00b7 fit: '+L.steps.join(', '):'');
 d.querySelectorAll('.ex-pre button').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.pre===prefs.preset)))}
let sc=null;const scratch=()=>sc||(sc=d.createElement('canvas'));
let prTok=0,raf=0,lastPg=null;function sched(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;drawPr()})}
const printList=()=>adhoc||chosen();
async function drawPr(){if(cur!=='printView')return;const t=++prTok;await SHEET.fontsReady(prefs);if(t!==prTok)return;
 const pg=SHEET.paginate(printList(),prefs);lastPg=pg;page=Math.min(page,pg.pages.length-1);const cv=SHEET.render(pg,page,$('#prCv'));
 const g=pg.g,ov=$('#prOv');ov.width=g.W;ov.height=g.H;const o=ov.getContext('2d');o.clearRect(0,0,g.W,g.H);
 if($('#prGuides').checked){o.fillStyle='rgba(255,42,42,.9)';g.cuts.forEach(y=>{for(let x=0;x<g.W;x+=Math.round(g.dpi/20))o.fillRect(x,y-2,Math.round(g.dpi/40),4)});
  o.strokeStyle='rgba(255,42,42,.5)';o.lineWidth=2;o.setLineDash([6,6]);const s=g.px(prefs.safe);o.strokeRect(s,s,g.W-2*s,g.H-2*s);o.setLineDash([])}
 (pg.pages[page]||[]).forEach((c,k)=>{if(c.L.ok)return;const cl=g.cells[k];o.strokeStyle='#ff2a2a';o.lineWidth=6;o.strokeRect(cl.x+6,cl.y+6,cl.w-12,cl.h-12);
  o.fillStyle='#ff2a2a';o.fillRect(cl.x+6,cl.y+cl.h-g.px(0.28),g.px(1.7),g.px(0.22));o.fillStyle='#000';o.font='700 '+g.px(0.14)+'px ui-monospace,monospace';o.fillText('TOO LONG \u00b7 CUT OFF',cl.x+g.px(0.1),cl.y+cl.h-g.px(0.12))});
 const nc=pg.cards.length,ns=pg.pages.length;$('#prSheet').textContent='Sheet '+(page+1)+' of '+ns;$('#prPrev').disabled=page<=0;$('#prNext').disabled=page>=ns-1;
 const steps=new Set();pg.cards.forEach(c=>c.L.steps.forEach(s=>steps.add(s)));
 $('#prStatus').textContent=g.W+'\u00d7'+g.H+' px \u00b7 '+g.dpi+' dpi \u00b7 '+(prefs.layout==='1up'?'1-up':'2-up')+' \u00b7 '+nc+(nc===1?' card':' cards')+' \u00b7 '+ns+(ns===1?' sheet':' sheets')+(pg.warn?' \u00b7 '+pg.warn+(pg.warn===1?' warning':' warnings'):'');
 const L=pg.cards[0]&&pg.cards[0].L;if(L){const x=Math.round(L.xh),lv=x>=9?'good':x>=8?'borderline':'small';
  $('#prLeg').innerHTML='Legibility: x-height <b class="lg-'+lv+'">'+x+' px, '+lv+'</b> at '+g.dpi+' dpi'+(steps.size?' \u00b7 fit: '+esc([...steps].join(', ')):'')+(pg.warn?' \u00b7 <b class="lg-small">'+pg.warn+' card'+(pg.warn===1?' is':'s are')+' too long: shorten, turn on Continue, or use 1-up</b>':'')}
 else $('#prLeg').textContent='';zoom()}
function zoom(){const z=$('#prZoom').getAttribute('aria-pressed')==='true',p=$('#prPaper'),cv=$('#prCv');
 if(z){const w=cv.width/(window.devicePixelRatio||1);p.style.width=w+'px';p.style.height=(w*1.5)+'px';$('#prFrame').classList.add('z100')}
 else{p.style.width='';p.style.height='';$('#prFrame').classList.remove('z100')}}
function openPrint(list,label){adhoc=list||null;page=0;$('#prOut').hidden=true;
 $('#prSrc').textContent=label||(queue.length?queue.length+' ticked notes, in the order you ticked them.':'All '+notes.length+' notes, by number.');open('printView');syncControls();sched()}
async function makeFiles(kind){const btns=['#prPdf','#prPng','#prTest'].map(s=>$(s));btns.forEach(b=>b.disabled=true);$('#prStatus').textContent='Making files\u2026';
 try{await SHEET.fontsReady(prefs);const files=[],dpi=prefs.dpi;
  if(kind==='test'){const cv=SHEET.testLabel(prefs,scratch()),b=SHEET.bits(cv);files.push(new File([await PNG1.encode(b,dpi)],'copybook-test-label-'+dpi+'dpi.png',{type:'image/png'}));
   files.push(new File([await PDFOUT.make([b],dpi)],'copybook-test-label-'+dpi+'dpi.pdf',{type:'application/pdf'}))}
  else{const pg=SHEET.paginate(printList(),prefs),bs=[];for(let i=0;i<pg.pages.length;i++)bs.push(SHEET.bits(SHEET.render(pg,i,scratch())));
   if(kind==='pdf')files.push(new File([await PDFOUT.make(bs,dpi)],'copybook-sheet-01.pdf',{type:'application/pdf'}));
   else for(let i=0;i<bs.length;i++)files.push(new File([await PNG1.encode(bs[i],dpi)],'copybook-sheet-'+String(i+1).padStart(2,'0')+'.png',{type:'image/png'}))}
  out($('#prOut'),files,kind==='test'?'Print the test label first. The box must measure exactly 1 inch and the border should reach every edge. If it does not, turn off Fit to page in the printer app.':'In the printer app choose Actual size / 100% and turn off Fit to page.'+(kind==='png'&&files.length>1?' Print the PNGs in order: sheet 01 first.':''))}
 catch(e){$('#prStatus').textContent='Could not make the file: '+e.message}finally{btns.forEach(b=>b.disabled=false);sched()}}

// ---------- print controls ----------
const SL={size:['Size (body)','pt',0.25,'size'],lh:['Line height','',0.02,'lh'],ls:['Letter spacing','em',0.005,'ls'],sq:['Text width (squeeze)','%',1,'sq'],
 srcSize:['Source line size','pt',0.25,'srcSize'],margin:['Card margin (all sides)','in',0.01,'margin'],gutter:['Gutter each side of a cut','in',0.01,'gutter'],safe:['Page edge safe margin','in',0.01,'safe']};
const sizeKey=()=>prefs.layout==='1up'?'size1':'size2';
const getV=k=>k==='size'?prefs[sizeKey()]:prefs[k];
const defV=k=>k==='size'?(SHEET.PRESETS[prefs.preset]||SHEET.PRESETS.compact)[sizeKey()]:(SHEET.PRESETS[prefs.preset]||{})[k]!=null?SHEET.PRESETS[prefs.preset][k]:SHEET.DEF[k];
const fmt=(k,v)=>{const st=SL[k][2];const dp=st<0.01?3:st<0.1?2:st<1?2:0;return(+v).toFixed(dp).replace(/\.?0+$/,m=>m.startsWith('.')&&dp?'':m)};
function slHTML(k){const[l,u,st]=SL[k],[a,b]=SHEET.LIM[k==='size'?'size':k];
 return '<div class="sl" data-k="'+k+'"><div class="sl-h"><label class="mk-lbl" for="sl_'+k+'">'+l+'</label><button type="button" class="sl-r" aria-label="Reset '+l+'">Reset</button></div><div class="sl-row"><button type="button" class="sl-m" aria-label="Less '+l+'">\u2212</button><input type="range" id="sl_'+k+'" min="'+a+'" max="'+b+'" step="'+st+'"><button type="button" class="sl-p" aria-label="More '+l+'">+</button><input type="number" class="sl-n" aria-label="'+l+' value" inputmode="decimal" min="'+a+'" max="'+b+'" step="'+st+'"><span class="sl-u">'+u+'</span></div><p class="note sl-msg" aria-live="polite"></p></div>'}
function setV(k,v,msgEl){const lim=SHEET.LIM[k==='size'?'size':k];let x=+v;if(!isFinite(x))x=getV(k);let m='';
 if(x<lim[0]){m='Lowest is '+lim[0]+(SL[k][1]?' '+SL[k][1]:'')+'.';x=lim[0]}else if(x>lim[1]){m='Highest is '+lim[1]+(SL[k][1]?' '+SL[k][1]:'')+'.';x=lim[1]}
 const st=SL[k][2];x=Math.round(x/st)*st;x=+x.toFixed(4);if(k==='size')prefs[sizeKey()]=x;else prefs[k]=x;prefs.preset=presetOf();savePrefs();
 if(!m&&k==='size'&&x<7)m='Under 7 pt may not print clearly. Print the test label to check.';if(!m&&k==='ls'&&x<-0.03)m='Very tight. Letters may touch on thermal paper.';
 if(msgEl)msgEl.textContent=m;syncControls();sched();preview()}
function presetOf(){for(const[k,v]of Object.entries(SHEET.PRESETS))if(prefs.size2===v.size2&&prefs.size1===v.size1&&prefs.lh===v.lh&&prefs.margin===v.margin)return k;return 'custom'}
function syncControls(){d.querySelectorAll('.sl').forEach(el=>{const k=el.dataset.k,v=getV(k);el.querySelector('input[type=range]').value=v;el.querySelector('.sl-n').value=fmt(k,v)});
 const seg=(id,v)=>d.querySelectorAll('#'+id+' [role=radio]').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.v===String(v))));
 seg('prLay',prefs.layout);seg('prDpi',prefs.dpi);seg('prPre',prefs.preset);seg('prWt',prefs.weight);seg('prAl',prefs.align);seg('prSrcM',prefs.src);seg('prCut',prefs.cut);
 $('#prCont').checked=prefs.cont;$('#prFit').checked=prefs.autofit;fpShow()}
function wireSeg(id,key,cast){d.querySelectorAll('#'+id+' [role=radio]').forEach(b=>{b.addEventListener('click',()=>{const v=cast?cast(b.dataset.v):b.dataset.v;
  if(key==='preset'){Object.assign(prefs,SHEET.PRESETS[v]);prefs.preset=v}else prefs[key]=v;savePrefs();syncControls();sched();preview()})});
 const g=$('#'+id);g.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const bs=[...g.querySelectorAll('[role=radio]')];
  let i=bs.indexOf(d.activeElement);i=(i+(e.key==='ArrowRight'||e.key==='ArrowDown'?1:bs.length-1))%bs.length;bs[i].focus();bs[i].click()})}
// ---------- font picker (design 5.9): not a native select, names in their own font, rows load lazily ----------
let fpOpts=[],fpAct=0,fpIO=null;
function fpBuild(){const lb=$('#fpList');lb.innerHTML='';fpOpts=[];
 fpIO='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){CBFONTS.load(e.target._f.id).then(ok=>fpMark(e.target,ok));fpIO.unobserve(e.target)}}),{root:lb,rootMargin:'120px 0px'}):null;
 CBFONTS.ORDER.forEach(g=>{const items=CBFONTS.ALL.filter(f=>f.group===g);if(!items.length)return;
  const h=d.createElement('div');h.className='fp-grp';h.setAttribute('role','presentation');h.textContent=g.toUpperCase();lb.appendChild(h);
  const gr=d.createElement('div');gr.setAttribute('role','group');gr.setAttribute('aria-label',g);lb.appendChild(gr);
  items.forEach(f=>{const o=d.createElement('div');o.setAttribute('role','option');o.id='fpo-'+f.id;o.setAttribute('aria-selected','false');
   o.innerHTML='<span class="nm"></span><span class="st"></span>';o.firstChild.innerHTML='<span class="fn"></span>';o.firstChild.firstChild.textContent=f.name;o.firstChild.firstChild.style.fontFamily=f.css;if(f.credit){const cr=d.createElement('small');cr.className='cr';cr.textContent=' ('+f.credit+')';o.firstChild.appendChild(cr)}o.setAttribute('aria-label',CBFONTS.full(f));o.lastChild.textContent=f.file?'':'built in';
   o._f=f;o._i=fpOpts.length;gr.appendChild(o);fpOpts.push(o);if(f.file){if(fpIO)fpIO.observe(o);else CBFONTS.load(f.id).then(ok=>fpMark(o,ok))}})})}
function fpMark(o,ok){if(!ok&&!navigator.onLine)o.lastChild.textContent='not saved offline'}
function fpSetAct(i){fpAct=Math.max(0,Math.min(fpOpts.length-1,i));fpOpts.forEach((o,k)=>o.classList.toggle('active',k===fpAct));const lb=$('#fpList');lb.setAttribute('aria-activedescendant',fpOpts[fpAct].id);
 const o=fpOpts[fpAct],t=o.offsetTop,b=t+o.offsetHeight;if(t<lb.scrollTop)lb.scrollTop=t-24;else if(b>lb.scrollTop+lb.clientHeight)lb.scrollTop=b-lb.clientHeight}
function fpOpen(){if(!fpOpts.length)fpBuild();$('#fpList').hidden=false;$('#fpBtn').setAttribute('aria-expanded','true');$('#fpBtn .fp-car').textContent='CLOSE \u25b4';
 fpShow();fpSetAct(Math.max(0,fpOpts.findIndex(o=>o._f.id===CBFONTS.by(prefs.font).id)));$('#fpList').focus()}
function fpClose(focus){$('#fpList').hidden=true;$('#fpBtn').setAttribute('aria-expanded','false');$('#fpBtn .fp-car').textContent='OPEN \u25be';if(focus)$('#fpBtn').focus()}
function fpPick(i){const f=fpOpts[i]._f;prefs.font=f.id;savePrefs();fpClose(true);CBFONTS.load(f.id).then(()=>{fpShow();sched();preview()});fpShow();live('Font: '+CBFONTS.full(f))}
function fpTag(f){$('#fpTag').textContent='SAMPLE \u00b7 '+CBFONTS.full(f).toUpperCase()+(f.file&&!CBFONTS.loaded(f.id)&&!navigator.onLine?' \u00b7 NOT SAVED OFFLINE, SYSTEM FONT USED':'')}
function fpShow(){const f=CBFONTS.by(prefs.font);$('#fpNm').innerHTML='<span class="fn"></span>';$('#fpNm').firstChild.textContent=f.name;$('#fpNm').firstChild.style.fontFamily=f.css;if(f.credit){const cr=d.createElement('small');cr.className='cr';cr.textContent=' ('+f.credit+')';$('#fpNm').appendChild(cr)}$('#fpTx').style.fontFamily=f.css;$('#fpSrc').style.fontFamily=f.css;
 fpTag(f);if(f.file&&!CBFONTS.loaded(f.id))CBFONTS.load(f.id).then(()=>{if(CBFONTS.by(prefs.font).id===f.id)fpTag(f)});fpOpts.forEach(o=>o.setAttribute('aria-selected',String(o._f.id===f.id)))}
function fpWire(){const btn=$('#fpBtn'),lb=$('#fpList');btn.addEventListener('click',()=>lb.hidden?fpOpen():fpClose(true));
 btn.addEventListener('keydown',e=>{if(['ArrowDown','ArrowUp','Enter',' '].includes(e.key)){e.preventDefault();fpOpen()}});
 lb.addEventListener('keydown',e=>{const k=e.key;if(k==='ArrowDown'){e.preventDefault();fpSetAct(fpAct+1)}else if(k==='ArrowUp'){e.preventDefault();fpSetAct(fpAct-1)}
  else if(k==='Home'){e.preventDefault();fpSetAct(0)}else if(k==='End'){e.preventDefault();fpSetAct(fpOpts.length-1)}else if(k==='PageDown'){e.preventDefault();fpSetAct(fpAct+6)}
  else if(k==='PageUp'){e.preventDefault();fpSetAct(fpAct-6)}else if(k==='Enter'||k===' '){e.preventDefault();fpPick(fpAct)}else if(k==='Escape'){e.preventDefault();fpClose(true)}
  else if(k==='Tab')fpClose(false);else if(k.length===1&&/\S/.test(k)){const s=k.toLowerCase();for(let n=1;n<=fpOpts.length;n++){const j=(fpAct+n)%fpOpts.length;if(CBFONTS.full(fpOpts[j]._f).toLowerCase().startsWith(s)){fpSetAct(j);break}}}});
 let sx=0,sy=0,moved=false;lb.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;moved=false});
 lb.addEventListener('pointermove',e=>{if(Math.abs(e.clientX-sx)>10||Math.abs(e.clientY-sy)>10)moved=true});
 lb.addEventListener('click',e=>{const o=e.target.closest('[role=option]');if(!o||moved)return;fpPick(o._i)});
 d.addEventListener('pointerdown',e=>{if(!lb.hidden&&!lb.contains(e.target)&&!btn.contains(e.target))fpClose(false)})}
// ---------- build and wire ----------
function build(){if(built)return;built=true;d.getElementById('modeBar').insertAdjacentHTML('beforebegin',HTML);
 const mk=$('#make');if(mk&&!$('#nbOpen'))mk.insertAdjacentHTML('afterend','<button type="button" id="nbOpen" class="study-el">Copy-book</button>');
 const pr=$('#pick .row');if(pr&&!$('#pickNote'))pr.insertAdjacentHTML('beforeend','<button type="button" id="pickNote" class="study-el">To copy-book</button><button type="button" id="pickPrint" class="study-el">Print label</button>');
 $('#slText').innerHTML=['size','lh','ls','sq'].map(slHTML).join('');$('#slSrc').innerHTML=slHTML('srcSize');$('#slMar').innerHTML=['margin','gutter','safe'].map(slHTML).join('');
 d.querySelectorAll('.sl').forEach(el=>{const k=el.dataset.k,msg=el.querySelector('.sl-msg'),st=SL[k][2];
  el.querySelector('input[type=range]').addEventListener('input',e=>setV(k,e.target.value,msg));
  el.querySelector('.sl-n').addEventListener('change',e=>setV(k,e.target.value,msg));
  el.querySelector('.sl-m').addEventListener('click',()=>setV(k,getV(k)-st,msg));el.querySelector('.sl-p').addEventListener('click',()=>setV(k,getV(k)+st,msg));
  el.querySelector('.sl-r').addEventListener('click',()=>setV(k,defV(k),msg))});
 wireSeg('prLay','layout');wireSeg('prDpi','dpi',Number);wireSeg('prPre','preset');wireSeg('prWt','weight',Number);wireSeg('prAl','align');wireSeg('prSrcM','src');wireSeg('prCut','cut');
 $('#prCont').addEventListener('change',e=>{prefs.cont=e.target.checked;savePrefs();sched()});$('#prFit').addEventListener('change',e=>{prefs.autofit=e.target.checked;savePrefs();sched()});
 $('#prGuides').addEventListener('change',sched);$('#prZoom').addEventListener('click',e=>{const b=e.currentTarget;b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));b.textContent=b.getAttribute('aria-pressed')==='true'?'Fit':'100%';zoom()});
 $('#prPrev').addEventListener('click',()=>{page=Math.max(0,page-1);sched()});$('#prNext').addEventListener('click',()=>{page++;sched()});
 $('#prPdf').addEventListener('click',()=>makeFiles('pdf'));$('#prPng').addEventListener('click',()=>makeFiles('png'));$('#prTest').addEventListener('click',()=>makeFiles('test'));
 $('#prBack').addEventListener('click',()=>{adhoc=null;renderHome();open('nbView')});fpWire();
 // home
 $('#nbOpen').addEventListener('click',goHome);$('#nbBack').addEventListener('click',closeAll);$('#nbQ').addEventListener('input',renderHome);$('#nbSort').addEventListener('change',renderHome);
 $('#nbList').addEventListener('change',e=>{const c=e.target.closest('input[type=checkbox]');if(c)toggleQ(c.dataset.id,c.checked)});
 $('#nbList').addEventListener('click',e=>{const b=e.target.closest('.nb-open');if(b)openForm(notes.find(n=>n.id===b.dataset.id))});
 $('#nbNew').addEventListener('click',()=>openForm(null));$('#nbPrint').addEventListener('click',()=>openPrint(null));
 $('#nbShare').addEventListener('click',()=>{shareInfo();sheet('#nbShareSheet')});$('#nbFile').addEventListener('click',()=>{$('#fiAsk').hidden=true;sheet('#nbFileSheet')});
 $('#shClose').addEventListener('click',()=>sheet(null));$('#fiClose').addEventListener('click',()=>sheet(null));
 $('#shJson').addEventListener('click',()=>out($('#nbOut'),[CBFILES.shareJSON(chosen())],'Send it with any app you like. The other person opens Copy-book, File, Import shared notes. Their notes are never overwritten.'));
 $('#shTxt').addEventListener('click',()=>out($('#nbOut'),[CBFILES.shareTXT(chosen())],'Plain text for reading in any app. It does not import back; use the .json for that.'));
 $('#bkMake').addEventListener('click',()=>out($('#nbOut'),[CBFILES.backup(notes,queue,prefs)],'Keep the backup somewhere safe, for example in Files. Restore it with File, Restore backup.'));
 $('#imFile').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';onImport(f)});$('#bkFile').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';onRestore(f)});
 $('#fiMerge').addEventListener('click',async()=>{$('#fiAsk').hidden=true;const p=pending;pending=null;if(p)await p('merge')});
 $('#fiReplace').addEventListener('click',async()=>{$('#fiAsk').hidden=true;const p=pending;pending=null;if(p)await p('replace')});
 $('#fiCancel').addEventListener('click',()=>{$('#fiAsk').hidden=true;pending=null;$('#fiMsg').textContent='Nothing changed.'});
 // excerpt
 $('#exBack').addEventListener('click',goHome);const ta=F('Text');
 ta.addEventListener('paste',()=>setTimeout(()=>{raw=ta.value;runClean()},0));ta.addEventListener('input',()=>{words();chipState();preview()});
 ['Author','Work','Loc','Year','Date','Ed','Remind','Tags'].forEach(k=>F(k).addEventListener('input',preview));
 $('#exPaste').addEventListener('click',async()=>{try{const t=await navigator.clipboard.readText();if(!t){$('#exSum').textContent='The clipboard is empty.';return}ta.value=t;raw=t;runClean()}
  catch(_){$('#exSum').textContent='Paste was not allowed. Long-press the box, then Paste.';ta.focus()}});
 $('#exRead').addEventListener('click',e=>{const b=e.currentTarget;if(!window.SPEAK||!SPEAK.ok){$('#exMsg').textContent='Read back is not available in this browser.';return}
  if(SPEAK.on){SPEAK.stop(true);b.setAttribute('aria-pressed','false');b.textContent='Read back';return}
  if(SPEAK.speak({q:ta.value||'Nothing written yet.',who:F('Author').value||'no author'})){b.setAttribute('aria-pressed','true');b.textContent='Stop reading';
   const t=setInterval(()=>{if(!SPEAK.on){clearInterval(t);b.setAttribute('aria-pressed','false');b.textContent='Read back'}},400)}});
 $('#exChips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;rules[b.dataset.k]=!rules[b.dataset.k];b.setAttribute('aria-pressed',String(!!rules[b.dataset.k]));if(raw&&!edited())runClean()});
 $('#exClean').addEventListener('click',()=>{if(!raw||edited())raw=ta.value;keep=new Set();runClean()});
 $('#exUndo').addEventListener('click',()=>{if(!raw)return;ta.value=raw;cleaned=null;$('#exJoins').innerHTML='';$('#exSum').textContent='Cleanup undone. This is the text as pasted.';chipState();words();preview()});
 $('#exJoins').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const j=lastJoins[+b.dataset.i];if(!j)return;keep.has(j.key)?keep.delete(j.key):keep.add(j.key);if(!edited())runClean()});
 d.querySelectorAll('.ex-pre button').forEach(b=>b.addEventListener('click',()=>{Object.assign(prefs,SHEET.PRESETS[b.dataset.pre]);prefs.preset=b.dataset.pre;savePrefs();preview()}));
 $('#exSave').addEventListener('click',()=>save());$('#exNext').addEventListener('click',()=>save('next'));
 $('#exQ').addEventListener('click',async()=>{const n=await save();if(!n)return;if(!queue.includes(n.id)){queue.push(n.id);await SDB.setQueue(queue)}openPrint(null)});
 $('#exDel').addEventListener('click',async()=>{if(!ed||!confirm('Delete '+pad(ed.no)+'? This cannot be undone.'))return;await SDB.del(ed.id);queue=queue.filter(x=>x!==ed.id);await SDB.setQueue(queue);await reload();goHome();live('Note deleted.')});
 // picked card in the box
 const picked=()=>{if(!window.BOX||BOX.sel<0)return null;const c=BOX.deck[BOX.sel];return c?{text:c.q,author:c.who,work:c.src||''}:null};
 $('#pickNote').addEventListener('click',()=>{const s=picked();if(s)openForm(null,s)});
 $('#pickPrint').addEventListener('click',()=>{const s=picked();if(s)openPrint([Object.assign({id:'box-card',no:0,remind:'',tags:[],loc:''},s)],'One card from the box. It is not saved in the copy-book.')});
 if(window.AUTHORS_READY)AUTHORS_READY.then(fillAuthors).catch(()=>{});watch();syncControls()}
async function goHome(){await reload();renderHome();sheet(null);$('#nbOut').hidden=true;open('nbView')}
let asked=false;
async function on(byUser){build();await reload();
 if(byUser&&!asked){asked=true;try{if(navigator.storage&&navigator.storage.persist)await navigator.storage.persist()}catch(_){}live('Copy-book added to the box controls.')}
 const v=P.get('cb');if(v==='home')goHome();else if(v==='new')openForm(null);else if(v==='print')openPrint(null)}
function off(){closeAll()}
return{on,off,open,get notes(){return notes},get prefs(){return prefs},_paginate:()=>lastPg}})();
