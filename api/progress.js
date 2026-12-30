import { db } from 'hatchable';
export const access='user';
export const methods=['GET','POST'];
export default async function(req,res){
 const id=req.user.id;
 if(req.method==='GET'){const r=await db.query('SELECT progress,updated_at FROM player_progress WHERE user_id=$1',[id]);return res.json({progress:r.rows[0]?.progress||null,updatedAt:r.rows[0]?.updated_at||null});}
 const p=req.body?.progress;
 if(!p||typeof p!=='object'||Array.isArray(p))return res.status(400).json({error:'Invalid progress.'});
 const round=Number(p.round),score=p.score,left=p.left,size=Number(p.size);
 if(!Number.isInteger(round)||round<1||round>100||!Array.isArray(score)||score.length!==2||score.some(x=>!Number.isInteger(Number(x))||Number(x)<0||Number(x)>5)||!Array.isArray(left)||left.length!==2||left.some(x=>!Number.isFinite(Number(x))||Number(x)<0||Number(x)>1000)||![355,591,828,946].includes(size)||!['solo'].includes(p.mode)||!['easy','medium','hard'].includes(p.difficulty))return res.status(400).json({error:'Progress data did not pass validation.'});
 const safe={round,score:score.map(Number),left:left.map(Number),size,mode:'solo',difficulty:p.difficulty};
 await db.query('INSERT INTO player_progress(user_id,progress,updated_at) VALUES($1,$2::jsonb,now()) ON CONFLICT(user_id) DO UPDATE SET progress=EXCLUDED.progress,updated_at=now()',[id,JSON.stringify(safe)]);
 return res.json({ok:true,progress:safe});
}