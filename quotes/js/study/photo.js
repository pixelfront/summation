// Copy-book photo lab (design 5.5). Every photo, uploaded or picked from image search, is decoded and redrawn on a <canvas> on this phone,
// then saved as a grayscale JPEG master (long side up to 1600 px, at most 400 KB). Redrawing drops EXIF, GPS, XMP, the original bytes and the
// original file name; masters get a generic random id. Dithering happens only at the final print size, inside the print renderer.
window.CBPHOTO=(()=>{const d=document;
const MAXIN=25*1024*1024,MAXOUT=400*1024,LONG=1600,SOFT=50*1024*1024,HOSTS=['api.openverse.org','upload.wikimedia.org'];
const rid=()=>{const a=new Uint8Array(9);crypto.getRandomValues(a);return 'p'+[...a].map(x=>x.toString(16).padStart(2,'0')).join('')};
const PRESET={portrait:{method:'atkinson',threshold:128,brightness:0,contrast:15,gamma:1,sharpen:20},lineart:{method:'threshold',threshold:128,brightness:0,contrast:30,gamma:1,sharpen:40},scan:{method:'atkinson',threshold:128,brightness:10,contrast:25,gamma:1,sharpen:30}};
const DEF=Object.assign({side:'back',crop:null,preset:'portrait'},PRESET.portrait);
// print box in printer pixels (design: 2-up back 560x400, front column 280x545; 1-up back 780x560, front column 300 wide)
function boxSize(side,layout,dpi,orient){const k=(dpi||203)/203,r=v=>Math.round(v*k);
 if(layout==='1up'&&orient==='landscape')return side==='front'?{w:r(300),h:r(748)}:{w:r(700),h:r(500)};
 if(layout==='1up')return side==='front'?{w:r(300),h:r(1154)}:{w:r(780),h:r(560)};return side==='front'?{w:r(280),h:r(545)}:{w:r(560),h:r(400)}}
function fillCrop(sw,sh,bw,bh){const A=bw/bh,a=sw/sh;if(a>A){const w=A/a;return{x:(1-w)/2,y:0,w,h:1}}const h=a/A;return{x:0,y:(1-h)/2,w:1,h}}
function imgFrom(url,cors){return new Promise((ok,bad)=>{const im=new Image();if(cors){im.crossOrigin='anonymous';im.referrerPolicy='no-referrer'}im.decoding='async';
 const t=setTimeout(()=>bad(new Error('The image took too long to load.')),30000);im.onload=()=>{clearTimeout(t);ok(im)};im.onerror=()=>{clearTimeout(t);bad(new Error('The image could not be loaded.'))};im.src=url})}
async function decodeBlob(b){try{if(window.createImageBitmap)return await createImageBitmap(b,{imageOrientation:'from-image'})}catch(_){}
 const u=URL.createObjectURL(b);try{return await imgFrom(u,false)}finally{setTimeout(()=>URL.revokeObjectURL(u),1000)}}
const dims=s=>({w:s.naturalWidth||s.width,h:s.naturalHeight||s.height});
const toBlob=(cv,q)=>new Promise((ok,bad)=>{try{cv.toBlob(b=>b?ok(b):bad(new Error('Could not encode the photo.')),'image/jpeg',q)}catch(e){bad(e)}});
// Redraw any decoded source as the grayscale master. Throws on a tainted canvas (no CORS): nothing is saved then.
async function master(src){let{w,h}=dims(src);if(!w||!h)throw new Error('That image is empty.');let s=Math.min(1,LONG/Math.max(w,h));
 for(let tries=0;tries<4;tries++){const W=Math.max(1,Math.round(w*s)),H=Math.max(1,Math.round(h*s)),cv=d.createElement('canvas');cv.width=W;cv.height=H;
  const c=cv.getContext('2d',{willReadFrequently:true});c.fillStyle='#fff';c.fillRect(0,0,W,H);c.imageSmoothingQuality='high';c.drawImage(src,0,0,W,H);
  let im;try{im=c.getImageData(0,0,W,H)}catch(e){throw new Error('That image could not be used here (the image site did not allow it). Nothing was saved.')}
  const p=im.data;for(let i=0;i<p.length;i+=4){const v=Math.round(p[i]*0.2126+p[i+1]*0.7152+p[i+2]*0.0722);p[i]=p[i+1]=p[i+2]=v;p[i+3]=255}c.putImageData(im,0,0);
  for(let q=0.86;q>=0.3;q-=0.08){let b;try{b=await toBlob(cv,q)}catch(e){throw new Error('That image could not be used here. Nothing was saved.')}
   if(b.size<=MAXOUT){const bytes=await b.arrayBuffer();return{id:rid(),bytes,w:W,h:H,canvas:cv}}}s*=0.75}
 throw new Error('That photo could not be made small enough to save.')}
async function fromFile(file){if(!file)throw new Error('No photo chosen.');if(file.size>MAXIN)throw new Error('That photo is over 25 MB, so it was not used.');
 if(file.type&&!/^image\//.test(file.type))throw new Error('That file is not a photo.');
 let src;try{src=await decodeBlob(file)}catch(_){throw new Error('That photo could not be opened on this phone.')}const m=await master(src);if(src.close)src.close();return m}
function allowed(url){try{const u=new URL(url);return u.protocol==='https:'&&HOSTS.includes(u.host)}catch(_){return false}}
async function fromURL(url){if(!allowed(url))throw new Error('That image is not from an allowed image library. Nothing was saved.');let im;try{im=await imgFrom(url,true)}catch(_){throw new Error('That image could not be loaded with permission to use it here. Nothing was saved.')}return master(im)}
// decoded masters, kept in memory for drawing
const cache=new Map();
async function load(id){if(!id)return null;if(cache.has(id))return cache.get(id);const rec=await SDB.getPhoto(id);if(!rec||!rec.bytes)return null;
 const src=await decodeBlob(new Blob([rec.bytes],{type:'image/jpeg'}));const{w,h}=dims(src),cv=d.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d').drawImage(src,0,0);if(src.close)src.close();cache.set(id,cv);return cv}
async function prepare(notes){const tasks=[];const seen=new Set();for(const n of (notes||[])){if(!n)continue;if(n.imageId&&n.photo){if(!seen.has(n.imageId)){seen.add(n.imageId);tasks.push(load(n.imageId).catch(()=>null))}}else if(window.PORTRAITS){const r=PORTRAITS.resolveForNote(n);if(r&&r.bp&&!seen.has(r.bp)){seen.add(r.bp);tasks.push(loadBundled(r.bp).catch(()=>null))}}}await Promise.all(tasks)}
const get=id=>cache.get(id)||null;
function remember(id,cv){cache.set(id,cv)}
async function save(m){await SDB.putPhoto({id:m.id,bytes:m.bytes});remember(m.id,m.canvas);let warn='';try{if(await SDB.photoBytes()>SOFT)warn='Photos now take more than 50 MB on this phone.'}catch(_){}return warn}
// ---- print pipeline: crop, area-average resize to the box, luma, auto levels, brightness, contrast, gamma, sharpen, dot gain, then 1 bit ----
function resize(src,sx,sy,sw,sh,dw,dh){let cur=src,cx=sx,cy=sy,cw=sw,ch=sh;
 while(cw>dw*2&&ch>dh*2){const nw=Math.max(dw,Math.round(cw/2)),nh=Math.max(dh,Math.round(ch/2)),t=d.createElement('canvas');t.width=nw;t.height=nh;const c=t.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(cur,cx,cy,cw,ch,0,0,nw,nh);cur=t;cx=0;cy=0;cw=nw;ch=nh}
 const o=d.createElement('canvas');o.width=dw;o.height=dh;const c=o.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(cur,cx,cy,cw,ch,0,0,dw,dh);return o}
function renderBox(src,ph,W,H){ph=Object.assign({},DEF,ph||{});const out=d.createElement('canvas');out.width=W;out.height=H;const oc=out.getContext('2d',{willReadFrequently:true});oc.fillStyle='#fff';oc.fillRect(0,0,W,H);
 if(!src)return{canvas:out,ink:0};const{w:sw,h:sh}=dims(src);let dx=0,dy=0,dw=W,dh=H,cr;
 if(ph.crop){cr={x:ph.crop.x*sw,y:ph.crop.y*sh,w:Math.max(1,ph.crop.w*sw),h:Math.max(1,ph.crop.h*sh)};const A=W/H,cx=cr.x+cr.w/2,cy=cr.y+cr.h/2; // keep the box aspect even if the crop was saved for the other side
  if(Math.abs(cr.w/cr.h-A)>0.01){if(cr.w/cr.h>A)cr.w=cr.h*A;else cr.h=cr.w/A;cr.x=Math.max(0,Math.min(sw-cr.w,cx-cr.w/2));cr.y=Math.max(0,Math.min(sh-cr.h,cy-cr.h/2))}}else{cr={x:0,y:0,w:sw,h:sh};const s=Math.min(W/sw,H/sh);dw=Math.max(1,Math.round(sw*s));dh=Math.max(1,Math.round(sh*s));dx=Math.floor((W-dw)/2);dy=Math.floor((H-dh)/2)}
 const r=resize(src,cr.x,cr.y,cr.w,cr.h,dw,dh),im=r.getContext('2d',{willReadFrequently:true}).getImageData(0,0,dw,dh),p=im.data,n=dw*dh,v=new Float32Array(n);
 for(let i=0;i<n;i++)v[i]=p[i*4]*0.2126+p[i*4+1]*0.7152+p[i*4+2]*0.0722;
 // auto levels, clip 1%
 const hist=new Uint32Array(256);for(let i=0;i<n;i++)hist[Math.max(0,Math.min(255,v[i]|0))]++;let lo=0,hi=255,acc=0;const cut=n*0.01;
 for(;lo<255;lo++){acc+=hist[lo];if(acc>cut)break}acc=0;for(;hi>0;hi--){acc+=hist[hi];if(acc>cut)break}
 const span=hi>lo?255/(hi-lo):1,b=ph.brightness*2.55,C=ph.contrast*2.55,f=(259*(C+255))/(255*(259-C)),g=1/(ph.gamma||1);
 for(let i=0;i<n;i++){let x=hi>lo?(v[i]-lo)*span:v[i];x+=b;x=f*(x-128)+128;x=Math.max(0,Math.min(255,x));x=255*Math.pow(x/255,g);v[i]=x}
 if(ph.sharpen>0){const a=ph.sharpen/100,s=v.slice();for(let y=1;y<dh-1;y++)for(let x=1;x<dw-1;x++){const i=y*dw+x;const bl=(s[i-dw-1]+s[i-dw]+s[i-dw+1]+s[i-1]+s[i]+s[i+1]+s[i+dw-1]+s[i+dw]+s[i+dw+1])/9;v[i]=s[i]+a*(s[i]-bl)}}
 for(let i=0;i<n;i++){const x=Math.max(0,Math.min(255,v[i]));v[i]=255*Math.pow(x/255,1/1.10)} // dot gain 10%
 let ink=0;if(ph.method==='threshold'){const t=ph.threshold;for(let i=0;i<n;i++)v[i]=v[i]<t?0:255}
 else{for(let y=0;y<dh;y++)for(let x=0;x<dw;x++){const i=y*dw+x,o=v[i],nv=o<128?0:255,e=(o-nv)/8;v[i]=nv;
   if(x+1<dw)v[i+1]+=e;if(x+2<dw)v[i+2]+=e;if(y+1<dh){if(x>0)v[i+dw-1]+=e;v[i+dw]+=e;if(x+1<dw)v[i+dw+1]+=e}if(y+2<dh)v[i+2*dw]+=e}}
 for(let i=0;i<n;i++){const o=v[i]<128?0:255;if(!o)ink++;p[i*4]=p[i*4+1]=p[i*4+2]=o;p[i*4+3]=255}
 oc.putImageData(im,dx,dy);return{canvas:out,ink:ink/(W*H)}}
// ---- lab screen ----
function lab(o){const src=o.src,{w:sw,h:sh}=dims(src);let ph=Object.assign({},DEF,o.photo||{});delete ph.credit;const credit=o.photo&&o.photo.credit;
 const layout=o.layout||'2up',orient=o.orient==='portrait'?'portrait':'landscape';let bs=boxSize(ph.side,layout,203,orient);if(o.fresh||!o.photo)ph.crop=fillCrop(sw,sh,bs.w,bs.h);
 let zoomV=1;const zoomOf=()=>ph.crop?Math.max(1,Math.min(4,1/Math.max(ph.crop.w/fillCrop(sw,sh,bs.w,bs.h).w,0.25))):1;
 const sl=(id,l,min,max,step,val)=>'<div class="pl-sl"><label class="mk-lbl" for="'+id+'">'+l+' <output id="'+id+'O">'+val+'</output></label><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'"></div>';
 CBDLG.open({title:'PHOTO LAB',id:'plSheet',opener:o.opener,onClose:r=>{if(r!=='used'&&o.onCancel)o.onCancel()},build:(body,api)=>{
  body.innerHTML='<div class="pl"><div class="pl-cv"><canvas id="plCv" role="img" aria-label="Printed photo preview"></canvas></div>'+
   '<p class="note" id="plInk" aria-live="polite"></p>'+
   '<div class="seg" role="radiogroup" aria-label="Photo side" id="plSide"><button type="button" role="radio" data-v="back">Side: Back</button><button type="button" role="radio" data-v="front">Front</button></div>'+
   '<div class="seg" role="radiogroup" aria-label="Crop" id="plFit"><button type="button" role="radio" data-v="fill">Fill (crop)</button><button type="button" role="radio" data-v="fit">Fit (whole photo)</button></div>'+
   sl('plZoom','Zoom',1,4,0.05,1)+'<p class="note">Drag the photo to move the crop. Pinch or use Zoom to crop closer.</p>'+
   sl('plBri','Brightness',-50,50,1,ph.brightness)+sl('plCon','Contrast',-50,50,1,ph.contrast)+
   '<div class="seg" role="radiogroup" aria-label="Method" id="plMeth"><button type="button" role="radio" data-v="atkinson">Dither (Atkinson)</button><button type="button" role="radio" data-v="threshold">Threshold</button></div>'+
   '<div id="plThrW">'+sl('plThr','Threshold',0,255,1,ph.threshold)+'</div>'+
   '<details class="pl-more"><summary>More</summary>'+sl('plGam','Gamma',0.5,2,0.05,ph.gamma)+sl('plSha','Sharpen',0,100,1,ph.sharpen)+
   '<div class="seg" role="radiogroup" aria-label="Preset" id="plPre"><button type="button" role="radio" data-v="portrait">Portrait</button><button type="button" role="radio" data-v="lineart">Line art</button><button type="button" role="radio" data-v="scan">Page scan</button></div></details>'+
   (credit?'<p class="note pl-cr"></p>':'')+
   '<div class="row"><button type="button" id="plUse" class="pri">Use photo</button><button type="button" id="plCancel">Cancel</button></div></div>';
  if(credit)body.querySelector('.pl-cr').textContent='Credit: '+[credit.title,credit.creator,credit.license].filter(Boolean).join(' \u00b7 ');
  const $=s=>body.querySelector(s),cv=$('#plCv');let tm=0;
  const draw=()=>{clearTimeout(tm);tm=setTimeout(()=>{bs=boxSize(ph.side,layout,203,orient);const r=renderBox(src,ph,bs.w,bs.h);cv.width=bs.w;cv.height=bs.h;cv.getContext('2d').drawImage(r.canvas,0,0);
   const pc=Math.round(r.ink*100);$('#plInk').innerHTML='Ink '+pc+'% \u00b7 '+bs.w+'\u00d7'+bs.h+' px at 203 dpi'+(pc>35?' \u00b7 <b class="lg-small">Heavy; lighten or crop</b>':'')},30)};
  const segs=()=>{const set=(id,v)=>body.querySelectorAll('#'+id+' [role=radio]').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.v===v)));
   set('plSide',ph.side);set('plFit',ph.crop?'fill':'fit');set('plMeth',ph.method);set('plPre',ph.preset);$('#plThrW').hidden=ph.method!=='threshold';$('#plZoom').disabled=!ph.crop;
   [['plBri','brightness'],['plCon','contrast'],['plThr','threshold'],['plGam','gamma'],['plSha','sharpen']].forEach(([id,k])=>{$('#'+id).value=ph[k];$('#'+id+'O').textContent=ph[k]});$('#plZoom').value=zoomOf();$('#plZoomO').textContent=(+zoomOf()).toFixed(2)};
  const recrop=z=>{const base=fillCrop(sw,sh,bs.w,bs.h),c=ph.crop||base,cx=c.x+c.w/2,cy=c.y+c.h/2,w=base.w/z,h=base.h/z;ph.crop=clampC({x:cx-w/2,y:cy-h/2,w,h})};
  const clampC=c=>({w:c.w,h:c.h,x:Math.max(0,Math.min(1-c.w,c.x)),y:Math.max(0,Math.min(1-c.h,c.y))});
  const seg=(id,fn)=>body.querySelectorAll('#'+id+' [role=radio]').forEach(b=>b.addEventListener('click',()=>{fn(b.dataset.v);segs();draw()}));
  seg('plSide',v=>{if(v===ph.side)return;ph.side=v;bs=boxSize(v,layout,203,orient);if(ph.crop)ph.crop=fillCrop(sw,sh,bs.w,bs.h)});
  seg('plFit',v=>{ph.crop=v==='fit'?null:fillCrop(sw,sh,bs.w,bs.h)});seg('plMeth',v=>{ph.method=v});
  seg('plPre',v=>{Object.assign(ph,PRESET[v]);ph.preset=v});
  [['plBri','brightness',1],['plCon','contrast',1],['plThr','threshold',1],['plGam','gamma',0],['plSha','sharpen',1]].forEach(([id,k,int])=>$('#'+id).addEventListener('input',e=>{ph[k]=int?Math.round(+e.target.value):+(+e.target.value).toFixed(2);$('#'+id+'O').textContent=ph[k];draw()}));
  $('#plZoom').addEventListener('input',e=>{if(!ph.crop)return;recrop(+e.target.value);$('#plZoomO').textContent=(+e.target.value).toFixed(2);draw()});
  // drag to pan, two fingers to pinch
  const pts=new Map();let d0=0,z0=1;
  cv.addEventListener('pointerdown',e=>{if(!ph.crop)return;cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pts.size===2){const[a,b]=[...pts.values()];d0=Math.hypot(a.x-b.x,a.y-b.y);z0=zoomOf()}});
  cv.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId)||!ph.crop)return;const p0=pts.get(e.pointerId),r=cv.getBoundingClientRect();
   if(pts.size===1){const dx=(e.clientX-p0.x)/r.width*ph.crop.w,dy=(e.clientY-p0.y)/r.height*ph.crop.h;ph.crop=clampC({x:ph.crop.x-dx,y:ph.crop.y-dy,w:ph.crop.w,h:ph.crop.h})}
   pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pts.size===2&&d0){const[a,b]=[...pts.values()];recrop(Math.max(1,Math.min(4,z0*Math.hypot(a.x-b.x,a.y-b.y)/d0)))}draw()});
  const up=e=>{pts.delete(e.pointerId);if(pts.size<2)d0=0;segs()};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  $('#plUse').addEventListener('click',()=>{const out=Object.assign({},ph);if(credit)out.credit=credit;o.onDone(out);api.close('used')});$('#plCancel').addEventListener('click',()=>api.close('cancel'));
  segs();draw()},initial:b=>b.querySelector('#plUse')})}

async function loadBundled(bp){
  if(!bp||bp==='none')return null;
  if(cache.has(bp))return cache.get(bp);
  const url=window.PORTRAITS?PORTRAITS.urlForBp(bp):'';
  if(!url)return null;
  const im=await imgFrom(url,false);
  const{w,h}=dims(im);if(!w||!h)return null;
  const cv=d.createElement('canvas');cv.width=w;cv.height=h;
  const c=cv.getContext('2d',{willReadFrequently:true});
  c.fillStyle='#fff';c.fillRect(0,0,w,h);c.drawImage(im,0,0,w,h);
  cache.set(bp,cv);return cv;
}
return{loadBundled,MAXIN,boxSize,fillCrop,fromFile,fromURL,allowed,master,load,prepare,get,remember,save,renderBox,lab,DEF,PRESET}})();
