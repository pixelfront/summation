// Copy-book UI: Copy-book home, New excerpt (with Place, links, image row) and Print sheet (fronts, Sandwich or Consecutive backs). Runs only after the self-education switch is turned on.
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
 <div class="nb-s"><label class="mk-lbl" for="nbSort">Sort</label><select id="nbSort"><option value="no">Number</option><option value="zid">ID order</option><option value="src">Source order</option><option value="read">Date read</option></select></div></div>
 <div class="nb-cnt"><p class="note" id="nbCount"></p><button type="button" id="nbPv" aria-pressed="true" hidden>Hide quote text</button></div>
 <ul id="nbList" class="nb-list" aria-label="Notes"></ul>
 <div id="nbEmpty" class="nb-empty" hidden><p class="nb-k">${KRUP}</p><p class="note">N. K. Krupskaya. Tap New excerpt to start your copy-book.</p></div>
 <p class="note">Tick a note to put it on the print sheet and in Share. With nothing ticked, Print and Share use every note.</p>
 <div class="row nb-conv study-el"><button type="button" id="nbFromQd" class="study-el" aria-haspopup="dialog">From Quote Deck</button><button type="button" id="nbToQd" class="study-el">To Quote Deck</button><button type="button" id="nbFill" class="study-el">Fill missing portraits</button></div>
 <section id="nbFillBox" class="ctl study-el" hidden aria-labelledby="nbFillH"><h2 id="nbFillH">FILL MISSING PORTRAITS</h2><p class="note" id="nbFillNotice"></p><div class="row"><button type="button" id="nbFillGo" class="pri">Run</button><button type="button" id="nbFillUndo" hidden>Undo all</button><button type="button" id="nbFillClose">Close</button></div><p class="note" id="nbFillMsg" aria-live="polite"></p><ul id="nbFillList" class="cb-fill-list" hidden></ul><div class="row" id="nbFillApplyRow" hidden><button type="button" id="nbFillApply" class="pri">Apply checked</button></div></section>
 <p class="note study-el" id="nbConv" hidden></p>
</div>
<div class="row sv-bar"><button type="button" id="nbNew" class="pri">New excerpt</button><button type="button" id="nbPrint">Print (<span id="nbPn">0</span>)</button><button type="button" id="nbShare" aria-expanded="false" aria-controls="nbShareSheet">Share (<span id="nbSn">0</span>)</button><button type="button" id="nbFile" aria-expanded="false" aria-controls="nbFileSheet">File</button></div>
<section id="nbShareSheet" class="ctl" hidden aria-labelledby="nbShH"><h2 id="nbShH">SHARE NOTES AS A FILE</h2>
 <p class="note" id="nbShInfo"></p>
 <div class="row"><button type="button" id="shJson" class="pri">Notes file (.json, imports back)</button><button type="button" id="shTxt">Plain text (.txt)</button><button type="button" id="shMd">Markdown (.md)</button><button type="button" id="shClose">Close</button></div></section>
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
<p class="note study-el ex-dup" id="exDup" hidden></p>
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
  <div class="ex-w"><label class="mk-lbl" for="exTags">Theme tags (comma between)</label><input id="exTags" type="text" autocomplete="off" spellcheck="false"><p class="note ex-tagv" id="exTagV"></p></div>
  <div class="ex-w"><label class="mk-lbl" for="exPub">Date published (optional, e.g. March 1875)</label><input id="exPub" type="text" maxlength="40" autocomplete="off"></div>
  <div class="ex-w"><label class="mk-lbl" for="exOrg">Other notes (organising; type [[1a]] to link a card)</label><textarea id="exOrg" rows="3" maxlength="1000" spellcheck="true"></textarea><p class="note" id="exOrgN"></p></div>
 </div>
 <div class="ex-img" role="group" aria-labelledby="imH"><span class="mk-lbl" id="imH">Image</span>
  <div class="ex-imrow"><canvas id="exImTh" class="ex-imth" role="img" aria-label="Chosen photo" hidden></canvas><span id="exImNone" class="note">No photo.</span></div>
  <div class="row"><label class="btn file" for="exImFile" id="exImUp">Upload photo<input id="exImFile" type="file" accept="image/*"></label><button type="button" id="exImSearch">Search images</button><button type="button" id="exImTop">Use top portrait</button><button type="button" id="exImEdit" hidden>Change</button><button type="button" id="exImDel" hidden>Remove</button><button type="button" id="exImNoneBtn" hidden>No portrait</button><button type="button" id="exImDefBtn" hidden>Use default portrait</button><button type="button" id="exImTopUndo" hidden>Undo</button></div>
  <div class="seg" role="radiogroup" aria-label="Photo side" id="exImSide" hidden><button type="button" role="radio" data-v="back">Side: Back</button><button type="button" role="radio" data-v="front">Front</button></div>
  <div id="exImTopAsk" class="ex-topask" role="group" aria-labelledby="exImTopAskT" hidden><p class="note" id="exImTopAskT"></p><div class="row"><button type="button" id="exImTopGo" class="pri">Search Wikimedia</button><button type="button" id="exImTopNo">Cancel</button></div></div>
  <p class="note" id="exImMsg" aria-live="polite"></p>
  <p class="note">Photos are redrawn on this phone before they are saved, so location and camera data and the file name are dropped. Search images connects only when you tap Search.</p></div>
 <div class="ex-links" role="group" aria-labelledby="lkH"><span class="mk-lbl" id="lkH">Links</span><ul class="ex-ll" id="exLinks" aria-labelledby="lkH"></ul>
  <div class="row"><button type="button" id="exLinkAdd" aria-haspopup="dialog">Add link</button></div>
  <span class="mk-lbl" id="blH">Backlinks</span><ul class="ex-ll" id="exBl" aria-labelledby="blH"></ul></div>
 <datalist id="exAuList"></datalist>
 <div class="ex-prev"><span class="mk-lbl">Card preview</span>
  <div class="ex-pre" role="radiogroup" aria-label="Text size preset"><button type="button" role="radio" data-pre="compact">Compact</button><button type="button" role="radio" data-pre="standard">Standard</button><button type="button" role="radio" data-pre="roomy">Roomy</button></div>
  <canvas id="exCv" class="paper" role="img" aria-label="Preview of the printed card"></canvas><canvas id="exCvB" class="paper" role="img" aria-label="Preview of the card back"></canvas><p class="note" id="exPv" aria-live="polite"></p></div>
 <div class="ex-place" id="exPlace" role="group" aria-labelledby="plcH"><span class="mk-lbl" id="plcH">Place</span>
  <div class="seg" role="radiogroup" aria-labelledby="plcH" id="exPm"><button type="button" role="radio" data-v="keep">Keep ID</button><button type="button" role="radio" data-v="new">New thread</button><button type="button" role="radio" data-v="cont">Continue from</button><button type="button" role="radio" data-v="branch">Branch from</button></div>
  <button type="button" id="exRef" class="ex-ref" aria-haspopup="dialog"></button>
  <label class="mk-lbl" for="exZid">Card ID</label><input id="exZid" type="text" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="24" aria-describedby="exZmsg">
  <p class="note" id="exZmsg" aria-live="polite"></p></div>
 <div class="row"><button type="button" id="exSave" class="pri">Save</button><button type="button" id="exNext">Save + next from same source</button><button type="button" id="exQ">Add to print sheet</button><button type="button" id="exDel" class="burnbtn" hidden>Delete</button></div>
 <div class="row" id="exMore" hidden><button type="button" id="exCont">Continue</button><button type="button" id="exBranch">Branch</button><button type="button" id="exToQd" class="study-el">To Quote Deck</button></div>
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
  <div class="seg" role="radiogroup" aria-label="1-up orientation" id="prOri" hidden><button type="button" role="radio" data-v="landscape">Landscape</button><button type="button" role="radio" data-v="portrait">Portrait</button></div>
  <div class="seg" role="radiogroup" aria-label="Printer resolution" id="prDpi"><button type="button" role="radio" data-v="203">203 dpi</button><button type="button" role="radio" data-v="300">300 dpi</button></div>
  <label class="chk"><input type="checkbox" id="prCont">Continue long notes on the next card</label>
  <p class="note">One page is one 4&times;6 label. Cut 2-up labels across at the ticks (3 in).</p></details>
 <details open><summary>Text</summary>
  <div class="seg" role="radiogroup" aria-label="Preset" id="prPre"><button type="button" role="radio" data-v="compact">Compact</button><button type="button" role="radio" data-v="standard">Standard</button><button type="button" role="radio" data-v="roomy">Roomy</button></div>
  <span class="mk-lbl" id="fpL">Font</span>
  <button type="button" class="fp-btn" id="fpBtn" aria-haspopup="dialog" aria-expanded="false" aria-labelledby="fpL fpNm"><span class="fp-nm" id="fpNm">Roboto Condensed</span><span class="fp-car" aria-hidden="true">OPEN &#9652;</span></button>
  <div class="fp-sample" aria-live="polite"><div class="fp-tag" id="fpTag">SAMPLE</div><p class="fp-tx" id="fpTx">A notebook keeps what the day would otherwise lose.</p><p class="fp-src" id="fpSrc">Short notes, read again next week.</p></div>
  <div id="slText"></div>
  <div class="seg" role="radiogroup" aria-label="Weight" id="prWt"><button type="button" role="radio" data-v="400">Regular</button><button type="button" role="radio" data-v="700">Bold</button></div>
  <div class="seg" role="radiogroup" aria-label="Alignment" id="prAl"><button type="button" role="radio" data-v="left">Left</button><button type="button" role="radio" data-v="justify">Justified</button></div>
  <div class="seg" role="radiogroup" aria-label="Source line" id="prSrcM"><button type="button" role="radio" data-v="short">Source: short</button><button type="button" role="radio" data-v="full">Full</button><button type="button" role="radio" data-v="off">Off</button></div>
  <div id="slSrc"></div>
  <label class="chk"><input type="checkbox" id="prFit">Auto-fit long notes</label>
  <p class="note" id="prLeg"></p><p class="note">Fonts are bundled with the app and load from this site only. <a class="lic" href="fonts/copybook/licenses/FONTS-LICENSES.txt" target="_blank" rel="noopener">Copy-book fonts</a>: names, authors and licences.</p></details>
 <details open><summary>Front/back</summary>
  <div class="seg" role="radiogroup" aria-label="Sides" id="prSides"><button type="button" role="radio" data-v="front">Fronts only</button><button type="button" role="radio" data-v="sandwich">Sandwich</button><button type="button" role="radio" data-v="consecutive">Consecutive</button></div>
  <div class="seg" role="radiogroup" aria-label="Turn the sheet" id="prFlip"><button type="button" role="radio" data-v="page">Turn like a page</button><button type="button" role="radio" data-v="notepad">Like a notepad</button></div>
  <label class="chk"><input type="checkbox" id="prIds">Print ID and tags</label>
  <div id="slOff"></div>
  <p class="note">Sandwich: sheet 1 front, sheet 1 back, and so on; stick each back sheet on its front (back offset moves the back to line up). Consecutive: each front label is followed by its back label, and every back also prints its card number.</p></details>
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
function closeAll(){if(window.CBDLG)CBDLG.close('leave');const was=cur;MY().forEach(v=>v.hidden=true);cur=null;if(window.SPEAK)SPEAK.stop();if(was&&window.APP)APP.show('box')}
function watch(){new MutationObserver(()=>{if(!cur)return;if(APPV.some(s=>{const e=$(s);return e&&!e.hidden})){cur=null;MY().forEach(v=>{if(!v.hidden)v.hidden=true})}})
 .observe(d.body,{subtree:true,attributes:true,attributeFilter:['hidden']})}
