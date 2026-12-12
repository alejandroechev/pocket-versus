import {cribGame,discard,peg,face,handPoints} from './crib.js';
import {goGame,goMove} from './go.js';
import {beaconGame,playCard,endTurn,reward,cards} from './beacon.js';

const coord=i=>'ABCDEFGHJ'[i%9]+(9-(i/9|0));
function cribSetup(){
  const g=cribGame(3);g.dealer=0;
  g.hands=[[4,5,6,8,12,25],[9,22,35,48,1,2]];g.cut=20;return g;
}
function pegSetup(){
  const g=cribSetup();discard(g,[12,25]);
  // Script a legal ten-point lead; the lesson is independent of CPU policy.
  peg(g,1,g.hands[1].find(c=>c%13===9));return g;
}
function stones(black,white){
  const g=goGame(1);black.forEach(i=>g.board[i]=1);white.forEach(i=>g.board[i]=2);
  g.history=[g.board.join('')];return g;
}
function encounter(){
  const g=beaconGame(7);g.hand=['pulse','screen','relay','spark'];g.intent={name:'Barrido',hit:6,guard:0};return g;
}
const answers=(...texts)=>texts.map((text,i)=>[i,text]);
export const lessons={
  crib:[
    {title:'Elige la cuna',why:'Recibes seis cartas y conservas cuatro. Esta vez repartes tú: los dos reyes pueden darte puntos en tu propia cuna. Toca ambos para conservar la escalera 5–6–7.',init:cribSetup,
      options:g=>g.hands[0].map(c=>[c,face(c)]),accept:(g,k,s)=>{
        if(![12,25].includes(k))return false;
        if(s.picks.includes(k)){s.picks=[];return 'partial';}
        s.picks.push(k);return s.picks.length===1?'partial':discard(g,s.picks);
      },hint:'Busca K♠ y K♥. La cuna pertenece a quien reparte, no siempre a ti.',done:'Has apartado una pareja. En una partida normal, confirma con «A la cuna». Después se descubre el corte y empieza quien no reparte.'},
    {title:'Llega a quince',why:'La máquina abre con un diez. Las figuras también valen 10 y el as vale 1. Juega la carta que deja la cuenta exactamente en 15.',init:pegSetup,
      options:g=>g.hands[0].map(c=>[c,face(c)]),accept:(g,k)=>k===4&&peg(g,0,k),hint:'La cuenta va en 10. Te faltan 5.',done:'¡Dos puntos por el 15! En la cuenta también puntúan parejas y escaleras. No puedes superar 31: si no puedes jugar, el pase es automático.'},
    {title:'Cuenta tu mano',why:'Al terminar la cuenta, cada mano vuelve a puntuarse con el corte. Aquí tienes 5♠, 6♠, 7♠ y 9♠; el corte es 8♥. ¿Cuántas cartas forman la escalera más larga?',init:pegSetup,
      options:()=>answers('Tres','Cuatro','Cinco'),accept:(_,k)=>k===2,hint:'El corte vale para ambos jugadores. Ordena los valores del 5 al 9.',done:g=>`La escalera vale 5. Con los dos quinces y el color de cuatro cartas, tu mano suma ${handPoints(g.hands[0],g.cut)} puntos. Primero cuenta quien no repartió, luego quien repartió y por último su cuna. Gana quien llegue antes a 121.`}
  ],
  go:[
    {title:'Coloca tu primera piedra',why:'Juegas con negras. Toca E5, en el centro. Una piedra se coloca en una intersección vacía y no se desplaza.',init:goGame,
      options:()=>[],accept:(g,k)=>k===40&&goMove(g,k),hint:'Busca el punto destacado en el centro.',target:40,done:'Tu piedra tiene cuatro libertades: los puntos vacíos a sus lados. Las diagonales no cuentan.'},
    {title:'Captura una piedra',why:'Nueva posición de práctica: la blanca de E5 está rodeada por tres negras. Ocupa su única libertad en E4, justo debajo.',init:()=>stones([39,31,41],[40]),
      options:()=>[],accept:(g,k)=>k===49&&goMove(g,k),hint:'Ocupa el punto vacío debajo de la piedra blanca.',target:49,done:'La piedra blanca desapareció porque perdió su última libertad. Las piedras del mismo color conectadas por los lados comparten sus libertades.'},
    {title:'Salva tu grupo',why:'Ahora la negra de E5 está amenazada por tres blancas. Extiende hacia E4 antes de que tu rival cierre esa salida.',init:()=>stones([40],[39,31,41]),
      options:()=>[],accept:(g,k)=>k===49&&goMove(g,k),hint:'Conecta otra piedra negra por el lado libre.',target:49,done:'Las dos negras forman un grupo con nuevas salidas. No se permite una jugada suicida ni recrear una posición anterior.'},
    {title:'Termina y cuenta',why:'Ejemplo final: ambos bandos han cerrado sus zonas. Blancas ya pasó. Pasa tú para terminar y ver el resultado.',init:()=>{const g=stones([1,9,10],[70,71,79]);g.turn=2;goMove(g,-1);return g;},
      options:()=>[[-1,'Pasar turno']],accept:(g,k)=>k===-1&&goMove(g,k),done:g=>`Dos pases seguidos terminan la partida. Se suman piedras y territorio; blancas recibe 6,5 extra. Aquí: negras ${g.score[0]}, blancas ${g.score[1]}. Captura los grupos muertos antes de pasar.`}
  ],
  beacon:[
    {title:'Lee la intención',why:'El guardián anuncia Barrido: 6 de daño. Tienes 3 de energía. Juega Pantalla para protegerte antes de terminar el turno.',init:encounter,
      options:g=>g.hand.map((id,i)=>[i,`${cards[id][0]} · ${cards[id][1]} ⚡`]),accept:(g,k)=>g.hand[k]==='screen'&&playCard(g,k),hint:'Pantalla cuesta 1 y concede 6 de escudo.',done:'Has ganado 6 de escudo y quedan 2 de energía. El escudo protege hasta el próximo ataque.'},
    {title:'Gasta energía y ataca',why:'Sigues protegido. Juega Pulso: además de dañar al guardián, empezarás a cargar la baliza.',init:()=>{const g=encounter();playCard(g,1);return g;},
      options:g=>g.hand.map((id,i)=>[i,cards[id][0]]),accept:(g,k)=>g.hand[k]==='pulse'&&playCard(g,k),hint:'Busca Pulso en tu mano.',done:'Pulso inflige 5 de daño y suma 1 de carga. Puedes ganar por daño o completando la carga, sin necesidad de derrotar al guardián.'},
    {title:'Deja actuar al rival',why:'Tu escudo cubre los 6 de daño anunciados. Termina el turno para ver cómo se resuelve.',init:()=>{const g=encounter();playCard(g,1);playCard(g,0);return g;},
      options:()=>[[0,'Terminar turno']],accept:g=>endTurn(g),done:'No perdiste vida. Se descartó la mano anterior y recuperaste 3 de energía. Mira la nueva intención antes de elegir cartas.'},
    {title:'Enciende la baliza',why:'Más adelante en el encuentro: tienes 6 de las 9 cargas necesarias. Juega Relé para completar la primera baliza.',init:()=>{const g=encounter();g.charge=6;return g;},
      options:g=>g.hand.map((id,i)=>[i,cards[id][0]]),accept:(g,k)=>g.hand[k]==='relay'&&playCard(g,k),hint:'Relé aporta las tres cargas que faltan.',done:'¡Baliza encendida! Entre encuentros puedes ampliar el mazo o recuperar más vida sin añadir cartas.'},
    {title:'Prepara el próximo encuentro',why:'Elige una carta para añadir a tu mazo y recuperar 3 de vida, o repara 10 de vida sin añadir cartas. Cualquier decisión es válida.',init:()=>{const g=encounter();g.hp=22;g.charge=6;playCard(g,2);return g;},
      options:g=>[...g.offers.map(id=>[id,`${cards[id][0]} · ${cards[id][5]}`]),['rest','Reparar +10 vida']],accept:(g,k)=>reward(g,k),done:g=>`Llegas a la segunda baliza con ${g.hp} de vida y ${g.deck.length} cartas. Enciende las cuatro antes de quedarte sin vida.`}
  ]
};
export function practice(mode,index=0){
  const step=lessons[mode][index];return {mode,index,g:step.init(1),picks:[],complete:false,message:''};
}
export function attempt(s,k){
  if(s.complete)return;
  const step=lessons[s.mode][s.index],ok=step.accept(s.g,k,s);
  if(ok==='partial'){s.message=s.picks.length?'Bien. Toca el otro rey.':'Selección anulada.';return;}
  s.complete=!!ok;s.message=ok?(typeof step.done==='function'?step.done(s.g):step.done):step.hint||'Prueba la acción indicada.';
}
export function practiceBoard(s){
  const g=s.g;
  if(s.mode==='crib')return g.phase==='discard'?`Tu mano: ${g.hands[0].map(face).join(' · ')}`:`Cuenta: ${g.count} · Corte: ${face(g.cut)} · Puntos: tú ${g.score[0]}, máquina ${g.score[1]}`;
  if(s.mode==='go')return `Negras: tú · Última jugada: ${g.last<0?'pase o inicio':coord(g.last)}`;
  return `Vida ${g.hp} · Energía ${g.energy} · Escudo ${g.block} · Carga ${g.charge}/${8+g.stage} · Guardián ${g.enemy} · Intención: ${g.intent.name} (${g.intent.hit})`;
}
