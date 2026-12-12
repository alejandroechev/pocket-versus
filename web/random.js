export function roll(g,n){g.rng=(Math.imul(g.rng,1664525)+1013904223)>>>0;return Math.floor(g.rng/4294967296*n);}
export function shuffle(g,a){for(let i=a.length-1;i>0;i--){const j=roll(g,i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
export function log(g,text){g.log.push(text);if(g.log.length>12)g.log.shift();}