// ---------- data ----------
async function reload(){notes=await SDB.all();const ids=new Set(notes.map(n=>n.id));queue=(await SDB.getQueue()).filter(x=>ids.has(x));
 const before=notes.map(n=>n.zid),z=new Set();if(notes.some(n=>!CBZID.valid(n.zid)||z.has(n.zid)||!z.add(n.zid))){CBZID.assign(notes);const ch=notes.filter((n,i)=>n.zid!==before[i]);if(ch.length)await SDB.putMany(ch)}}
const zset=ex=>new Set(notes.filter(n=>n.id!==ex).map(n=>n.zid).filter(Boolean));
const zl=z=>'[['+z+']]';
const nextNo=()=>Math.max(0,...notes.map(n=>n.no||0))+1;
function sorted(list,k){const a=list.slice();const nat=(x,y)=>String(x||'').localeCompare(String(y||''),undefined,{numeric:true,sensitivity:'base'});
 if(k==='src')a.sort((x,y)=>nat(x.author,y.author)||nat(x.work,y.work)||nat(x.loc,y.loc)||x.no-y.no);
 else if(k==='zid')return CBZID.sort(a);else if(k==='read')a.sort((x,y)=>String(y.dateRead).localeCompare(String(x.dateRead))||x.no-y.no);else a.sort((x,y)=>x.no-y.no);return a}
const chosen=()=>queue.length?queue.map(id=>notes.find(n=>n.id===id)).filter(Boolean):sorted(notes,'no');
// ---------- home ----------
function renderHome(){const q=$('#nbQ').value.trim().toLowerCase(),k=$('#nbSort').value;
 const list=sorted(notes,k).filter(n=>!q||[n.text,n.author,n.work,n.remind,(n.tags||[]).join(' '),pad(n.no),n.zid,zl(n.zid)].join(' ').toLowerCase().includes(q));
 $('#nbList').innerHTML=list.map(n=>{const t=n.remind||n.text.slice(0,40)+(n.text.length>40?'\u2026':''),s=[[n.author,n.loc].filter(Boolean).join(', '),(n.tags||[]).map(CBFILES.tag).join(' ')].filter(Boolean).join(' \u00b7 '),on=queue.includes(n.id),ind=k==='zid'?Math.min(3,CBZID.depth(n.zid))*8:0;
  const bpR=(!(n.imageId&&n.photo)&&window.PORTRAITS)?PORTRAITS.resolveForNote(n):null;const th=bpR?'<img class="nb-th" alt="" src="'+esc(bpR.src)+'">':'';return '<li class="nb-row"><label class="nb-sel"><input type="checkbox" data-id="'+n.id+'"'+(on?' checked':'')+' aria-label="Print and share '+pad(n.no)+'"></label><button type="button" class="nb-open" data-id="'+n.id+'"'+(ind?' style="padding-left:'+(6+ind)+'px"':'')+'>'+th+'<b>'+pad(n.no)+'</b> <span class="nb-z">'+esc(n.zid||'')+'</span> <span>'+esc(t)+'</span>'+(prefs.listPreview&&n.text?'<span class="nb-pv">'+esc(n.text)+'</span>':'')+(s?'<small>'+esc(s)+'</small>':'')+'</button></li>'}).join('');
 $('#nbEmpty').hidden=notes.length>0;{const pv=$('#nbPv');pv.hidden=!notes.length;pv.setAttribute('aria-pressed',String(!!prefs.listPreview));pv.textContent=prefs.listPreview?'Hide quote text':'Show quote text'}$('#nbCount').textContent=notes.length?(list.length===notes.length?notes.length+' notes':list.length+' of '+notes.length+' notes')+(queue.length?' \u00b7 '+queue.length+' ticked':''):'';
 $('#nbToQd').disabled=!notes.length;const n=queue.length||notes.length;$('#nbPn').textContent=n;$('#nbSn').textContent=n;$('#nbPrint').disabled=!notes.length;$('#nbShare').disabled=!notes.length}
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
function shareInfo(){const n=chosen().length;$('#nbShInfo').textContent=n+(n===1?' note':' notes')+(queue.length?' (ticked)':' (all)')+'. The file has the excerpt, source, reminder, tags and the card back: your own words, agree or not, and your question. It also has card IDs, date published and links (as IDs). It leaves out the unedited paste, organising notes, print settings and photos: photos stay on this phone and go only into your own backup. Markdown (.md) is one copybook.md file in ID order, without photos. Nothing is sent by this app: you choose where it goes.'}
let pending=null;
function ask(txt,canReplace,fn){pending=fn;$('#fiAskTxt').textContent=txt;$('#fiReplace').hidden=!canReplace;$('#fiAsk').hidden=false;$('#fiMerge').focus()}
const chg=pl=>pl.changes&&pl.changes.length?' Card IDs already used here get the next free number: '+pl.changes.map(c=>c.from+' \u2192 '+c.to).join(', ')+'.':'';
async function onImport(f){$('#fiMsg').textContent='';try{const{notes:inc,bad}=await CBFILES.parseShare(f);const pl=CBFILES.plan(notes,inc);
  const rc=pl.changes.length;ask(inc.length+' notes from a file: '+pl.add.length+' new, '+pl.skip+' already here'+(rc?', '+rc+(rc===1?' gets a new number because theirs is taken':' get a new number because theirs are taken'):'')+(bad?'. '+bad+' could not be read and are left out':'')+'.'+chg(pl),false,async mode=>{
   if(pl.add.length){await SDB.putMany(pl.add.map(n=>CBFILES.note(Object.assign({},n,{raw:'',orgNotes:'',links:n.links||[],imageId:'',photo:null,made:stamp(),edited:stamp()}),true)))}
   await reload();renderHome();$('#fiMsg').textContent=pl.add.length?pl.add.length+' notes added.':'Nothing new: every note was already here.'})}
 catch(e){$('#fiMsg').textContent=e.message}}
