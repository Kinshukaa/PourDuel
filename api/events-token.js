import { auth, events } from 'hatchable';
export const access='public';
export const methods=['GET'];
export default async function(req,res){
 const user=await auth.getUser(req);
 if(!user)return res.status(401).json({error:'Sign in required.'});
 return res.json(await events.grant(['user:'+user.id]));
}