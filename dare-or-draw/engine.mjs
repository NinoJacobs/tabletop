export const colors=['red','yellow','green','blue'];
export const labels={skip:'Skip',reverse:'Reverse',dare:'Dare',wild:'Wild Dare'};
export const value=c=>typeof c.kind==='number'?c.kind:c.kind==='wild'?50:20;
export function shuffle(xs,rng=Math.random){const a=[...xs];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function makeDeck(){
 const deck=[],add=(color,kind,challenge=null)=>deck.push({id:deck.length,color,kind,challenge});
 for(const color of colors){add(color,0);for(let k=1;k<=9;k++){add(color,k);add(color,k);}for(let k=0;k<2;k++){add(color,'skip');add(color,'reverse');add(color,'dare',deck.filter(c=>c.kind==='dare').length);}}
 for(let k=0;k<8;k++)add(null,'wild',k+8);return deck;
}
export const dareLists={
 'Easy': ['Name three pizza toppings in five seconds.','Talk like a robot until your next turn.','Mime making a cup of tea.','Name three things that are yellow.','Introduce yourself like a game-show host.','Make up a name for an imaginary pet.','Give the player on your left a compliment.','Hum a tune for five seconds.','Say a short sentence in a whisper.','Name three sports in five seconds.','Describe a banana without saying banana.','Name a fruit for each card color.','Make up a two-word superhero name.','Say “red leather, yellow leather” twice.','Pretend to advertise the draw pile.','Give a dramatic reading of “Your turn.”'],
 'Show-off': ['Give a five-second victory speech.','Mime a penguin without using words.','Invent a secret handshake in the air.','Commentate the next move like a sports announcer.','Pitch a fictional movie in one sentence.','Say your name in three different voices.','Make a drumbeat using only your voice.','Pitch an imaginary flavor of ice cream.','Name three movies in five seconds.','Give a weather forecast for the card table.','Interview the discard pile for five seconds.','Speak in rhyme for one sentence.','Mime riding a roller coaster.','Invent a slogan for your hand of cards.','Introduce the next player like a wrestler.','Explain this game to an alien in one sentence.']
};
export function startRound(players,rng=Math.random,scores=players.map(()=>0),starter=0){
 if(players.length<2||players.length>6)throw Error('Choose two to six players.');
 const deck=shuffle(makeDeck(),rng),hands=players.map(()=>Array.from({length:7},()=>deck.pop()));
 const i=deck.findIndex(c=>typeof c.kind==='number'),first=deck.splice(i,1)[0];
 return {players:[...players],hands,deck,discard:[first],color:first.color,turn:starter,starter,dir:1,scores:[...scores],rng,phase:'turn',drawn:null,last:false,winner:null,challenge:null};
}
export function canPlay(g,c){return c.kind==='wild'||c.color===g.color||c.kind===g.discard.at(-1).kind;}
export const playable=g=>g.phase==='turn'?g.hands[g.turn].filter(c=>canPlay(g,c)&&(g.drawn===null||g.drawn===c.id)):[];
function take(g,seat,n){const got=[];while(n-->0){if(!g.deck.length&&g.discard.length>1){const top=g.discard.pop();g.deck=shuffle(g.discard,g.rng);g.discard=[top];}const c=g.deck.pop();if(!c)break;g.hands[seat].push(c);got.push(c);}return got;}
const next=(g,count=1)=>(g.turn+g.dir*count+g.players.length*2)%g.players.length;
function advance(g,count=1){g.turn=next(g,count);g.phase='turn';g.drawn=null;g.last=false;}
function finish(g,seat){g.winner=seat;g.phase='won';g.scores[seat]+=g.hands.flat().reduce((s,c)=>s+value(c),0);}
export function callLast(g){if(g.phase==='turn'&&g.hands[g.turn].length===2)g.last=true;}
export function draw(g){if(g.phase!=='turn'||g.drawn!==null)return [];const cs=take(g,g.turn,1);if(cs.length&&canPlay(g,cs[0])){g.drawn=cs[0].id;return cs;}advance(g);return cs;}
export function pass(g){if(g.phase==='turn'&&g.drawn!==null)advance(g);}
export function play(g,id,color){
 const c=playable(g).find(x=>x.id===id);if(!c||(!c.color&&!colors.includes(color)))return null;
 const from=g.turn;g.hands[from]=g.hands[from].filter(x=>x.id!==id);
 g.discard.push(c);g.color=c.color||color;let penalty=false;
 if(g.hands[from].length===1&&!g.last){take(g,from,2);penalty=true;}
 const win=!g.hands[from].length;
 if(c.challenge!==null){g.challenge={index:c.challenge,from,win};advance(g);g.phase='dare';}
 else if(win)finish(g,from);
 else if(c.kind==='reverse'){g.dir=-g.dir;advance(g,g.players.length===2?2:1);}
 else advance(g,c.kind==='skip'?2:1);
 return {c,from,penalty};
}
export function resolveDare(g,complete){if(g.phase!=='dare')return [];const {from,win}=g.challenge;const cs=complete?[]:take(g,g.turn,2);g.challenge=null;if(win)finish(g,from);else advance(g);return cs;}