async function onRestore(f){$('#fiMsg').textContent='';try{const b=await CBFILES.parseBackup(f);const pl=CBFILES.plan(notes,b.notes);
  ask('Backup with '+b.notes.length+' notes and '+b.photos.length+' photos. Merge adds '+pl.add.length+' and skips '+pl.skip+'. Replace deletes the '+notes.length+' notes here first.'+chg(pl),true,async mode=>{
   if(mode==='replace'){if(!confirm('Replace all '+notes.length+' notes on this phone with the backup?'))return;await SDB.clear();await SDB.putMany(b.notes);for(const p of b.photos)await SDB.putPhoto(p);await SDB.setQueue(b.queue);if(b.prefs){prefs=SHEET.norm(b.prefs);savePrefs();syncControls()}}
   else{const want=new Set(pl.add.map(n=>n.imageId).filter(Boolean));await SDB.putMany(pl.add);for(const p of b.photos)if(want.has(p.id)&&!(await SDB.getPhoto(p.id)))await SDB.putPhoto(p)}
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
 return CBFILES.note({id:base.id||rid(),zid:F('Zid').value.trim(),published:F('Pub').value.trim(),orgNotes:F('Org').value,photo:edImg?edImg.photo:(edBp?{side:edBpSide,bp:edBp}:null),no:base.no||nextNo(),kind:base.kind||'extract',text:F('Text').value.trim(),remind:F('Remind').value.trim(),author:F('Author').value.trim(),work:F('Work').value.trim(),
  loc:F('Loc').value.trim(),year:F('Year').value.trim(),dateRead:F('Date').value,edition:F('Ed').value.trim(),tags,mine:base.mine||'',agree:base.agree||'',why:base.why||'',question:base.question||'',back:base.back,
  raw:raw||base.raw||'',links:edLinks.slice(),imageId:edImg?edImg.imageId:'',made:base.made||stamp(),edited:stamp()},true)}
function openForm(n,seed,place){ed=n||null;edLinks=n?(n.links||[]).map(l=>Object.assign({},l)):[];edImg=n&&n.imageId&&n.photo?{imageId:n.imageId,photo:Object.assign({},n.photo)}:null;edOldImg=n?n.imageId||'':'';edBp=!edImg&&n&&n.photo&&n.photo.bp?n.photo.bp:(!edImg&&seed&&seed.bp?seed.bp:'');edBpSide=!edImg&&n&&n.photo&&n.photo.side?n.photo.side:'back';edTopPrev=null;if($('#exImTopUndo'))$('#exImTopUndo').hidden=true;$('#exImMsg').textContent='';raw=n?n.raw||'':'';cleaned=null;keep=new Set();rules=CLEAN.defaults();chips();
 const v=n||seed||{};F('Text').value=v.text||'';F('Author').value=v.author||'';F('Work').value=v.work||'';F('Loc').value=v.loc||'';F('Year').value=v.year||'';
 F('Date').value=v.dateRead||today();F('Ed').value=v.edition||'';F('Remind').value=v.remind||'';F('Tags').value=(v.tags||[]).join(', ');F('Pub').value=n?n.published||'':'';F('Org').value=(n||seed||{}).orgNotes||'';$('#exMore').hidden=!n;
  {const du=!n&&seed&&seed.fromDeck?notes.find(x=>dupKey(x.text,x.author)===dupKey(seed.text,seed.author)):null,el=$('#exDup');el.hidden=!du;el.textContent=du?'Already in Copy-book as '+zl(du.zid)+'.':''}
 plMode=n?'keep':(place&&place.mode)||'new';plRef=(place&&place.ref)||(n?n.id:lastId);if(!notes.some(x=>x.id===plRef))plRef=(CBZID.sort(notes).pop()||{}).id||null;placeSync(true);linksRender();imgRender();tagView();orgCount();
 $('#exH').innerHTML=n?'<b>EDIT</b> '+pad(n.no)+' <span class="ex-hz">'+esc(zl(n.zid))+'</span>':'<b>NEW</b> EXCERPT';$('#exDel').hidden=!n;$('#exUndo').disabled=!raw;$('#exSum').textContent='';$('#exJoins').innerHTML='';$('#exMsg').textContent='';
 if(seed&&seed.text&&!n){raw=seed.text;runClean()}fillAuthors();words();open('exView');preview()}
async function save(then){if(!placeCheck()){$('#exMsg').textContent='Fix the card ID first.';F('Zid').focus();return null}
 const n=formNote();if(!n){$('#exMsg').textContent='Write or paste the excerpt first.';F('Text').focus();return null}
 await SDB.put(n);if(edOldImg&&edOldImg!==n.imageId){try{await SDB.delPhoto(edOldImg)}catch(_){}}edOldImg=n.imageId;lastId=n.id;await reload();$('#exMsg').textContent='Saved as '+pad(n.no)+' \u00b7 '+zl(n.zid)+'.';live('Saved '+pad(n.no)+', card ID '+n.zid);
 if(then==='next'){const keepSrc={author:n.author,work:n.work,year:n.year,loc:n.loc,edition:n.edition,dateRead:n.dateRead};openForm(null,null);
  F('Author').value=keepSrc.author;F('Work').value=keepSrc.work;F('Year').value=keepSrc.year;F('Loc').value=keepSrc.loc;F('Ed').value=keepSrc.edition;F('Date').value=keepSrc.dateRead;
  $('#exMsg').textContent='Saved as '+pad(n.no)+' \u00b7 '+zl(n.zid)+'. Same source kept for the next one.';F('Loc').focus();F('Loc').select();return n}
 ed=n;edLinks=(n.links||[]).map(l=>Object.assign({},l));$('#exH').innerHTML='<b>EDIT</b> '+pad(n.no)+' <span class="ex-hz">'+esc(zl(n.zid))+'</span>';$('#exDel').hidden=false;$('#exMore').hidden=false;plMode='keep';plRef=n.id;placeSync(true);linksRender();return n}
// ---------- place (Luhmann ID) ----------
let plMode='new',plRef=null,lastId=null,edLinks=[],edImg=null,edOldImg='';let edBp='',edBpSide='back',edTopPrev=null;
const byId=id=>notes.find(n=>n.id===id)||null;
const firstWords=n=>n?(n.author?n.author+' \u2014 ':'')+CBFILES.words(n.remind||n.text,5):'';
function suggest(){const used=zset(ed&&ed.id),r=byId(plRef);
 if(plMode==='keep'&&ed)return ed.zid;if((plMode==='cont'||plMode==='branch')&&r&&r.zid)return plMode==='cont'?CBZID.sibling(r.zid,used):CBZID.child(r.zid,used);return CBZID.nextTop(used)}
function placeSync(fill){const has=notes.some(n=>!ed||n.id!==ed.id);d.querySelectorAll('#exPm [role=radio]').forEach(b=>{const v=b.dataset.v;b.hidden=v==='keep'&&!ed;b.disabled=(v==='cont'||v==='branch')&&!has;b.setAttribute('aria-checked',String(v===plMode))});
 const r=byId(plRef),rb=$('#exRef');rb.hidden=!(plMode==='cont'||plMode==='branch');rb.innerHTML=r?'From card: <b>'+esc(zl(r.zid))+'</b> '+esc(firstWords(r))+' <span aria-hidden="true">&#9662;</span>':'Pick a card';
 if(fill)F('Zid').value=suggest();placeCheck()}
function placeCheck(){const v=F('Zid').value.trim(),used=zset(ed&&ed.id),m=$('#exZmsg');let ok=true,msg='';
 if(!CBZID.valid(v)){ok=false;msg=v?v+' is not a card ID. Use a number, then letters and numbers in turn: 1, 1a, 1a1, 2. Next free is '+CBZID.nextTop(used)+'.':'Type a card ID. Next free is '+CBZID.nextTop(used)+'.'}
 else if(used.has(v)){ok=false;msg=v+' is already used; next free is '+CBZID.nextFree(v,used)}
 else if(ed&&ed.zid&&v!==ed.zid)msg='Change ID: cards you already printed still show '+zl(ed.zid)+'. Links stay connected, because they use the card itself, not its ID.';
 else msg='Card ID '+zl(v)+(plMode==='new'?' starts a new thread.':plMode==='cont'?' continues the thread.':plMode==='branch'?' branches off.':'.');
 m.textContent=msg;m.classList.toggle('lg-small',!ok||(!!ed&&!!ed.zid&&v!==ed.zid));F('Zid').setAttribute('aria-invalid',String(!ok));['#exSave','#exNext','#exQ'].forEach(s=>$(s).disabled=!ok);return ok}
// card search sheet (section 0 sheet): ID, author and first words
function pickCard(title,opener,exclude,onPick){CBDLG.open({title,id:'pcSheet',opener,build:(body,api)=>{
  body.innerHTML='<div class="pc"><label class="mk-lbl" for="pcQ">Search cards</label><input id="pcQ" type="search" autocomplete="off" spellcheck="false" placeholder="ID, words or author"><ul class="pc-list" id="pcL" aria-label="Cards"></ul></div>';
  const L=body.querySelector('#pcL'),q=body.querySelector('#pcQ');
  const draw=()=>{const s=q.value.trim().toLowerCase(),list=CBZID.sort(notes).filter(n=>!exclude||!exclude.includes(n.id)).filter(n=>!s||[n.zid,zl(n.zid),n.author,n.text,n.remind].join(' ').toLowerCase().includes(s));
   L.innerHTML=list.length?list.map(n=>'<li><button type="button" class="pc-row" data-id="'+n.id+'"><b>'+esc(zl(n.zid))+'</b> <span>'+esc(firstWords(n))+'</span></button></li>').join(''):'<li class="note">No cards match.</li>'};
  q.addEventListener('input',draw);L.addEventListener('click',e=>{const b=e.target.closest('.pc-row');if(!b)return;api.close('pick');onPick(byId(b.dataset.id))});draw()},initial:b=>b.querySelector('#pcQ')})}
// ---------- links and backlinks ----------
function linksRender(){const cur={id:ed?ed.id:'(new)',zid:F('Zid').value.trim(),links:edLinks,orgNotes:F('Org').value},all=notes.filter(n=>n.id!==cur.id).concat([cur]),L=CBFILES.linksOf(cur,all);
 const stored=edLinks.length;$('#exLinks').innerHTML=L.length?L.map((l,i)=>'<li class="ex-lk"><span class="ex-lt">'+(l.missing?'<i>missing</i> ':'')+'<b>'+esc(zl(l.zid))+'</b> '+esc(l.note?CBFILES.words(l.note.text):'')+(l.typed?' <small>(typed in notes)</small>':'')+'</span>'+
  (i<stored?'<select aria-label="Link type for '+esc(zl(l.zid))+'" data-i="'+i+'">'+CBFILES.RELS.map(r=>'<option'+(r===l.rel?' selected':'')+'>'+r+'</option>').join('')+'</select><button type="button" class="ex-lx" data-i="'+i+'" aria-label="Remove link to '+esc(zl(l.zid))+'">Remove</button>':'')+'</li>').join(''):'<li class="note">No links yet.</li>';
 const B=ed?CBFILES.backlinks(Object.assign({},ed,{zid:cur.zid}),notes):[];$('#exBl').innerHTML=B.length?B.map(b=>'<li><button type="button" class="ex-bl" data-id="'+b.id+'"><b>'+esc(zl(b.zid))+'</b> '+esc(firstWords(b))+'</button></li>').join(''):'<li class="note">No cards link here yet.</li>'}
// ---------- image row (photo lab, upload and search) ----------
function currentResolvedBp(){
 if(edImg||edBp==='none'||!window.PORTRAITS)return null;
 return PORTRAITS.resolveForNote({author:F('Author').value.trim(),text:F('Text').value.trim(),imageId:'',photo:edBp?{side:edBpSide,bp:edBp}:null});
}
function imgRender(){
 const has=!!edImg,def=!has?currentResolvedBp():null,th=$('#exImTh'),lbl=$('#exImNone');
 const showAny=has||!!def;
 th.hidden=!showAny;
 $('#exImEdit').hidden=!showAny;
 $('#exImDel').hidden=!has;
 $('#exImNoneBtn').hidden=has||edBp==='none';
 if($('#exImDefBtn')&&edBp!=='none')$('#exImDefBtn').hidden=true;
 $('#exImSide').hidden=!showAny;
 if(has){
  lbl.hidden=true;
  const src=CBPHOTO.get(edImg.imageId);
  if(src){const s=Math.min(1,160/Math.max(src.width,src.height));th.width=Math.round(src.width*s);th.height=Math.round(src.height*s);th.getContext('2d').drawImage(src,0,0,th.width,th.height)}
  else CBPHOTO.load(edImg.imageId).then(c=>{if(c&&edImg)imgRender()}).catch(()=>{});
  d.querySelectorAll('#exImSide [role=radio]').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.v===edImg.photo.side)));
 }else if(def){
  lbl.hidden=false;lbl.textContent='Default portrait: '+def.authorName;
  const src=CBPHOTO.get(def.bp);
  if(src){const s=Math.min(1,160/Math.max(src.width,src.height));th.width=Math.round(src.width*s);th.height=Math.round(src.height*s);th.getContext('2d').drawImage(src,0,0,th.width,th.height)}
  else CBPHOTO.loadBundled(def.bp).then(c=>{if(c&&!edImg)imgRender()}).catch(()=>{});
  d.querySelectorAll('#exImSide [role=radio]').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.v===edBpSide)));
 }else{
  lbl.hidden=false;lbl.textContent=edBp==='none'?'No portrait.':'No photo.';
  $('#exImDefBtn').hidden=edBp!=='none';
 }
}
function tagView(){const t=F('Tags').value.split(',').map(x=>x.trim()).filter(Boolean);$('#exTagV').textContent=t.length?t.map(CBFILES.tag).join(' '):''}
function orgCount(){$('#exOrgN').textContent=F('Org').value.length+' / 1000'}
async function gotPhoto(m,credit,opener){let warn='';try{warn=await CBPHOTO.save(m)}catch(e){$('#exImMsg').textContent='The photo could not be saved: this phone is out of storage for it. The note is kept without the photo.';return}
 CBPHOTO.lab({src:m.canvas,photo:credit?{side:'back',credit}:null,fresh:true,layout:prefs.layout,orient:prefs.orient1,opener,
  onCancel:()=>{SDB.delPhoto(m.id).catch(()=>{})},
  onDone:ph=>{edImg={imageId:m.id,photo:ph};if(credit){const line=CBSEARCH.creditLine(credit),o=F('Org');if(!o.value.includes(line)){o.value=(o.value.trim()?o.value.replace(/\s+$/,'')+'\n':'')+line;o.value=o.value.slice(0,1000)}orgCount();linksRender()}
   imgRender();preview();$('#exImMsg').textContent='Photo ready ('+(ph.side==='front'?'front':'back')+'). Tap Save to keep it.'+(warn?' '+warn:'')}})}
