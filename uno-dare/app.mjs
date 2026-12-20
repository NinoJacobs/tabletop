import {colors,labels,dareLists,startRound,playable,callUno,draw,pass,play,resolveDare} from './engine.mjs';
const $=id=>document.getElementById(id);
let g,solo,pack,revealed=false,animating=false,selected=null,timer=0,round=0,message='',arrivals=0,landed=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const seatName=i=>g.players[i],cpu=()=>solo&&g.turn===1;
function el(tag,name,content){const e=document.createElement(tag);if(name)e.className=name;if(content!==undefined)e.textContent=content;return e;}
function names(){
 const old=[...$('names').querySelectorAll('input')].map(x=>x.value);
 const local=$('mode').value==='local';$('count-label').hidden=!local;
 $('names').replaceChildren(...Array.from({length:local?+$('count').value:1},(_,i)=>{
  const label=el('label','',local?'Player '+(i+1):'Your name'),input=el('input');input.maxLength=20;input.placeholder=local?'Player '+(i+1):'You';input.value=old[i]||'';label.append(input);return label;
 }));
}
$('mode').onchange=names;$('count').onchange=names;names();
function fresh(players,scores,starter=0){
 clearTimeout(timer);g=startRound(players,Math.random,scores,starter);round++;selected=null;animating=false;
 revealed=solo&&g.turn===0;arrivals=7;landed=true;message='Round '+round+' · Seven cards each.';render();
}
$('setup-form').onsubmit=e=>{
 e.preventDefault();solo=$('mode').value==='solo';pack=$('pack').value;
 const players=[...$('names').querySelectorAll('input')].map((x,i)=>x.value.trim()||(solo?'You':'Player '+(i+1)));
 if(solo)players.push('Computer');round=0;fresh(players);
};
$('rules').onclick=()=>$('rules-dialog').showModal();
$('reset').onclick=()=>$('reset-dialog').showModal();
$('reset-dialog').onclose=()=>{
 if($('reset-dialog').returnValue!=='reset')return;
 clearTimeout(timer);g=null;selected=null;$('table').hidden=true;$('setup').hidden=false;$('mode').focus();
};
function mark(card){return typeof card.kind==='number'?String(card.kind):{skip:'⊘',reverse:'↻',dare:'!',wild:'✦'}[card.kind];}
function cardNode(card,interactive=false){
 const node=el(interactive?'button':'div','card '+(card.color||'wild'));
 const name=(card.color||'')+' '+(labels[card.kind]||card.kind);
 if(interactive){node.type='button';node.setAttribute('aria-label',name.trim());}else node.setAttribute('aria-label',name.trim());
 node.append(el('span','corner',mark(card)),el('span','face',mark(card)));
 if(labels[card.kind])node.append(el('small','',labels[card.kind]));
 return node;
}
function fly(card,source,then){
 const dest=$('discard').getBoundingClientRect(),from=source?.getBoundingClientRect();
 if(!from||reduced.matches||!Element.prototype.animate){then();return;}
 const ghost=cardNode(card);ghost.classList.add('flight');ghost.setAttribute('aria-hidden','true');
 Object.assign(ghost.style,{top:from.top+'px',left:from.left+'px',width:from.width+'px',height:from.height+'px'});
 document.body.append(ghost);
 const a=ghost.animate([{transform:'translate(0,0) rotate(-9deg) scale(1.04)'},{transform:'translate('+(dest.left-from.left)+'px,'+(dest.top-from.top)+'px) rotate(4deg)'}],{duration:260,easing:'cubic-bezier(.16,1,.3,1)'});
 a.finished.then(()=>{ghost.remove();then();},()=>{ghost.remove();then();});
}
function move(card,wildColor,source){
 if(!g||animating)return;const game=g;animating=true;
 fly(card,source,()=>{
  if(game!==g)return;const old=g.turn,res=play(g,card.id,wildColor);animating=false;if(!res){render();return;}
  message=seatName(old)+' played '+(labels[card.kind]||card.kind)+(res.penalty?' and drew two for missing UNO.':'.');
  if(g.turn!==old)revealed=solo&&g.turn===0;landed=true;arrivals=0;render();
 });
}
function takeTurn(){
 if(!g||animating||g.phase!=='turn')return;
 const src=$('deck'),target=cpu()?$('seats').querySelector('.active'):$('hand');
 if(!reduced.matches&&target&&Element.prototype.animate){
  const origin=src.getBoundingClientRect(),dest=target.getBoundingClientRect();
  const ghost=el('div','card back flight','✦');ghost.setAttribute('aria-hidden','true');
  Object.assign(ghost.style,{top:origin.top+'px',left:origin.left+'px',width:origin.width+'px',height:origin.height+'px'});
  document.body.append(ghost);
  ghost.animate([{opacity:.96,transform:'none'},{opacity:0,transform:'translate('+(dest.left+dest.width/2-origin.left)+'px,'+(dest.top-origin.top)+'px) rotate(15deg) scale(.65)'}],{duration:250,easing:'ease-out'}).finished.then(()=>ghost.remove(),()=>ghost.remove());
 }
 const old=g.turn,cs=draw(g);message=seatName(old)+(cs.length?' drew a card.':' passed; the draw pile was empty.');
 if(old!==g.turn)revealed=solo&&g.turn===0;arrivals=old===g.turn?cs.length:0;render();
}
function answer(complete){
 const old=g.turn;resolveDare(g,complete);
 message=seatName(old)+(complete?' did the dare.':' chose to draw two.');
 revealed=solo&&g.turn===0;arrivals=0;render();
}
function scheduleCpu(){
 clearTimeout(timer);if(!cpu()||animating||g.phase==='won')return;
 const game=g;timer=setTimeout(()=>{
  if(g!==game||!cpu())return;
  if(g.phase==='dare'){answer(false);return;}
  const c=playable(g).find(x=>x.kind!=='wild')||playable(g)[0];
  if(c){if(g.hands[1].length===2)callUno(g);const counts=colors.map(k=>g.hands[1].filter(x=>x.color===k).length);move(c,colors[counts.indexOf(Math.max(...counts))],$('deck'));return;}
  if(g.drawn!==null){pass(g);revealed=true;message='Computer passed.';render();}else takeTurn();
 },640);
}
function render(){
 $('setup').hidden=true;$('table').hidden=false;
 const phase=g.phase,turn=seatName(g.turn),active=phase==='turn'&&revealed&&!cpu(),canDraw=active&&!animating&&g.drawn===null;
 $('turn').textContent=phase==='won'?'Round '+round+' complete':turn+(phase==='dare'?' has a dare':'’s turn');
 $('seats').replaceChildren(...g.players.map((name,i)=>el('div','seat'+(i===g.turn&&phase!=='won'?' active':''),name+' · '+g.hands[i].length+' cards · '+g.scores[i]+' pts')));
 const color=el('span','dot '+g.color);
 $('color').replaceChildren(color,document.createTextNode('Active color: '+g.color+' · '+(g.dir===1?'↻':'↺')));
 const discard=cardNode(g.discard.at(-1));
 if(landed)discard.classList.add('land');$('discard').replaceChildren(discard);landed=false;
 $('status').textContent=message+(active&&g.drawn!==null?' Play the drawn card or pass.':'');
 $('deck').disabled=!canDraw;$('pass').hidden=!active||g.drawn===null;$('uno').hidden=!active||g.hands[g.turn].length!==2;
 $('uno').disabled=g.uno||animating;$('uno').textContent=g.uno?'UNO called!':'Call UNO!';
 $('handoff').hidden=phase!=='turn'||revealed||cpu();$('handoff-copy').textContent='Pass the device to '+turn+'.';
 $('dare').hidden=phase!=='dare';
 if(phase==='dare')$('prompt').textContent=dareLists[pack][g.challenge.index];
 $('done').disabled=cpu();$('draw-two').disabled=cpu();
 $('win').hidden=phase!=='won';
 if(phase==='won'){
  const match=g.scores[g.winner]>=500;
  $('winner').textContent=seatName(g.winner)+(match?' wins the match!':' wins the round!');
  $('points').textContent='Scores: '+g.players.map((n,i)=>n+' '+g.scores[i]).join(' · ');
  $('next').textContent=match?'Start a new match':'Deal next round';
 }
 $('hand-title').textContent=active?turn+'’s hand':'Hand is private';
 const legal=new Set(playable(g).map(c=>c.id));
 $('hand').replaceChildren(...(active?g.hands[g.turn].map((c,i,h)=>{
  const b=cardNode(c,true);b.disabled=!legal.has(c.id)||animating;
  if(i>=h.length-arrivals){b.classList.add('arrive');b.style.animationDelay=Math.min(170,22*(i-h.length+arrivals))+'ms';}
  b.onclick=()=>{if(c.kind==='wild'){selected={c,b};$('wild-dialog').showModal();}else move(c,c.color,b);};return b;
 }):[]));
 if(active)arrivals=0;scheduleCpu();
}
$('reveal').onclick=()=>{revealed=true;arrivals=g.hands[g.turn].length;render();$('hand').querySelector('button:enabled')?.focus();};
$('deck').onclick=takeTurn;
$('pass').onclick=()=>{if(animating)return;const old=g.turn;pass(g);revealed=solo&&g.turn===0;message=seatName(old)+' passed.';render();};
$('uno').onclick=()=>{if(animating)return;callUno(g);render();};
$('done').onclick=()=>answer(true);$('draw-two').onclick=()=>answer(false);
$('next').onclick=()=>{const match=g.scores[g.winner]>=500;if(match)round=0;fresh(g.players,match?g.players.map(()=>0):g.scores,match?0:(g.starter+1)%g.players.length);};
for(const color of colors){const b=el('button',color,color[0].toUpperCase()+color.slice(1));b.type='button';b.onclick=()=>{const s=selected;selected=null;$('wild-dialog').close();if(s)move(s.c,color,s.b);};$('palette').append(b);}
$('wild-dialog').addEventListener('close',()=>{selected=null;});
