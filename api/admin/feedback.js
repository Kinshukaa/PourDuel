import { db } from 'hatchable';
export const access='admin';
export const methods=['GET'];
export default async function(req,res){
 const result=await db.query('SELECT id,category,game_name,contact,message,created_at FROM player_feedback ORDER BY created_at DESC LIMIT 200');
 return res.json({feedback:result.rows});
}
