// Copy-book storage: IndexedDB 'quote-deck-study' (stores 'notes' and 'queue'), separate from the card box database.
// Print settings live in localStorage 'qc-study-prefs'. If IndexedDB is unavailable, notes stay in memory for this visit only.
window.SDB=(()=>{const NAME='quote-deck-study';let dbp=null,mem=null;
function open(){if(dbp)return dbp;
 dbp=new Promise(res=>{let r;try{r=indexedDB.open(NAME,1)}catch(_){mem={notes:new Map(),queue:[]};return res(null)}
  r.onupgradeneeded=()=>{const db=r.result;if(!db.objectStoreNames.contains('notes'))db.createObjectStore('notes',{keyPath:'id'});if(!db.objectStoreNames.contains('queue'))db.createObjectStore('queue')};
  r.onsuccess=()=>res(r.result);r.onerror=()=>{mem={notes:new Map(),queue:[]};res(null)}});return dbp}
function req(r){return new Promise((ok,bad)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error)})}
async function store(name,mode){const db=await open();return db?db.transaction(name,mode).objectStore(name):null}
function done(s){return new Promise((ok,bad)=>{const t=s.transaction;t.oncomplete=()=>ok();t.onerror=t.onabort=()=>bad(t.error)})}
async function all(){const s=await store('notes','readonly');if(!s)return[...mem.notes.values()].map(n=>structuredClone(n));return req(s.getAll())}
async function put(n){const s=await store('notes','readwrite');if(!s){mem.notes.set(n.id,structuredClone(n));return}s.put(n);return done(s)}
async function putMany(list){const s=await store('notes','readwrite');if(!s){list.forEach(n=>mem.notes.set(n.id,structuredClone(n)));return}list.forEach(n=>s.put(n));return done(s)}
async function del(id){const s=await store('notes','readwrite');if(!s){mem.notes.delete(id);return}s.delete(id);return done(s)}
async function clear(){const s=await store('notes','readwrite');if(!s){mem.notes.clear();mem.queue=[];return}s.clear();await done(s);await setQueue([])}
async function getQueue(){const s=await store('queue','readonly');if(!s)return mem.queue.slice();const v=await req(s.get('main'));return Array.isArray(v)?v:[]}
async function setQueue(ids){const s=await store('queue','readwrite');if(!s){mem.queue=ids.slice();return}s.put(ids.slice(),'main');return done(s)}
const PKEY='qc-study-prefs';
function getPrefs(){try{const v=JSON.parse(localStorage.getItem(PKEY)||'null');return v&&typeof v==='object'?v:null}catch(_){return null}}
function setPrefs(p){try{localStorage.setItem(PKEY,JSON.stringify(p))}catch(_){}}
return{open,all,put,putMany,del,clear,getQueue,setQueue,getPrefs,setPrefs,get memoryOnly(){return !!mem}}})();
