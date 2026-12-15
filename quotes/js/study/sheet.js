// Copy-book print sheet: one renderer for the live preview and every export (PNG, PDF, test label), so the preview is the file.
// Page = one 4 x 6 in label, portrait, at 203 dpi (812 x 1218 px) or 300 dpi (1200 x 1800 px). Output is pure black and white.
window.SHEET=(()=>{
const FAM=id=>CBFONTS.by(id).css,FNAME=id=>CBFONTS.by(id).name;
const DEF={layout:'2up',dpi:203,font:'roboto-condensed',size2:8.5,size1:10,lh:1.12,ls:0,sq:100,weight:400,align:'left',src:'short',srcSize:6.5,
 margin:0.08,gutter:0.04,safe:0.05,cut:'ticks',autofit:true,cont:false,preset:'compact'};
const PRESETS={compact:{size2:8.5,size1:10,lh:1.12,margin:0.08},standard:{size2:9,size1:11,lh:1.25,margin:0.10},roomy:{size2:10.5,size1:12.5,lh:1.4,margin:0.14}};
const LIM={size:[6,14],lh:[1,1.6],ls:[-0.04,0.12],sq:[85,100],margin:[0.04,0.30],gutter:[0.02,0.12],safe:[0.03,0.15],srcSize:[5.5,9]};
const THR=150; // luma below this prints black (a slight boost so thin strokes survive 1-bit)
const clamp=(v,[a,b])=>Math.min(b,Math.max(a,v));
function norm(p){const o=Object.assign({},DEF,p||{});o.dpi=o.dpi===300?300:203;o.layout=o.layout==='1up'?'1up':'2up';if(CBFONTS.by(o.font).id!==o.font)o.font=DEF.font;
 o.size2=clamp(+o.size2||DEF.size2,LIM.size);o.size1=clamp(+o.size1||DEF.size1,LIM.size);o.lh=clamp(+o.lh||DEF.lh,LIM.lh);o.ls=clamp(+o.ls||0,LIM.ls);
 o.sq=clamp(+o.sq||100,LIM.sq);o.margin=clamp(+o.margin||DEF.margin,LIM.margin);o.gutter=clamp(+o.gutter||DEF.gutter,LIM.gutter);o.safe=clamp(+o.safe||DEF.safe,LIM.safe);
 o.srcSize=clamp(+o.srcSize||DEF.srcSize,LIM.srcSize);o.weight=+o.weight===700?700:400;if(!['ticks','dashed','both','none'].includes(o.cut))o.cut='ticks';
 if(!['full','short','off'].includes(o.src))o.src='short';o.align=o.align==='justify'?'justify':'left';o.autofit=o.autofit!==false;o.cont=!!o.cont;return o}
function geom(p){const dpi=p.dpi,px=v=>Math.round(v*dpi),W=px(4),H=px(6);
 const cells=p.layout==='1up'?[{x:0,y:0,w:W,h:H,top:'page',bot:'page'}]:[{x:0,y:0,w:W,h:px(3),top:'page',bot:'cut'},{x:0,y:px(3),w:W,h:H-px(3),top:'cut',bot:'page'}];
 return{W,H,dpi,px,cells,cuts:p.layout==='1up'?[]:[px(3)]}}
function textBox(g,p,cell){const m=g.px(p.margin),s=g.px(p.safe),gu=g.px(p.gutter),side=Math.max(m,s);
 const t=Math.max(m,cell.top==='page'?s:gu),b=Math.max(m,cell.bot==='page'?s:gu);return{x:cell.x+side,y:cell.y+t,w:cell.w-2*side,h:cell.h-t-b}}
let mctx=null;function mc(){if(!mctx)mctx=document.createElement('canvas').getContext('2d');return mctx}
function fontStr(fam,w,px){return w+' '+px.toFixed(2)+'px '+fam}
// Measure and draw words ourselves: letter spacing and width squeeze do not rely on ctx.letterSpacing / fontStretch.
function wordW(ctx,w,fpx,ls,sq){if(!ls)return ctx.measureText(w).width*sq;let s=0;for(const ch of w)s+=ctx.measureText(ch).width+ls*fpx;return s*sq}
function wrap(ctx,text,maxW,fpx,ls,sq){const sp=ctx.measureText(' ').width*sq+(ls?ls*fpx*sq:0),out=[];
 String(text).split('\n').forEach((para,pi)=>{const words=para.split(/ +/).filter(Boolean);let line=[],lw=0;
  if(!words.length){out.push({words:[],w:0,end:true,para:pi});return}
  const push=end=>{out.push({words:line,w:lw,end,para:pi});line=[];lw=0};
  for(let w of words){let ww=wordW(ctx,w,fpx,ls,sq);
   while(ww>maxW&&w.length>1){ // a word wider than the line breaks by letters
    let k=w.length-1;while(k>1&&wordW(ctx,w.slice(0,k),fpx,ls,sq)>maxW)k--;
    if(line.length)push(false);line=[w.slice(0,k)];lw=wordW(ctx,line[0],fpx,ls,sq);push(false);w=w.slice(k);ww=wordW(ctx,w,fpx,ls,sq)}
   const need=line.length?lw+sp+ww:ww;if(need>maxW&&line.length){push(false);line=[w];lw=ww}else{line.push(w);lw=need}}
  push(true)});return{lines:out,sp}}
function srcLine(n,p){if(p.src==='off')return'';const loc=n.loc?String(n.loc).trim():'';
 if(p.src==='short')return[n.author,loc].filter(Boolean).join(', ');
 const w=n.work?(n.work+(n.year?' ('+n.year+')':'')):(n.year?String(n.year):'');return[n.author,w,loc].filter(Boolean).join(', ')}
const pad=n=>'No. '+String(n||0).padStart(3,'0');
// Lay out one note for a card's text box. Returns the fitted settings, lines and whether it fits.
function layoutNote(n,box,p,dpi){const ctx=mc(),F=FAM(p.font),pt=dpi/72;
 const sfp=p.srcSize*pt,head=sfp*1.25,src=srcLine(n,p);
 ctx.font=fontStr(F,700,sfp);const srcLines=src?wrap(ctx,src,box.w,sfp,0,1).lines.slice(0,2):[];
 const foot=srcLines.length?srcLines.length*sfp*1.2+sfp*0.4:0,avail=box.h-head-foot,steps=[];
 let s={size:p.layout==='1up'?p.size1:p.size2,lh:p.lh,ls:p.ls,sq:p.sq/100};
 const fit=()=>{const fpx=s.size*pt;ctx.font=fontStr(F,p.weight,fpx);const r=wrap(ctx,n.text||'',box.w,fpx,s.ls,s.sq);
  const lhp=fpx*s.lh,gap=fpx*s.lh*0.35,paras=r.lines.filter(l=>l.end).length;const h=r.lines.length*lhp+Math.max(0,paras-1)*gap;
  return{fpx,lhp,gap,lines:r.lines,sp:r.sp,h,ok:h<=avail+0.5}};
 let r=fit();
 if(!r.ok&&p.autofit){if(s.lh>1.06){s.lh=1.06;steps.push('leading 1.06');r=fit()}
  if(!r.ok&&s.ls>-0.02){s.ls=-0.02;steps.push('spacing \u22120.02 em');r=fit()}
  if(!r.ok&&s.sq>0.92){s.sq=0.92;steps.push('width 92%');r=fit()}
  while(!r.ok&&s.size>LIM.size[0]){s.size=Math.max(LIM.size[0],s.size-0.25);r=fit()}
  if(s.size!==(p.layout==='1up'?p.size1:p.size2))steps.push(s.size+' pt')}
 ctx.font=fontStr(F,p.weight,r.fpx);const xm=ctx.measureText('x'),xh=xm.actualBoundingBoxAscent||r.fpx*0.5;
 return Object.assign(r,{s,steps,src,srcLines,sfp,head,foot,avail,F,xh})}
// Split notes into cards (continuing long notes if asked) and cards into pages.
function paginate(notes,prefs){const p=norm(prefs),g=geom(p),box=textBox(g,p,g.cells[0]),cards=[];let warn=0;
 for(const n of notes){const L=layoutNote(n,box,p,p.dpi);
  if(L.ok||!p.cont){if(!L.ok)warn++;cards.push({n,L,part:0,of:1});continue}
  const per=[];let cur=[],h=0;for(const ln of L.lines){const add=L.lhp+(cur.length&&cur[cur.length-1].end?L.gap:0);if(cur.length&&h+add>L.avail){per.push(cur);cur=[];h=0}cur.push(ln);h+=cur.length===1?L.lhp:add}
  if(cur.length)per.push(cur);per.forEach((ls,i)=>cards.push({n,L:Object.assign({},L,{lines:ls,ok:true}),part:i,of:per.length}))}
 const k=g.cells.length,pages=[];for(let i=0;i<cards.length;i+=k)pages.push(cards.slice(i,i+k));if(!pages.length)pages.push([]);
 return{p,g,box,cards,pages,warn}}
function drawWords(ctx,words,x,y,L,justW){const s=L.s,fpx=L.fpx;let extra=0;
 if(justW!=null&&words.length>1){let w=0;words.forEach(t=>w+=wordW(ctx,t,fpx,s.ls,s.sq));extra=(justW-w)/(words.length-1)-0}
 const sp=justW!=null&&words.length>1?extra:L.sp;let cx=x;
 for(const t of words){ctx.save();ctx.translate(cx,y);ctx.scale(s.sq,1);
  if(!s.ls)ctx.fillText(t,0,0);else{let ox=0;for(const ch of t){ctx.fillText(ch,ox,0);ox+=ctx.measureText(ch).width+s.ls*fpx}}
  ctx.restore();cx+=wordW(ctx,t,fpx,s.ls,s.sq)+sp}}
function drawCard(ctx,c,box,p){const L=c.L,n=c.n;ctx.fillStyle='#000';ctx.textBaseline='alphabetic';
 // header: number left, reminder right
 ctx.font=fontStr(L.F,700,L.sfp);const by=box.y+L.sfp*0.95;ctx.textAlign='left';
 const no=pad(n.no)+(c.of>1?' ('+(c.part+1)+'/'+c.of+')':'');ctx.fillText(no,box.x,by);
 if(n.remind){ctx.font=fontStr(L.F,400,L.sfp);let r=String(n.remind);const room=box.w-ctx.measureText(no+'   ').width;
  while(r.length>1&&ctx.measureText(r).width>room)r=r.slice(0,-2)+'\u2026';ctx.textAlign='right';ctx.fillText(r,box.x+box.w,by);ctx.textAlign='left'}
 ctx.font=fontStr(L.F,p.weight,L.fpx);let y=box.y+L.head,prevEnd=false;
 L.lines.forEach((ln,i)=>{if(i&&prevEnd)y+=L.gap;const base=y+L.fpx*0.8+(L.lhp-L.fpx)/2;
  drawWords(ctx,ln.words,box.x,base,L,p.align==='justify'&&!ln.end?box.w:null);y+=L.lhp;prevEnd=ln.end});
 const last=c.part<c.of-1;
 if(L.srcLines.length||last){ctx.font=fontStr(L.F,700,L.sfp);let fy=box.y+box.h-(L.srcLines.length?(L.srcLines.length-1)*L.sfp*1.2:0)-L.sfp*0.25;
  L.srcLines.forEach(sl=>{ctx.fillText(sl.words.join(' '),box.x,fy);fy+=L.sfp*1.2});
  if(last){ctx.textAlign='right';ctx.fillText('continued \u25b8',box.x+box.w,box.y+box.h-L.sfp*0.25);ctx.textAlign='left'}}}
function cutMarks(ctx,g,p){if(p.cut==='none')return;ctx.fillStyle='#000';const len=g.px(0.10),in_=g.px(0.05);
 for(const y of g.cuts){if(p.cut==='ticks'||p.cut==='both'){ctx.fillRect(in_,y-1,len,2);ctx.fillRect(g.W-in_-len,y-1,len,2)}
  if(p.cut==='dashed'||p.cut==='both'){const a=in_+len+g.px(0.03),b=g.W-in_-len-g.px(0.03);for(let x=a;x<b;x+=4)ctx.fillRect(x,y,2,1)}}}
function toBW(ctx,W,H){const im=ctx.getImageData(0,0,W,H),d=im.data;
 for(let i=0;i<d.length;i+=4){const v=(d[i]*54+d[i+1]*183+d[i+2]*19)>>8;const o=v<THR?0:255;d[i]=d[i+1]=d[i+2]=o;d[i+3]=255}ctx.putImageData(im,0,0)}
function canvasFor(cv,W,H){cv=cv||document.createElement('canvas');if(cv.width!==W)cv.width=W;if(cv.height!==H)cv.height=H;return cv}
// renderSheet: the only function that draws a print page.
function render(pg,i,cv){const{p,g}=pg;cv=canvasFor(cv,g.W,g.H);const ctx=cv.getContext('2d',{willReadFrequently:true});
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#fff';ctx.fillRect(0,0,g.W,g.H);
 (pg.pages[i]||[]).forEach((c,k)=>drawCard(ctx,c,textBox(g,p,g.cells[k]),p));
 toBW(ctx,g.W,g.H);cutMarks(ctx,g,p);return cv}
function testLabel(prefs,cv){const p=norm(prefs),g=geom(Object.assign({},p,{layout:'2up'})),W=g.W,H=g.H,px=g.px;cv=canvasFor(cv,W,H);
 const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.fillStyle='#000';
 const F=FAM(p.font),pt=g.dpi/72;
 ctx.fillRect(0,0,W,2);ctx.fillRect(0,H-2,W,2);ctx.fillRect(0,0,2,H);ctx.fillRect(W-2,0,2,H); // 4 x 6 border on the page edge
 // rulers: inch ticks (long), half (mid), tenths (short) along the top and left, inside the safe margin
 const off=px(0.05);for(let t=0;t<=40;t++){const x=Math.min(W-2,Math.round(t*g.dpi/10)),l=t%10===0?px(0.16):t%5===0?px(0.11):px(0.06);ctx.fillRect(x,off,t%10===0?2:1,l)}
 for(let t=0;t<=60;t++){const y=Math.min(H-2,Math.round(t*g.dpi/10)),l=t%10===0?px(0.16):t%5===0?px(0.11):px(0.06);ctx.fillRect(off,y,l,t%10===0?2:1)}
 ctx.textBaseline='alphabetic';ctx.font=fontStr(F,700,7*pt);for(let i=1;i<4;i++)ctx.fillText(String(i),i*g.dpi+4,off+px(0.16)+7*pt);for(let i=1;i<6;i++)if(i!==3)ctx.fillText(String(i),off+px(0.18),i*g.dpi+3.5*pt);
 // 1 inch box
 const bx=px(1.4),by=px(0.55),one=g.dpi;ctx.fillRect(bx,by,one,2);ctx.fillRect(bx,by+one-2,one,2);ctx.fillRect(bx,by,2,one);ctx.fillRect(bx+one-2,by,2,one);
 ctx.font=fontStr(F,400,7*pt);ctx.textAlign='center';ctx.fillText('1 in',bx+one/2,by+one/2+2*pt);ctx.fillText(one+' px',bx+one/2,by+one/2+11*pt);ctx.textAlign='left';
 ctx.font=fontStr(F,700,9*pt);ctx.fillText('TEST LABEL \u00b7 '+g.dpi+' dpi \u00b7 '+W+'\u00d7'+H+' px',px(0.3),px(1.85));
 ctx.font=fontStr(F,400,8*pt);ctx.fillText('Print at Actual size / 100%. Fit to page off.',px(0.3),px(2.1));
 ctx.fillText('The box must measure 1 in. The border must reach all 4 edges.',px(0.3),px(2.32));
 // TOP arrow
 const ax=px(3.3),ay=px(0.5);ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(ax-px(0.16),ay+px(0.24));ctx.lineTo(ax+px(0.16),ay+px(0.24));ctx.closePath();ctx.fill();ctx.fillRect(ax-px(0.04),ay+px(0.24),px(0.08),px(0.3));
 ctx.font=fontStr(F,700,9*pt);ctx.textAlign='center';ctx.fillText('TOP',ax,ay+px(0.75));ctx.textAlign='left';
 // card numbers
 ctx.font=fontStr(F,700,12*pt);ctx.fillText('CARD 1 \u00b7 TOP',px(0.3),px(2.75));ctx.fillText('CARD 2 \u00b7 BOTTOM',px(0.3),px(3.4));
 // legibility strip in the chosen font
 let y=px(3.75);[6,6.5,7,7.5,8,9].forEach(s=>{ctx.font=fontStr(F,p.weight,s*pt);ctx.fillText(s+' pt  The best thing after reading a book is to draw up its plan.',px(0.3),y);y+=s*pt*1.35});
 ctx.font=fontStr(F,400,7*pt);ctx.fillText('Font: '+FNAME(p.font)+' \u00b7 cut ticks at 3 in',px(0.3),H-px(0.3));
 toBW(ctx,W,H);cutMarks(ctx,g,Object.assign({},p,{cut:'ticks'}));
 // re-draw edge border after thresholding (pure black already) for safety
 ctx.fillStyle='#000';ctx.fillRect(0,0,W,2);ctx.fillRect(0,H-2,W,2);ctx.fillRect(0,0,2,H);ctx.fillRect(W-2,0,2,H);return cv}
// Pack a pure black/white canvas into 1-bit rows (1 = white), as used by PNG grey 1-bit and PDF DeviceGray 1-bit.
function bits(cv){const W=cv.width,H=cv.height,d=cv.getContext('2d',{willReadFrequently:true}).getImageData(0,0,W,H).data,rb=Math.ceil(W/8),o=new Uint8Array(rb*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(d[(y*W+x)*4]>=128)o[y*rb+(x>>3)]|=0x80>>(x&7)}return{W,H,rb,data:o}}
function fontsReady(p){return CBFONTS.load(p.font)}
return{DEF,PRESETS,LIM,norm,geom,textBox,paginate,render,testLabel,bits,fontsReady,layoutNote,srcLine,pad}})();