// ---------- previews ----------
let ptimer=0;function preview(){clearTimeout(ptimer);ptimer=setTimeout(drawEx,120)}
let exTok=0;async function drawEx(){if(cur!=='exView')return;const t=++exTok,n=formNote()||{id:'preview',zid:F('Zid').value.trim(),no:ed?ed.no:nextNo(),text:'',remind:'',tags:[],links:edLinks,orgNotes:F('Org').value,imageId:edImg?edImg.imageId:'',author:F('Author').value.trim(),photo:edImg?edImg.photo:(edBp?{side:edBpSide,bp:edBp}:null)};
 await SHEET.fontsReady(prefs);await CBPHOTO.prepare([n]);if(t!==exTok)return;const all=notes.filter(x=>x.id!==n.id).concat([n]);
 const pg=SHEET.paginate([n],Object.assign({},prefs,{sides:'sandwich',flip:'page',offX:0,offY:0}),all),src=SHEET.render(pg,0,scratch(),true),c=pg.g.cells[0],cv=$('#exCv');
 cv.width=c.w;cv.height=c.h;cv.getContext('2d').drawImage(src,c.x,c.y,c.w,c.h,0,0,c.w,c.h);const L=pg.cards[0]&&pg.cards[0].L;
 const bsrc=SHEET.render(pg,1,scratch(),true),cb=$('#exCvB');cb.width=c.w;cb.height=c.h;cb.getContext('2d').drawImage(bsrc,c.x,c.y,c.w,c.h,0,0,c.w,c.h);
 $('#exPv').textContent=(prefs.layout==='1up'?(pg.g.land?'1-up 6\u00d74 card (landscape)':'1-up 4\u00d76 card'):'2-up 4\u00d73 card')+' \u00b7 '+prefs.dpi+' dpi'+(L&&!L.ok?' \u00b7 too long for one card':'')+(L&&L.steps.length?' \u00b7 fit: '+L.steps.join(', '):'');
 d.querySelectorAll('.ex-pre button').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.pre===prefs.preset)))}
let sc=null;const scratch=()=>sc||(sc=d.createElement('canvas'));
let prTok=0,raf=0,lastPg=null;function sched(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;drawPr()})}
const printList=()=>adhoc||chosen();
async function drawPr(){if(cur!=='printView')return;const t=++prTok;await SHEET.fontsReady(prefs);await CBPHOTO.prepare(printList());if(t!==prTok)return;
 const pg=SHEET.paginate(printList(),prefs,notes);lastPg=pg;page=Math.min(page,pg.seq.length-1);const cv=SHEET.render(pg,page,$('#prCv'),true);const side=pg.seq[page]||{side:'front',i:0};
 const g=pg.g,VW=g.land?g.cW:g.W,VH=g.land?g.cH:g.H,ov=$('#prOv');$('#prPaper').classList.toggle('land',!!g.land);ov.width=VW;ov.height=VH;const o=ov.getContext('2d');o.clearRect(0,0,VW,VH);
 if($('#prGuides').checked){o.fillStyle='rgba(255,42,42,.9)';g.cuts.forEach(y=>{for(let x=0;x<g.W;x+=Math.round(g.dpi/20))o.fillRect(x,y-2,Math.round(g.dpi/40),4)});
  o.strokeStyle='rgba(255,42,42,.5)';o.lineWidth=2;o.setLineDash([6,6]);const s=g.px(prefs.safe);o.strokeRect(s,s,VW-2*s,VH-2*s);o.setLineDash([])}
 (side.side==='front'?pg.pages[side.i]||[]:[]).forEach((c,k)=>{if(c.L.ok)return;const cl=g.cells[k];o.strokeStyle='#ff2a2a';o.lineWidth=6;o.strokeRect(cl.x+6,cl.y+6,cl.w-12,cl.h-12);
  o.fillStyle='#ff2a2a';o.fillRect(cl.x+6,cl.y+cl.h-g.px(0.28),g.px(1.7),g.px(0.22));o.fillStyle='#000';o.font='700 '+g.px(0.14)+'px ui-monospace,monospace';o.fillText('TOO LONG \u00b7 CUT OFF',cl.x+g.px(0.1),cl.y+cl.h-g.px(0.12))});
 const nc=pg.cards.length,ns=pg.seq.length;$('#prSheet').textContent='Sheet '+(page+1)+' of '+ns+(prefs.sides!=='front'?' \u00b7 '+side.side:'');$('#prPrev').disabled=page<=0;$('#prNext').disabled=page>=ns-1;
 const steps=new Set();pg.cards.forEach(c=>c.L.steps.forEach(s=>steps.add(s)));
 $('#prStatus').textContent=g.W+'\u00d7'+g.H+' px \u00b7 '+g.dpi+' dpi \u00b7 '+(prefs.layout==='1up'?(g.land?'1-up landscape (turned sideways on the label)':'1-up'):'2-up')+' \u00b7 '+nc+(nc===1?' card':' cards')+' \u00b7 '+ns+(ns===1?' sheet':' sheets')+(pg.warn?' \u00b7 '+pg.warn+(pg.warn===1?' warning':' warnings'):'');
 const L=pg.cards[0]&&pg.cards[0].L;if(L){const x=Math.round(L.xh),lv=x>=9?'good':x>=8?'borderline':'small';
  $('#prLeg').innerHTML='Legibility: x-height <b class="lg-'+lv+'">'+x+' px, '+lv+'</b> at '+g.dpi+' dpi'+(steps.size?' \u00b7 fit: '+esc([...steps].join(', ')):'')+(pg.warn?' \u00b7 <b class="lg-small">'+pg.warn+' card'+(pg.warn===1?' is':'s are')+' too long: shorten, turn on Continue, or use 1-up</b>':'')}
 else $('#prLeg').textContent='';zoom()}
function zoom(){const z=$('#prZoom').getAttribute('aria-pressed')==='true',p=$('#prPaper'),cv=$('#prCv');
 if(z){const w=cv.width/(window.devicePixelRatio||1);p.style.width=w+'px';p.style.height=(w*cv.height/cv.width)+'px';$('#prFrame').classList.add('z100')}
 else{p.style.width='';p.style.height='';$('#prFrame').classList.remove('z100')}}
function openPrint(list,label){adhoc=list||null;page=0;$('#prOut').hidden=true;
 $('#prSrc').textContent=label||(queue.length?queue.length+' ticked notes, in the order you ticked them.':'All '+notes.length+' notes, by number.');open('printView');syncControls();sched()}
async function makeFiles(kind){const btns=['#prPdf','#prPng','#prTest'].map(s=>$(s));btns.forEach(b=>b.disabled=true);$('#prStatus').textContent='Making files\u2026';
 try{await SHEET.fontsReady(prefs);const files=[],dpi=prefs.dpi;
  if(kind==='test'){const cv=SHEET.testLabel(prefs,scratch()),b=SHEET.bits(cv);files.push(new File([await PNG1.encode(b,dpi)],'copybook-test-label-'+dpi+'dpi.png',{type:'image/png'}));
   files.push(new File([await PDFOUT.make([b],dpi)],'copybook-test-label-'+dpi+'dpi.pdf',{type:'application/pdf'}))}
  else{await CBPHOTO.prepare(printList());const pg=SHEET.paginate(printList(),prefs,notes),bs=[];for(let i=0;i<pg.seq.length;i++)bs.push(SHEET.bits(SHEET.render(pg,i,scratch())));
   if(kind==='pdf')files.push(new File([await PDFOUT.make(bs,dpi)],'copybook-sheet-01.pdf',{type:'application/pdf'}));
   else for(let i=0;i<bs.length;i++)files.push(new File([await PNG1.encode(bs[i],dpi)],'copybook-sheet-'+String(i+1).padStart(2,'0')+'.png',{type:'image/png'}))}
  out($('#prOut'),files,kind==='test'?'Print the test label first. The box must measure exactly 1 inch and the border should reach every edge. If it does not, turn off Fit to page in the printer app.':'In the printer app choose Actual size / 100% and turn off Fit to page.'+(kind==='png'&&files.length>1?' Print the PNGs in order: sheet 01 first.':''))}
 catch(e){$('#prStatus').textContent='Could not make the file: '+e.message}finally{btns.forEach(b=>b.disabled=false);sched()}}

// ---------- print controls ----------
const SL={size:['Size (body)','pt',0.25,'size'],lh:['Line height','',0.02,'lh'],ls:['Letter spacing','em',0.005,'ls'],sq:['Text width (squeeze)','%',1,'sq'],
 srcSize:['Source line size','pt',0.25,'srcSize'],margin:['Card margin (all sides)','in',0.01,'margin'],offX:['Back offset X (sandwich)','in',0.005,'offX'],offY:['Back offset Y (sandwich)','in',0.005,'offY'],gutter:['Gutter each side of a cut','in',0.01,'gutter'],safe:['Page edge safe margin','in',0.01,'safe']};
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
 seg('prLay',prefs.layout);seg('prOri',prefs.orient1);$('#prOri').hidden=prefs.layout!=='1up';seg('prDpi',prefs.dpi);seg('prPre',prefs.preset);seg('prWt',prefs.weight);seg('prAl',prefs.align);seg('prSrcM',prefs.src);seg('prCut',prefs.cut);seg('prSides',prefs.sides);seg('prFlip',prefs.flip);$('#prIds').checked=prefs.printIds;
 $('#prCont').checked=prefs.cont;$('#prFit').checked=prefs.autofit;fpShow()}
