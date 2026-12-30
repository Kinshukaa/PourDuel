import { db, email } from 'hatchable';
export const access='public';
export const methods=['POST'];
export default async function(req,res){
 const body=req.body||{};
 if(String(body.website||'').trim())return res.json({ok:true});
 const category=String(body.category||'Suggestion').trim();
 const gameName=String(body.gameName||'').trim().slice(0,40);
 const contact=String(body.contact||'').trim().slice(0,160);
 const message=String(body.message||'').trim();
 if(!message||message.length<8)return res.status(400).json({error:'Please add a little more detail (at least 8 characters).'});
 if(message.length>2000)return res.status(400).json({error:'Please keep feedback under 2,000 characters.'});
 if(!['Suggestion','Bug report','Gameplay','Other'].includes(category))return res.status(400).json({error:'Choose a feedback category.'});
 await db.query('INSERT INTO player_feedback(category,game_name,contact,message) VALUES($1,$2,$3,$4)',[category,gameName||null,contact||null,message]);
 try{
  const safe=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  await email.send({to:'kinshukaa@gmail.com',subject:'New Pour Duel feedback: '+category,text:'A new Pour Duel feedback submission was received.\nType: '+category+'\nGame name: '+(gameName||'Not provided')+'\nContact: '+(contact||'Not provided')+'\n\n'+message+'\n\nOpen your private inbox: https://pour-duel.hatchable.site/admin-feedback.html',html:'<h2>New Pour Duel feedback</h2><p><b>Type:</b> '+safe(category)+'</p><p><b>Game name:</b> '+safe(gameName||'Not provided')+'</p><p><b>Contact:</b> '+safe(contact||'Not provided')+'</p><p>'+safe(message).replace(/\n/g,'<br>')+'</p><p><a href="https://pour-duel.hatchable.site/admin-feedback.html">Open private feedback inbox</a></p>'});
 console.log('Pour Duel feedback notification email sent');
 }catch(error){console.error('Feedback email notification failed',error);}
 return res.json({ok:true});
}
