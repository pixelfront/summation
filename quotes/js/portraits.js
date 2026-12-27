// Hybrid default portraits + tap-only Wikimedia portrait search.
// Bundled portraits (484 catalogue writers + 7 pack pools) resolve 100% offline with zero network calls.
// Outside requests (commons.wikimedia.org / upload.wikimedia.org) happen ONLY when the user taps
// "Use top portrait" or confirms "Fill missing portraits".
window.PORTRAITS=(()=>{
const WM='https://commons.wikimedia.org/w/api.php';
const OPTS={credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'};
const PACK_NAMES={
  marx:{pack:'marx',authorId:'marx',name:'Karl Marx'},
  engels:{pack:'engels',authorId:'engels',name:'Friedrich Engels'},
  lenin:{pack:'lenin',authorId:'lenin',name:'V. I. Lenin'},
  stalin:{pack:'stalin',authorId:'stalin',name:'J. V. Stalin'},
  mao:{pack:'mao',authorId:'mao',name:'Mao Zedong'},
  castro:{pack:'castro',authorId:'archive',name:'Fidel Castro'},
  kim:{pack:'kim',authorId:'kim-il-sung',name:'Kim Il Sung'}
};
const ALIASES={
  'marx':'marx','karl marx':'marx','karl heinrich marx':'marx',
  'engels':'engels','friedrich engels':'engels','frederick engels':'engels',
  'lenin':'lenin','vladimir lenin':'lenin','vladimir ilyich lenin':'lenin','vladimir ilich lenin':'lenin','vladimir ulyanov':'lenin','vladimir ilyich ulyanov':'lenin',
  'stalin':'stalin','joseph stalin':'stalin','josef stalin':'stalin','iosif stalin':'stalin','joseph vissarionovich stalin':'stalin',
  'mao':'mao','mao zedong':'mao','mao tse tung':'mao','mao tsetung':'mao','chairman mao':'mao',
  'castro':'castro','fidel castro':'castro','fidel castro ruz':'castro',
  'kim il sung':'kim','kim ilsung':'kim'
};

// Normalize: NFKD, strip combining accents, lowercase, drop punctuation, collapse spaces
function normRaw(s){
  return String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
    .replace(/\(trotskyite\)/g,' ')
    .replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
}
// Drop single-letter initials (e.g. "v i lenin" -> "lenin", "k marx" -> "marx", "j v stalin" -> "stalin")
function dropInitials(n){
  const parts=n.split(' ').filter(Boolean);
  if(parts.length<=1)return n;
  const kept=parts.filter(w=>w.length>1);
  return kept.length?kept.join(' '):n;
}
function normName(s){return dropInitials(normRaw(s))}

// FNV-1a 32-bit stable hash over quote text
function hashText(s){
  const str=String(s||'').trim();
  let h=0x811c9dc5;
  for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,0x01000193)}
  return h>>>0;
}

let idxLen=-1,byFull=new Map(),byDrop=new Map(),bySur=new Map(),byId=new Map();
function ensureIndex(){
  const list=window.AUTHORS||[];
  if(list.length===idxLen&&idxLen>0)return;
  idxLen=list.length;
  byFull=new Map();byDrop=new Map();bySur=new Map();byId=new Map();
  const surCounts=new Map();
  for(const a of list){
    byId.set(a.id,a);
    const names=[a.n,String(a.d||'').replace(/\s*\(Trotskyite\)$/,'')].filter(Boolean);
    const seenSur=new Set();
    for(const nm of names){
      const r=normRaw(nm),k=dropInitials(r);
      if(r&&!byFull.has(r))byFull.set(r,a);
      // Initial-stripped forms that still have two or more words ("huey p newton" -> "huey newton") are indexed as names.
      // A form that collapses to one word ("m n roy" -> "roy") is not, so a bare surname still goes through surname uniqueness.
      if(k&&k!==r&&k.includes(' ')){if(!byFull.has(k))byFull.set(k,a)}
      else if(k&&k===r&&!byFull.has(k))byFull.set(k,a);
      const parts=r.split(' ').filter(w=>w.length>1);
      if(parts.length){
        const sur=parts[parts.length-1];
        if(!seenSur.has(sur)){seenSur.add(sur);surCounts.set(sur,(surCounts.get(sur)||0)+1)}
      }
    }
  }
  for(const a of list){
    const r=normRaw(a.n);
    const parts=r.split(' ').filter(w=>w.length>1);
    if(parts.length){
      const sur=parts[parts.length-1];
      if(surCounts.get(sur)===1)bySur.set(sur,a);
    }
  }
}

function matchAuthor(name){
  const raw=normRaw(name);
  if(!raw)return null;
  const key=dropInitials(raw);
  // Check explicit pack writer aliases first (so "Marx" -> Karl Marx, "V. I. Lenin" -> Lenin, etc.)
  const pk=ALIASES[raw]||ALIASES[key];
  if(pk&&PACK_NAMES[pk]){
    ensureIndex();
    const info=PACK_NAMES[pk];
    const au=byId.get(info.authorId)||null;
    return{pack:info.pack,authorId:info.authorId,name:info.name,hasCat:!!(au&&au.p),au};
  }
  ensureIndex();
  // Exact full name or display name match
  // A bare single word only matches a catalogue name that is itself that one word; names reduced by dropping initials ("M N Roy" -> "roy") are not bare-surname matches.
  let a=byFull.get(raw)||null;
  if(!a&&key!==raw&&key.includes(' '))a=byDrop.get(key)||null;
  if(!a&&!key.includes(' ')){
    // Bare single-word surname: only if unique across the entire catalogue
    a=bySur.get(key)||null;
  }
  if(!a)return null;
  // If this catalogue entry is one of the 7 pack writers, attach its pack pool
  for(const info of Object.values(PACK_NAMES)){
    if(a.id===info.authorId)return{pack:info.pack,authorId:a.id,name:info.name,hasCat:!!a.p,au:a};
  }
  if(!a.p)return null;
  return{pack:'',authorId:a.id,name:a.n,hasCat:true,au:a};
}

function urlForBp(bp){
  if(!bp||bp==='none')return '';
  const rev=typeof PACK_REV!=='undefined'?PACK_REV:'14';
  if(bp.startsWith('p:'))return 'assets/packs/'+encodeURIComponent(bp.slice(2))+'.jpg?v='+rev;
  if(bp.startsWith('a:'))return 'assets/authors/'+encodeURIComponent(bp.slice(2))+'.jpg';
  return '';
}

function creditForBp(bp){
  if(!bp||bp==='none')return '';
  if(bp.startsWith('p:')){
    const p=window.POOL&&POOL.byId(bp.slice(2));
    return (p&&p.credit)||'Photo: Public domain, via Wikimedia Commons';
  }
  if(bp.startsWith('a:')){
    ensureIndex();
    const a=byId.get(bp.slice(2));
    if(a&&a.pc)return a.pc;
    return 'Photo: Marxists Internet Archive (marxists.org), believed public domain';
  }
  return '';
}

function authorNameForBp(bp){
  if(!bp||bp==='none')return '';
  if(bp.startsWith('p:')){
    const p=window.POOL&&POOL.byId(bp.slice(2));
    return (p&&p.authorShown)||'';
  }
  if(bp.startsWith('a:')){
    ensureIndex();
    const a=byId.get(bp.slice(2));
    return (a&&a.n)||'';
  }
  return '';
}

function resolve(authorName,quoteText){
  const m=matchAuthor(authorName);
  if(!m)return null;
  if(m.pack&&window.POOL&&POOL.manifest){
    const ids=POOL.idsFor(m.pack);
    if(ids.length){
      const id=ids[hashText(quoteText)%ids.length];
      const bp='p:'+id;
      return{bp,src:urlForBp(bp),authorName:m.name,credit:creditForBp(bp),pack:m.pack};
    }
  }
  if(m.hasCat&&m.authorId){
    const bp='a:'+m.authorId;
    return{bp,src:urlForBp(bp),authorName:m.name,credit:creditForBp(bp),pack:m.pack||''};
  }
  return null;
}

function resolveForCard(d){
  if(!d||d.photo==='none')return null;
  if(d.photo)return null;
  return resolve(d.who,d.q);
}

function resolveForNote(n){
  if(!n)return null;
  if(n.imageId&&n.photo)return null;
  if(n.photo&&n.photo.bp==='none')return null;
  if(n.photo&&n.photo.bp&&/^(p:[a-z0-9-]{1,40}|a:[a-z0-9_-]{1,60})$/i.test(n.photo.bp)){
    const bp=n.photo.bp;
    return{bp,src:urlForBp(bp),authorName:authorNameForBp(bp)||n.author||'Bundled portrait',credit:creditForBp(bp),pack:''};
  }
  return resolve(n.author,n.text);
}

// ---- Tap-only Wikimedia Commons top portrait search ----
const stripHtml=h=>{if(!h)return '';try{return(new DOMParser().parseFromString(String(h),'text/html').body.textContent||'').replace(/\s+/g,' ').trim()}catch(_){return String(h).replace(/<[^>]*>/g,'').trim()}};
const wmImg=u=>{try{const x=new URL(u);if(x.protocol!=='https:'||!(x.host==='upload.wikimedia.org'||x.host==='thumb.wikimedia.org')||!/^\/wikipedia\/commons\//.test(x.pathname))return '';return 'https://upload.wikimedia.org'+x.pathname}catch(_){return ''}};
const isNd=l=>/(^|[-\s])nd([-\s]|$)/i.test(String(l||''));

async function searchWikimediaOnce(query){
  if(navigator.onLine===false){const e=new Error('Offline: search needs a connection.');e.code='offline';throw e}
  const u=WM+'?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=12&gsrsearch='+encodeURIComponent(query+' filetype:bitmap')+'&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=800';
  let r;
  try{r=await fetch(u,OPTS)}catch(_){
    const e=new Error(navigator.onLine===false?'Offline: search needs a connection.':'Search failed. Try again.');
    e.code=navigator.onLine===false?'offline':'net';throw e;
  }
  if(r.status===429){const e=new Error('Rate limited by Wikimedia (HTTP 429). Stopped.');e.code='429';throw e}
  if(!r.ok){const e=new Error('Wikimedia returned HTTP '+r.status);e.code='http';e.status=r.status;throw e}
  const j=await r.json();
  const pages=Object.values((j&&j.query&&j.query.pages)||{}).sort((a,b)=>(a.index||0)-(b.index||0));
  for(const p of pages){
    const ii=p&&p.imageinfo&&p.imageinfo[0];
    if(!ii||!/^image\/(jpeg|png|webp)$/i.test(ii.mime||''))continue;
    const m=ii.extmetadata||{};
    const lic=stripHtml(m.LicenseShortName&&m.LicenseShortName.value)||'';
    if(!lic||isNd(lic))continue;
    const full=wmImg(ii.thumburl||ii.url);
    if(!full)continue;
    const title=stripHtml(m.ObjectName&&m.ObjectName.value)||String(p.title||'').replace(/^File:/,'').replace(/\.[^.]+$/,'');
    const creator=stripHtml(m.Artist&&m.Artist.value)||'Unknown';
    return{
      url:full,
      credit:{
        title:title.slice(0,300),
        creator:creator.slice(0,200),
        license:lic.slice(0,60),
        licenseUrl:String((m.LicenseUrl&&m.LicenseUrl.value)||'').slice(0,400),
        source:'wikimedia',
        page:String(ii.descriptionurl||'').slice(0,600)
      }
    };
  }
  return null;
}

async function fetchTopPortrait(authorName){
  const q=String(authorName||'').trim();
  if(!q)return null;
  let hit=await searchWikimediaOnce(q+' portrait');
  if(!hit)hit=await searchWikimediaOnce(q);
  return hit;
}

function stripApps(buf){
  const parts=[buf.subarray(0,2)];let i=2;
  while(i+4<=buf.length){
    if(buf[i]!==255){parts.push(buf.subarray(i));break}
    const m=buf[i+1];
    if(m===0xDA||m===0xD9){parts.push(buf.subarray(i));break}
    const end=i+2+((buf[i+2]<<8)|buf[i+3]);
    if(m<0xE0||m>0xEF||m===0xE0)parts.push(buf.subarray(i,end));
    i=end;
  }
  let n=0;for(const p of parts)n+=p.length;
  const o=new Uint8Array(n);let k=0;for(const p of parts){o.set(p,k);k+=p.length}
  return o;
}

// Redraw a remote Wikimedia image onto a 500x700 grayscale canvas (no EXIF) for Quote Deck cards
async function redrawToCard(url){
  const im=await new Promise((ok,bad)=>{
    const el=new Image();el.crossOrigin='anonymous';el.referrerPolicy='no-referrer';el.decoding='async';
    const t=setTimeout(()=>bad(new Error('Image timed out.')),25000);
    el.onload=()=>{clearTimeout(t);ok(el)};
    el.onerror=()=>{clearTimeout(t);bad(new Error('Image could not be loaded.'))};
    el.src=url;
  });
  const W=500,H=700,sw=im.naturalWidth||im.width,sh=im.naturalHeight||im.height;
  if(!sw||!sh)throw new Error('Empty image.');
  const k=Math.max(W/sw,H/sh),dw=sw*k,dh=sh*k,dx=(W-dw)/2,dy=(H-dh)*0.22;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const ctx=cv.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
  ctx.drawImage(im,dx,dy,dw,dh);
  const id=ctx.getImageData(0,0,W,H),d=id.data;
  for(let i=0;i<d.length;i+=4){const v=Math.round(d[i]*0.2126+d[i+1]*0.7152+d[i+2]*0.0722);d[i]=d[i+1]=d[i+2]=v;d[i+3]=255}
  ctx.putImageData(id,0,0);
  let q=0.82,blob=null;
  for(;;){
    blob=await new Promise((ok,bad)=>cv.toBlob(b=>b?ok(b):bad(new Error('Encode failed.')),'image/jpeg',q));
    const clean=stripApps(new Uint8Array(await blob.arrayBuffer()));
    blob=new Blob([clean],{type:'image/jpeg'});
    if(blob.size<=180*1024||q<=0.5)break;
    q=Math.round((q-0.08)*100)/100;
  }
  const dataUrl=await new Promise((ok,bad)=>{const f=new FileReader();f.onload=()=>ok(f.result);f.onerror=()=>bad(f.error);f.readAsDataURL(blob)});
  return{blob,dataUrl,canvas:cv};
}

function shortCredit(c){
  if(!c)return 'Photo: Wikimedia Commons';
  return 'Photo: '+(c.creator||'Unknown')+', '+(c.license||'free licence')+', via Wikimedia Commons';
}

// Preload pack photo manifest in the background (same-origin only) so sync renderers can pick from pack pools.
if(window.POOL&&typeof POOL.load==='function')POOL.load().catch(()=>{});

return{normName,hashText,matchAuthor,urlForBp,creditForBp,authorNameForBp,resolve,resolveForCard,resolveForNote,fetchTopPortrait,redrawToCard,shortCredit};
})();