function wireSeg(id,key,cast){d.querySelectorAll('#'+id+' [role=radio]').forEach(b=>{b.addEventListener('click',()=>{const v=cast?cast(b.dataset.v):b.dataset.v;
  if(key==='preset'){Object.assign(prefs,SHEET.PRESETS[v]);prefs.preset=v}else prefs[key]=v;savePrefs();syncControls();sched();preview()})});
 const g=$('#'+id);g.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const bs=[...g.querySelectorAll('[role=radio]')];
  let i=bs.indexOf(d.activeElement);i=(i+(e.key==='ArrowRight'||e.key==='ArrowDown'?1:bs.length-1))%bs.length;bs[i].focus();bs[i].click()})}
// ---------- font picker (design 5.9): not a native select, names in their own font, rows load lazily ----------
let fpOpts=[],fpIO=null;
const FPSAMPLE='A notebook keeps what the day would otherwise lose.';
// The font picker is a bottom sheet (CBDLG): one scroll area, rows of at least 56 px, each drawn in its own font with a sample line.
function fpBuild(body,api){fpOpts=[];
 const rg=d.createElement('div');rg.className='fp-rg';rg.setAttribute('role','radiogroup');rg.setAttribute('aria-label','Font');body.appendChild(rg);
 fpIO='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){CBFONTS.load(e.target._f.id).then(ok=>fpMark(e.target,ok));fpIO.unobserve(e.target)}}),{root:body,rootMargin:'160px 0px'}):null;
 const cur=CBFONTS.by(prefs.font).id;
 CBFONTS.ORDER.forEach(g=>{const items=CBFONTS.ALL.filter(f=>f.group===g);if(!items.length)return;
  const gr=d.createElement('div');gr.setAttribute('role','group');gr.setAttribute('aria-label',g);
  const h=d.createElement('div');h.className='fp-grp';h.setAttribute('aria-hidden','true');h.textContent=g.toUpperCase();gr.appendChild(h);rg.appendChild(gr);
  items.forEach(f=>{const o=d.createElement('button');o.type='button';o.className='fp-row';o.setAttribute('role','radio');o.id='fpo-'+f.id;const on=f.id===cur;o.setAttribute('aria-checked',String(on));o.tabIndex=on?0:-1;
   o.innerHTML='<span class="fp-l1"><span class="nm"><span class="fn"></span></span><span class="st"></span></span><span class="sm"></span>';
   const fn=o.querySelector('.fn');fn.textContent=f.name;fn.style.fontFamily=f.css;
   if(f.credit){const cr=d.createElement('small');cr.className='cr';cr.textContent=' ('+f.credit+')';o.querySelector('.nm').appendChild(cr)}
   const sm=o.querySelector('.sm');sm.textContent=FPSAMPLE;sm.style.fontFamily=f.css;sm.setAttribute('aria-hidden','true');
   o.querySelector('.st').textContent=f.file?'':'built in';o.setAttribute('aria-label',CBFONTS.full(f));o._f=f;fpOpts.push(o);gr.appendChild(o);
   if(f.file){if(fpIO)fpIO.observe(o);else CBFONTS.load(f.id).then(ok=>fpMark(o,ok))}})});
 rg.addEventListener('click',e=>{const o=e.target.closest('.fp-row');if(o)fpPick(o._f)});
 rg.addEventListener('keydown',e=>{const k=e.key,i=fpOpts.indexOf(d.activeElement);let j=-1;
  if(k==='ArrowDown'||k==='ArrowRight')j=Math.min(fpOpts.length-1,i+1);else if(k==='ArrowUp'||k==='ArrowLeft')j=Math.max(0,i-1);else if(k==='Home')j=0;else if(k==='End')j=fpOpts.length-1;
  else if(k.length===1&&/\S/.test(k)&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const s=k.toLowerCase();for(let n=1;n<=fpOpts.length;n++){const t=(i+n)%fpOpts.length;if(CBFONTS.full(fpOpts[t]._f).toLowerCase().startsWith(s)){j=t;break}}}
  if(j>=0){e.preventDefault();fpOpts.forEach(o=>o.tabIndex=-1);fpOpts[j].tabIndex=0;fpOpts[j].focus()}});
 const c=fpOpts.find(o=>o._f.id===cur);if(c)body.scrollTop=Math.max(0,c.offsetTop-Math.round((body.clientHeight-c.offsetHeight)/2))}
function fpMark(o,ok){if(!ok&&!navigator.onLine)o.querySelector('.st').textContent='not saved offline'}
function fpOpen(){const btn=$('#fpBtn');btn.setAttribute('aria-expanded','true');
 CBDLG.open({title:'FONT',id:'fpSheet',opener:btn,build:fpBuild,initial:body=>body.querySelector('.fp-row[aria-checked=true]'),
  onClose:()=>{btn.setAttribute('aria-expanded','false');if(fpIO){fpIO.disconnect();fpIO=null}fpOpts=[]}})}
function fpPick(f){prefs.font=f.id;savePrefs();CBDLG.close('pick');CBFONTS.load(f.id).then(()=>{fpShow();sched();preview()});fpShow();live('Font: '+CBFONTS.full(f))}
function fpTag(f){$('#fpTag').textContent='SAMPLE \u00b7 '+CBFONTS.full(f).toUpperCase()+(f.file&&!CBFONTS.loaded(f.id)&&!navigator.onLine?' \u00b7 NOT SAVED OFFLINE, SYSTEM FONT USED':'')}
function fpShow(){const f=CBFONTS.by(prefs.font);$('#fpNm').innerHTML='<span class="fn"></span>';$('#fpNm').firstChild.textContent=f.name;$('#fpNm').firstChild.style.fontFamily=f.css;if(f.credit){const cr=d.createElement('small');cr.className='cr';cr.textContent=' ('+f.credit+')';$('#fpNm').appendChild(cr)}$('#fpTx').style.fontFamily=f.css;$('#fpSrc').style.fontFamily=f.css;
 fpTag(f);if(f.file&&!CBFONTS.loaded(f.id))CBFONTS.load(f.id).then(()=>{if(CBFONTS.by(prefs.font).id===f.id)fpTag(f)});fpOpts.forEach(o=>o.setAttribute('aria-checked',String(o._f.id===f.id)))}
