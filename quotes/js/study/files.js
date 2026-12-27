// Copy-book files: share notes (JSON that imports back by merge only, plain text, and one combined copybook.md), full backup and restore.
// Files carry no device, account, export date or app-build info. Nothing is uploaded: the user taps Share or Download.
// Schema 2: Luhmann zid, published, orgNotes, links as {to, rel}, photo settings. Readers accept versions 1 and 2; writers write 2.
// Photos: only the backup carries them, and only the canvas re-encoded JPEG master (no original bytes, metadata or file names).
window.CBFILES=(()=>{
const FIELDS=['id','zid','no','kind','text','remind','author','work','loc','year','dateRead','edition','tags','mine','agree','why','question','back','published'];
const EXTRA=['orgNotes','raw','links','imageId','photo','made','edited']; // kept in the backup only
const KINDS=['extract','term','fact','thesis'],AGREE=['yes','partly','no',''],STYLES=['ruled','grid','dots','blank'],SHOW=['mine','agree','question','links','ticks'];
const RELS=['see','supports','disagrees','applies'],METHODS=['atkinson','threshold'],PRESETS=['portrait','lineart','scan'];
const MAXB=5*1024*1024,MAXBK=150*1024*1024;
const IDRE=/^[A-Za-z0-9_-]{4,64}$/;
const str=(v,max)=>typeof v==='string'?v.slice(0,max):(typeof v==='number'?String(v).slice(0,max):'');
const num=(v,a,b,dflt)=>{const x=+v;return isFinite(x)&&typeof v!=='boolean'&&v!==''&&v!=null?Math.min(b,Math.max(a,x)):dflt};
const httpsUrl=(v,max)=>{const s=str(v,max);return /^https:\/\/[^\s"<>]+$/.test(s)?s:''};
function back(v){const o={style:'ruled',show:{mine:true,agree:true,question:true,links:true,ticks:true}};
 if(v&&typeof v==='object'){if(STYLES.includes(v.style))o.style=v.style;if(v.show&&typeof v.show==='object')SHOW.forEach(k=>{if(typeof v.show[k]==='boolean')o.show[k]=v.show[k]})}return o}
function credit(v){if(!v||typeof v!=='object')return null;const src=v.source==='wikimedia'?'wikimedia':v.source==='openverse'?'openverse':'';if(!src)return null;
 return{title:str(v.title,300),creator:str(v.creator,200),license:str(v.license,60),licenseUrl:httpsUrl(v.licenseUrl,400),source:src,page:httpsUrl(v.page,600)}}
function photo(v){if(!v||typeof v!=='object')return null;let crop=null;
 if(v.crop&&typeof v.crop==='object'){const c={x:num(v.crop.x,0,1,0),y:num(v.crop.y,0,1,0),w:num(v.crop.w,0.01,1,1),h:num(v.crop.h,0.01,1,1)};c.w=Math.min(c.w,1-c.x);c.h=Math.min(c.h,1-c.y);crop=c}
 const o={side:v.side==='front'?'front':'back',crop,method:METHODS.includes(v.method)?v.method:'atkinson',threshold:Math.round(num(v.threshold,0,255,128)),
  brightness:Math.round(num(v.brightness,-50,50,0)),contrast:Math.round(num(v.contrast,-50,50,15)),gamma:+num(v.gamma,0.5,2,1).toFixed(2),sharpen:Math.round(num(v.sharpen,0,100,20)),
  preset:PRESETS.includes(v.preset)?v.preset:'portrait'};const c=credit(v.credit);if(c)o.credit=c;const bp=typeof v.bp==='string'&&(v.bp==='none'||/^(p:[a-z0-9-]{1,40}|a:[a-z0-9_-]{1,60})$/i.test(v.bp))?v.bp:'';if(bp)o.bp=bp;return o}
function links(v){if(!Array.isArray(v))return[];const out=[],seen=new Set();
 for(const x of v){let l=null;if(typeof x==='string'&&IDRE.test(x))l={to:x,rel:'see'};
  else if(x&&typeof x==='object'){const rel=RELS.includes(x.rel)?x.rel:'see';if(typeof x.to==='string'&&IDRE.test(x.to))l={to:x.to,rel};else if(CBZID.valid(x.miss))l={to:'',miss:x.miss,rel}}
  if(l){const k=(l.to||'?'+l.miss)+' '+l.rel;if(!seen.has(k)){seen.add(k);out.push(l)}}if(out.length>=50)break}return out}
// One shape for every note, with a fixed key order, so a backup restores byte for byte. Unknown fields are dropped.
function note(v,full){if(!v||typeof v!=='object')return null;const id=str(v.id,64);if(!IDRE.test(id))return null;
 const text=str(v.text,20000);if(!text.trim())return null;
 const o={id,zid:CBZID.valid(v.zid)?v.zid:'',no:Number.isInteger(v.no)&&v.no>0&&v.no<1e6?v.no:0,kind:KINDS.includes(v.kind)?v.kind:'extract',text,remind:str(v.remind,40),
  author:str(v.author,200),work:str(v.work,300),loc:str(v.loc,60),year:str(v.year,12),dateRead:/^\d{4}-\d{2}-\d{2}$/.test(v.dateRead)?v.dateRead:'',
  edition:str(v.edition,300),tags:Array.isArray(v.tags)?v.tags.filter(t=>typeof t==='string'&&t.trim()).map(t=>t.trim().slice(0,40)).slice(0,20):[],
  mine:str(v.mine,4000),agree:AGREE.includes(v.agree)?v.agree:'',why:str(v.why,4000),question:str(v.question,4000),back:back(v.back),published:str(v.published,40)};
 if(full){o.orgNotes=str(v.orgNotes,1000);o.raw=str(v.raw,40000);o.links=links(v.links);o.imageId=/^[A-Za-z0-9_-]{4,64}$/.test(v.imageId||'')?v.imageId:'';const ph_=photo(v.photo);o.photo=o.imageId?ph_:(ph_&&ph_.bp?ph_:null);
  if(!o.photo&&v.photo&&v.photo.credit){const c=credit(v.photo.credit);if(c)o.photo=null}o.made=str(v.made,25);o.edited=str(v.edited,25)}
 return o}
const byNo=(a,b)=>(a.no-b.no)||(a.id<b.id?-1:1);
const tag=t=>'#'+String(t).trim().toLowerCase().replace(/\s+/g,'-');
// Links of a note: its stored links plus [[zid]] typed in its organising notes. Targets resolve through the internal id.
function linksOf(n,all){const byId=new Map(all.map(x=>[x.id,x])),byZ=new Map(all.map(x=>[x.zid,x])),out=[];
 (n.links||[]).forEach(l=>{const t=l.to&&byId.get(l.to);out.push(t?{note:t,zid:t.zid,rel:l.rel}:{note:null,zid:l.miss||'?',rel:l.rel,missing:true})});
 CBZID.refs(n.orgNotes).forEach(z=>{if(out.some(o=>o.zid===z))return;const t=byZ.get(z);out.push(t?{note:t,zid:z,rel:'see',typed:true}:{note:null,zid:z,rel:'see',typed:true,missing:true})});return out}
function backlinks(n,all){return CBZID.sort(all.filter(x=>x.id!==n.id&&((x.links||[]).some(l=>l.to===n.id)||(n.zid&&CBZID.refs(x.orgNotes).includes(n.zid)))))}
const words=(t,k)=>{const w=String(t||'').replace(/\s+/g,' ').trim().split(' ');return w.slice(0,k||6).join(' ')+(w.length>(k||6)?'\u2026':'')};
// ---- share file (version 2): no photos, no organising notes, no paste; links travel as zid values ----
function shareNote(n,all){const o=note(n,false);if(!o)return null;const byId=new Map(all.map(x=>[x.id,x]));
 o.links=(n.links||[]).map(l=>{const t=l.to&&byId.get(l.to);return t&&t.zid?{to:t.zid,rel:l.rel}:(l.miss?{to:l.miss,rel:l.rel}:null)}).filter(Boolean);
 if(n.photo&&n.photo.credit){const c=credit(n.photo.credit);if(c)o.photo={credit:c}}return o}
function shareJSON(notes,all){const out={format:'quote-deck-copybook',version:2,notes:notes.slice().sort(byNo).map(n=>shareNote(n,all||notes)).filter(Boolean)};
 return new File([JSON.stringify(out,null,1)+'\n'],'copybook-notes.json',{type:'application/json'})}
function head(n){const src=[n.author,n.work,n.loc].filter(Boolean).join(', ');return[(n.zid?'[['+n.zid+']] ':'')+'No. '+String(n.no).padStart(3,'0'),src,n.dateRead?'read '+n.dateRead:''].filter(Boolean).join(' \u00b7 ')}
function shareTXT(notes){const b=notes.slice().sort(byNo).map(n=>{const l=[head(n)];if(n.remind)l.push('About: '+n.remind);l.push(n.text);
  if(n.mine)l.push('In my words: '+n.mine);if(n.agree)l.push('Agree: '+n.agree+(n.why?' \u2014 '+n.why:''));if(n.question)l.push('Question: '+n.question);
  if(n.tags&&n.tags.length)l.push('Tags: '+n.tags.join(', '));return l.join('\n')});
 return new File([b.join('\n\n')+'\n'],'copybook-notes.txt',{type:'text/plain'})}
// ---- combined Markdown: one copybook.md, cards in ID order, separated by a line of ====. No photos (only "photo: back|front"). ----
// "no" is quoted: in YAML 1.1 parsers a bare no: key reads as the boolean false.
const yq=s=>JSON.stringify(String(s));
function mdCard(n,all){const L=linksOf(n,all),y=['---','id: '+(n.zid||'""'),'"no": '+(n.no||0),'kind: '+n.kind,'author: '+yq(n.author||''),'work: '+yq(n.work||'')];
 if(n.loc)y.push('loc: '+yq(n.loc));if(n.year)y.push('year: '+yq(n.year));if(n.published)y.push('published: '+yq(n.published));if(n.dateRead)y.push('read: '+n.dateRead);
 if(n.remind)y.push('about: '+yq(n.remind));
 y.push('tags: ['+(n.tags||[]).map(t=>yq(tag(t).slice(1))).join(', ')+']');
 y.push('links: ['+L.map(l=>yq((l.missing?'missing ':'')+'[['+l.zid+']] '+l.rel)).join(', ')+']');
 if(n.imageId&&n.photo)y.push('photo: '+n.photo.side);y.push('---');
 const b=[String(n.text).split('\n').map(s=>s.trim()?'> '+s:'>').join('\n')];
 if(n.mine)b.push('In my words: '+n.mine);if(n.agree)b.push('Agree: '+n.agree+(n.why?' \u2014 '+n.why:''));if(n.question)b.push('Question: '+n.question);
 if(n.orgNotes)b.push('Notes:\n'+n.orgNotes);
 if(L.length)b.push(L.map(l=>(l.missing?'missing ':'')+'[['+l.zid+']] '+l.rel+(l.note?' \u2014 '+words(l.note.text):'')).join('\n'));
 return y.join('\n')+'\n'+b.join('\n\n')+'\n'}
function markdown(notes,all){const list=CBZID.sort(notes);return new File([list.map(n=>mdCard(n,all||notes)).join('\n====\n\n')],'copybook.md',{type:'text/markdown'})}
async function readFile(file,max){if(!file)throw new Error('No file chosen.');if(file.size>(max||MAXB))throw new Error('That file is over '+Math.round((max||MAXB)/1048576)+' MB, so it was not opened.');
 let j;try{j=JSON.parse(await file.text())}catch(_){throw new Error('That file is not a Copy-book file.')}return j}
function shareLinks(v){if(!Array.isArray(v))return[];return v.map(x=>x&&typeof x==='object'&&CBZID.valid(x.to)?{zid:x.to,rel:RELS.includes(x.rel)?x.rel:'see'}:null).filter(Boolean).slice(0,50)}
async function parseShare(file){const j=await readFile(file);
 if(!j||j.format!=='quote-deck-copybook'||(j.version!==1&&j.version!==2)||!Array.isArray(j.notes))throw new Error('That file is not a Copy-book notes file.');
 const v1=j.version===1;
 const notes=j.notes.map(x=>{const n=note(x,false);if(!n)return null;if(v1)n.zid='';n._links=v1?[]:shareLinks(x.links);n._credit=v1?null:credit(x&&x.photo&&x.photo.credit);return n}).filter(Boolean);
 if(!notes.length)throw new Error('That file has no notes in it.');return{notes,bad:j.notes.length-notes.length,version:j.version}}
// Merge only: ids already here are skipped, never overwritten. No. and zid are kept if free, else the next free whole number.
// changes lists every zid that moved ("3 -> 27"); links inside a share file are rewritten through the file's own zids.
function plan(existing,incoming){const ids=new Set(existing.map(n=>n.id)),used=new Set(existing.map(n=>n.no)),usedZ=new Set(existing.map(n=>n.zid).filter(Boolean));let next=Math.max(0,...existing.map(n=>n.no))+1;
 const add=[],seen=new Set(),changes=[];let skip=0,ren=0;
 for(const n0 of incoming){if(ids.has(n0.id)||seen.has(n0.id)){skip++;continue}seen.add(n0.id);const n=Object.assign({},n0);
  if(!n.no||used.has(n.no)){while(used.has(next))next++;if(n.no)ren++;n.no=next}used.add(n.no);next=Math.max(next,n.no+1);
  if(!CBZID.valid(n.zid)||usedZ.has(n.zid)){const z=CBZID.nextTop(usedZ);if(CBZID.valid(n.zid))changes.push({from:n.zid,to:z,id:n.id});n.zid=z}usedZ.add(n.zid);add.push(n)}
 // share-file links: file zid -> file note id (present after import, added or already here); else a card here with that zid; else missing
 const fz=new Map();incoming.forEach(n=>{if(CBZID.valid(n.zid)&&!fz.has(n.zid))fz.set(n.zid,n.id)});const hz=new Map(existing.map(n=>[n.zid,n.id]));
 add.forEach(n=>{if(!n._links)return;n.links=n._links.map(l=>{const to=fz.get(l.zid)||hz.get(l.zid);return to?{to,rel:l.rel}:{to:'',miss:l.zid,rel:l.rel}});
  const missZ=new Map(changes.map(c=>[c.from,c.to]));n.links.forEach(l=>{if(l.miss&&missZ.has(l.miss))l.miss=missZ.get(l.miss)})});
 return{add,skip,ren,changes}}
const b64=buf=>{const u=new Uint8Array(buf);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const unb64=s=>{const t=atob(s),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u.buffer};
const isJpeg=buf=>{const u=new Uint8Array(buf);return u.length>4&&u[0]===0xFF&&u[1]===0xD8&&u[u.length-2]===0xFF&&u[u.length-1]===0xD9};
function backup(notes,queue,prefs,photos){const list=notes.slice().sort(byNo).map(n=>note(n,true)).filter(Boolean),want=new Set(list.map(n=>n.imageId).filter(Boolean));
 const ph=(photos||[]).filter(p=>p&&want.has(p.id)&&p.bytes).sort((a,b)=>a.id<b.id?-1:1).map(p=>({id:p.id,type:'image/jpeg',data:b64(p.bytes)}));
 const out={format:'quote-deck-copybook-backup',version:2,notes:list,queue:queue.slice(),prefs:prefs||{},photos:ph};
 return new File([JSON.stringify(out,null,1)+'\n'],'copybook-backup.json',{type:'application/json'})}
async function parseBackup(file){const j=await readFile(file,MAXBK);
 if(!j||j.format!=='quote-deck-copybook-backup'||(j.version!==1&&j.version!==2)||!Array.isArray(j.notes))throw new Error('That file is not a Copy-book backup.');
 const notes=j.notes.map(n=>note(n,true)).filter(Boolean);if(j.version===1){notes.forEach(n=>{n.zid=''});CBZID.assign(notes)}else CBZID.assign(notes);
 const ids=new Set(notes.map(n=>n.id));const photos=[];
 if(j.version===2&&Array.isArray(j.photos))for(const p of j.photos){if(!p||!IDRE.test(p.id||'')||typeof p.data!=='string')continue;try{const bytes=unb64(p.data);if(isJpeg(bytes))photos.push({id:p.id,type:'image/jpeg',bytes})}catch(_){}}
 const have=new Set(photos.map(p=>p.id));notes.forEach(n=>{if(n.imageId&&!have.has(n.imageId)){n.imageId='';n.photo=null}});
 return{notes,queue:Array.isArray(j.queue)?j.queue.filter(x=>ids.has(x)):[],prefs:j.prefs&&typeof j.prefs==='object'?j.prefs:null,photos,version:j.version}}
return{FIELDS,EXTRA,RELS,note,photo,credit,links,linksOf,backlinks,tag,words,shareJSON,shareTXT,markdown,parseShare,plan,backup,parseBackup}})();
