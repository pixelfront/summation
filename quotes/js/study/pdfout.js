// Copy-book PDF writer, by hand: one 4 x 6 in page per label (MediaBox 0 0 288 432), one 1-bit DeviceGray image per page.
// No /Info dictionary, no /ID, no producer, no dates. Flate when the browser can compress, else the image is stored raw.
window.PDFOUT=(()=>{
async function make(pages,dpi){const enc=new TextEncoder(),parts=[],offs=[];let pos=0;
 const put=x=>{const u=typeof x==='string'?enc.encode(x):x;parts.push(u);pos+=u.length};
 put('%PDF-1.4\n');put(new Uint8Array([37,226,227,207,211,10]));
 const n=pages.length,kids=[];for(let i=0;i<n;i++)kids.push((3+i*3)+' 0 R');
 const obj=(id,body)=>{offs[id]=pos;put(id+' 0 obj\n');body();put('\nendobj\n')};
 obj(1,()=>put('<< /Type /Catalog /Pages 2 0 R >>'));
 obj(2,()=>put('<< /Type /Pages /Count '+n+' /Kids ['+kids.join(' ')+'] >>'));
 const flate=typeof CompressionStream==='function';
 for(let i=0;i<n;i++){const b=pages[i],pid=3+i*3,cid=pid+1,iid=pid+2;
  obj(pid,()=>put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 288 432] /Resources << /XObject << /Im0 '+iid+' 0 R >> >> /Contents '+cid+' 0 R >>'));
  const cs=enc.encode('q 288 0 0 432 0 0 cm /Im0 Do Q');
  obj(cid,()=>{put('<< /Length '+cs.length+' >>\nstream\n');put(cs);put('\nendstream')});
  let data=b.data,filt='';if(flate){data=await PNG1.zlib(b.data);filt=' /Filter /FlateDecode'}
  obj(iid,()=>{put('<< /Type /XObject /Subtype /Image /Width '+b.W+' /Height '+b.H+' /ColorSpace /DeviceGray /BitsPerComponent 1'+filt+' /Length '+data.length+' >>\nstream\n');put(data);put('\nendstream')})}
 const total=3+n*3,xref=pos;let x='xref\n0 '+total+'\n0000000000 65535 f \n';for(let i=1;i<total;i++)x+=String(offs[i]).padStart(10,'0')+' 00000 n \n';
 put(x);put('trailer\n<< /Size '+total+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
 return new Blob(parts,{type:'application/pdf'})}
return{make}})();