function fpWire(){const btn=$('#fpBtn');btn.addEventListener('click',fpOpen);btn.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();fpOpen()}})}
// ---------- build and wire ----------
function build(){if(built)return;built=true;(d.getElementById('live')||d.body.lastElementChild).insertAdjacentHTML('beforebegin',HTML);
 const mk=$('#make');if(mk&&!$('#nbOpen'))mk.insertAdjacentHTML('afterend','<button type="button" id="nbOpen" class="study-el">Copy-book</button>');
 const pr=$('#pick .row');if(pr&&!$('#pickNote'))pr.insertAdjacentHTML('beforeend','<button type="button" id="pickNote" class="study-el">To copy-book</button><button type="button" id="pickPrint" class="study-el">Print label</button>');
 $('#slText').innerHTML=['size','lh','ls','sq'].map(slHTML).join('');$('#slSrc').innerHTML=slHTML('srcSize');$('#slMar').innerHTML=['margin','gutter','safe'].map(slHTML).join('');$('#slOff').innerHTML=['offX','offY'].map(slHTML).join('');
 d.querySelectorAll('.sl').forEach(el=>{const k=el.dataset.k,msg=el.querySelector('.sl-msg'),st=SL[k][2];
  el.querySelector('input[type=range]').addEventListener('input',e=>setV(k,e.target.value,msg));
  el.querySelector('.sl-n').addEventListener('change',e=>setV(k,e.target.value,msg));
  el.querySelector('.sl-m').addEventListener('click',()=>setV(k,getV(k)-st,msg));el.querySelector('.sl-p').addEventListener('click',()=>setV(k,getV(k)+st,msg));
  el.querySelector('.sl-r').addEventListener('click',()=>setV(k,defV(k),msg))});
 wireSeg('prLay','layout');wireSeg('prOri','orient1');wireSeg('prDpi','dpi',Number);wireSeg('prPre','preset');wireSeg('prWt','weight',Number);wireSeg('prAl','align');wireSeg('prSrcM','src');wireSeg('prCut','cut');wireSeg('prSides','sides');wireSeg('prFlip','flip');$('#prIds').addEventListener('change',e=>{prefs.printIds=e.target.checked;savePrefs();sched();preview()});
 $('#prCont').addEventListener('change',e=>{prefs.cont=e.target.checked;savePrefs();sched()});$('#prFit').addEventListener('change',e=>{prefs.autofit=e.target.checked;savePrefs();sched()});
 $('#prGuides').addEventListener('change',sched);$('#prZoom').addEventListener('click',e=>{const b=e.currentTarget;b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));b.textContent=b.getAttribute('aria-pressed')==='true'?'Fit':'100%';zoom()});
 $('#prPrev').addEventListener('click',()=>{page=Math.max(0,page-1);sched()});$('#prNext').addEventListener('click',()=>{page++;sched()});
 $('#prPdf').addEventListener('click',()=>makeFiles('pdf'));$('#prPng').addEventListener('click',()=>makeFiles('png'));$('#prTest').addEventListener('click',()=>makeFiles('test'));
 $('#prBack').addEventListener('click',()=>{adhoc=null;renderHome();open('nbView')});fpWire();
 // home
 $('#nbOpen').addEventListener('click',goHome);$('#nbBack').addEventListener('click',closeAll);$('#nbQ').addEventListener('input',renderHome);$('#nbSort').addEventListener('change',renderHome);$('#nbPv').addEventListener('click',()=>{prefs.listPreview=!prefs.listPreview;savePrefs();renderHome();live(prefs.listPreview?'Quote previews shown':'Quote previews hidden')});
 $('#nbList').addEventListener('change',e=>{const c=e.target.closest('input[type=checkbox]');if(c)toggleQ(c.dataset.id,c.checked)});
 $('#nbList').addEventListener('click',e=>{const b=e.target.closest('.nb-open');if(b)openForm(notes.find(n=>n.id===b.dataset.id))});
 $('#nbNew').addEventListener('click',()=>openForm(null));$('#nbPrint').addEventListener('click',()=>openPrint(null));
 $('#nbShare').addEventListener('click',()=>{shareInfo();sheet('#nbShareSheet')});$('#nbFile').addEventListener('click',()=>{$('#fiAsk').hidden=true;sheet('#nbFileSheet')});
 $('#shClose').addEventListener('click',()=>sheet(null));$('#fiClose').addEventListener('click',()=>sheet(null));
 $('#shJson').addEventListener('click',()=>out($('#nbOut'),[CBFILES.shareJSON(chosen())],'Send it with any app you like. The other person opens Copy-book, File, Import shared notes. Their notes are never overwritten.'));
 $('#shTxt').addEventListener('click',()=>out($('#nbOut'),[CBFILES.shareTXT(chosen())],'Plain text for reading in any app. It does not import back; use the .json for that.'));
 $('#shMd').addEventListener('click',()=>out($('#nbOut'),[CBFILES.markdown(chosen(),notes)],'One copybook.md with the chosen cards in ID order. Photos are not included (the file only says which side has one).'));
 $('#bkMake').addEventListener('click',async()=>{const ph=await SDB.allPhotos();out($('#nbOut'),[CBFILES.backup(notes,queue,prefs,ph)],'Keep the backup somewhere safe, for example in Files. Restore it with File, Restore backup. It includes your photos (the redrawn copies only).')});
 $('#imFile').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';onImport(f)});$('#bkFile').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';onRestore(f)});
 $('#fiMerge').addEventListener('click',async()=>{$('#fiAsk').hidden=true;const p=pending;pending=null;if(p)await p('merge')});
 $('#fiReplace').addEventListener('click',async()=>{$('#fiAsk').hidden=true;const p=pending;pending=null;if(p)await p('replace')});
 $('#fiCancel').addEventListener('click',()=>{$('#fiAsk').hidden=true;pending=null;$('#fiMsg').textContent='Nothing changed.'});
 // excerpt
 $('#exBack').addEventListener('click',goHome);const ta=F('Text');
 ta.addEventListener('paste',()=>setTimeout(()=>{raw=ta.value;runClean()},0));ta.addEventListener('input',()=>{words();chipState();preview()});
 ['Author','Work','Loc','Year','Date','Ed','Remind','Tags','Pub'].forEach(k=>F(k).addEventListener('input',preview));
 F('Tags').addEventListener('input',tagView);F('Org').addEventListener('input',()=>{orgCount();linksRender();preview()});
 // place
 d.querySelectorAll('#exPm [role=radio]').forEach(b=>b.addEventListener('click',()=>{if(b.disabled)return;plMode=b.dataset.v;if((plMode==='cont'||plMode==='branch')&&!byId(plRef))plRef=(ed&&notes.length>1?CBZID.sort(notes.filter(n=>n.id!==ed.id)).pop():CBZID.sort(notes).pop()||{}).id||null;placeSync(true);linksRender();preview()}));
 $('#exPm').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const bs=[...$('#exPm').querySelectorAll('[role=radio]')].filter(b=>!b.hidden&&!b.disabled);let i=bs.indexOf(d.activeElement);i=(i+(e.key==='ArrowRight'||e.key==='ArrowDown'?1:bs.length-1))%bs.length;bs[i].focus();bs[i].click()});
 $('#exRef').addEventListener('click',e=>pickCard('FROM CARD',e.currentTarget,ed?[ed.id]:null,n=>{if(!n)return;plRef=n.id;placeSync(true);preview()}));
 F('Zid').addEventListener('input',()=>{placeCheck();linksRender();preview()});
 $('#exCont').addEventListener('click',()=>{if(ed)openForm(null,null,{mode:'cont',ref:ed.id})});$('#exBranch').addEventListener('click',()=>{if(ed)openForm(null,null,{mode:'branch',ref:ed.id})});
 // links
 $('#exLinkAdd').addEventListener('click',e=>pickCard('ADD LINK',e.currentTarget,(ed?[ed.id]:[]).concat(edLinks.map(l=>l.to)),n=>{if(!n)return;edLinks.push({to:n.id,rel:'see'});linksRender();preview();live('Link added to '+zl(n.zid))}));
 $('#exLinks').addEventListener('change',e=>{const s=e.target.closest('select');if(!s)return;const l=edLinks[+s.dataset.i];if(l){l.rel=s.value;preview()}});
 $('#exLinks').addEventListener('click',e=>{const b=e.target.closest('.ex-lx');if(!b)return;edLinks.splice(+b.dataset.i,1);linksRender();preview();live('Link removed');$('#exLinkAdd').focus()});
 $('#exBl').addEventListener('click',e=>{const b=e.target.closest('.ex-bl');if(b){const n=byId(b.dataset.id);if(n)openForm(n)}});
 // image
 $('#exImFile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;$('#exImMsg').textContent='Redrawing the photo on this phone\u2026';
  try{const m=await CBPHOTO.fromFile(f);$('#exImMsg').textContent='';gotPhoto(m,null,$('#exImSearch'))}catch(err){$('#exImMsg').textContent=err.message}});
 $('#exImSearch').addEventListener('click',e=>{const tags=F('Tags').value.split(',').map(t=>t.trim()).filter(Boolean);
  CBSEARCH.open({query:F('Author').value.trim()||tags[0]||'',opener:e.currentTarget,onPick:(m,c)=>gotPhoto(m,c,$('#exImSearch')),onUpload:()=>F('ImFile').click()})});
 $('#exImEdit').addEventListener('click',async e=>{if(!edImg){$('#exImSearch').click();return;}const src=await CBPHOTO.load(edImg.imageId);if(!src){$('#exImMsg').textContent='The photo is missing on this phone.';return}
  CBPHOTO.lab({src,photo:edImg.photo,layout:prefs.layout,orient:prefs.orient1,opener:e.currentTarget,onDone:ph=>{edImg.photo=ph;imgRender();preview()}})});
 $('#exImDel').addEventListener('click',()=>{edImg=null;edBp='';imgRender();preview();$('#exImMsg').textContent='Photo removed. Tap Save to keep the change.';$('#exImSearch').focus()});
 $('#exImNoneBtn').addEventListener('click',()=>{edImg=null;edBp='none';edTopPrev=null;$('#exImTopUndo').hidden=true;imgRender();preview();$('#exImMsg').textContent='No portrait set. Tap Save to keep it.'});
 $('#exImDefBtn').addEventListener('click',()=>{edBp='';imgRender();preview();$('#exImMsg').textContent='Default portrait restored. Tap Save to keep it.'});
 F('Author').addEventListener('input',()=>{if(edBp!=='none'&&!edImg){edBp='';imgRender();preview()}});
 let exTopWho='';
 function hideTopAsk(){const a=$('#exImTopAsk');if(a)a.hidden=true;exTopWho=''}
 $('#exImTop').addEventListener('click',()=>{
  const who=F('Author').value.trim();
  if(!who){$('#exImMsg').textContent='Enter an Author name first.';F('Author').focus();return}
  if(navigator.onLine===false){$('#exImMsg').textContent='Offline: search needs a connection.';return}
  exTopWho=who;$('#exImTopAskT').textContent='Searches Wikimedia for "'+who+'". Sends that name and your IP address.';
  $('#exImTopAsk').hidden=false;$('#exImMsg').textContent='';$('#exImTopGo').focus();
 });
 $('#exImTopNo').addEventListener('click',()=>{hideTopAsk();$('#exImMsg').textContent='Cancelled. Nothing was sent.';$('#exImTop').focus()});
 $('#exImTopGo').addEventListener('click',async()=>{
  const who=exTopWho;hideTopAsk();
  if(!who)return;
  if(navigator.onLine===false){$('#exImMsg').textContent='Offline: search needs a connection.';return}
  const btn=$('#exImTop');btn.disabled=true;btn.textContent='Searching…';$('#exImMsg').textContent='Searching Wikimedia for '+who+'…';
  try{
   const hit=await PORTRAITS.fetchTopPortrait(who);
   if(!hit){$('#exImMsg').textContent='No usable portrait found on Wikimedia for '+who+'.';return}
   const m=await CBPHOTO.fromURL(hit.url);
   const warn=await CBPHOTO.save(m);
   edTopPrev={edImg:edImg?{imageId:edImg.imageId,photo:Object.assign({},edImg.photo)}:null,edBp,edBpSide,org:F('Org').value};
   const ph=Object.assign({},CBPHOTO.DEF,{side:'back',credit:hit.credit});
   edImg={imageId:m.id,photo:ph};edBp='';
   if(window.CBSEARCH&&hit.credit){const line=CBSEARCH.creditLine(hit.credit),o=F('Org');if(!o.value.includes(line)){o.value=(o.value.trim()?o.value.replace(/\s+$/,'')+'\n':'')+line;o.value=o.value.slice(0,1000)}orgCount();linksRender()}
   $('#exImTopUndo').hidden=false;imgRender();preview();
   $('#exImMsg').textContent='Top portrait loaded (back). Tap Undo to revert, or Save to keep it.'+(warn?' '+warn:'');
  }catch(e){$('#exImMsg').textContent=(e&&e.message)||'Search failed. Try again.'}
  finally{btn.disabled=false;btn.textContent='Use top portrait'}
 });
 $('#exImTopUndo').addEventListener('click',()=>{
  if(!edTopPrev)return;
  if(edImg&&edImg.imageId&&(!edTopPrev.edImg||edTopPrev.edImg.imageId!==edImg.imageId))SDB.delPhoto(edImg.imageId).catch(()=>{});
  edImg=edTopPrev.edImg;edBp=edTopPrev.edBp;edBpSide=edTopPrev.edBpSide;F('Org').value=edTopPrev.org;orgCount();linksRender();
  edTopPrev=null;$('#exImTopUndo').hidden=true;imgRender();preview();$('#exImMsg').textContent='Portrait undone.';
 });
 d.querySelectorAll('#exImSide [role=radio]').forEach(b=>b.addEventListener('click',()=>{const v=b.dataset.v;if(!edImg){const def=currentResolvedBp();if(!def)return;if(edBpSide===v)return;edBpSide=v;edBp=def.bp;imgRender();preview();$('#exImMsg').textContent='Default portrait moved to '+(v==='front'?'front':'back')+'. Tap Save to keep it.';return}if(edImg.photo.side===v)return;edImg.photo.side=v;
  const src=CBPHOTO.get(edImg.imageId);if(src&&edImg.photo.crop){const bs=CBPHOTO.boxSize(v,prefs.layout,203,prefs.orient1);edImg.photo.crop=CBPHOTO.fillCrop(src.width,src.height,bs.w,bs.h)}imgRender();preview()}));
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
 $('#exDel').addEventListener('click',async()=>{if(!ed||!confirm('Delete '+pad(ed.no)+'? This cannot be undone.'))return;await SDB.del(ed.id);if(ed.imageId){try{await SDB.delPhoto(ed.imageId)}catch(_){}}queue=queue.filter(x=>x!==ed.id);await SDB.setQueue(queue);await reload();goHome();live('Note deleted.')});
 // picked card in the box
 const picked=()=>{if(!window.BOX||BOX.sel<0)return null;const c=BOX.deck[BOX.sel];return c?{text:c.q,author:c.who,work:c.src||''}:null};
 $('#pickNote').addEventListener('click',()=>{const c=window.BOX&&BOX.sel>=0?BOX.deck[BOX.sel]:null;if(c)openForm(null,Object.assign(fromCard(c),{fromDeck:true}))});
 $('#pickPrint').addEventListener('click',()=>{const s=picked();if(s)openPrint([Object.assign({id:'box-card',no:0,remind:'',tags:[],loc:''},s)],'One card from the box. It is not saved in the copy-book.')});
 // two-way conversion (addendum B)
 $('#nbFromQd').addEventListener('click',e=>fromDeckSheet(e.currentTarget));
 let cbFillPending=[],cbFillUndoSnap=null;
 function openFillReview(){
  const list=$('#nbFillList'),row=$('#nbFillApplyRow'),home=$('#nbFillBox');
  if(!window.CBDLG)return;
  const undo=$('#nbFillUndo');
  CBDLG.open({title:'REVIEW PORTRAITS',id:'nbFillReview',opener:$('#nbFillGo'),build:(body)=>{
   body.appendChild(list);body.appendChild(row);body.appendChild(undo);
  },onClose:()=>{home.appendChild(list);home.appendChild(row);const go=$('#nbFillGo');go.parentNode.insertBefore(undo,go.nextSibling)}});
 }

 function cbMissing(){
  const bundled=[],remote=[],distinct=new Map();
  for(const n of notes){
   if((n.imageId&&n.photo)||(n.photo&&n.photo.bp))continue;
   const r=window.PORTRAITS?PORTRAITS.resolve(n.author,n.text):null;
   if(r)bundled.push({n,r});
   else{const k=window.PORTRAITS?PORTRAITS.normName(n.author):String(n.author||'').trim().toLowerCase();if(k){remote.push({n,k});if(!distinct.has(k))distinct.set(k,n.author)}}
  }
  return{bundled,remote,distinct};
 }
 $('#nbFill').addEventListener('click',()=>{
  const info=cbMissing(),box=$('#nbFillBox');
  if(window.CBDLG&&CBDLG.isOpen)CBDLG.close('applied');
  cbFillPending=[];$('#nbFillList').innerHTML='';$('#nbFillList').hidden=true;$('#nbFillApplyRow').hidden=true;$('#nbFillMsg').textContent='';
  const n=info.distinct.size,b=info.bundled.length;
  if(!n&&!b){$('#nbFillNotice').textContent='Every note already has a portrait (or is set to No portrait).';$('#nbFillGo').hidden=true}
  else{$('#nbFillGo').hidden=false;$('#nbFillNotice').textContent=(n>0?'Searches Wikimedia for '+n+(n===1?' author name':' author names')+'. Sends those names and your IP address.':'No outside search needed.')+(b>0?' ('+b+' bundled offline '+(b===1?'portrait':'portraits')+' will be filled first.)':'')}
  box.hidden=false;box.scrollIntoView({block:'nearest'});
 });
 $('#nbFillClose').addEventListener('click',()=>{$('#nbFillBox').hidden=true;$('#nbFill').focus()});
 $('#nbFillGo').addEventListener('click',async()=>{
  const info=cbMissing(),btn=$('#nbFillGo'),msg=$('#nbFillMsg'),list=$('#nbFillList');
  btn.disabled=true;cbFillPending=[];list.innerHTML='';list.hidden=true;$('#nbFillApplyRow').hidden=true;
  const snap=[];
  // 1. Fill bundled writers offline first
  for(const item of info.bundled){
   snap.push({n:Object.assign({},item.n),addedImg:''});
   const upd=CBFILES.note(Object.assign({},item.n,{photo:{side:'back',bp:item.r.bp}}),true);
   if(upd)await SDB.put(upd);
  }
  if(info.bundled.length){await reload();renderHome()}
  if(!info.distinct.size){
   cbFillUndoSnap=snap.length?snap:null;$('#nbFillUndo').hidden=!cbFillUndoSnap;
   msg.textContent='Filled '+info.bundled.length+' bundled '+(info.bundled.length===1?'portrait':'portraits')+' offline.';
   btn.disabled=false;return;
  }
  if(navigator.onLine===false){
   cbFillUndoSnap=snap.length?snap:null;$('#nbFillUndo').hidden=!cbFillUndoSnap;
   msg.textContent='Offline: search needs a connection.'+(info.bundled.length?' '+info.bundled.length+' bundled defaults were filled offline.':' Bundled defaults still appear.');
   btn.disabled=false;return;
  }
  // 2. Search remaining distinct authors one at a time, >= 1 second apart
  const byKey=new Map();let stopped='',idx=0;
  for(const [k,who] of info.distinct.entries()){
   if(idx>0)await new Promise(r=>setTimeout(r,1050));
   idx++;msg.textContent='Searching '+idx+'/'+info.distinct.size+': '+who+'…';
   try{
    const hit=await PORTRAITS.fetchTopPortrait(who);
    if(hit){const m=await CBPHOTO.fromURL(hit.url);const thumb=m.canvas.toDataURL('image/jpeg',0.75);byKey.set(k,{who,hit,m,thumb})}
   }catch(e){
    stopped=(e&&e.code==='429')?'Stopped on HTTP 429 (rate limited). Keeping what was found.':'Stopped on error: '+((e&&e.message)||'search failed')+'. Keeping what was found.';
    break;
   }
  }
  for(const item of info.remote){
   const found=byKey.get(item.k);if(!found)continue;
   cbFillPending.push({n:item.n,who:found.who,hit:found.hit,m:found.m});
   const li=document.createElement('li');
   li.innerHTML='<label class="cb-fill-item"><input type="checkbox" checked data-id="'+esc(item.n.id)+'"><img alt="" src="'+found.thumb+'"><span><b>'+esc(found.who)+'</b><i>'+esc(PORTRAITS.shortCredit(found.hit.credit))+'</i></span></label>';
   list.appendChild(li);
  }
  if(cbFillPending.length){
   list.hidden=false;$('#nbFillApplyRow').hidden=false;openFillReview();
   msg.textContent=(stopped?stopped+' ':'')+'Found '+cbFillPending.length+' '+(cbFillPending.length===1?'portrait':'portraits')+'. Untick any you do not want, then tap Apply checked.';
  }else{msg.textContent=stopped||'No new portraits found on Wikimedia.'}
  if(snap.length){cbFillUndoSnap=snap;$('#nbFillUndo').hidden=false}
  btn.disabled=false;
 });
 $('#nbFillApply').addEventListener('click',async()=>{
  const checked=new Set([...$('#nbFillList').querySelectorAll('input[type=checkbox]:checked')].map(x=>x.dataset.id));
  const snap=cbFillUndoSnap?cbFillUndoSnap.slice():[];let n=0;
  for(const p of cbFillPending){
   if(!checked.has(p.n.id))continue;
   const copyM=Object.assign({},p.m,{id:'p'+crypto.randomUUID().replace(/-/g,'').slice(0,18)});
   await CBPHOTO.save(copyM);
   snap.push({n:Object.assign({},p.n),addedImg:copyM.id});
   const ph=Object.assign({},CBPHOTO.DEF,{side:'back',credit:p.hit.credit});
   let org=p.n.orgNotes||'';
   if(window.CBSEARCH&&p.hit.credit){const line=CBSEARCH.creditLine(p.hit.credit);if(!org.includes(line))org=(org.trim()?org.replace(/\s+$/,'')+'\n':'')+line}
   const upd=CBFILES.note(Object.assign({},p.n,{imageId:copyM.id,photo:ph,orgNotes:org.slice(0,1000)}),true);
   if(upd){await SDB.put(upd);n++}
  }
  cbFillUndoSnap=snap.length?snap:null;$('#nbFillUndo').hidden=!cbFillUndoSnap;
  cbFillPending=[];$('#nbFillList').innerHTML='';$('#nbFillList').hidden=true;$('#nbFillApplyRow').hidden=true;
  await reload();renderHome();
  const t='Applied '+n+' '+(n===1?'portrait':'portraits')+'. Tap Undo all to revert.';
  $('#nbFillMsg').textContent=t;live(t);
 });
 $('#nbFillUndo').addEventListener('click',async()=>{
  if(!cbFillUndoSnap)return;
  for(const s of cbFillUndoSnap){
   if(s.addedImg)await SDB.delPhoto(s.addedImg).catch(()=>{});
   await SDB.put(s.n);
  }
  cbFillUndoSnap=null;$('#nbFillUndo').hidden=true;
  await reload();renderHome();
  $('#nbFillMsg').textContent='Undid all filled portraits.';live('Undid all filled portraits.');
 });
 $('#nbToQd').addEventListener('click',()=>{const list=chosen();if(!list.length)return;if(!confirm(list.length===1?'Add 1 note to Quote Deck as a new card?':'Add '+list.length+' notes to Quote Deck as new cards?'))return;const r=addToDeck(list);homeMsg(r.msg);live(r.msg)});
 $('#exToQd').addEventListener('click',()=>{if(!ed)return;const r=addToDeck([ed]);$('#exMsg').textContent=r.msg;live(r.msg)});
 if(window.AUTHORS_READY)AUTHORS_READY.then(fillAuthors).catch(()=>{});watch();syncControls()}
