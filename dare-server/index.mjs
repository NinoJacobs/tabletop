import {neon} from '@neondatabase/serverless';
import {action,code,join,key,newRoom,seatFor,view} from './room.mjs';
const sql=neon(process.env.DATABASE_URL);
const site='https://ninojacobs.github.io';
const headers={'Access-Control-Allow-Origin':site,'Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Allow-Headers':'Content-Type, Authorization','Cache-Control':'no-store'};
const send=(body,status=200)=>Response.json(body,{status,headers});
function fail(status,message){throw Object.assign(new Error(message),{status});}
async function fetch(request){
 try{
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  const path=new URL(request.url).pathname.replace(/\/$/,'');
  if(request.method==='GET'&&path==='/health')return send({ok:true});
  if(request.method!=='POST')return send({error:'Not found.'},404);
  const reader=request.body?.getReader();if(!reader)fail(400,'Expected a request.');
  let length=0;const decoder=new TextDecoder();let raw='';
  for(;;){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>1536){await reader.cancel();fail(413,'Request too large.');}raw+=decoder.decode(value,{stream:true});}
  let data;try{data=JSON.parse(raw+decoder.decode());}catch{fail(400,'Invalid request.');}
  if(!data||typeof data!=='object'||Array.isArray(data))fail(400,'Invalid request.');
  if(path==='/rooms'){
   const room=code(),token=key(),state=newRoom(data.name,token,data.pack);
   await sql`DELETE FROM tabletop_dare_rooms WHERE expires_at < now()`;
   const inserted=await sql`INSERT INTO tabletop_dare_rooms (code,state)
    SELECT ${room},${JSON.stringify(state)}::jsonb WHERE (SELECT count(*) FROM tabletop_dare_rooms)<100 RETURNING code`;
   if(!inserted.length)fail(503,'All tables are busy. Please try again later.');
   return send({room,token,view:view(state,0,0)},201);
  }
  const route=path.match(/^\/rooms\/([0-9a-f]{16})\/(join|state|move)$/);
  if(!route)fail(404,'Room not found.');
  const [,room,method]=route;
  const token=request.headers.get('Authorization')?.match(/^Bearer ([0-9a-f]{64})$/)?.[1];
  if(method!=='join'&&!token)fail(403,'This seat is private.');
  for(let attempt=0;attempt<4;attempt++){
   const [row]=await sql`SELECT revision,state FROM tabletop_dare_rooms WHERE code=${room} AND expires_at > now()`;
   if(!row)fail(404,'This room is closed or has expired.');
   const state=row.state;
   let seat=seatFor(state,token);
   if(method==='state'){
    if(seat<0)fail(403,'This seat is private.');
    return send(data.revision===row.revision?{unchanged:true}:{view:view(state,seat,row.revision)});
   }
   let newToken;
   if(method==='join'){
    if(seat>=0)return send({room,token,view:view(state,seat,row.revision)});
    newToken=key();join(state,data.name,newToken);seat=state.names.length-1;
   }else{
    if(seat<0)fail(403,'This seat is private.');
    if(data.revision!==row.revision)return send({error:'The table changed. Try that move again.',view:view(state,seat,row.revision)},409);
    action(state,seat,data,row.revision+1);
   }
   const [saved]=await sql`UPDATE tabletop_dare_rooms SET state=${JSON.stringify(state)}::jsonb, revision=revision+1 WHERE code=${room} AND revision=${row.revision} AND expires_at > now() RETURNING revision`;
   if(saved)return send({...newToken&&{room,token:newToken},view:view(state,seat,saved.revision)});
  }
  fail(409,'The table is busy. Try again.');
 }catch(error){
  if(!error.status)console.error('Dare room request failed:',error.code||error.name);
  return send({error:error.status?error.message:'The room service is temporarily unavailable.'},error.status||503);
 }
}
export default {fetch};
