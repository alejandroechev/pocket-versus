import {roll,shuffle,log} from './random.js';
// Original campaign: deliver charge to four beacons guarded by signal drones.
export const cards={
  pulse:['Pulso',1,5,0,1,'5 daño · 1 carga'],screen:['Pantalla',1,0,6,0,'6 escudo'],
  spark:['Chispa',0,2,0,1,'2 daño · 1 carga'],relay:['Relé',1,0,2,3,'2 escudo · 3 cargas'],
  arc:['Arco',2,12,0,0,'12 daño'],shell:['Cúpula',2,0,12,1,'12 escudo · 1 carga'],
  echo:['Eco',1,3,2,1,'3 daño · 2 escudo · roba 1'],surge:['Sobrecarga',2,7,0,2,'7 daño · 2 cargas'],
  lens:['Lente',1,1,0,0,'1 daño · roba 2'],patch:['Reparación',1,0,3,0,'3 escudo · recupera 3 de vida']
};
const guards=['Vigía de sal','Centinela de niebla','Guardián de cobre','Faro errante'];
function draw(g,n){while(n--){if(!g.stock.length)g.stock=shuffle(g,g.bin.splice(0));if(!g.stock.length)break;g.hand.push(g.stock.pop());}}
function intent(g){
  const attack=4+g.stage+roll(g,4);
  if(g.cycle%4===0)return {hit:attack+3,guard:0,name:'Descarga'};
  if(g.enemy<g.maxEnemy/2&&g.cycle%2===0)return {hit:attack-2,guard:4+g.stage,name:'Blindaje'};
  return {hit:attack,guard:0,name:'Barrido'};
}
function battle(g){
  g.maxEnemy=14+g.stage*7;g.enemy=g.maxEnemy;g.name=guards[g.stage-1];g.armor=0;g.block=0;g.charge=0;
  g.stock=shuffle(g,g.deck.slice());g.hand=[];g.bin=[];g.energy=3;g.cycle=1;g.phase='combat';g.intent=intent(g);draw(g,5);
}
export function beaconGame(seed){const g={mode:'beacon',rng:seed,stage:1,hp:38,maxHp:38,deck:['pulse','pulse','pulse','pulse','screen','screen','screen','relay','spark','arc'],status:'playing',log:[]};battle(g);return g;}
function clear(g){
  log(g,`Baliza ${g.stage} encendida.`);
  if(g.stage===4){g.status='won';g.phase='end';return;}
  g.phase='reward';g.offers=shuffle(g,Object.keys(cards)).slice(0,3);
}
export function playCard(g,i){
  if(g.status!=='playing'||g.phase!=='combat'||!Number.isInteger(i)||i<0||i>=g.hand.length)return false;
  const id=g.hand[i],[name,cost,damage,shield,charge]=cards[id];if(cost>g.energy)return false;
  g.energy-=cost;g.hand.splice(i,1);const absorbed=Math.min(g.armor,damage);g.armor-=absorbed;g.enemy=Math.max(0,g.enemy-damage+absorbed);
  g.block+=shield;g.charge+=charge;if(id==='patch')g.hp=Math.min(g.maxHp,g.hp+3);
  if(id==='echo'||id==='lens')draw(g,id==='echo'?1:2);
  g.bin.push(id);log(g,`${name} · ${cards[id][5]}`);
  if(!g.enemy||g.charge>=8+g.stage)clear(g);return true;
}
export function endTurn(g){
  if(g.phase!=='combat'||g.status!=='playing')return false;
  const loss=Math.max(0,g.intent.hit-g.block);g.hp=Math.max(0,g.hp-loss);g.armor=g.intent.guard;
  log(g,`${g.name}: ${g.intent.name} · pierdes ${loss} de vida.`);
  if(!g.hp){g.status='lost';g.phase='end';return true;}
  g.bin.push(...g.hand.splice(0));g.block=0;g.energy=3;g.cycle++;g.intent=intent(g);draw(g,5);return true;
}
export function reward(g,id){
  if(g.phase!=='reward'||(id!=='rest'&&!g.offers.includes(id)))return false;
  if(id==='rest')g.hp=Math.min(g.maxHp,g.hp+10);else{g.deck.push(id);g.hp=Math.min(g.maxHp,g.hp+3);}
  g.stage++;g.offers=[];battle(g);return true;
}