// ---------- two-way conversion: Quote Deck <-> Copy-book (addendum B). Local only; nothing is copied until tapped, originals are never changed ----------
// duplicate key: NFKC, straight quotes and dashes, one space, lower case, no surrounding quote marks; key = text|author
const qnorm=s=>String(s==null?'':s).normalize('NFKC').replace(/[\u2018\u2019\u201a\u201b\u2032\u02bc]/g,"'").replace(/[\u201c\u201d\u201e\u201f\u2033\u00ab\u00bb]/g,'"').replace(/[\u2010-\u2015\u2212\ufe58\ufe63\uff0d]/g,'-').replace(/\s+/g,' ').trim().toLowerCase().replace(/^["'\s]+|["'\s]+$/g,'');
const dupKey=(t,a)=>qnorm(t)+'|'+qnorm(a);
// Quote Deck card -> Copy-book fields. Pack cards keep a "Source: <url>" in notes: it becomes the work when the card has no source, otherwise it is dropped.
function fromCard(c){const nt=String(c.notes||''),sn=/^Source: /.test(nt);let work=String(c.src||'').trim();if(sn&&!work)work=nt.slice(8).trim();
 const bp=typeof c.photo==='string'&&(c.photo==='none'||/^(p:[a-z0-9-]{1,40}|a:[a-z0-9_-]{1,60})$/i.test(c.photo))?c.photo:'';return{text:String(c.q||''),author:String(c.who||''),work,orgNotes:sn?'':nt,bp}}
const plural=(n,a,b)=>n===1?a:b;
function cbMsg(a,s){return a&&s?'Added '+a+' to Copy-book, skipped '+s+' already in Copy-book.':a?'Added '+a+' to Copy-book.':s?'Nothing added: '+plural(s,'that card is','all '+s+' are')+' already in Copy-book.':'Nothing added.'}
function qdMsg(a,s){const d=s+plural(s,' duplicate',' duplicates');return a&&s?'Added '+a+' to Quote Deck, skipped '+d+'.':a?'Added '+a+' to Quote Deck.':s?'Nothing added to Quote Deck: skipped '+d+'.':'Nothing added.'}
function homeMsg(m){const el=$('#nbConv');if(!el)return;el.textContent=m;el.hidden=!m}
async function addFromDeck(cards){const used=zset(null),have=new Set(notes.map(n=>dupKey(n.text,n.author))),add=[];let no=nextNo(),skip=0;const now=stamp(),day=today();
 for(const c of cards){const m=fromCard(c),k=dupKey(m.text,m.author);if(!m.text.trim()||have.has(k)){skip++;continue}
  const zid=CBZID.nextTop(used),n=CBFILES.note({id:rid(),zid,no,kind:'extract',text:m.text,remind:'',author:m.author,work:m.work,loc:'',year:'',dateRead:day,edition:'',tags:[],mine:'',agree:'',why:'',question:'',published:'',
   orgNotes:m.orgNotes,raw:m.text,links:[],imageId:'',photo:m.bp?{side:'back',bp:m.bp}:null,made:now,edited:now},true);if(!n){skip++;continue}have.add(k);used.add(zid);no++;add.push(n)}
 if(add.length)await SDB.putMany(add);await reload();renderHome();const msg=cbMsg(add.length,skip);homeMsg(msg);live(msg);return{added:add.length,skipped:skip,msg,ids:add.map(n=>n.id)}}
function fromDeckSheet(opener){const st=STORE.get(),recv=new Set((st.received||[]).map(c=>c.id)),have=new Set(notes.map(n=>dupKey(n.text,n.author)));
 const rows=currentDeck().map(c=>({c,k:isSample(c.id)?'built':recv.has(c.id)?'recv':'mine',inCb:have.has(dupKey(c.q,c.who))}));
 const tick=new Set();let filt='all';
 CBDLG.open({title:'FROM QUOTE DECK',id:'qdSheet',opener,build:(body,api)=>{
  body.innerHTML='<div class="qd"><label class="mk-lbl" for="qdQ">Search cards</label><input id="qdQ" type="search" autocomplete="off" spellcheck="false" placeholder="Words, writer or source">'+
   '<div class="seg" role="radiogroup" aria-label="Show cards" id="qdF"><button type="button" role="radio" data-v="all">All</button><button type="button" role="radio" data-v="built">Built-in</button><button type="button" role="radio" data-v="mine">My cards</button><button type="button" role="radio" data-v="recv">Received</button></div>'+
   '<div class="row qd-tools"><button type="button" id="qdAll">Select all</button><span class="note" id="qdN" aria-live="polite"></span></div>'+
   '<ul class="qd-list" id="qdL" aria-label="Quote Deck cards"></ul>'+
   '<div class="qd-bar"><button type="button" id="qdAdd" class="pri" disabled>Add 0 to Copy-book</button></div></div>';
  const q=body.querySelector('#qdQ'),L=body.querySelector('#qdL'),F_=body.querySelector('#qdF'),all=body.querySelector('#qdAll'),add=body.querySelector('#qdAdd'),cnt=body.querySelector('#qdN');
  const shown=()=>{const s=q.value.trim().toLowerCase();return rows.filter(r=>(filt==='all'||r.k===filt)&&(!s||[r.c.who,r.c.q,r.c.src].join(' ').toLowerCase().includes(s)))};
  const sync=()=>{const v=shown(),allOn=v.length>0&&v.every(r=>tick.has(r.c.id));all.textContent=allOn?'Unselect all':'Select all';all.disabled=!v.length;
   add.textContent='Add '+tick.size+' to Copy-book';add.disabled=!tick.size;cnt.textContent=v.length+plural(v.length,' card',' cards')+' shown \u00b7 '+tick.size+' ticked';
   F_.querySelectorAll('[role=radio]').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.v===filt)))};
  const draw=()=>{const v=shown();L.innerHTML=v.length?v.map(r=>{const c=r.c,t=String(c.q||''),f=t.slice(0,60)+(t.length>60?'\u2026':'');
    return '<li class="qd-row"><label class="qd-lab"><span class="qd-tk"><input type="checkbox" data-id="'+esc(c.id)+'"'+(tick.has(c.id)?' checked':'')+' aria-label="Add '+esc(c.who)+': '+esc(f)+'"></span><span class="qd-tx"><b>'+esc(c.who)+'</b> <span>'+esc(f)+'</span>'+((c.src||r.inCb)?'<small>'+esc(c.src||'')+(r.inCb?(c.src?' \u00b7 ':'')+'<i class="qd-in">in copy-book</i>':'')+'</small>':'')+'</span></label></li>'}).join(''):'<li class="note">No cards match.</li>';sync()};
  q.addEventListener('input',draw);
  F_.querySelectorAll('[role=radio]').forEach(b=>b.addEventListener('click',()=>{filt=b.dataset.v;draw()}));
  F_.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const bs=[...F_.querySelectorAll('[role=radio]')];let i=bs.indexOf(d.activeElement);i=(i+(e.key==='ArrowRight'||e.key==='ArrowDown'?1:bs.length-1))%bs.length;bs[i].focus();bs[i].click()});
  L.addEventListener('change',e=>{const i=e.target.closest('input[data-id]');if(!i)return;if(i.checked)tick.add(i.dataset.id);else tick.delete(i.dataset.id);sync()});
  all.addEventListener('click',()=>{const v=shown(),on=!(v.length&&v.every(r=>tick.has(r.c.id)));v.forEach(r=>on?tick.add(r.c.id):tick.delete(r.c.id));draw()});
  add.addEventListener('click',async()=>{const list=rows.filter(r=>tick.has(r.c.id)).map(r=>r.c);if(!list.length)return;add.disabled=true;api.close('pick');await addFromDeck(list)});
  draw()},initial:b=>b.querySelector('#qdQ')})}
