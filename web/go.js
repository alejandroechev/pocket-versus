import {roll,log} from './random.js';
const N=9,adj=Array.from({length:81},(_,i)=>[i%N?i-1:-1,i%N<8?i+1:-1,i-9,i+9].filter(j=>j>=0&&j<81));
export function group(b,i){
  const stones=new Set([i]),libs=new Set();for(const k of stones)for(const j of adj[k]){
    if(!b[j])libs.add(j);else if(b[j]===b[i])stones.add(j);
  }return {stones,libs};
}
export function goGame(seed){const board=Array(81).fill(0);return {mode:'go',rng:seed,board,turn:1,history:[board.join('')],passes:0,status:'playing',last:-1,moves:0,log:[]};}
export function placement(g,i,p=g.turn){
  if(!Number.isInteger(i)||i<0||i>=81||g.board[i])return null;
  const b=g.board.slice();b[i]=p;let taken=0;
  for(const j of adj[i])if(b[j]===3-p){const enemy=group(b,j);if(!enemy.libs.size)for(const s of enemy.stones){b[s]=0;taken++;}}
  const own=group(b,i);if(!own.libs.size||g.history.includes(b.join('')))return null;
  return {b,taken,own};
}
export function area(b){
  const pts=[0,0,6.5],seen=new Set();
  for(let i=0;i<81;i++){if(b[i]){pts[b[i]]++;continue;}if(seen.has(i))continue;
    const region=new Set([i]),border=new Set();for(const k of region){seen.add(k);for(const j of adj[k]){if(b[j])border.add(b[j]);else region.add(j);}}
    if(border.size===1)pts[[...border][0]]+=region.size;
  }return pts.slice(1);
}
export function goMove(g,i){
  if(g.status!=='playing')return false;
  if(i===-1){g.passes++;log(g,g.turn===1?'Pasaste.':'La máquina pasa.');
    if(g.passes===2){g.score=area(g.board);g.status=g.score[0]>g.score[1]?'won':'lost';}
  }else{const m=placement(g,i);if(!m)return false;g.board=m.b;g.history.push(m.b.join(''));g.passes=0;
    log(g,`${g.turn===1?'Negras':'Blancas'}: ${'ABCDEFGHJ'[i%9]}${9-(i/9|0)}${m.taken?` · captura ${m.taken}`:''}`);}
  g.last=i;g.turn=3-g.turn;g.moves++;return true;
}
export function cpuGo(g){
  if(g.status!=='playing'||g.turn!==2)return false;
  const before=area(g.board);
  if(g.passes&&before[1]>before[0])return goMove(g,-1);
  let best=-1,highest=-Infinity;
  for(let i=0;i<81;i++){
    const m=placement(g,i);if(!m)continue;
    const around=adj[i],friends=around.filter(j=>g.board[j]===2),enemy=around.filter(j=>g.board[j]===1);
    if(friends.length===around.length&&!m.taken)continue;
    let value=m.taken*12+Math.min(4,m.own.libs.size)*.4+roll(g,100)/100;
    if(m.own.libs.size===1&&!m.taken)value-=7;
    for(const j of friends)if(group(g.board,j).libs.size===1&&m.own.libs.size>1)value+=7;
    for(const j of enemy)if(m.b[j]&&group(m.b,j).libs.size===1)value+=3;
    const edge=Math.min(i%9,8-i%9,i/9|0,8-(i/9|0));value+=edge===2?1.5:edge===0?-1.5:0;
    if(value>highest){best=i;highest=value;}
  }return goMove(g,highest<0?-1:best);
}
