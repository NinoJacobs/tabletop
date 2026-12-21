import test from 'node:test';
import assert from 'node:assert/strict';
import {newRoom,join,view,action,seatFor,key} from './room.mjs';
function deal(){const host=key(),guest=key(),r=newRoom('Host',host,'Show-off');join(r,'Guest',guest);action(r,0,{move:'start'},1);return {host,guest,r};}
test('each seat receives its own hand, no deck, tokens, or opponent draw IDs',()=>{
 const {host,guest,r}=deal(),a=view(r,0,1),b=view(r,1,1);
 assert.deepEqual(a.game.counts,[7,7]);assert.equal(a.game.hand.length,7);
 assert.ok(a.game.hand.every(card=>!b.game.hand.some(c=>c.id===card.id)));
 assert.deepEqual(b.game.hand,r.game.hands[1]);assert.equal(b.game.drawn,null);
 for(const secret of [host,guest])assert.ok(!JSON.stringify(a).includes(secret));
 assert.ok(!Object.hasOwn(a.game,'deck'));assert.ok(!Object.hasOwn(a.game,'hands'));
 assert.equal(seatFor(r,'invalid'),-1);
});
test('players cannot start in place of host or join a dealt table',()=>{
 const r=newRoom('Host',key());
 assert.throws(()=>action(r,0,{move:'start'},1),/two or more/);
 join(r,'Guest',key());assert.throws(()=>action(r,1,{move:'start'},2),/host/);
 action(r,0,{move:'start'},3);assert.throws(()=>join(r,'Late',key()),/already started/);
});
test('draw events send counts only and reject out-of-turn moves',()=>{
 const {r}=deal();
 assert.throws(()=>action(r,1,{move:'draw'},2),/not your turn/);
 action(r,0,{move:'draw'},2);
 assert.deepEqual(view(r,1,2).events.at(-1),{id:2,type:'draw',seat:0,count:1});
 assert.equal(view(r,1,2).game.drawn,null);
});
test('public plays record card flight and dare decisions only affect the active seat',()=>{
 const {r}=deal(),wild={kind:'wild',color:null,id:180,challenge:0};r.game.hands[0].push(wild);
 assert.throws(()=>action(r,0,{move:'play',card:wild.id,color:'violet'},2),/cannot be played/);
 action(r,0,{move:'play',card:wild.id,color:'red'},2);
 assert.deepEqual(view(r,1,2).events.at(-1),{id:2,type:'play',seat:0,card:wild});
 assert.throws(()=>action(r,0,{move:'dare',complete:false},3),/not your turn/);
 action(r,1,{move:'dare',complete:false},3);
 assert.equal(view(r,1,3).game.hand.length,9);
});
test('six seats fit and the seventh is refused',()=>{
 const r=newRoom('Host',key());for(let i=0;i<5;i++)join(r,'Guest',key());
 assert.throws(()=>join(r,'Seventh',key()),/full/);
});

test('presence distinguishes explicit leave and heartbeat loss without altering seats', async ()=>{
 const {presenceFor}=await import('./room.mjs');
 const now=100000;
 assert.deepEqual(presenceFor(['Host','Guest','Third','Fourth'],{0:now-34999,1:null,2:now-35000},now),['online','left','offline','offline']);
});
