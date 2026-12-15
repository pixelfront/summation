// Copy-book switch, read before first paint (no inline script under the CSP). Local only: 'qc-study' ("1"/"0", default "0").
// Reading only: nothing is written until the switch at the bottom is tapped.
(()=>{let v='0';try{v=localStorage.getItem('qc-study')==='1'?'1':'0'}catch(_){}document.documentElement.dataset.study=v})();
