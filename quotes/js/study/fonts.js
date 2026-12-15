// Copy-book font list: 3 system fonts plus 12 bundled faces (fonts/copybook/, same origin, never fetched from elsewhere).
// Only fonts whose licence clearly allows redistribution and embedding are bundled (SIL OFL, MIT).
// LABELS is the one place for picker labels: [id, label, credit, family name inside the file, group].
// Fonts whose licence reserves the original name are renamed inside the file and shown as "<style> (based on <original>)".
// Saved in prefs by slug; a saved slug that is no longer bundled falls back to the default font.
// A bundled face loads only when it is shown or picked (document.fonts.load), then the service worker keeps it.
window.CBFONTS=(()=>{
const SYS=[{id:'sys-sans',name:'System Sans',credit:'',css:'ui-sans-serif,-apple-system,"Helvetica Neue",Arial,sans-serif',group:'System'},
 {id:'sys-serif',name:'System Serif',credit:'',css:'ui-serif,"New York",Georgia,"Times New Roman",serif',group:'System'},
 {id:'sys-mono',name:'System Mono',credit:'',css:'ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace',group:'System'}];
const LABELS=[["roboto-condensed","Roboto Condensed","","Roboto Condensed","Sans"],["cb-rounded-two","Rounded Two","based on Quicksand","CB Rounded Two","Sans"],["cb-rounded-one","Rounded","based on Comfortaa","CB Rounded One","Sans"],["bebas-neue","Bebas Neue","","Bebas Neue","Display"],["cb-display-one","Display","based on Poetsen One","CB Display One","Display"],["college","College","","College","Display"],["cb-blackletter-one","Blackletter","based on UnifrakturMaguntia","CB Blackletter One","Display"],["courier-prime","Courier Prime","","Courier Prime","Typewriter"],["silkscreen","Silkscreen","","Silkscreen","Pixel"],["cb-stencil-one","Stencil","based on Stardos Stencil","CB Stencil One","Stencil"],["cb-script-one","Script","based on Lobster","CB Script One","Script"],["cb-script-two","Script Two","based on Pacifico","CB Script Two","Script"]];
const B=LABELS.map(([id,name,credit,fam,group])=>({id,name,credit,fam,group,css:'"'+fam+'",ui-sans-serif,sans-serif',face:'"'+fam+'"',file:'fonts/copybook/'+id+'.woff2'}));
const ALL=SYS.concat(B),ORDER=['System','Sans','Serif','Display','Typewriter','Pixel','Stencil','Script','Handwriting'],DEFAULT='roboto-condensed';
const by=id=>ALL.find(f=>f.id===id)||ALL.find(f=>f.id===DEFAULT);
const full=f=>f.credit?f.name+' ('+f.credit+')':f.name;
const state={};
function load(id){const f=by(id);if(!f.file||!document.fonts)return Promise.resolve(true);
 if(!state[f.id])state[f.id]=document.fonts.load('16px '+f.face,'Ax').then(l=>l.length>0,()=>false);return state[f.id]}
function loaded(id){const f=by(id);if(!f.file)return true;try{return document.fonts.check('16px '+f.face,'Ax')}catch(_){return false}}
return{ALL,ORDER,DEFAULT,by,full,load,loaded}})();
