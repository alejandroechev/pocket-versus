import {roll,shuffle,log} from './random.js';
export const rank=c=>c%13+1,suit=c=>Math.floor(c/13),pip=c=>Math.min(rank(c),10);
export const face=c=>['A','2','3','4','5','6','7','8','9','10','J','Q','K'][rank(c)-1]+['♠','♥','♦','♣'][suit(c)];
const who=p=>p?'Máquina':'Tú';
export function handPoints(hand,cut,crib=false){
  const all=[...hand,cut],runs=Array(6).fill(0);let pts=0;
  for(let m=1;m<32;m++){
    const sub=all.filter((_,i)=>m&(1<<i)),rs=sub.map(rank);
    if(sub.reduce((s,c)=>s+pip(c),0)===15)pts+=2;
    if(rs.length===2&&rs[0]===rs[1])pts+=2;
    if(rs.length>=3&&new Set(rs).size===rs.length&&Math.max(...rs)-Math.min(...rs)===rs.length-1)runs[rs.length]++;
  }
  for(let k=5;k>=3;k--)if(runs[k]){pts+=k*runs[k];break;}
  if(hand.every(c=>suit(c)===suit(hand[0]))){if(suit(cut)===suit(hand[0]))pts+=5;else if(!crib)pts+=4;}
  return pts+Number(hand.some(c=>rank(c)===11&&suit(c)===suit(cut)));
}
export function pegPoints(seq,c,total){
  let pts=total===15||total===31?2:0, same=1;const a=[...seq,c].map(rank);
  for(let j=a.length-2;j>=0&&a[j]===rank(c);j--)same++;
  pts+=same*(same-1);
  for(let n=a.length;n>=3;n--){const tail=a.slice(-n);if(new Set(tail).size===n&&Math.max(...tail)-Math.min(...tail)===n-1){pts+=n;break;}}
  return pts;
}
function award(g,p,pts,why){if(pts){g.score[p]+=pts;log(g,`${who(p)} +${pts} · ${why}`);if(g.score[p]>=121){g.status=p?'lost':'won';g.phase='end';}}}
export function dealCrib(g){
  const deck=shuffle(g,Array.from({length:52},(_,i)=>i));
  g.hands=[deck.splice(0,6),deck.splice(0,6)].map(h=>h.sort((a,b)=>rank(a)-rank(b)));g.cut=deck.pop();
  g.crib=[];g.played=[[],[]];g.seq=[];g.count=0;g.phase='discard';g.round++;g.turn=1-g.dealer;g.summary=[];
}
export function cribGame(seed){const g={mode:'crib',rng:seed,score:[0,0],round:0,status:'playing',log:[]};g.dealer=roll(g,2);dealCrib(g);return g;}
function cpuDrop(g){
  const hand=g.hands[1],unknown=Array.from({length:52},(_,i)=>i).filter(c=>!hand.includes(c));
  const samples=shuffle(g,unknown).slice(0,10);let best=-Infinity,choice;
  for(let i=0;i<5;i++)for(let j=i+1;j<6;j++){
    const keep=hand.filter((_,k)=>k!==i&&k!==j),pair=[hand[i],hand[j]];
    const cribBias=(rank(pair[0])===rank(pair[1])?2:0)+(pip(pair[0])+pip(pair[1])===15?2:0)+pair.filter(c=>rank(c)===5).length*2;
    const v=samples.reduce((sum,c)=>sum+handPoints(keep,c),0)/samples.length+(g.dealer===1?1:-1)*cribBias;
    if(v>best){best=v;choice=pair;}
  }return choice;
}
export function discard(g,pair){
  if(g.phase!=='discard'||pair.length!==2||pair[0]===pair[1]||!pair.every(c=>g.hands[0].includes(c)))return false;
  const other=cpuDrop(g);g.crib=[...pair,...other];g.hands=g.hands.map((h,p)=>h.filter(c=>!(p?other:pair).includes(c)));
  g.phase='peg';log(g,`Corte: ${face(g.cut)}`);if(rank(g.cut)===11)award(g,g.dealer,2,'jota de corte');return true;
}
export const available=(g,p)=>g.hands[p].filter(c=>!g.played[p].includes(c)&&pip(c)+g.count<=31);
function countHands(g){
  g.phase='summary';for(const [p,h,why,isCrib] of [[1-g.dealer,g.hands[1-g.dealer],'mano',false],[g.dealer,g.hands[g.dealer],'mano',false],[g.dealer,g.crib,'cuna',true]]){
    const pts=handPoints(h,g.cut,isCrib);g.summary.push(`${who(p)} · ${why}: ${h.map(face).join(' ')} → ${pts}`);award(g,p,pts,why);if(g.status!=='playing')break;
  }
}
export function peg(g,p,c){
  if(g.phase!=='peg'||g.turn!==p||!available(g,p).includes(c))return false;
  const q=1-p;g.count+=pip(c);const pts=pegPoints(g.seq,c,g.count);
  g.seq.push(c);g.played[p].push(c);log(g,`${who(p)}: ${face(c)} → ${g.count}`);award(g,p,pts,'jugada');
  if(g.status!=='playing')return true;
  if(!available(g,q).length&&!available(g,p).length){
    if(g.count!==31)award(g,p,1,'última carta');if(g.status!=='playing')return true;
    g.seq=[];g.count=0;
    if(g.played.every(h=>h.length===4)){countHands(g);return true;}
    log(g,'Nueva cuenta desde cero.');
  }else if(!available(g,q).length)log(g,`${who(q)} pasa.`);
  g.turn=available(g,q).length?q:p;return true;
}
export function cpuPeg(g){
  const opts=available(g,1);opts.sort((a,b)=>value(b)-value(a));
  function value(c){const sum=g.count+pip(c);return 4*pegPoints(g.seq,c,sum)-(sum===5||sum===21?2:0)+pip(c)/30;}
  return peg(g,1,opts[0]);
}
