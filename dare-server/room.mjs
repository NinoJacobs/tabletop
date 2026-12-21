import {randomBytes, randomInt} from 'node:crypto';
import {colors,labels,startRound,draw,play,pass,callLast,resolveDare} from '../dare-or-draw/engine.mjs';

const bad=(status,message)=>{throw Object.assign(new Error(message),{status});};
const rng=()=>randomInt(2**32)/2**32;
const packOf=x=>x==='Show-off'?x:'Easy';
const nameOf=x=>typeof x==='string'?x.trim().slice(0,20)||'Player':'Player';
export const key=()=>randomBytes(32).toString('hex');
export const code=()=>randomBytes(8).toString('hex');
export const newRoom=(name,token,pack)=>({names:[nameOf(name)],tokens:[token],pack:packOf(pack),round:0,game:null,message:'Waiting for players.',events:[]});
export function presenceFor(names,presence,now=Date.now()){
 return names.map((_,i)=>presence[i]===null?'left':typeof presence[i]==='number'&&now-presence[i]<35000?'online':'offline');
}
export const seatFor=(r,token)=>typeof token==='string'?r.tokens.indexOf(token):-1;
export function view(r,seat,revision){
 const g=r.game;
 return {revision,seat,players:r.names,pack:r.pack,round:r.round,message:r.message,game:g?{
  counts:g.hands.map(x=>x.length),hand:g.hands[seat],discard:g.discard.at(-1),color:g.color,dir:g.dir,turn:g.turn,
  scores:g.scores,phase:g.phase,drawn:seat===g.turn?g.drawn:null,last:seat===g.turn&&g.last,winner:g.winner,
  challenge:g.challenge?{index:g.challenge.index}:null
 }:null,events:r.events};
}
export function join(r,name,token){
 if(r.game)bad(409,'This game has already started.');
 if(r.names.length>=6)bad(409,'This room is full.');
 r.names.push(nameOf(name));r.tokens.push(token);
}
export function action(r,seat,input,eventId){
 const g=r.game, name=r.names[seat], say=t=>{r.message=t;};
 const event=(type,data={})=>{r.events=[...r.events,{id:eventId,type,seat,...data}].slice(-12);};
 function deal(scores,starter){r.round++;r.game=startRound(r.names,rng,scores,starter);event('deal');say('Round '+r.round+' · Seven cards each.');}
 if(input.move==='start'){
  if(seat!==0||g||r.names.length<2)bad(409,'The host can start when two or more players have joined.');
  deal(undefined,0);return;
 }
 if(!g)bad(409,'Wait for the host to start.');
 g.rng=rng;
 if(input.move==='next'){
  if(seat!==0||g.phase!=='won')bad(409,'Only the host can deal the next round.');
  const match=g.scores[g.winner]>=500;if(match)r.round=0;
  deal(match?undefined:g.scores,match?0:(g.starter+1)%g.players.length);return;
 }
 if(seat!==g.turn)bad(403,'It is not your turn.');
 if(g.phase==='dare'){
  if(input.move!=='dare'||typeof input.complete!=='boolean')bad(409,'Choose the dare or draw two.');
  const cards=resolveDare(g,input.complete);
  if(cards.length)event('draw',{count:cards.length});
  say(name+(input.complete?' did the dare.':' chose to draw two.'));return;
 }
 if(g.phase!=='turn')bad(409,'This round has ended.');
 switch(input.move){
  case 'play': {
   const result=play(g,input.card,input.color);if(!result)bad(400,'That card cannot be played.');
   event('play',{card:result.c});say(name+' played '+(labels[result.c.kind]||result.c.kind)+(result.penalty?' and drew two for missing Last Card.':'.'));return;
  }
  case 'draw':{
   if(g.drawn!==null)bad(409,'Play the drawn card or pass.');
   const got=draw(g);if(got.length)event('draw',{count:got.length});
   say(name+(got.length?' drew a card.':' passed; the draw pile was empty.'));return;
  }
  case 'pass':if(g.drawn===null)bad(409,'Draw a card first.');pass(g);say(name+' passed.');return;
  case 'last':if(g.hands[seat].length!==2||g.last)bad(409,'Call Last Card when you have two cards.');callLast(g);return;
  default:bad(400,'Unknown move.');
 }
}
