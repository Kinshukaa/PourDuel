import { db, events } from 'hatchable';
export const access='user';
export const methods=['GET','POST'];
const profile=async id=>(await db.query('SELECT user_id,display_name,avatar_key FROM player_profiles WHERE user_id=$1',[id])).rows[0]||null;
const notify=async(id,event,data)=>events.publish('user:'+id,event,data);
export default async function(req,res){
 const me=req.user.id;
 if(req.method==='GET'){
  const p=await profile(me);if(!p)return res.status(409).json({error:'Complete your player profile first.'});
  const [incoming,outgoing,friends,challenges,sent,activeMatches]=await Promise.all([
   db.query("SELECT f.id,p.display_name,p.avatar_key FROM friend_requests f JOIN player_profiles p ON p.user_id=f.sender_id WHERE f.recipient_id=$1 AND f.status='pending' ORDER BY f.created_at DESC",[me]),
   db.query("SELECT f.id,p.display_name,p.avatar_key FROM friend_requests f JOIN player_profiles p ON p.user_id=f.recipient_id WHERE f.sender_id=$1 AND f.status='pending' ORDER BY f.created_at DESC",[me]),
   db.query("SELECT p.user_id,p.display_name,p.avatar_key FROM friend_requests f JOIN player_profiles p ON p.user_id=CASE WHEN f.sender_id=$1 THEN f.recipient_id ELSE f.sender_id END WHERE (f.sender_id=$1 OR f.recipient_id=$1) AND f.status='accepted' ORDER BY p.display_name",[me]),
   db.query("SELECT c.id,p.display_name,p.avatar_key,c.created_at FROM duel_challenges c JOIN player_profiles p ON p.user_id=c.challenger_id WHERE c.challenged_id=$1 AND c.status='pending' ORDER BY c.created_at DESC",[me]),
   db.query("SELECT c.id,p.display_name,p.avatar_key,c.status,c.created_at FROM duel_challenges c JOIN player_profiles p ON p.user_id=c.challenged_id WHERE c.challenger_id=$1 AND c.status='pending' ORDER BY c.created_at DESC",[me]),
   db.query("SELECT m.id,m.status,m.round_no,m.scores,p.display_name,p.avatar_key FROM duel_matches m JOIN player_profiles p ON p.user_id=CASE WHEN m.player_one_id=$1 THEN m.player_two_id ELSE m.player_one_id END WHERE (m.player_one_id=$1 OR m.player_two_id=$1) AND m.status='active' ORDER BY m.updated_at DESC",[me])
  ]);
  return res.json({profile:p,incoming:incoming.rows,outgoing:outgoing.rows,friends:friends.rows,challenges:challenges.rows,sent:sent.rows,activeMatches:activeMatches.rows});
 }
 const action=String(req.body?.action||'');
 if(action==='search'){
  const q=String(req.body?.displayName||'').trim().toLocaleLowerCase();
  if(q.length<2)return res.json({players:[]});
  const r=await db.query("SELECT user_id,display_name,avatar_key FROM player_profiles WHERE display_name_key LIKE $1 AND user_id<>$2 ORDER BY display_name LIMIT 10",['%'+q+'%',me]);
  return res.json({players:r.rows});
 }
 if(action==='friend_request'){
  const target=String(req.body?.targetId||'');
  if(!target||target===me)return res.status(400).json({error:'Choose another player.'});
  if(!await profile(target))return res.status(404).json({error:'Player not found.'});
  const existing=await db.query("SELECT id,status FROM friend_requests WHERE (sender_id=$1 AND recipient_id=$2) OR (sender_id=$2 AND recipient_id=$1) ORDER BY id DESC LIMIT 1",[me,target]);
  if(existing.rows[0]?.status==='accepted')return res.status(409).json({error:'You are already friends.'});
  if(existing.rows[0]?.status==='pending')return res.status(409).json({error:'A request is already pending.'});
  if(existing.rows[0])await db.query("UPDATE friend_requests SET sender_id=$1,recipient_id=$2,status='pending',created_at=now(),updated_at=now() WHERE id=$3",[me,target,existing.rows[0].id]);
  else await db.query("INSERT INTO friend_requests(sender_id,recipient_id,status) VALUES($1,$2,'pending')",[me,target]);
  await notify(target,'friend_request',{from:me});return res.json({ok:true});
 }
 if(action==='friend_respond'){
  const id=Number(req.body?.requestId),decision=req.body?.decision==='accept'?'accepted':'declined';
  const r=await db.query("UPDATE friend_requests SET status=$1,updated_at=now() WHERE id=$2 AND recipient_id=$3 AND status='pending' RETURNING sender_id",[decision,id,me]);
  if(!r.rows[0])return res.status(404).json({error:'Request not found.'});
  if(decision==='accepted')await notify(r.rows[0].sender_id,'friend_accepted',{by:me});
  return res.json({ok:true});
 }
 if(action==='challenge'){
  const target=String(req.body?.targetId||''),bottleSize=Number(req.body?.bottleSize||355);
  if(![355,591,828,946].includes(bottleSize))return res.status(400).json({error:'Choose a valid bottle size.'});
  const f=await db.query("SELECT id FROM friend_requests WHERE ((sender_id=$1 AND recipient_id=$2) OR (sender_id=$2 AND recipient_id=$1)) AND status='accepted' LIMIT 1",[me,target]);
  if(!f.rows.length)return res.status(403).json({error:'You can only challenge an accepted friend.'});
  const busy=await db.query("SELECT id FROM duel_challenges WHERE challenger_id=$1 AND challenged_id=$2 AND status='pending'",[me,target]);
  if(busy.rows.length)return res.status(409).json({error:'Challenge already pending.'});
  const r=await db.query("INSERT INTO duel_challenges(challenger_id,challenged_id,status,bottle_size) VALUES($1,$2,'pending',$3) RETURNING id",[me,target,bottleSize]);
  await notify(target,'challenge_received',{challengeId:r.rows[0].id,from:me});return res.json({ok:true,challengeId:r.rows[0].id});
 }
 if(action==='challenge_respond'){
  const id=Number(req.body?.challengeId),accept=req.body?.decision==='accept';
  const c=await db.query("UPDATE duel_challenges SET status=$1,updated_at=now() WHERE id=$2 AND challenged_id=$3 AND status='pending' RETURNING challenger_id,bottle_size", [accept?'accepted':'declined',id,me]);
  if(!c.rows[0])return res.status(404).json({error:'Challenge not found or already answered.'});
  if(!accept){await notify(c.rows[0].challenger_id,'challenge_declined',{challengeId:id});return res.json({ok:true});}
  const bottleSize=Number(c.rows[0].bottle_size||355);
  const m=await db.query("INSERT INTO duel_matches(player_one_id,player_two_id,bottle_size,remaining) VALUES($1,$2,$3,jsonb_build_array($3::int,$3::int)) RETURNING id",[c.rows[0].challenger_id,me,bottleSize]);
  await db.query('UPDATE duel_challenges SET match_id=$1 WHERE id=$2',[m.rows[0].id,id]);
  await notify(c.rows[0].challenger_id,'match_ready',{matchId:m.rows[0].id});
  await notify(me,'match_ready',{matchId:m.rows[0].id});
  return res.json({ok:true,matchId:m.rows[0].id});
 }
 return res.status(400).json({error:'Unknown social action.'});
}