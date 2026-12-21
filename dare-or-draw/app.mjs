import {colors,labels,dareLists,startRound,playable,callLast,draw,pass,play,resolveDare} from './engine.mjs?v=darelife1';
import {ROOM_API} from './config.mjs?v=darelife1';
const $=id=>document.getElementById(id);
let g,solo,pack,revealed=false,animating=false,selected=null,timer=0,round=0,message='',arrivals=0,landed=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const seatName=i=>g.players[i],cpu=()=>solo&&g.turn===1;
function el(tag,name,content){const e=document.createElement(tag);if(name)e.className=name;if(content!==undefined)e.textContent=content;return e;}
function names(){
 const old=[...$('names').querySelectorAll('input')].map(x=>x.value);
 const local=$('mode').value==='local', room=$('mode').value==='online';$('count-label').hidden=!local;$('pack-label').hidden=room&&!!inviteRoom;
 $('setup-submit').textContent=room?(inviteRoom?'Join room ↗':'Create room ↗'):'Deal the cards ↗';
 $('setup-note').textContent=room?'Everyone joins on their own phone. Only you can see your cards.':'Play on this device. You can always draw two instead of doing a dare.';
 $('join-label').hidden=!room||!inviteRoom;$('join-label').textContent=room&&inviteRoom?'Join the table from your invite.':'';
 $('names').replaceChildren(...Array.from({length:local?+$('count').value:1},(_,i)=>{
  const label=el('label','',local?'Player '+(i+1):'Your name'),input=el('input');input.maxLength=20;input.placeholder=local?'Player '+(i+1):'You';input.value=old[i]||'';label.append(input);return label;
 }));
}
$('mode').onchange=names;$('count').onchange=names;
function fresh(players,scores,starter=0){
 $('reset').textContent='New table';clearTimeout(timer);g=startRound(players,Math.random,scores,starter);round++;selected=null;animating=false;
 revealed=solo&&g.turn===0;arrivals=7;landed=true;message='Round '+round+' · Seven cards each.';render();
}
$('setup-form').onsubmit=e=>{
 e.preventDefault();if($('mode').value==='online'){startOnline($('names').querySelector('input').value);return;}solo=$('mode').value==='solo';pack=$('pack').value;
 const players=[...$('names').querySelectorAll('input')].map((x,i)=>x.value.trim()||(solo?'You':'Player '+(i+1)));
 if(solo)players.push('Computer');round=0;fresh(players);
};
$('rules').onclick=()=>$('rules-dialog').showModal();
$('reset').onclick=()=>{
 const dialog=$('reset-dialog');
 dialog.querySelector('h2').textContent=online?'Leave this room?':'Start a new table?';
 dialog.querySelector('p:not(.eyebrow)').textContent=online?'Your seat is saved. You can rejoin on this browser.':'This ends the current match.';
 dialog.querySelector('[value="reset"]').textContent=online?'Leave room':'New table';
 dialog.returnValue='';dialog.showModal();
};
$('reset-dialog').onclose=()=>{
 if($('reset-dialog').returnValue!=='reset')return;
 if(online){exitRoom('leave');return;}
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
 if(online){sendMove('play',{card:card.id,color:wildColor},source);return;}
 if(!g||animating)return;const game=g;animating=true;
 fly(card,source,()=>{
  if(game!==g)return;const old=g.turn,res=play(g,card.id,wildColor);animating=false;if(!res){render();return;}
  message=seatName(old)+' played '+(labels[card.kind]||card.kind)+(res.penalty?' and drew two for missing Last Card.':'.');
  if(g.turn!==old)revealed=solo&&g.turn===0;landed=true;arrivals=0;render();
 });
}
function drawFlight(target){
 const src=$('deck');
 if(!reduced.matches&&target&&Element.prototype.animate){
  const origin=src.getBoundingClientRect(),dest=target.getBoundingClientRect();
  const ghost=el('div','card back flight','✦');ghost.setAttribute('aria-hidden','true');
  Object.assign(ghost.style,{top:origin.top+'px',left:origin.left+'px',width:origin.width+'px',height:origin.height+'px'});
  document.body.append(ghost);
  ghost.animate([{opacity:.96,transform:'none'},{opacity:0,transform:'translate('+(dest.left+dest.width/2-origin.left)+'px,'+(dest.top-origin.top)+'px) rotate(15deg) scale(.65)'}],{duration:250,easing:'ease-out'}).finished.then(()=>ghost.remove(),()=>ghost.remove());
 }
}
function takeTurn(){
 if(online){sendMove('draw');return;}
 if(!g||animating||g.phase!=='turn')return;
 drawFlight(cpu()?$('seats').querySelector('.active'):$('hand'));
 const old=g.turn,cs=draw(g);message=seatName(old)+(cs.length?' drew a card.':' passed; the draw pile was empty.');
 if(old!==g.turn)revealed=solo&&g.turn===0;arrivals=old===g.turn?cs.length:0;render();
}
function answer(complete){
 if(online){sendMove('dare',{complete});return;}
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
  if(c){if(g.hands[1].length===2)callLast(g);const counts=colors.map(k=>g.hands[1].filter(x=>x.color===k).length);move(c,colors[counts.indexOf(Math.max(...counts))],$('deck'));return;}
  if(g.drawn!==null){pass(g);revealed=true;message='Computer passed.';render();}else takeTurn();
 },640);
}
function render(){
 $('setup').hidden=true;$('table').hidden=false;
 const phase=g.phase,turn=seatName(g.turn),me=online?.view.seat,mine=!online||me===g.turn,active=phase==='turn'&&revealed&&!cpu()&&mine,canDraw=active&&!animating&&g.drawn===null;
 const shown=online?g.hands[me]:active?g.hands[g.turn]:[];
 $('turn').textContent=phase==='won'?'Round '+round+' complete':turn+(phase==='dare'?' has a dare':'’s turn');
 $('seats').replaceChildren(...g.players.map((name,i)=>seatNode(name+(i===me?' (you)':'')+' · '+g.hands[i].length+' cards · '+g.scores[i]+' pts',i===g.turn&&phase!=='won'))); updatePresence();
 const color=el('span','dot '+g.color);
 $('color').replaceChildren(color,document.createTextNode('Active color: '+g.color+' · '+(g.dir===1?'↻':'↺')));
 const discard=cardNode(g.discard.at(-1));
 if(landed)discard.classList.add('land');$('discard').replaceChildren(discard);landed=false;
 $('status').textContent=message+(active&&g.drawn!==null?' Play the drawn card or pass.':'');
 $('deck').disabled=!canDraw;$('pass').hidden=!active||g.drawn===null;$('last-card').hidden=!active||g.hands[g.turn].length!==2;
 $('last-card').disabled=g.last||animating;$('last-card').textContent=g.last?'Last Card called!':'Last Card!';
 $('handoff').hidden=phase!=='turn'||revealed||cpu();$('handoff-copy').textContent='Pass the device to '+turn+'.';
 $('dare').hidden=phase!=='dare';
 if(phase==='dare')$('prompt').textContent=dareLists[pack][g.challenge.index];
 $('done').hidden=!mine;$('draw-two').hidden=!mine;$('done').disabled=cpu();$('draw-two').disabled=cpu();
 $('win').hidden=phase!=='won';$('next').hidden=!!online&&me!==0;
 if(phase==='won'){
  const match=g.scores[g.winner]>=500;
  $('winner').textContent=seatName(g.winner)+(match?' wins the match!':' wins the round!');
  $('points').textContent='Scores: '+g.players.map((n,i)=>n+' '+g.scores[i]).join(' · ');
  $('next').textContent=match?'Start a new match':'Deal next round';
 }
 $('hand-title').textContent=online?'Your hand':active?turn+'’s hand':'Hand is private';
 const legal=new Set(active?playable(g).map(c=>c.id):[]);
 $('hand').replaceChildren(...shown.map((c,i,h)=>{
  const b=cardNode(c,true);b.disabled=!legal.has(c.id)||animating;
  if(i>=h.length-arrivals){b.classList.add('arrive');b.style.animationDelay=Math.min(170,22*(i-h.length+arrivals))+'ms';}
  b.onclick=()=>{if(c.kind==='wild'){selected={c,b};$('wild-dialog').showModal();}else move(c,c.color,b);};return b;
 }));
 if(online||active)arrivals=0;scheduleCpu();
}
$('reveal').onclick=()=>{revealed=true;arrivals=g.hands[g.turn].length;render();$('hand').querySelector('button:enabled')?.focus();};
$('deck').onclick=takeTurn;
$('pass').onclick=()=>{if(online){sendMove('pass');return;}if(animating)return;const old=g.turn;pass(g);revealed=solo&&g.turn===0;message=seatName(old)+' passed.';render();};
$('last-card').onclick=()=>{if(online){sendMove('last');return;}if(animating)return;callLast(g);render();};
$('done').onclick=()=>answer(true);$('draw-two').onclick=()=>answer(false);
$('next').onclick=()=>{if(online){sendMove('next');return;}const match=g.scores[g.winner]>=500;if(match)round=0;fresh(g.players,match?g.players.map(()=>0):g.scores,match?0:(g.starter+1)%g.players.length);};
for(const color of colors){const b=el('button',color,color[0].toUpperCase()+color.slice(1));b.type='button';b.onclick=()=>{const s=selected;selected=null;$('wild-dialog').close();if(s)move(s.c,color,s.b);};$('palette').append(b);}
$('wild-dialog').addEventListener('close',()=>{selected=null;});

