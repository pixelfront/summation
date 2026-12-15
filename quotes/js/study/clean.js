// Copy-book cleanup for pasted or dictated text. Never changes words except by joining a word broken with a hyphen at a line end.
// clean(raw, rules, keep) -> {text, joins:[{a,b,key}], counts:{hyphen,breaks,quotes,spaces,lig,pages,marks}}
window.CLEAN=(()=>{
const RULES=[['join','Join lines',true],['hyph','Fix hyphenation',true],['quotes','Curly quotes',true],['spaces','Tidy spaces',true],['lig','Ligatures and dashes',true],['pages','Page-number lines',false],['marks','Strip [n] marks',false]];
const LIG={'\uFB00':'ff','\uFB01':'fi','\uFB02':'fl','\uFB03':'ffi','\uFB04':'ffl','\uFB05':'st','\uFB06':'st'};
const BULLET=/^\s*(?:[-\u2022*\u2013\u00b7]|\d+[.)])\s/;
function clean(raw,rules,keep){rules=rules||defaults();keep=keep||new Set();
 const c={hyphen:0,breaks:0,quotes:0,spaces:0,lig:0,pages:0,marks:0},joins=[];
 let t=String(raw||'').replace(/\r\n?/g,'\n');
 if(rules.spaces){t=t.normalize('NFC');t=t.replace(/[\u200B-\u200D\u2060\uFEFF]/g,()=>{c.spaces++;return''});
  t=t.replace(/[\u00A0\u202F\t]/g,()=>{c.spaces++;return' '});t=t.replace(/ +\n/g,m=>{c.spaces++;return'\n'})}
 if(rules.lig){t=t.replace(/[\uFB00-\uFB06]/g,m=>{c.lig++;return LIG[m]});t=t.replace(/(^|[^-])--(?!-)/g,(m,p)=>{c.lig++;return p+'\u2014'});
  t=t.replace(/(^|[^.])\.\.\.(?!\.)/g,(m,p)=>{c.lig++;return p+'\u2026'})}
 if(rules.pages)t=t.split('\n').filter(l=>{const x=/^\s*\d{1,4}\s*(?:\/\s*\d{1,4})?\s*$/.test(l);if(x)c.pages++;return !x}).join('\n');
 if(rules.hyph){t=t.replace(/\u00AD\n?/g,()=>{c.hyphen++;return''});
  t=t.replace(/(\p{L}+)-[ ]*\n[ ]*(\p{Ll}[\p{L}]*)/gu,(m,a,b)=>{const key=a+'-'+b;joins.push({a,b,key});if(keep.has(key))return a+'-'+b;c.hyphen++;return a+b})}
 if(rules.join){const paras=t.split(/\n[ \t]*\n+/);
  t=paras.map(p=>{const ls=p.split('\n');let o=ls[0]||'';for(let i=1;i<ls.length;i++){if(BULLET.test(ls[i])||ls[i].trim()===''){o+='\n'+ls[i];continue}c.breaks++;o+=(o.endsWith(' ')||ls[i].startsWith(' ')?'':' ')+ls[i]}return o}).join('\n')}
 if(rules.marks)t=t.replace(/\[\d{1,3}\]|[\u00B9\u00B2\u00B3\u2070\u2074-\u2079]+/g,()=>{c.marks++;return''});
 if(rules.spaces){t=t.replace(/ {2,}/g,()=>{c.spaces++;return' '});t=t.split('\n').map(l=>l.trim()).join('\n').replace(/\n{3,}/g,'\n\n').trim()}
 if(rules.quotes)t=curly(t,c);
 return{text:t,joins,counts:c}}
function curly(t,c){let o='';const open=ch=>!ch||/[\s([{\u2014\u2013\u2018\u201c-]/.test(ch);
 for(let i=0;i<t.length;i++){const ch=t[i],p=t[i-1],n=t[i+1];
  if(ch==='"'){c.quotes++;o+=open(p)?'\u201c':'\u201d';continue}
  if(ch==="'"){c.quotes++;if(p&&/[\p{L}\p{N}]/u.test(p))o+='\u2019';else if(open(p)&&n&&/\d/.test(n))o+='\u2019';else o+=open(p)?'\u2018':'\u2019';continue}
  o+=ch}return o}
function defaults(){const r={};RULES.forEach(([k,,v])=>r[k]=v);return r}
function summary(c){const s=[],pl=(n,a,b)=>n+' '+(n===1?a:b);
 if(c.hyphen)s.push(pl(c.hyphen,'hyphen joined','hyphens joined'));if(c.breaks)s.push(pl(c.breaks,'line break','line breaks'));
 if(c.quotes)s.push(pl(c.quotes,'quote','quotes'));if(c.spaces)s.push(pl(c.spaces,'space','spaces'));if(c.lig)s.push(pl(c.lig,'ligature or dash','ligatures and dashes'));
 if(c.pages)s.push(pl(c.pages,'page-number line','page-number lines'));if(c.marks)s.push(pl(c.marks,'note mark','note marks'));
 return s.length?s.join(' \u00b7 '):'Nothing to clean.'}
return{RULES,clean,defaults,summary}})();
