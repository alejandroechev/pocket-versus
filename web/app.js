import {cribGame,dealCrib,discard,peg,cpuPeg,available,face,suit} from './crib.js';
import {goGame,goMove,cpuGo} from './go.js';
import {beaconGame,cards,playCard,endTurn,reward} from './beacon.js';
import {lessons,practice,attempt,practiceBoard} from './tutorial.js';
const games={
  crib:['Cribbage','♣','Mesa de cartas',cribGame,'Gana quien llegue primero a 121 puntos. Aparta dos de tus seis cartas para la cuna de quien reparte. En la cuenta, alterna cartas sin superar 31 (las figuras valen 10 y el as 1). Se anotan 15, 31, parejas, tríos, cuartetos, escaleras y última carta. Los pases son automáticos. Después puntúan la mano de quien no reparte, la otra mano y la cuna, junto al corte: combina quince, parejas, escaleras, color y jota del palo del corte. El reparto se alterna.'],
  go:['Go · 9×9','●','Piedra y territorio',goGame,'Juegas con negras. Toca una intersección vacía. Las piedras del mismo color conectadas por los lados forman un grupo; si pierde su última libertad (punto vacío vecino), se captura. No se permite el suicidio ni repetir una posición anterior. Para terminar, ambos jugadores deben pasar seguidos. Captura los grupos muertos antes de pasar: se cuenta el tablero tal como queda. Cada piedra y cada punto vacío rodeado solo por tu color valen uno. Blancas reciben 6,5 puntos adicionales.'],
  beacon:['Las cuatro balizas','✦','Expedición de cartas',beaconGame,'Enciende cuatro balizas antes de perder toda tu vida. Cada carta cuesta energía (⚡). Gana cada encuentro agotando la vida del guardián o llenando la carga de la baliza. Ves la intención de la máquina antes de actuar. El escudo dura hasta su ataque. Al terminar el turno descartas tu mano, recuperas tres de energía y robas cinco cartas; el descarte se baraja cuando hace falta. Tras cada victoria elige una carta para tu mazo o repara tu nave.']
};
const $=id=>document.getElementById(id),key='versus-games-v1',seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
let data;try{data=JSON.parse(localStorage.getItem(key));}catch{}
if(!games[data?.mode]||!data?.games)data={mode:'crib',games:{}};
const game=()=>data.games[data.mode];if(!game())data.games[data.mode]=games[data.mode][3](seed());
let selected=[],notice='',timer=null,storageOK=true;
let training=null;
function save(){try{localStorage.setItem(key,JSON.stringify(data));storageOK=true;}catch{storageOK=false;}}
function el(tag,cls='',text=''){const e=document.createElement(tag);e.className=cls;e.textContent=text;return e;}
function button(text,fn,cls=''){const b=el('button',cls,text);b.type='button';b.onclick=fn;return b;}
function panel(parent,title){const p=el('section','panel');if(title)p.append(el('h3','',title));parent.append(p);return p;}
function card(c,fn){return button(face(c),fn,'card'+([1,2].includes(suit(c))?' red':''));}
function sheet(title){$('caption').textContent=title;$('contents').replaceChildren();if(!$('sheet').open)$('sheet').showModal();return $('contents');}
function update(){save();render();schedule();}
function schedule(){
  clearTimeout(timer);const g=game();if(g.status!=='playing')return;
  const cpu=g.mode==='go'?g.turn===2:g.mode==='crib'&&g.phase==='peg'&&g.turn===1;
  if(cpu)timer=setTimeout(()=>{if(game()!==g)return;g.mode==='go'?cpuGo(g):cpuPeg(g);update();},450);
}
function switchTo(k,fresh){clearTimeout(timer);if(fresh||!data.games[k])data.games[k]=games[k][3](seed());
  data.mode=k;selected=[];notice='';$('sheet').close();window.scrollTo(0,0);update();}
$('library').onclick=()=>{const c=sheet('Sala de juegos');for(const [k,[name,icon,desc]] of Object.entries(games)){
  const b=button('',()=>switchTo(k,false),'choice');b.append(el('b','',icon),name,el('small','',`${desc} · ${data.games[k]?'Volver':'Empezar'}`));c.append(b);}};
