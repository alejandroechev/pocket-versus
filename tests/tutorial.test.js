import test from 'node:test';
import assert from 'node:assert/strict';
import {practice,attempt} from '../web/tutorial.js';

test('crib lesson rejects wrong cards, waits for both discards and scores fifteen',()=>{
  const s=practice('crib');attempt(s,4);assert.equal(s.complete,false);assert.equal(s.g.phase,'discard');
  attempt(s,12);assert.equal(s.complete,false);attempt(s,25);assert.equal(s.g.crib.length,4);assert.ok(s.complete);
  const p=practice('crib',1);attempt(p,4);assert.equal(p.g.count,15);assert.equal(p.g.score[0],2);
});
test('Go examples capture, rescue and count through legal moves',()=>{
  const cap=practice('go',1);attempt(cap,0);assert.equal(cap.g.board[0],0);attempt(cap,49);assert.equal(cap.g.board[40],0);
  const rescue=practice('go',2);attempt(rescue,49);assert.equal(rescue.g.board[40],1);
  const pass=practice('go',3);attempt(pass,-1);assert.deepEqual(pass.g.score,[4,10.5]);
});
test('campaign practice protects life, completes a charge and applies the chosen reward',()=>{
  const s=practice('beacon',2);attempt(s,0);assert.equal(s.g.hp,38);assert.equal(s.g.energy,3);
  const c=practice('beacon',3);attempt(c,2);assert.equal(c.g.phase,'reward');
  const r=practice('beacon',4);attempt(r,'rest');assert.equal(r.g.stage,2);assert.equal(r.g.hp,32);
});
