// Copy-book 1-bit PNG writer (grey, bit depth 1). Chunks: IHDR, pHYs (print size), IDAT, IEND only. No text or time chunks.
window.PNG1=(()=>{
const T=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;T[n]=c>>>0}
const crc32=(a,b)=>{let c=0xFFFFFFFF;for(const u of[a,b])for(let i=0;i<u.length;i++)c=T[(c^u[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0};
const be=v=>[v>>>24&255,v>>>16&255,v>>>8&255,v&255];
function join(list){let n=0;list.forEach(p=>n+=p.length);const o=new Uint8Array(n);let i=0;list.forEach(p=>{o.set(p,i);i+=p.length});return o}
function chunk(type,data){const t=new TextEncoder().encode(type);return join([new Uint8Array(be(data.length)),t,data,new Uint8Array(be(crc32(t,data)))])}
function adler32(a){let x=1,y=0;for(let i=0;i<a.length;i++){x=(x+a[i])%65521;y=(y+x)%65521}return((y<<16)|x)>>>0}
// zlib stream: CompressionStream('deflate') where the browser has it, else stored (uncompressed) deflate blocks.
async function zlib(raw){if(typeof CompressionStream==='function'){try{const s=new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'));return new Uint8Array(await new Response(s).arrayBuffer())}catch(_){}}
 const parts=[new Uint8Array([0x78,0x01])];let i=0;do{const n=Math.min(65535,raw.length-i),last=i+n>=raw.length;
  parts.push(new Uint8Array([last?1:0,n&255,n>>8&255,~n&255,~n>>8&255]),raw.subarray(i,i+n));i+=n}while(i<raw.length);
 parts.push(new Uint8Array(be(adler32(raw))));return join(parts)}
async function encode(b,dpi){const{W,H,rb,data}=b,raw=new Uint8Array((rb+1)*H);
 for(let y=0;y<H;y++){raw[y*(rb+1)]=0;raw.set(data.subarray(y*rb,y*rb+rb),y*(rb+1)+1)}
 const ppm=Math.round(dpi/0.0254),sig=new Uint8Array([137,80,78,71,13,10,26,10]);
 return new Blob([join([sig,chunk('IHDR',new Uint8Array([...be(W),...be(H),1,0,0,0,0])),chunk('pHYs',new Uint8Array([...be(ppm),...be(ppm),1])),
  chunk('IDAT',await zlib(raw)),chunk('IEND',new Uint8Array(0))])],{type:'image/png'})}
return{encode,zlib}})();