// Copy-book note -> Quote Deck card (made). Photo, links, tags and back prompts stay behind.
const qdClean=(v,n)=>String(v==null?'':v).replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
const qdSurname=n=>{const w=n.replace(/\(.*?\)/g,'').trim().split(/\s+/);const parts=w.filter(x=>!/^(de|von|van|der|la|le|du|da|di)$/i.test(x));return (parts[parts.length-1]||n).replace(/[.,]/g,'')};
function qdNextNo(){const s=STORE.get();return Math.max(0,...SAMPLE_DECK.map(x=>x.no||0),...(s.received||[]).map(x=>x.no||0),...(s.made||[]).map(x=>x.no||0))+1}
function toCard(n,id,no){const who=String(n.author||'').trim()||'Unknown';const c={id,no,who,sh:qdClean(qdSurname(who),40)||who.slice(0,40),q:String(n.text||''),src:[n.work,n.loc,n.published||n.year].map(x=>String(x||'').trim()).filter(Boolean).join(', '),notes:[n.mine,n.orgNotes].map(x=>String(x||'').trim()).filter(Boolean).join('\n\n')};const bp=n.photo&&n.photo.bp;if(bp){c.photo=bp;if(bp!=='none'&&window.PORTRAITS)c.pc=PORTRAITS.creditForBp(bp)}else if(!n.imageId&&window.PORTRAITS){const r=PORTRAITS.resolve(who,n.text);if(r){c.photo=r.bp;c.pc=r.credit}}return c}
function addToDeck(list){const have=new Set(currentDeck().map(c=>dupKey(c.q,c.who))),add=[];let no=qdNextNo(),skip=0;
 for(const n of list){if(!n||!String(n.text||'').trim()){skip++;continue}const c=toCard(n,newCardId(),no),k=dupKey(c.q,c.who);if(have.has(k)){skip++;continue}have.add(k);no++;add.push(c)}
 if(add.length){const s=STORE.get();s.made=(s.made||[]).concat(add);STORE.set(s);try{if(window.BOX&&BOX.rebuild)BOX.rebuild()}catch(_){}}
 return{added:add.length,skipped:skip,msg:qdMsg(add.length,skip),ids:add.map(c=>c.id)}}
async function goHome(){await reload();renderHome();sheet(null);$('#nbOut').hidden=true;open('nbView')}
let asked=false;
async function gcPhotos(){try{const want=new Set(notes.map(n=>n.imageId).filter(Boolean));for(const p of await SDB.allPhotos())if(!want.has(p.id))await SDB.delPhoto(p.id)}catch(_){}}
async function on(byUser){build();await reload();await gcPhotos();
 if(byUser&&!asked){asked=true;try{if(navigator.storage&&navigator.storage.persist)await navigator.storage.persist()}catch(_){}live('Copy-book added to the box controls.')}
 const v=P.get('cb');if(v==='home')goHome();else if(v==='new')openForm(null);else if(v==='print')openPrint(null)}
function off(){closeAll()}
return{on,off,open,get notes(){return notes},get prefs(){return prefs},_paginate:()=>lastPg,_reload:async()=>{await reload();renderHome()},_dupKey:dupKey}})();