let online=null, departed=null, pollTimer=0, submitting=false;
const candidate=new URLSearchParams(location.search).get('room');
let inviteRoom=/^[0-9a-f]{16}$/.test(candidate||'')?candidate:null;
const linkFor=room=>{const url=new URL(location.pathname,location.origin);url.searchParams.set('room',room);return url.href;};
function connection(text){$('sync').textContent=text;$('invite-note').textContent=text;}
function seatNode(name,active=false){
 const node=el('div','seat'+(active?' active':''),name);
 node.append(el('span','seat-presence'));return node;
}
function updatePresence(){
 if(!online?.presence)return;
 for(const id of ['lobby-seats','seats'])Array.from($(id).children).forEach((seat,i)=>{
  const badge=seat.querySelector('.seat-presence'), state=online.presence[i];
  if(!badge||!state)return;
  const label=state==='left'?' · Left':state==='offline'?' · Offline':'';
  if(badge.textContent!==label)badge.textContent=label;
  seat.classList.toggle('seat-away',state!=='online');
 });
}
function leaveOnline(){
 clearTimeout(pollTimer);online=null;inviteRoom=null;history.replaceState(null,'',location.pathname);
 g=null;$('lobby').hidden=true;$('online-bar').hidden=true;$('table').hidden=true;$('setup').hidden=false;
 $('room-exit').hidden=true;$('mode').disabled=false;names();$('mode').focus();
}
function showExit(ended,s){
 departed=ended?null:s;
 if(ended&&s)try{localStorage.removeItem('dare-seat:'+s.room);}catch{}
 leaveOnline();
 for(const id of ['wild-dialog','reset-dialog','end-dialog'])if($(id).open)$(id).close('cancel');
 $('setup').hidden=true;$('room-exit').hidden=false;$('rejoin-room').hidden=ended;
 $('exit-title').textContent=ended?'Game ended':'You left the room';
 $('exit-detail').textContent=ended?'The host ended the game for everyone.':'Your seat is saved. Rejoin on this browser to continue.';
 $('exit-title').focus();
}
async function exitRoom(which){
 const s=online;if(!s?.view||s.busy)return;
 s.busy=true;clearTimeout(pollTimer);
 try{
  if(s.inFlight)await s.inFlight.catch(()=>{});
  if(online!==s)return;
  await request('/rooms/'+s.room+'/'+which,{},s.token);
  if(online===s)showExit(which==='end',s);
 }catch(e){
  if(online!==s)return;
  if(e.status===410){showExit(true,s);return;}
  connection(e.status?e.message:'Could not reach the room. Try again.');
 }finally{if(s===online){s.busy=false;schedulePoll();}}
}
async function request(path,data,token){
 const headers={'Content-Type':'application/json'};
 if(token)headers.Authorization='Bearer '+token;
 const response=await fetch(ROOM_API+path,{method:'POST',headers,body:JSON.stringify(data),cache:'no-store',signal:AbortSignal.timeout(12000)});
 const body=await response.json();
 if(!response.ok)throw Object.assign(new Error(body.error||'Could not connect to the room.'),{status:response.status,view:body.view});
 return body;
}
function schedulePoll(wait){
 clearTimeout(pollTimer);
 if(online&&!document.hidden)pollTimer=setTimeout(poll,wait??(online.view?.game?2200:3000));
}
async function poll(){
 const s=online;if(!s||s.busy||s.polling||document.hidden){schedulePoll();return;}
 s.polling=true;
 try{
  s.inFlight=request('/rooms/'+s.room+'/state',{revision:s.view?.revision},s.token);
  const result=await s.inFlight;
  if(s!==online)return;
  if(result.presence)s.presence=result.presence;
  if(result.view)applyView(result.view);
  updatePresence();connection('Connected');
 }catch(e){
  if(s!==online)return;
  if(e.status===410){showExit(true,s);return;}
  if(e.status===403||e.status===404){
   try{localStorage.removeItem('dare-seat:'+s.room);}catch{}
   leaveOnline();$('setup-error').textContent=e.message;return;
  }
  connection('Reconnecting…');
 }finally{s.inFlight=null;s.polling=false;if(s===online&&!s.busy)schedulePoll();}
}
document.addEventListener('visibilitychange',()=>{if(online)schedulePoll(0);});
function storeSeat(s){try{localStorage.setItem('dare-seat:'+s.room,s.token);}catch{}}
function enterRoom(data){
 clearTimeout(timer);g=null;solo=false;online={room:data.room,token:data.token,view:null,presence:data.presence};storeSeat(online);$('room-exit').hidden=true;departed=null;
 history.replaceState(null,'',linkFor(data.room));$('invite-link').value=linkFor(data.room);
 if(data.view)applyView(data.view);schedulePoll(data.view?undefined:0);
}
async function startOnline(name){
 if(submitting)return;submitting=true;$('setup-submit').disabled=true;$('setup-error').textContent='';
 try{
  const data=inviteRoom?await request('/rooms/'+inviteRoom+'/join',{name}):await request('/rooms',{name,pack:$('pack').value});
  enterRoom(data);connection('Connected');
 }catch(e){if(e.status===410)showExit(true,null);else $('setup-error').textContent=e.status?e.message:'Could not reach the room service. Try again.';}
 finally{submitting=false;$('setup-submit').disabled=false;}
}
function applyView(v,source){
 const s=online;if(!s||(s.view&&v.revision<=s.view.revision))return;
 const prior=s.view;s.view=v;pack=v.pack;round=v.round;message=v.message;
 $('reset').textContent='Leave room';$('end-lobby').hidden=v.seat!==0;$('end-room').hidden=v.seat!==0;
 $('setup').hidden=true;$('lobby').hidden=!!v.game;$('table').hidden=!v.game;$('online-bar').hidden=!v.game;
 if(!v.game){
  g=null;$('lobby-seats').replaceChildren(...v.players.map((name,i)=>seatNode(name+(i===0?' · Host':''))));updatePresence();
  $('room-start').hidden=v.seat!==0;$('room-start').disabled=v.players.length<2;
  $('lobby-note').textContent=v.seat!==0?'Waiting for the host to deal.':v.players.length<2?'Invite at least one player.':'Ready when you are. Up to 6 can join before you deal.';
  return;
 }
 const state=v.game;
 g={...state,players:v.players,hands:state.counts.map((n,i)=>i===v.seat?state.hand:Array(n)),discard:[state.discard]};
 const dealt=!prior?.game||prior.round!==v.round;
 const newEvents=prior?v.events.filter(e=>e.id>prior.revision):[];
 const last=newEvents.at(-1);
 const oldIDs=new Set(prior?.game?.hand.map(c=>c.id)||[]);
 arrivals=dealt?7:state.hand.filter(c=>!oldIDs.has(c.id)).length;
 landed=dealt||last?.type==='play';revealed=true;
 if($('wild-dialog').open&&state.turn!==v.seat)$('wild-dialog').close();
 if(!dealt&&last?.type==='play'){
  const from=last.seat===v.seat?source:$('seats').children[last.seat];
  if(from)fly(last.card,from,()=>{});
 }
 render();
 if(!dealt&&last?.type==='draw')drawFlight(last.seat===v.seat?$('hand'):$('seats').children[last.seat]);
}
async function sendMove(move,data={},source){
 const s=online;if(!s?.view||s.busy)return;
 s.busy=true;connection('Sending move…');
 try{
  const result=await request('/rooms/'+s.room+'/move',{...data,move,revision:s.view.revision},s.token);
  if(s!==online)return;
  if(result.presence)s.presence=result.presence;applyView(result.view,source);connection('Connected');
 }catch(e){
  if(s!==online)return;
  if(e.status===410){showExit(true,s);return;}
  if(e.view)applyView(e.view);
  connection(e.status?e.message:'Connection interrupted. Syncing…');
 }finally{if(s===online){s.busy=false;schedulePoll();}}
}
async function copyInvite(){
 if(!online)return;
 const link=linkFor(online.room);
 try{await navigator.clipboard.writeText(link);connection('Invite copied');}
 catch{
  if(!$('lobby').hidden){$('invite-link').focus();$('invite-link').select();connection('Select and copy the invite link.');}
  else window.prompt('Copy this invite link',link);
 }
}
$('invite').onclick=$('in-game-invite').onclick=copyInvite;
$('leave-lobby').onclick=()=>exitRoom('leave');
$('end-lobby').onclick=$('end-room').onclick=()=>{const dialog=$('end-dialog');dialog.returnValue='';dialog.showModal();};
$('end-dialog').onclose=()=>{if($('end-dialog').returnValue==='end')exitRoom('end');};
$('rejoin-room').onclick=()=>{if(departed)enterRoom({room:departed.room,token:departed.token});};
$('exit-home').onclick=()=>{departed=null;leaveOnline();};
$('room-start').onclick=()=>sendMove('start');
if(inviteRoom){
 $('mode').value='online';$('mode').disabled=true;
 let token=null;try{token=localStorage.getItem('dare-seat:'+inviteRoom);}catch{}
 if(token)enterRoom({room:inviteRoom,token});
}
names();
