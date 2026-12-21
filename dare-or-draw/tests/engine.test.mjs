import test from 'node:test';
import assert from 'node:assert/strict';
import {makeDeck,startRound,playable,play,draw,pass,callLast,resolveDare,dareLists} from '../engine.mjs';
const card=(id,kind,color='red',challenge=null)=>({id,kind,color,challenge});
function fixture(hands,deck=[]){return {...startRound(hands.map((_,i)=>'P'+i),()=>.51),hands,deck,discard:[card(90,5)],color:'red'};}
test('108 unique cards, 7 per player, and 16 starter dares per pack',()=>{
 const deck=makeDeck(), g=startRound(['A','B','C','D','E','F'],()=>.51);
 assert.equal(deck.length,108);assert.equal(new Set(deck.map(c=>c.id)).size,108);
 assert.equal(deck.filter(c=>c.kind==='wild').length,8);assert.equal(deck.filter(c=>c.kind==='dare').length,8);
 assert.deepEqual(g.hands.map(h=>h.length),[7,7,7,7,7,7]);assert.equal(g.deck.length,65);
 assert.ok(Object.values(dareLists).every(list=>list.length===16));
});
test('matching by number and color, and wild chooses a color',()=>{
 const g=fixture([[card(0,5,'blue'),card(1,8,'green'),card(2,'wild',null,15)],[card(3,7)]]);
 assert.deepEqual(playable(g).map(x=>x.id),[0,2]);assert.equal(play(g,2),null);
 play(g,2,'yellow');assert.equal(g.color,'yellow');assert.equal(g.phase,'dare');assert.equal(g.turn,1);
});
test('dare declines draw two and skip; doing it skips without drawing',()=>{
 for(const accepted of [true,false]){
  const g=fixture([[card(1,'dare','red',0),card(2,6)],[card(3,3)],[card(4,4)]],[card(7,7),card(8,8)]);
  callLast(g);play(g,1);assert.equal(g.turn,1);assert.equal(g.phase,'dare');
  resolveDare(g,accepted);assert.equal(g.turn,2);assert.equal(g.hands[1].length,accepted?1:3);
 }
});
test('reverse works with 2 players and changes direction with 3',()=>{
 for(const n of [2,3]){
  const g=fixture(Array.from({length:n},(_,i)=>i?[card(10+i,i)]:[card(1,'reverse'),card(2,8)]));
  callLast(g);play(g,1);assert.equal(g.dir,-1);assert.equal(g.turn,n===2?0:2);
 }
});
test('on draw only the drawn card is playable, and pass ends the turn',()=>{
 const g=fixture([[card(1,4),card(2,8)],[card(3,3)]],[card(4,4)]);
 draw(g);assert.deepEqual(playable(g).map(c=>c.id),[4]);assert.equal(draw(g).length,0);pass(g);assert.equal(g.turn,1);
});
test('a missed Last Card call draws two and a final dare resolves before scoring',()=>{
 const g=fixture([[card(1,4),card(2,8)],[card(3,3)]],[card(5,3),card(6,7)]);
 assert.equal(play(g,1).penalty,true);assert.equal(g.hands[0].length,3);
 const win=fixture([[card(1,'dare','red',0)],[card(3,9)]],[card(5,3),card(6,7)]);
 play(win,1);assert.equal(win.phase,'dare');resolveDare(win,false);assert.equal(win.winner,0);assert.equal(win.scores[0],19);
});
test('recycling preserves the visible discard and draws a unique card',()=>{
 const g=fixture([[card(1,3,'green')],[card(3,3)]]);
 g.discard.unshift(card(70,3,'green'),card(71,7,'blue'));
 assert.equal(draw(g).length,1);assert.equal(g.discard.at(-1).id,90);assert.equal(g.deck.length,1);
});
