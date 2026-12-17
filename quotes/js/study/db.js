// Copy-book storage: IndexedDB 'quote-deck-study' version 2 (stores 'notes', 'queue' and 'photos'), separate from the card box database.
// v2 upgrade: adds the 'photos' store and gives every v1a note a Luhmann zid equal to its No. (CBZID.assign). Old notes keep every field.
// Photos are stored as {id, type:'image/jpeg', bytes:ArrayBuffer}: only the canvas re-encoded grayscale master, never the picked file.
// Print settings live in localStorage 'qc-study-prefs'. If IndexedDB is unavailable, notes and photos stay in memory for this visit only.
window.SDB=(()=>{const NAME='quote-deck-study',VER=2;let dbp=null,mem=null;
const memNew=()=>({notes:new Map(),queue:[],photos:new Map()});
function open(){if(dbp)return dbp;
 dbp=new Promise(res=>{let r;try{r=indexedDB.open(NAME,VER)}catch(_){mem=memNew();return res(null)}
  r.onupgradeneeded=e=>{const db=r.result,tx=r.transaction;if(!db.objectStoreNames.contains('notes'))db.createObjectStore('notes',{keyPath:'id'});if(!db.objectStoreNames.contains('queue'))db.createObjectStore('queue');
   if(!db.objectStoreNames.contains('photos'))db.createObjectStore('photos',{keyPath:'id'});
   if(e.oldVersion>0&&e.oldVersion<2){const s=tx.objectStore('notes'),g=s.getAll();g.onsuccess=()=>{const list=g.result||[];CBZID.assign(list);list.forEach(n=>s.put(n))}}};
  r.onsuccess=()=>res(r.result);r.onerror=()=>{mem=memNew();res(null)};r.onblocked=()=>{}});return dbp}
function req(r){return new Promise((ok,bad)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error)})}
async function store(name,mode){const db=await open();return db?db.transaction(name,mode).objectStore(name):null}
function done(s){return new Promise((ok,bad)=>{const t=s.transaction;t.oncomplete=()=>ok();t.onerror=t.onabort=()=>bad(t.error)})}
async function all(){const s=await store('notes','readonly');if(!s)return[...mem.notes.values()].map(n=>structuredClone(n));return req(s.getAll())}
async function put(n){const s=await store('notes','readwrite');if(!s){mem.notes.set(n.id,structuredClone(n));return}s.put(n);return done(s)}
async function putMany(list){const s=await store('notes','readwrite');if(!s){list.forEach(n=>mem.notes.set(n.id,structuredClone(n)));return}list.forEach(n=>s.put(n));return done(s)}
async function del(id){const s=await store('notes','readwrite');if(!s){mem.notes.delete(id);return}s.delete(id);return done(s)}
async function clear(){const s=await store('notes','readwrite');if(!s){mem.notes.clear();mem.queue=[];mem.photos.clear();return}s.clear();await done(s);await setQueue([]);await clearPhotos()}
async function getQueue(){const s=await store('queue','readonly');if(!s)return mem.queue.slice();const v=await req(s.get('main'));return Array.isArray(v)?v:[]}
async function setQueue(ids){const s=await store('queue','readwrite');if(!s){mem.queue=ids.slice();return}s.put(ids.slice(),'main');return done(s)}
// photos
async function getPhoto(id){if(!id)return null;const s=await store('photos','readonly');if(!s)return mem.photos.get(id)||null;return (await req(s.get(id)))||null}
async function putPhoto(p){const rec={id:p.id,type:'image/jpeg',bytes:p.bytes};const s=await store('photos','readwrite');if(!s){mem.photos.set(rec.id,rec);return}s.put(rec);return done(s)}
async function delPhoto(id){const s=await store('photos','readwrite');if(!s){mem.photos.delete(id);return}s.delete(id);return done(s)}
async function allPhotos(){const s=await store('photos','readonly');if(!s)return[...mem.photos.values()];return req(s.getAll())}
async function clearPhotos(){const s=await store('photos','readwrite');if(!s){mem.photos.clear();return}s.clear();return done(s)}
async function photoBytes(){return(await allPhotos()).reduce((a,p)=>a+(p.bytes?p.bytes.byteLength:0),0)}
const PKEY='qc-study-prefs';
function getPrefs(){try{const v=JSON.parse(localStorage.getItem(PKEY)||'null');return v&&typeof v==='object'?v:null}catch(_){return null}}
function setPrefs(p){try{localStorage.setItem(PKEY,JSON.stringify(p))}catch(_){}}
return{open,all,put,putMany,del,clear,getQueue,setQueue,getPhoto,putPhoto,delPhoto,allPhotos,clearPhotos,photoBytes,getPrefs,setPrefs,get memoryOnly(){return !!mem}}})();
