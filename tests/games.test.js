import test from 'node:test';
import assert from 'node:assert/strict';
import {handPoints,pegPoints,cribGame,discard,peg,cpuPeg,available,dealCrib} from '../web/crib.js';
import {goGame,goMove,cpuGo,placement,area} from '../web/go.js';
import {beaconGame,playCard,endTurn,reward,cards} from '../web/beacon.js';

test('cribbage 29, double run, flush restrictions and pegging scores',()=>{
  assert.equal(handPoints([4,17,30,49],43),29);
  assert.equal(handPoints([0,13,1,2],51),12); // Double run, pair, and two fifteens.
  assert.equal(handPoints([0,2,6,8],25)-handPoints([0,2,6,8],25,true),4);
  assert.equal(pegPoints([0,2],1,6),3);assert.equal(pegPoints([4,17],30,15),8);
  assert.equal(pegPoints([9,22,35],48,31),14);
});
test('31 resets the count without an extra last-card point',()=>{
  const g=cribGame(3);Object.assign(g,{phase:'peg',turn:0,seq:[9,10,8],count:29,hands:[[1,2,3,4],[12,11,10,9]],played:[[],[]]});
  assert.ok(peg(g,0,1));assert.equal(g.score[0],2);assert.equal(g.count,0);assert.equal(g.turn,1);
});
test('full games of cribbage alternate dealers, preserve cards and reach 121',()=>{
  for(let seed=0;seed<8;seed++){const g=cribGame(seed);
    for(let i=0;i<600&&g.status==='playing';i++){
      if(g.phase==='discard'){assert.ok(discard(g,g.hands[0].slice(0,2)));assert.equal(new Set([...g.hands.flat(),...g.crib,g.cut]).size,13);}
      else if(g.phase==='summary'){g.dealer=1-g.dealer;dealCrib(g);}
      else assert.ok(g.turn?cpuPeg(g):peg(g,0,available(g,0)[0]));
    }assert.notEqual(g.status,'playing');assert.ok(Math.max(...g.score)>=121);
  }
});
test('Go captures, forbids suicide and rejects positional superko',()=>{
  const g=goGame(7);g.board[10]=2;for(const i of [1,9,11])g.board[i]=1;
  assert.ok(goMove(g,19));assert.equal(g.board[10],0);assert.equal(goMove(g,10),false);
  const h=goGame(2);h.history.push(placement(h,40).b.join(''));assert.equal(goMove(h,40),false);
});
test('Go opponent makes legal moves, passes and scores by area with komi',()=>{
  const g=goGame(1);goMove(g,40);assert.ok(cpuGo(g));assert.equal(g.board.filter(Boolean).length,2);
  const empty=goGame(1);assert.deepEqual(area(empty.board),[0,6.5]);goMove(empty,-1);cpuGo(empty);assert.equal(empty.status,'lost');
  const ring=goGame(2);ring.board.fill(1);ring.board[40]=0;assert.deepEqual(area(ring.board),[81,6.5]);
});
test('beacon shields, discard reshuffles and loss are resolved by the announced intent',()=>{
  const g=beaconGame(1),hp=g.hp,hit=g.intent.hit;g.hand=['screen'];assert.ok(playCard(g,0));endTurn(g);
  assert.equal(g.hp,hp-Math.max(0,hit-6));assert.equal(g.block,0);assert.equal(g.energy,3);
  g.hp=1;endTurn(g);assert.equal(g.status,'lost');assert.equal(playCard(g,0),false);
});
test('campaign takes rewards between four encounters and can win by charge or damage',()=>{
  const g=beaconGame(4);
  for(let i=1;i<=4;i++){
    assert.equal(g.stage,i);g.hand=['pulse'];if(i%2)g.enemy=1;else g.charge=8+i-1;
    assert.ok(playCard(g,0));if(i<4){assert.equal(g.phase,'reward');const old=g.deck.length;
      assert.equal(reward(g,'bogus'),false);assert.ok(reward(g,g.offers[0]));assert.equal(g.deck.length,old+1);}
  }assert.equal(g.status,'won');
});
test('unmodified starting deck can complete a campaign through legal turns',()=>{
  let wins=0;
  for(let s=1;s<=15;s++){
    const g=beaconGame(s);
    for(let t=0;t<200&&g.status==='playing';t++){
      if(g.phase==='reward'){reward(g,g.hp<24?'rest':g.offers.find(x=>x==='relay')||'rest');continue;}
      const score=id=>{const [,cost,damage,shield,charge]=cards[id];return (damage+charge*2+Math.min(shield,Math.max(0,g.intent.hit-g.block))*.9)/(cost||.3);};
      const opts=g.hand.map((id,i)=>[i,id]).filter(([,id])=>cards[id][1]<=g.energy).sort((a,b)=>score(b[1])-score(a[1]));
      if(opts.length)playCard(g,opts[0][0]);else endTurn(g);
    }if(g.status==='won')wins++;
  }assert.ok(wins>0);
});
