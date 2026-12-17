// Copy-book card IDs, Luhmann style: 1, 1a, 1a1, 1a1a, 2 ... After z comes aa. Local only, no storage of its own.
// zid is the printed, hand-placed ID. The internal note id never changes and is what links and storage use.
window.CBZID=(()=>{
const RE=/^[1-9][0-9]*([a-z]+[0-9]+)*[a-z]*$/;
const valid=z=>typeof z==='string'&&z.length<=24&&RE.test(z);
const parts=z=>String(z).match(/[0-9]+|[a-z]+/g)||[];
const isNum=t=>/^[0-9]/.test(t);
// letters count like a bijective base-26 number: a..z, aa..az, ba.. so z < aa
const lcmp=(a,b)=>a.length-b.length||(a<b?-1:a>b?1:0);
function cmp(a,b){const x=parts(a),y=parts(b);for(let i=0;i<Math.min(x.length,y.length);i++){const p=x[i],q=y[i];
  const c=isNum(p)&&isNum(q)?(+p-+q):(!isNum(p)&&!isNum(q))?lcmp(p,q):(isNum(p)?-1:1);if(c)return c<0?-1:1}
 return x.length-y.length}
function succ(s){const a=s.split('');let i=a.length-1;while(i>=0){if(a[i]!=='z'){a[i]=String.fromCharCode(a[i].charCodeAt(0)+1);return a.join('')}a[i]='a';i--}return 'a'+a.join('')}
const depth=z=>Math.max(0,parts(z).length-1);
const top=z=>{const p=parts(z);return p.length?+p[0]:0};
const setOf=u=>u instanceof Set?u:new Set(u||[]);
// New thread: the next whole number after the highest thread number in use.
function nextTop(used){const u=setOf(used);let m=0;u.forEach(z=>{const t=top(z);if(t>m)m=t});let n=m+1;while(u.has(String(n)))n++;return String(n)}
function bump(z){const p=parts(z),l=p[p.length-1];p[p.length-1]=isNum(l)?String(+l+1):succ(l);return p.join('')}
// Continue from z: next free sibling (1a -> 1b, 3 -> 4); steps on while taken.
function sibling(z,used){const u=setOf(used);let s=bump(z);while(u.has(s))s=bump(s);return s}
// Branch from z: next free child (1 -> 1a, 1a -> 1a1); steps on while taken.
function child(z,used){const u=setOf(used);let c=isNum(parts(z).pop()||'1')?z+'a':z+'1';while(u.has(c))c=bump(c);return c}
// Next free after a taken ID, for the "1b is already used; next free is 1c" message.
function nextFree(z,used){const u=setOf(used);if(!valid(z))return nextTop(u);if(!u.has(z))return z;return parts(z).length===1?nextTop(u):sibling(z,u)}
// v1a migration: zid = String(no); a missing or duplicated no gets the next free whole number, in made order. Nothing is nested.
function assign(notes){const used=new Set();notes.forEach(n=>{if(valid(n.zid)&&!used.has(n.zid))used.add(n.zid);else n.zid=''});
 const need=notes.filter(n=>!n.zid).sort((a,b)=>String(a.made||'').localeCompare(String(b.made||''))||(a.no||0)-(b.no||0));
 for(const n of need){const s=n.no>0?String(n.no):'';if(s&&!used.has(s)){n.zid=s;used.add(s)}}
 for(const n of need)if(!n.zid){n.zid=nextTop(used);used.add(n.zid)}return notes}
const sort=list=>list.slice().sort((a,b)=>cmp(a.zid||'',b.zid||'')||(a.no||0)-(b.no||0));
// [[1a]] typed in organising notes also counts as a link
const refs=t=>{const o=[],re=/\[\[([1-9][0-9]*(?:[a-z]+[0-9]+)*[a-z]*)\]\]/g;let m;while((m=re.exec(String(t||''))))if(!o.includes(m[1]))o.push(m[1]);return o};
return{RE,valid,parts,cmp,succ,depth,nextTop,sibling,child,nextFree,assign,sort,refs}})();
