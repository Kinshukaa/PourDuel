import { db, events } from 'hatchable';
export const access='user';
export const methods=['GET','POST'];
async function changed(row,id){await Promise.all([row.player_one_id,row.player_two_id].map(userId=>events.publish('user:'+userId,'match_updated',{matchId:id}))); }
export default async function(req,res){
 const me=req.user.id,id=Number(req.query?.id||req.body?.matchId);
 if(!Number.isSafeInteger(id)||id<1)return res.status(400).json({error:'Invalid match.'});
 const found=await db.query('SELECT * FROM duel_matches WHERE id=$1 AND (player_one_id=$2 OR player_two_id=$2)',[id,me]);
 if(!found.rows[0])return res.status(404).json({error:'Match not found.'});
 let row=found.rows[0];const idx=row.player_one_id===me?0:1,other=1-idx;
 if(req.method==='GET')return res.json({id:row.id,status:row.status,round:row.round_no,bottleSize:Number(row.bottle_size||355),remaining:Array.isArray(row.remaining)?row.remaining:[Number(row.bottle_size||355),Number(row.bottle_size||355)],scores:row.scores,myIndex:idx,mySubmission:row.submissions?.[String(idx)]||null,opponentSubmitted:!!row.submissions?.[String(other)],result:row.round_result||null,ready:row.round_ready||[]});
 if(row.status!=='active')return res.status(409).json({error:'This match is complete.'});
 if(req.body?.action==='next'){
  const r=await db.query("UPDATE duel_matches SET round_ready=CASE WHEN round_ready @> jsonb_build_array($3::int) THEN round_ready ELSE round_ready || jsonb_build_array($3::int) END,updated_at=now() WHERE id=$1 AND status='active' AND round_result <> '{}'::jsonb RETURNING *",[id,String(idx),idx]);
  if(!r.rows[0])return res.status(409).json({error:'The round is not ready to advance.'});
  row=r.rows[0];
  // Read the JSONB array length in SQL instead of relying on the database
  // driver to deserialize round_ready into a JavaScript array.
  const readyState=await db.query("SELECT jsonb_array_length(round_ready) AS ready_count FROM duel_matches WHERE id=$1",[id]);
  let readyCount=Number(readyState.rows[0]?.ready_count||0);
  if(readyCount>=2){
   const a=await db.query("UPDATE duel_matches SET round_no=round_no+1,submissions='{}'::jsonb,round_result='{}'::jsonb,round_ready='[]'::jsonb,updated_at=now() WHERE id=$1 AND status='active' AND jsonb_array_length(round_ready)>=2 RETURNING *",[id]);
   if(a.rows[0]){row=a.rows[0];readyCount=0;await changed(row,id);}
   else {
    const latest=await db.query("SELECT jsonb_array_length(round_ready) AS ready_count FROM duel_matches WHERE id=$1",[id]);
    readyCount=Number(latest.rows[0]?.ready_count||0);
   }
  }
  return res.json({ok:true,waiting:readyCount!==0,nextRound:readyCount===0,round:row.round_no});
 }
 const amount=Number(req.body?.amount);
 if(!Number.isFinite(amount)||amount<0||amount>260)return res.status(400).json({error:'Invalid pour amount.'});
 if(row.round_result&&Object.keys(row.round_result).length)return res.status(409).json({error:'Round already revealed. Advance to the next round.'});
 const remaining=Array.isArray(row.remaining)?[...row.remaining]:[Number(row.bottle_size||355),Number(row.bottle_size||355)];
 if(remaining[idx]<=0)return res.status(409).json({error:'Your bottle is empty; this match should already be complete.'});
 const acceptedAmount=Math.min(amount,Number(remaining[idx]));
 const saved=await db.query("UPDATE duel_matches SET submissions=submissions || jsonb_build_object($2::text,jsonb_build_object('amount',$3::numeric)),updated_at=now() WHERE id=$1 AND status='active' AND round_result='{}'::jsonb AND NOT (submissions ? $2::text) RETURNING *",[id,String(idx),Math.round(acceptedAmount*10)/10]);
 if(!saved.rows[0])return res.status(409).json({error:'Your pour is already locked or the round has changed.'});
 row=saved.rows[0];
 if(!row.submissions?.['0']||!row.submissions?.['1']){await changed(row,id);return res.json({ok:true,revealed:false,waiting:true});}
 const a=Number(row.submissions['0'].amount),b=Number(row.submissions['1'].amount),scores=Array.isArray(row.scores)?[...row.scores]:[0,0];
 if(Math.abs(a-b)>=1)scores[a>b?0:1]++;
 const left=Array.isArray(row.remaining)?[...row.remaining]:[355,355];left[0]=Math.max(0,left[0]-a);left[1]=Math.max(0,left[1]-b);
 const supplyEmpty=left[0]<=0||left[1]<=0;
 const completed=scores[0]>=5||scores[1]>=5||supplyEmpty;
 const roundWinner=Math.abs(a-b)<1?-1:(a>b?0:1);
 const winner=scores[0]>=5?0:scores[1]>=5?1:supplyEmpty?(left[0]<=0&&left[1]<=0?-1:left[0]<=0?1:0):roundWinner;
 const result={amounts:[a,b],winner,scores,reason:scores[0]>=5||scores[1]>=5?'five_points':supplyEmpty?'supply_empty':'round'};
 const updated=await db.query("UPDATE duel_matches SET scores=$1::jsonb,remaining=$2::jsonb,round_result=$3::jsonb,status=$4,updated_at=now() WHERE id=$5 AND round_result='{}'::jsonb RETURNING *",[JSON.stringify(scores),JSON.stringify(left),JSON.stringify(result),completed?'completed':'active',id]);
 if(updated.rows[0])row=updated.rows[0];
 await changed(row,id);
 return res.json({ok:true,revealed:true,result,scores,remaining:left,completed});
}