// Copy-book image search (design 5b): the app's only outside connection, and only after the user taps Search.
// Nothing here runs on page load, on opening the editor, on opening this sheet or while typing. No search history is stored.
// Requests: fetch with credentials:'omit', referrerPolicy:'no-referrer', cache:'no-store', no extra headers, no keys.
// Hosts (also the CSP): api.openverse.org and commons.wikimedia.org (search), api.openverse.org and upload.wikimedia.org (images).
// Openverse images load only from its own /v1/images/{id}/thumb/ endpoint; the result's url and foreign_landing_url are never loaded.
// A picked image goes through the same canvas re-encode as an upload (CBPHOTO.fromURL), so only the grayscale master is kept.
window.CBSEARCH=(()=>{const d=document;
const NOTICE='Searching sends your words and your IP address to Openverse or Wikimedia.';
const OPTS={credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',mode:'cors'};
const OV='https://api.openverse.org/v1/images/',WM='https://commons.wikimedia.org/w/api.php';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const host=u=>{try{const x=new URL(u);return x.protocol==='https:'?x.host:''}catch(_){return ''}};
const txt=h=>{if(!h)return '';try{return(new DOMParser().parseFromString(String(h),'text/html').body.textContent||'').replace(/\s+/g,' ').trim()}catch(_){return String(h).replace(/<[^>]*>/g,'').trim()}};
// Wikimedia (since 2025/26) hands out thumbnails on thumb.wikimedia.org with utm_ tracking parameters. The same path is still served by
// upload.wikimedia.org (the only Wikimedia image host in the CSP), so rewrite to it and drop the query string. Anything else is skipped.
const wmImg=u=>{try{const x=new URL(u);if(x.protocol!=='https:'||!(x.host==='upload.wikimedia.org'||x.host==='thumb.wikimedia.org')||!/^\/wikipedia\/commons\//.test(x.pathname))return '';return 'https://upload.wikimedia.org'+x.pathname}catch(_){return ''}};
const nd=l=>/(^|[-\s])nd([-\s]|$)/i.test(String(l||''));
async function getJSON(url){const r=await fetch(url,OPTS);if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}
async function openverse(q,page){const u=OV+'?q='+encodeURIComponent(q)+'&page_size=20&page='+page+'&license_type=modification&mature=false';const j=await getJSON(u);
 const out=[];for(const r of (j&&j.results)||[]){if(!r||!UUID.test(r.id||'')||nd(r.license))continue;const thumb=OV+r.id+'/thumb/';
  out.push({key:'ov:'+r.id,thumb,full:thumb+'?full_size=true&compressed=true',title:String(r.title||'Untitled').slice(0,300),creator:String(r.creator||'').slice(0,200),
   license:(String(r.license||'').toUpperCase()+(r.license_version?' '+r.license_version:'')).trim().replace(/^(BY|BY-SA|BY-NC|BY-NC-SA)\b/,'CC $1'),licenseUrl:String(r.license_url||''),source:'openverse',page:String(r.foreign_landing_url||'')})}
 return{items:out,more:!!(j&&j.page_count&&page<j.page_count)}}
async function wikimedia(q,page){const u=WM+'?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=20&gsroffset='+((page-1)*20)+'&gsrsearch='+encodeURIComponent(q+' filetype:bitmap')+'&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=330';
 const j=await getJSON(u);if(j&&j.error)throw new Error('Wikimedia: '+(j.error.code||'error')); // an API error arrives as HTTP 200
 const pages=j&&j.query&&j.query.pages?Object.values(j.query.pages):[];pages.sort((a,b)=>(a.index||0)-(b.index||0));const out=[];
 for(const p of pages){const ii=p.imageinfo&&p.imageinfo[0],th=ii&&ii.thumburl?wmImg(ii.thumburl):'';if(!th)continue;if(!/^image\/(jpeg|png|gif|webp)$/.test(ii.mime||''))continue;
  const m=ii.extmetadata||{},lic=txt(m.LicenseShortName&&m.LicenseShortName.value);if(nd(lic))continue;
  out.push({key:'wm:'+p.pageid,thumb:th,title:txt(m.ObjectName&&m.ObjectName.value)||String(p.title||'').replace(/^File:/,'').replace(/\.[a-z0-9]+$/i,''),creator:txt(m.Artist&&m.Artist.value).slice(0,200),
   license:lic,licenseUrl:txt(m.LicenseUrl&&m.LicenseUrl.value),source:'wikimedia',page:String(ii.descriptionurl||'').split('?')[0],wmTitle:String(p.title||'')})}
 return{items:out,more:!!(j&&j.continue)}}
// Wikimedia picked image: the 1280 px thumb (a standard Wikimedia size; 1600 now answers 400) of that one file (still upload.wikimedia.org), asked for only after "Use this image" is tapped.
async function wmFull(it){const u=WM+'?action=query&format=json&origin=*&titles='+encodeURIComponent(it.wmTitle)+'&prop=imageinfo&iiprop=url&iiurlwidth=1280';const j=await getJSON(u);if(j&&j.error)throw new Error('Wikimedia is busy. Try again.');
 const p=j&&j.query&&j.query.pages?Object.values(j.query.pages)[0]:null,ii=p&&p.imageinfo&&p.imageinfo[0],url=ii?wmImg(ii.thumburl||'')||wmImg(ii.url||''):'';
 if(!url||host(url)!=='upload.wikimedia.org')throw new Error('That image is not on upload.wikimedia.org, so it was not used.');return url}
function creditLine(c){return 'Image: "'+(c.title||'Untitled')+'" by '+(c.creator||'unknown creator')+', '+(c.license||'licence unknown')+', via '+(c.source==='wikimedia'?'Wikimedia Commons':'Openverse')+(c.page?', '+c.page:'')}
// open({query, opener, onPick(master, credit), onUpload()})
function open(o){let src='openverse',page=1,q='',busy=false,items=[],net=()=>{};
 CBDLG.open({title:'SEARCH IMAGES',id:'isSheet',opener:o.opener,onClose:()=>{window.removeEventListener('online',net);window.removeEventListener('offline',net)},build:(body,api)=>{
  body.innerHTML='<div class="is"><form class="is-f" id="isForm" role="search"><label class="mk-lbl" for="isQ">Search for</label><input id="isQ" type="search" enterkeyhint="search" autocomplete="off" spellcheck="false">'+
   '<div class="seg" role="radiogroup" aria-label="Source" id="isSrc"><button type="button" role="radio" data-v="openverse" aria-checked="true">Openverse</button><button type="button" role="radio" data-v="wikimedia" aria-checked="false">Wikimedia</button></div>'+
   '<p class="is-notice" id="isNotice"></p><button type="submit" id="isGo" class="pri">Search</button></form>'+
   '<div id="isOff" class="is-off" hidden><p>Offline: search needs a connection. Upload a photo instead.</p><button type="button" id="isUp">Upload a photo instead</button></div>'+
   '<p class="is-st" id="isSt" aria-live="polite"></p><ul class="is-grid" id="isGrid" aria-label="Search results"></ul><div class="row"><button type="button" id="isMore" hidden>More</button></div>'+
   '<div class="is-pick" id="isPick" hidden role="group" aria-labelledby="isPickT"><img id="isPickImg" alt="" crossorigin="anonymous" referrerpolicy="no-referrer"><p id="isPickT" class="is-pt"></p><p class="note" id="isPickM"></p>'+
   '<div class="row"><button type="button" id="isUse" class="pri">Use this image</button><button type="button" id="isBack">Back</button></div><p class="note" id="isPickE" aria-live="polite"></p></div></div>';
  const $=s=>body.querySelector(s);$('#isNotice').textContent=NOTICE+' No search history is saved.';$('#isQ').value=o.query||'';
  const off=()=>navigator.onLine===false;
  net=()=>{const f=off();$('#isOff').hidden=!f;$('#isGo').disabled=f||busy};window.addEventListener('online',net);window.addEventListener('offline',net);
  const st=(m,load)=>{$('#isSt').innerHTML=load?'<span class="is-blink" aria-hidden="true">\u258c</span> <span>Loading</span>':'';if(!load)$('#isSt').textContent=m||''};
  body.querySelectorAll('#isSrc [role=radio]').forEach(b=>b.addEventListener('click',()=>{src=b.dataset.v;body.querySelectorAll('#isSrc [role=radio]').forEach(x=>x.setAttribute('aria-checked',String(x===b)))}));
  const cell=it=>{const li=d.createElement('li'),b=d.createElement('button');b.type='button';b.className='is-cell';b.setAttribute('aria-label',(it.title||'Untitled')+', by '+(it.creator||'unknown creator')+', '+(it.license||'licence unknown'));
   const im=d.createElement('img');im.alt='';im.crossOrigin='anonymous';im.referrerPolicy='no-referrer';im.setAttribute('referrerpolicy','no-referrer');im.decoding='async';
   im.onerror=()=>{li.remove();items=items.filter(x=>x!==it);if(!$('#isGrid').children.length&&!busy)st('Nothing found. Try fewer words.')};
   im.src=it.thumb;b.appendChild(im);b.addEventListener('click',()=>pick(it));li.appendChild(b);return li};
  async function run(more){if(busy)return;if(off()){net();st('');return}q=$('#isQ').value.trim();if(!q){st('Type a few words first.');$('#isQ').focus();return}
   if(!more){page=1;items=[];$('#isGrid').innerHTML=''}else page++;busy=true;net();$('#isMore').hidden=true;st('',true);
   try{const r=src==='wikimedia'?await wikimedia(q,page):await openverse(q,page);const fresh=r.items.filter(it=>CBPHOTO.allowed(it.thumb)&&!items.some(x=>x.key===it.key));items.push(...fresh);
    fresh.forEach(it=>$('#isGrid').appendChild(cell(it)));$('#isMore').hidden=!r.more;st(items.length?items.length+(items.length===1?' result':' results')+' from '+(src==='wikimedia'?'Wikimedia Commons':'Openverse')+'. Tap one to see it larger.':'Nothing found. Try fewer words.')}
   catch(e){if(off()){st('');$('#isOff').hidden=false;$('#isGo').disabled=true}else st('Search failed. Try again.')}
   finally{busy=false;if(!off())$('#isGo').disabled=false}}
  let picked=null;
  function pick(it){picked=it;$('#isPickImg').src=it.thumb;$('#isPickT').textContent=it.title||'Untitled';$('#isPickM').textContent=[it.creator||'unknown creator',it.license,it.source==='wikimedia'?'Wikimedia Commons':'Openverse'].filter(Boolean).join(' \u00b7 ');
   $('#isPickE').textContent='';$('#isPick').hidden=false;$('#isUse').disabled=false;$('#isPick').scrollIntoView({block:'nearest'});$('#isUse').focus({preventScroll:true})}
  $('#isBack').addEventListener('click',()=>{$('#isPick').hidden=true;picked=null});
  $('#isUse').addEventListener('click',async()=>{const it=picked;if(!it)return;$('#isUse').disabled=true;$('#isPickE').textContent='Getting the image\u2026';
   try{const url=it.source==='wikimedia'?await wmFull(it):it.full;const m=await CBPHOTO.fromURL(url);
    const c={title:it.title,creator:it.creator,license:it.license,licenseUrl:it.licenseUrl,source:it.source,page:it.page};api.close('pick');o.onPick(m,c)}
   catch(e){$('#isPickE').textContent=(e&&e.message)||'That image could not be used. Nothing was saved.';$('#isUse').disabled=false}});
  $('#isForm').addEventListener('submit',e=>{e.preventDefault();run(false)});$('#isMore').addEventListener('click',()=>run(true));
  $('#isUp').addEventListener('click',()=>{api.close('upload');if(o.onUpload)o.onUpload()});
  net()},initial:b=>{const i=b.querySelector('#isQ');setTimeout(()=>{try{i.select()}catch(_){}},0);return i}})}
return{open,creditLine,NOTICE,_openverse:openverse,_wikimedia:wikimedia}})();
