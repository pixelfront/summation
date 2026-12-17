// Copy-book bottom sheet: one small helper for long pickers (the font picker now; the link picker later).
// CBDLG.open({title, id, build(body, api), initial(body), onClose(reason), opener}) opens a full-width sheet that covers 90% of the screen height.
// - role=dialog, aria-modal, labelled by its title; Tab and Shift+Tab stay inside; Escape, Done, a tap on the dimmed top and a swipe down on the header close it.
// - Exactly one scroll area (the body). The page behind is locked with position:fixed so iOS Safari cannot scroll it, and its scroll position is restored on close.
// - No network, no storage. Close returns focus to the opener.
window.CBDLG=(()=>{const d=document;let cur=null;
const FOC='button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
function lock(){const y=window.scrollY||d.documentElement.scrollTop||0,b=d.body.style;const s={y,pos:b.position,top:b.top,left:b.left,right:b.right,w:b.width};
 b.position='fixed';b.top=(-y)+'px';b.left='0';b.right='0';b.width='100%';return s}
function unlock(s){const b=d.body.style;b.position=s.pos;b.top=s.top;b.left=s.left;b.right=s.right;b.width=s.w;window.scrollTo({top:s.y,left:0,behavior:'instant'})}
function open(o){if(cur)close('replaced');
 const root=d.createElement('div');root.className='sh-root study-el';root.id=o.id||'shRoot';
 const hid='shT'+Math.floor(Math.random()*1e6);
 root.innerHTML='<div class="sh-dim"></div><div class="sh-sheet" role="dialog" aria-modal="true" aria-labelledby="'+hid+'"><div class="sh-head"><h2 id="'+hid+'"></h2><button type="button" class="sh-done">Done</button></div><div class="sh-body"></div></div>';
 root.querySelector('h2').textContent=o.title;
 const sheet=root.querySelector('.sh-sheet'),body=root.querySelector('.sh-body'),done=root.querySelector('.sh-done'),head=root.querySelector('.sh-head');
 const st={root,sheet,body,saved:lock(),opener:o.opener||d.activeElement,onClose:o.onClose,closing:false};cur=st;
 d.body.appendChild(root);
 const api={close:r=>close(r||'pick'),body,sheet};
 o.build(body,api);
 requestAnimationFrame(()=>{root.classList.add('on');const f=(o.initial&&o.initial(body))||done;f.focus({preventScroll:true})});
 root.querySelector('.sh-dim').addEventListener('click',()=>close('dim'));done.addEventListener('click',()=>close('done'));
 st.key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close('escape');return}
  if(e.key==='Tab'){const f=[...sheet.querySelectorAll(FOC)].filter(x=>x.tabIndex>=0&&(x.offsetParent!==null||x===d.activeElement));if(!f.length)return;const a=f[0],z=f[f.length-1];
   if(!sheet.contains(d.activeElement)){e.preventDefault();a.focus()}else if(e.shiftKey&&d.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&d.activeElement===z){e.preventDefault();a.focus()}}};
 d.addEventListener('keydown',st.key,true);
 // swipe down on the header closes (optional gesture)
 let y0=null;head.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;y0=e.clientY;try{head.setPointerCapture(e.pointerId)}catch(_){}});
 head.addEventListener('pointermove',e=>{if(y0!==null&&e.clientY-y0>60){y0=null;close('swipe')}});head.addEventListener('pointerup',()=>{y0=null});head.addEventListener('pointercancel',()=>{y0=null});
 return api}
function close(reason){const st=cur;if(!st||st.closing)return;st.closing=true;cur=null;
 d.removeEventListener('keydown',st.key,true);st.root.remove();unlock(st.saved);
 const op=st.opener;if(op&&op.isConnected)op.focus({preventScroll:true});if(st.onClose)st.onClose(reason)}
return{open,close,get isOpen(){return !!cur}}})();