$('help').onclick=()=>sheet(`Reglas · ${games[data.mode][0]}`).append(el('p','',games[data.mode][4]));
$('log').onclick=()=>{const c=sheet('Últimas jugadas');for(const msg of game().log.slice().reverse())c.append(el('p','',msg));if(!c.children.length)c.append(el('p','','Aún no hay jugadas.'));};
$('close').onclick=()=>$('sheet').close();
$('tutorial').onclick=()=>{clearTimeout(timer);training=practice(data.mode);tutorialView();};
$('sheet').addEventListener('close',()=>{if(training){training=null;schedule();}});
function tutorialView(){
  const s=training,steps=lessons[s.mode],step=steps[s.index],c=sheet(`Tutorial · ${games[s.mode][0]}`);
  const respond=k=>{attempt(s,k);tutorialView();};
  c.append(el('small','tag',`PRÁCTICA · PASO ${s.index+1} DE ${steps.length}`),el('h3','',step.title),el('p','',step.why),el('p','panel',practiceBoard(s)));
  if(s.mode==='go'){
    const board=el('div','goban');c.append(board);
    s.g.board.forEach((v,i)=>{
      const b=button('',()=>respond(i),`point${v?' stone':''}${v===2?' white':''}${i===s.g.last?' last':''}`);
      if(i===step.target&&!s.complete)b.classList.add('guide-point');
      b.disabled=s.complete||!!v||step.target===undefined;b.setAttribute('aria-label',`${'ABCDEFGHJ'[i%9]}${9-(i/9|0)}: ${['vacío','negra','blanca'][v]}`);board.append(b);
    });
  }
  if(!s.complete){
    const row=el('div','row');for(const [k,text] of step.options(s.g)){
      const b=button(text,()=>respond(k));if(s.picks.includes(k))b.setAttribute('aria-pressed','true');row.append(b);
    }c.append(row);
  }
  const msg=el('p','tutorial-feedback',s.message);msg.setAttribute('role','status');c.append(msg);
  const nav=el('div','row');
  if(s.index)nav.append(button('Anterior',()=>{training=practice(s.mode,s.index-1);tutorialView();$('sheet').scrollTop=0;}));
  if(s.complete)nav.append(s.index+1<steps.length?button('Siguiente',()=>{training=practice(s.mode,s.index+1);tutorialView();$('sheet').scrollTop=0;},'primary'):button('Volver a mi partida',()=>$('sheet').close(),'primary'));
  c.append(nav);
}
$('new').onclick=()=>sheet('¿Nueva partida?').append(el('p','',`Se reemplazará solo tu partida de ${games[data.mode][0]}.`),button('Empezar de nuevo',()=>switchTo(data.mode,true),'primary'));
function cribView(g,t){
  const scores=panel(t,'Marcador');scores.append(el('p','metric',`Tú ${g.score[0]}  ·  Máquina ${g.score[1]}`),el('small','',`Mano ${g.round} · Cuna: ${g.dealer?'máquina':'tuya'} · Meta: 121`));
  if(g.phase==='summary'||g.phase==='end'){
    const p=panel(t,'Recuento');p.append(el('p','',`Corte: ${face(g.cut)}`));
    for(const s of g.summary)p.append(el('p','',s));if(g.phase==='summary')p.append(button('Siguiente mano',()=>{g.dealer=1-g.dealer;dealCrib(g);update();},'primary'));return;
  }
  if(g.phase==='peg'){const p=panel(t,`Cuenta: ${g.count} / 31`);p.append(el('p','',g.seq.map(face).join('  ·  ')||'Nueva serie'),el('small','',`Corte: ${face(g.cut)} · Cartas de la máquina: ${4-g.played[1].length}`));}
  const p=panel(t,g.phase==='discard'?'Aparta dos cartas':'Tu mano'),h=el('div','hand');p.append(h);
  for(const c of g.hands[0]){
    if(g.phase==='peg'&&g.played[0].includes(c))continue;
    const b=card(c,()=>{if(g.phase==='discard'){if(selected.includes(c))selected=selected.filter(x=>x!==c);else if(selected.length<2)selected.push(c);render();}
      else if(peg(g,0,c))update();});
    if(selected.includes(c))b.classList.add('pick');if(g.phase==='discard')b.setAttribute('aria-pressed',String(selected.includes(c)));
    else b.disabled=g.turn!==0||!available(g,0).includes(c);h.append(b);
  }
  if(g.phase==='discard'){const b=button(`A la cuna · ${selected.length}/2`,()=>{if(discard(g,selected)){selected=[];update();}},'primary');b.disabled=selected.length!==2;p.append(b);}
}
function goView(g,t){
  t.append(el('small','','● Tú: negras   ○ Máquina: blancas · Komi 6,5'));
  const grid=el('div','goban');grid.setAttribute('role','group');grid.setAttribute('aria-label','Tablero de go');t.append(grid);
  for(let i=0;i<81;i++){const p=g.board[i],b=button('',()=>{if(!goMove(g,i)){notice='Jugada no válida: suicidio o posición repetida.';render();return;}notice='';update();},`point${p?' stone':''}${p===2?' white':''}${i===g.last?' last':''}`);
    b.disabled=!!p||g.turn!==1||g.status!=='playing';b.setAttribute('aria-label',`${'ABCDEFGHJ'[i%9]}${9-(i/9|0)}: ${['vacío','negra','blanca'][p]}`);grid.append(b);}
  if(g.score)t.append(el('p','metric',`Área · Tú ${g.score[0]} : Máquina ${g.score[1]}`));
  else{const b=button('Pasar turno',()=>{notice='';goMove(g,-1);update();});b.disabled=g.turn!==1;t.append(b);}
}
function beaconView(g,t){
  const p=panel(t,`Baliza ${g.stage} de 4 · ${g.name}`);p.append(el('p','metric',`Vida ${g.hp}/${g.maxHp}  ·  Energía ${g.energy}/3`),el('p','',`Escudo ${g.block}  ·  Carga ${g.charge}/${8+g.stage}`),el('p','cpu',`Guardián ${g.enemy}/${g.maxEnemy}  ·  Blindaje ${g.armor}`));
  if(g.status!=='playing')return;
  if(g.phase==='reward'){const r=panel(t,'Elige una mejora');for(const id of g.offers){const b=button('',()=>{reward(g,id);update();},'choice');b.append(el('b','',cards[id][0]),el('small','',`${cards[id][1]} ⚡ · ${cards[id][5]} · +3 vida`));r.append(b);}
    r.append(button('Reparar +10 vida (sin carta)',()=>{reward(g,'rest');update();}));return;}
  p.append(el('p','',`Próximo ataque: ${g.intent.name} (${g.intent.hit} daño${g.intent.guard?`, ${g.intent.guard} blindaje`:''}).`));
  const h=panel(t,'Tu mano'),row=el('div','row');h.append(row);
  g.hand.forEach((id,i)=>{const [name,cost,,,,desc]=cards[id];const b=button('',()=>{if(playCard(g,i))update();},'spell');
    b.append(el('b','',`${name} · ${cost} ⚡`),el('small','',desc));b.disabled=g.energy<cost;row.append(b);});
  t.append(button('Terminar turno',()=>{endTurn(g);update();},'primary'),el('p','',`Mazo: ${g.stock.length} · Descarte: ${g.bin.length}`));
}
function render(){
  const g=game(),[name,icon,series]=games[data.mode];document.body.className=data.mode+(g.status==='playing'?'':' end');
  $('title').textContent=icon+' '+name;$('kicker').textContent=series.toUpperCase()+' / CONTRA LA MÁQUINA';
  const turn=g.mode==='crib'?(g.phase==='discard'?'Elige dos cartas para la cuna.':g.phase==='summary'?'Mano completada.':g.turn?'Juega la máquina…':'Tu turno.'):g.mode==='go'?(g.turn===1?'Tu turno.':'Juega la máquina…'):g.phase==='reward'?'¡Baliza encendida!':'Tu turno.';
  $('status').textContent=!storageOK?'No se pudo guardar la partida.':g.status==='won'?'★ ¡Ganaste!':g.status==='lost'?'Partida terminada · ganó la máquina.':notice||turn;
  const t=$('table');t.replaceChildren();({go:goView,crib:cribView,beacon:beaconView})[g.mode](g,t);
  if(g.log.length)t.append(el('small','',g.log.at(-1)));
}
update();
