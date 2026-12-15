// Copy-book files: share notes (JSON that imports back by merge only, and plain text), full backup and restore.
// Files carry no device, account, export date or app-build info. Nothing is uploaded: the user taps Share or Download.
window.CBFILES=(()=>{
const FIELDS=['id','no','kind','text','remind','author','work','loc','year','dateRead','edition','tags','mine','agree','why','question','back'];
const EXTRA=['raw','links','imageId','made','edited']; // kept in the backup only
const KINDS=['extract','term','fact','thesis'],AGREE=['yes','partly','no',''],STYLES=['ruled','grid','dots','blank'],SHOW=['mine','agree','question','links','ticks'];
const MAXB=5*1024*1024;
const str=(v,max)=>typeof v==='string'?v.slice(0,max):(typeof v==='number'?String(v).slice(0,max):'');
function back(v){const o={style:'ruled',show:{mine:true,agree:true,question:true,links:true,ticks:true}};
 if(v&&typeof v==='object'){if(STYLES.includes(v.style))o.style=v.style;if(v.show&&typeof v.show==='object')SHOW.forEach(k=>{if(typeof v.show[k]==='boolean')o.show[k]=v.show[k]})}return o}
// One shape for every note, with a fixed key order, so a backup restores byte for byte. Unknown fields are dropped.
function note(v,full){if(!v||typeof v!=='object')return null;const id=str(v.id,64);if(!/^[A-Za-z0-9_-]{4,64}$/.test(id))return null;
 const text=str(v.text,20000);if(!text.trim())return null;
 const o={id,no:Number.isInteger(v.no)&&v.no>0&&v.no<1e6?v.no:0,kind:KINDS.includes(v.kind)?v.kind:'extract',text,remind:str(v.remind,40),
  author:str(v.author,200),work:str(v.work,300),loc:str(v.loc,60),year:str(v.year,12),dateRead:/^\d{4}-\d{2}-\d{2}$/.test(v.dateRead)?v.dateRead:'',
  edition:str(v.edition,300),tags:Array.isArray(v.tags)?v.tags.filter(t=>typeof t==='string'&&t.trim()).map(t=>t.trim().slice(0,40)).slice(0,20):[],
  mine:str(v.mine,4000),agree:AGREE.includes(v.agree)?v.agree:'',why:str(v.why,4000),question:str(v.question,4000),back:back(v.back)};
 if(full){o.raw=str(v.raw,40000);o.links=Array.isArray(v.links)?v.links.filter(x=>typeof x==='string'&&/^[A-Za-z0-9_-]{4,64}$/.test(x)).slice(0,50):[];
  o.imageId=str(v.imageId,64);o.made=str(v.made,25);o.edited=str(v.edited,25)}
 return o}
const byNo=(a,b)=>(a.no-b.no)||(a.id<b.id?-1:1);
function shareJSON(notes){const out={format:'quote-deck-copybook',version:1,notes:notes.slice().sort(byNo).map(n=>note(n,false)).filter(Boolean)};
 return new File([JSON.stringify(out,null,1)+'\n'],'copybook-notes.json',{type:'application/json'})}
function head(n){const src=[n.author,n.work,n.loc].filter(Boolean).join(', ');return['No. '+String(n.no).padStart(3,'0'),src,n.dateRead?'read '+n.dateRead:''].filter(Boolean).join(' \u00b7 ')}
function shareTXT(notes){const b=notes.slice().sort(byNo).map(n=>{const l=[head(n)];if(n.remind)l.push('About: '+n.remind);l.push(n.text);
  if(n.mine)l.push('In my words: '+n.mine);if(n.agree)l.push('Agree: '+n.agree+(n.why?' \u2014 '+n.why:''));if(n.question)l.push('Question: '+n.question);
  if(n.tags&&n.tags.length)l.push('Tags: '+n.tags.join(', '));return l.join('\n')});
 return new File([b.join('\n\n')+'\n'],'copybook-notes.txt',{type:'text/plain'})}
async function readFile(file){if(!file)throw new Error('No file chosen.');if(file.size>MAXB)throw new Error('That file is over 5 MB, so it was not opened.');
 let j;try{j=JSON.parse(await file.text())}catch(_){throw new Error('That file is not a Copy-book file.')}return j}
async function parseShare(file){const j=await readFile(file);
 if(!j||j.format!=='quote-deck-copybook'||j.version!==1||!Array.isArray(j.notes))throw new Error('That file is not a Copy-book notes file.');
 const notes=j.notes.map(n=>note(n,false)).filter(Boolean);if(!notes.length)throw new Error('That file has no notes in it.');return{notes,bad:j.notes.length-notes.length}}
// Merge only: ids already here are skipped, never overwritten. Numbers are kept if free, else the next free number.
function plan(existing,incoming){const ids=new Set(existing.map(n=>n.id)),used=new Set(existing.map(n=>n.no));let next=Math.max(0,...existing.map(n=>n.no))+1;
 const add=[],seen=new Set();let skip=0,ren=0;
 for(const n0 of incoming){if(ids.has(n0.id)||seen.has(n0.id)){skip++;continue}seen.add(n0.id);const n=Object.assign({},n0);
  if(!n.no||used.has(n.no)){while(used.has(next))next++;if(n.no)ren++;n.no=next}used.add(n.no);next=Math.max(next,n.no+1);add.push(n)}
 return{add,skip,ren}}
function backup(notes,queue,prefs){const out={format:'quote-deck-copybook-backup',version:1,notes:notes.slice().sort(byNo).map(n=>note(n,true)).filter(Boolean),queue:queue.slice(),prefs:prefs||{}};
 return new File([JSON.stringify(out,null,1)+'\n'],'copybook-backup.json',{type:'application/json'})}
async function parseBackup(file){const j=await readFile(file);
 if(!j||j.format!=='quote-deck-copybook-backup'||j.version!==1||!Array.isArray(j.notes))throw new Error('That file is not a Copy-book backup.');
 const notes=j.notes.map(n=>note(n,true)).filter(Boolean);const ids=new Set(notes.map(n=>n.id));
 return{notes,queue:Array.isArray(j.queue)?j.queue.filter(x=>ids.has(x)):[],prefs:j.prefs&&typeof j.prefs==='object'?j.prefs:null}}
return{FIELDS,EXTRA,note,shareJSON,shareTXT,parseShare,plan,backup,parseBackup}})();
