import { admin } from 'hatchable';
export const access='public';
export const methods=['GET'];
export default async function(req,res){
 return res.json({isAdmin:await admin.check(req)});
}
