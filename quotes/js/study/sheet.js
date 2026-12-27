// Copy-book print sheet: one renderer for the live preview and every export (PNG, PDF, test label), so the preview is the file.
// Page = one 4 x 6 in label, portrait, at 203 dpi (812 x 1218 px) or 300 dpi (1200 x 1800 px). Output is pure black and white.
// 1-up Landscape (addendum A): the 6 x 4 card is drawn upright on its own canvas, then turned 90° clockwise onto the same 4 x 6 page (its top edge lands on the label's right edge).
window.SHEET=(()=>{
const FAM=id=>CBFONTS.by(id).css,FNAME=id=>CBFONTS.by(id).name;
const DEF={layout:'2up',dpi:203,font:'roboto-condensed',size2:8.5,size1:10,lh:1.12,ls:0,sq:100,weight:400,align:'left',src:'short',srcSize:6.5,
 margin:0.08,gutter:0.04,safe:0.05,cut:'ticks',autofit:true,cont:false,preset:'compact',listPreview:true,sides:'front',flip:'page',printIds:true,offX:0,offY:0,orient1:'landscape'};
const PRESETS={compact:{size2:8.5,size1:10,lh:1.12,margin:0.08},standard:{size2:9,size1:11,lh:1.25,margin:0.10},roomy:{size2:10.5,size1:12.5,lh:1.4,margin:0.14}};
const LIM={size:[6,14],lh:[1,1.6],ls:[-0.04,0.12],sq:[85,100],margin:[0.04,0.30],gutter:[0.02,0.12],safe:[0.03,0.15],srcSize:[5.5,9],offX:[-0.1,0.1],offY:[-0.1,0.1]};
const THR=150; // luma below this prints black (a slight boost so thin strokes survive 1-bit)
const clamp=(v,[a,b])=>Math.min(b,Math.max(a,v));
function norm(p){const o=Object.assign({},DEF,p||{});o.listPreview=o.listPreview!==false;o.dpi=o.dpi===300?300:203;o.layout=o.layout==='1up'?'1up':'2up';o.orient1=o.orient1==='portrait'?'portrait':'landscape';if(CBFONTS.by(o.font).id!==o.font)o.font=DEF.font;
 o.size2=clamp(+o.size2||DEF.size2,LIM.size);o.size1=clamp(+o.size1||DEF.size1,LIM.size);o.lh=clamp(+o.lh||DEF.lh,LIM.lh);o.ls=clamp(+o.ls||0,LIM.ls);
 o.sq=clamp(+o.sq||100,LIM.sq);o.margin=clamp(+o.margin||DEF.margin,LIM.margin);o.gutter=clamp(+o.gutter||DEF.gutter,LIM.gutter);o.safe=clamp(+o.safe||DEF.safe,LIM.safe);
 o.srcSize=clamp(+o.srcSize||DEF.srcSize,LIM.srcSize);o.weight=+o.weight===700?700:400;if(!['ticks','dashed','both','none'].includes(o.cut))o.cut='ticks';
 if(!['full','short','off'].includes(o.src))o.src='short';o.align=o.align==='justify'?'justify':'left';o.autofit=o.autofit!==false;o.cont=!!o.cont;
 o.sides=['front','sandwich','consecutive'].includes(o.sides)?o.sides:'front';o.flip=o.flip==='notepad'?'notepad':'page';o.printIds=o.printIds!==false;o.offX=clamp(+o.offX||0,LIM.offX);o.offY=clamp(+o.offY||0,LIM.offY);return o}
function geom(p){const dpi=p.dpi,px=v=>Math.round(v*dpi),W=px(4),H=px(6);
 // 1-up Landscape: page stays W x H (4 x 6); the one card cell is 6 x 4 (cW x cH) in card space
 if(p.layout==='1up'&&p.orient1==='landscape')return{W,H,dpi,px,cells:[{x:0,y:0,w:H,h:W,top:'page',bot:'page'}],cuts:[],land:true,cW:H,cH:W};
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
 ctx.font=fontStr(F,700,sfp);const srcLines=src?wrap(ctx,src,box.w-(box.idW||0),sfp,0,1).lines.slice(0,2):[];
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
function paginate(notes,prefs,all){const p=norm(prefs),g=geom(p),box=textBox(g,p,g.cells[0]),cards=[];let warn=0;
 for(const n of notes){const L=layoutNote(n,photoFront(n)?frontGeo(g,p,box,n).text:box,p,p.dpi);
  if(L.ok||!p.cont){if(!L.ok)warn++;cards.push({n,L,part:0,of:1});continue}
  const per=[];let cur=[],h=0;for(const ln of L.lines){const add=L.lhp+(cur.length&&cur[cur.length-1].end?L.gap:0);if(cur.length&&h+add>L.avail){per.push(cur);cur=[];h=0}cur.push(ln);h+=cur.length===1?L.lhp:add}
  if(cur.length)per.push(cur);per.forEach((ls,i)=>cards.push({n,L:Object.assign({},L,{lines:ls,ok:true}),part:i,of:per.length}))}
 const k=g.cells.length,pages=[];for(let i=0;i<cards.length;i+=k)pages.push(cards.slice(i,i+k));if(!pages.length)pages.push([]);
 const seq=[];pages.forEach((_,i)=>{seq.push({side:'front',i});if(p.sides!=='front')seq.push({side:'back',i})});
 return{p,g,box,cards,pages,seq,warn,all:all||notes}}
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
function paint(ctx,pg,it,ox,oy){const{p,g}=pg,cards=pg.pages[it.i]||[];
 if(it.side==='front')cards.forEach((c,k)=>drawFront(ctx,c,g.cells[k],p,g));
 else{const note=p.flip==='notepad';
  cards.forEach((c,k)=>{if(c.part>0)return;const ci=note&&g.cells.length===2?1-k:k,cell=g.cells[ci];ctx.save();ctx.translate(ox,oy);let cl=cell;
   if(note){const cx=cell.x+cell.w/2,cy=cell.y+cell.h/2;ctx.translate(cx,cy);ctx.rotate(Math.PI);ctx.translate(-cx,-cy);cl=Object.assign({},cell,{top:cell.bot,bot:cell.top})}
   drawBack(ctx,c.n,cl,p,g,pg.all);ctx.restore()})}}
let lcv=null;
// renderSheet: the only function that draws a print page. upright=true returns the 6 x 4 Landscape card as seen (for previews); files always get the 4 x 6 page.
function render(pg,s,cv,upright){const{p,g}=pg;const it=(pg.seq&&pg.seq[s])||{side:'front',i:s};
 const sand=it.side==='back'&&p.sides==='sandwich',ox=sand?g.px(p.offX):0,oy=sand?g.px(p.offY):0;
 if(!g.land){cv=canvasFor(cv,g.W,g.H);const ctx=cv.getContext('2d',{willReadFrequently:true});
  ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;ctx.fillStyle='#fff';ctx.fillRect(0,0,g.W,g.H);
  paint(ctx,pg,it,ox,oy);ctx.setTransform(1,0,0,1,0,0);toBW(ctx,g.W,g.H);cutMarks(ctx,g,p);return cv}
 // Landscape: Sandwich / Notepad flips happen in 6 x 4 card space. The back offset is in page pixels: page x+ox is card y-ox, page y+oy is card x+oy.
 const cc=upright?canvasFor(cv,g.cW,g.cH):(lcv=canvasFor(lcv,g.cW,g.cH)),x=cc.getContext('2d',{willReadFrequently:true});
 x.setTransform(1,0,0,1,0,0);x.imageSmoothingEnabled=false;x.fillStyle='#fff';x.fillRect(0,0,g.cW,g.cH);paint(x,pg,it,oy,-ox);x.setTransform(1,0,0,1,0,0);
 if(upright){toBW(x,g.cW,g.cH);return cc}
 cv=canvasFor(cv,g.W,g.H);const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.setTransform(1,0,0,1,0,0);
 // whole-pixel turn 90 deg clockwise: card (cx,cy) -> page (W-1-cy, cx); then threshold, so the page stays crisp 1-bit
 const a=x.getImageData(0,0,g.cW,g.cH).data,im=ctx.createImageData(g.W,g.H),o=im.data,CW=g.cW,PW=g.W;
 for(let cy=0;cy<g.cH;cy++){const px=PW-1-cy;for(let cx=0;cx<CW;cx++){const si=(cy*CW+cx)*4,di=(cx*PW+px)*4;o[di]=a[si];o[di+1]=a[si+1];o[di+2]=a[si+2];o[di+3]=255}}
 ctx.putImageData(im,0,0);toBW(ctx,g.W,g.H);cutMarks(ctx,g,p);return cv}
// ---- photos on cards (design v1b section 4) ----
const MONO='ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace';
function effPhoto(n){if(!n)return null;if(n.imageId&&n.photo)return{key:n.imageId,photo:n.photo,credit:n.photo.credit||null,bpCredit:''};const r=window.PORTRAITS?PORTRAITS.resolveForNote(n):null;if(!r)return null;const base=window.CBPHOTO?CBPHOTO.DEF:{side:'back',crop:null,method:'atkinson',threshold:128,brightness:0,contrast:15,gamma:1,sharpen:20,preset:'portrait'};const ph=Object.assign({},base,n.photo||{},{bp:r.bp});return{key:r.bp,photo:ph,credit:null,bpCredit:r.credit||''}}
const hasPhoto=n=>!!effPhoto(n);
const photoFront=n=>{const ep=effPhoto(n);return !!(ep&&ep.photo.side==='front')};
// front with photo: photo column on the right (2-up 280 wide, 1-up 300 wide, 12 px gap at 203 dpi); text column takes the rest; bottom 32 px keep the source and ID line
function frontGeo(g,p,box,n){const k=g.dpi/203,cw=Math.round((p.layout==='1up'?300:280)*k),gap=Math.round(12*k),idW=p.printIds&&n&&n.zid?Math.round(70*k):0;
 return{text:{x:box.x,y:box.y,w:box.w-cw-gap,h:box.h,idW},photo:{x:box.x+box.w-cw,y:box.y,w:cw,h:box.h-Math.round(32*k)}}}
const pcache=new Map();
function photoPx(n,w,h){const ep=effPhoto(n);if(!ep)return null;const src=window.CBPHOTO&&CBPHOTO.get(ep.key);if(!src)return null;const key=ep.key+'|'+w+'x'+h+'|'+JSON.stringify(ep.photo);
 if(pcache.has(key))return pcache.get(key);const r=CBPHOTO.renderBox(src,ep.photo,w,h).canvas;pcache.set(key,r);if(pcache.size>24)pcache.delete(pcache.keys().next().value);return r}
function drawPhoto(ctx,n,r){const x=Math.round(r.x),y=Math.round(r.y),w=Math.round(r.w),h=Math.round(r.h),pc=photoPx(n,w,h);
 if(pc){ctx.drawImage(pc,x,y);return}ctx.strokeStyle='#000';ctx.lineWidth=2;ctx.setLineDash([6,6]);ctx.strokeRect(x+1,y+1,w-2,h-2);ctx.setLineDash([]);
 ctx.fillStyle='#000';ctx.font='700 '+Math.round(h/12)+'px '+MONO;ctx.textAlign='center';ctx.fillText('PHOTO',x+w/2,y+h/2);ctx.textAlign='left'}
function drawFront(ctx,c,cell,p,g){const box=textBox(g,p,cell);if(!photoFront(c.n)){drawCard(ctx,c,box,p);return}
 const fg=frontGeo(g,p,box,c.n);drawCard(ctx,c,fg.text,p);if(c.part===0)drawPhoto(ctx,c.n,fg.photo);
 if(p.printIds&&c.n.zid){const fpx=6.5*g.dpi/72;ctx.fillStyle='#000';ctx.font='700 '+fpx.toFixed(2)+'px '+MONO;ctx.textAlign='right';ctx.fillText('[['+c.n.zid+']]',fg.text.x+fg.text.w,box.y+box.h-c.L.sfp*0.25);ctx.textAlign='left'}}
function printCredit(ctx,c,w){const title=String(c.title||"Untitled"),tail=" by "+(c.creator||"unknown creator")+", "+(c.license||"licence unknown")+", via "+(c.source==="wikimedia"?"Wikimedia Commons":"Openverse"),full='"'+title+'"'+tail;if(ctx.measureText(full).width<=w)return full;const rem=w-ctx.measureText('""'+tail).width;if(rem<=ctx.measureText("\u2026").width)return fitLine(ctx,tail.trim(),w);let t=title;while(t.length>1&&ctx.measureText(t+"\u2026").width>rem)t=t.slice(0,-1);return '"'+t+"\u2026"+ '"'+tail}
function fitLine(ctx,t,w){t=String(t);if(ctx.measureText(t).width<=w)return t;while(t.length>1&&ctx.measureText(t+'\u2026').width>w)t=t.slice(0,-1);return t+'\u2026'}
function backText(n,all,p){const out=[];if(window.CBFILES){CBFILES.linksOf(n,all).forEach(l=>out.push((l.missing?'missing ':'')+'[['+l.zid+']] '+l.rel+(l.note?' \u2014 '+CBFILES.words(l.note.text):'')));
  CBFILES.backlinks(n,all).forEach(b=>out.push('\u2190 [['+b.zid+']] '+CBFILES.words(b.text)))}
 if(n.orgNotes){const skip=p&&p.printIds&&hasPhoto(n)&&n.photo.side==='back'&&n.photo.credit&&window.CBSEARCH?CBSEARCH.creditLine(n.photo.credit).trim():'';out.push(...String(n.orgNotes).split('\n').filter(s=>s.trim()&&(!skip||s.trim()!==skip)))}
 if(n.mine)out.push('In my words: '+n.mine);if(n.agree)out.push('Agree: '+n.agree+(n.why?' \u2014 '+n.why:''));if(n.question)out.push('Question: '+n.question);return out}
// back: top line [[zid]] #tags (left) and the short source (right); photo box 560x400 (1-up 780x560, 1-up Landscape 700x500) under it; then links, backlinks, org notes and prompts
function drawBack(ctx,n,cell,p,g,all){const k=g.dpi/203,box=textBox(g,p,cell),fpx=6.5*g.dpi/72,F=FAM(p.font);ctx.fillStyle='#000';ctx.textBaseline='alphabetic';
 const left=[p.sides==='consecutive'?pad(n.no):'',p.printIds&&n.zid?'[['+n.zid+']]':'',p.printIds&&window.CBFILES?(n.tags||[]).map(CBFILES.tag).join(' '):''].filter(Boolean).join('  ');
 const right=[n.author,n.loc].filter(Boolean).join(', '),ty=box.y+Math.round(18*k);
 ctx.font='700 '+fpx.toFixed(2)+'px '+MONO;ctx.textAlign='left';const lt=fitLine(ctx,left,box.w*0.62);ctx.fillText(lt,box.x,ty);
 ctx.font='400 '+fpx.toFixed(2)+'px '+MONO;ctx.textAlign='right';if(right)ctx.fillText(fitLine(ctx,right,box.w-ctx.measureText(lt+'  ').width),box.x+box.w,ty);ctx.textAlign='left';
 let y=box.y+Math.round(32*k);
 const epB=effPhoto(n);if(epB&&epB.photo.side==='back'){const pw=Math.round((g.land?700:p.layout==='1up'?780:560)*k),ph=Math.round((g.land?500:p.layout==='1up'?560:400)*k),px=cell.x+Math.round((cell.w-pw)/2),py=cell.y+Math.round(48*k)+(box.y-cell.y-Math.round(16*k));
  drawPhoto(ctx,n,{x:px,y:py,w:pw,h:ph});y=py+ph+Math.round(8*k);
  if(p.printIds&&(epB.credit||epB.bpCredit)){const cp=4.5*g.dpi/72;ctx.font='400 '+cp.toFixed(2)+'px '+MONO;const ct=epB.credit?printCredit(ctx,epB.credit,box.w):fitLine(ctx,epB.bpCredit,box.w);ctx.fillText(ct,box.x,y+cp*0.8);y+=Math.round(cp*1.3)}}
 const lines=backText(n,all,p);if(!lines.length)return;const sfp=p.srcSize*g.dpi/72,lh=sfp*1.2,bottom=box.y+box.h;ctx.font=fontStr(F,400,sfp);
 const wr=[];lines.forEach(t=>wrap(ctx,t,box.w,sfp,0,1).lines.forEach(l=>wr.push(l.words.join(' '))));let yy=y+sfp*0.9;
 for(let i=0;i<wr.length;i++){if(yy>bottom)break;const last=yy+lh>bottom&&i<wr.length-1;ctx.fillText(last?fitLine(ctx,wr[i]+' \u2026',box.w):wr[i],box.x,yy);yy+=lh}}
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
return{DEF,PRESETS,LIM,norm,geom,textBox,paginate,render,testLabel,bits,fontsReady,layoutNote,srcLine,pad,frontGeo,photoFront}})();
