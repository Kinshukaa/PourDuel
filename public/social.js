(()=>{
'use strict';
const $=id=>document.getElementById(id);
const avatars={comet:'☄️',crown:'👑',flame:'🔥',bolt:'⚡',moon:'🌙',star:'⭐',fox:'🦊',tiger:'🐯'};
let avatar='comet',eventClient=null,currentMatch=null,matchState=null,pourValue=0,pourStarted=0,pourLast=0,pourFrame=0,locked=false,matchRoundSeen=0,matchRemaining=355,matchBottleSize=355;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function screen(id){document.querySelectorAll('.screen').forEach(x=>x.classList.remove('active'));$(id).classList.add('active');}
async function api(path,body,method='POST'){const r=await fetch(path,{method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});const d=await r.json();if(!r.ok)throw new Error(d.error||'Request failed');return d;}
function alertText(s){window.alert(s);}
let toastTimer=null;function toast(s){const n=$('notifyToast');if(!n)return;n.textContent=s;n.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>{n.style.display='none';},5000);}
async function openAccount(mode){location.href='/login?mode='+mode+'&next=%2F';}
$('loginStart').onclick=()=>openAccount('login');
$('signupStart').onclick=()=>openAccount('signup');
async function syncProgress(){try{const d=await api('/api/progress',null,'GET');const local=JSON.parse(localStorage.getItem('pd_guest_progress')||'null');if(d.progress){localStorage.setItem('pd_guest_progress',JSON.stringify(d.progress));$('resumeNote').style.display='block';}else if(local&&local.mode==='solo'){await api('/api/progress',{progress:local});$('resumeNote').style.display='block';}}catch(e){console.warn('Progress sync unavailable',e);}}
async function updateFeedbackEntry(){try{const r=await fetch('/api/admin/status');if(!r.ok)return;const d=await r.json();if(d.isAdmin){$('playerFeedbackLink').hidden=true;$('adminFeedbackLink').hidden=false;}}catch(e){}}
async function signedIn(){try{const d=await api('/api/profile',null,'GET');if(!d.profile){screen('profileSetup');return;}const greeting=$('welcomeGreeting');if(greeting){greeting.textContent='Welcome, '+d.profile.display_name+'!';greeting.hidden=false;}await updateFeedbackEntry();await syncProgress();$('guestStart').click();connectEvents();}catch(e){screen('welcome');}}
$('saveProfile').onclick=async()=>{try{const saved=await api('/api/profile',{displayName:$('displayName').value,avatarKey:avatar});const greeting=$('welcomeGreeting');if(greeting){greeting.textContent='Welcome, '+saved.profile.display_name+'!';greeting.hidden=false;}await updateFeedbackEntry();await syncProgress();$('guestStart').click();connectEvents();}catch(e){$('profileMessage').textContent=e.message;}};
document.querySelectorAll('[data-avatar]').forEach(b=>b.addEventListener('click',()=>{avatar=b.dataset.avatar;document.querySelectorAll('[data-avatar]').forEach(x=>x.classList.toggle('selected',x===b));}));
async function openHub(){try{await loadHub();screen('social');connectEvents();}catch(e){if(e.message.includes('profile'))screen('profileSetup');else alertText(e.message);}}
$('openFriendHub').onclick=async()=>{try{const s=await window.hatchable.auth.getSession();if(!s?.user){await openAccount('login');return;}await openHub();}catch(e){alertText(e.message);}};
$('socialRefresh').onclick=loadHub;
$('searchPlayers').onclick=searchPlayers;
$('signOut').onclick=async()=>{await window.hatchable.auth.signOut();eventClient=null;screen('welcome');};
$('tutorialExit').onclick=()=>screen('welcome');
async function loadHub(){
 const d=await api('/api/social',null,'GET');
 $('myPlayerName').textContent=avatars[d.profile.avatar_key]+' '+d.profile.display_name;
 $('friendInbox').innerHTML=d.incoming.length?d.incoming.map(x=>'<div class="choice"><b>'+esc(x.display_name)+'</b><button class="secondary" data-fa="'+x.id+'">ACCEPT</button><button class="secondary" data-fd="'+x.id+'">DECLINE</button></div>').join(''):'<p class="note">No pending requests.</p>';
 $('friendsList').innerHTML=d.friends.length?d.friends.map(x=>'<div class="choice"><b>'+avatars[x.avatar_key]+' '+esc(x.display_name)+'</b><button class="secondary" data-ch="'+x.user_id+'">CHALLENGE</button></div>').join(''):'<p class="note">No friends yet. Search for a player to send a request.</p>';
 $('challengeInbox').innerHTML=d.challenges.length?d.challenges.map(x=>'<div class="choice"><b>'+esc(x.display_name)+' challenged you!</b><button class="secondary" data-ca="'+x.id+'">ACCEPT & PLAY</button><button class="secondary" data-cd="'+x.id+'">DECLINE</button></div>').join(''):'<p class="note">No new challenges.</p>';
 $('sentChallenges').innerHTML=d.sent.length?d.sent.map(x=>'<p class="note">Waiting for '+esc(x.display_name)+' to accept.</p>').join(''):'<p class="note">No sent challenges.</p>';
 $('activeMatches').innerHTML=d.activeMatches?.length?d.activeMatches.map(x=>'<div class="choice"><b>'+avatars[x.avatar_key]+' '+esc(x.display_name)+' · Round '+x.round_no+' · '+x.scores.join('–')+'</b><button class="secondary" data-resume="'+x.id+'">RESUME DUEL</button></div>').join(''):'<p class="note">No active matches. Challenge a friend to start one.</p>';
 document.querySelectorAll('[data-resume]').forEach(b=>b.onclick=()=>openMatch(b.dataset.resume));
 document.querySelectorAll('[data-fa]').forEach(b=>b.onclick=()=>friendReply(b.dataset.fa,'accept'));
 document.querySelectorAll('[data-fd]').forEach(b=>b.onclick=()=>friendReply(b.dataset.fd,'decline'));
 document.querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>challenge(b.dataset.ch));
 document.querySelectorAll('[data-ca]').forEach(b=>b.onclick=()=>challengeReply(b.dataset.ca,'accept'));
 document.querySelectorAll('[data-cd]').forEach(b=>b.onclick=()=>challengeReply(b.dataset.cd,'decline'));
}
async function searchPlayers(){
 try{const d=await api('/api/social',{action:'search',displayName:$('playerSearch').value});
 $('searchResults').innerHTML=d.players.length?d.players.map(x=>'<div class="choice"><b>'+avatars[x.avatar_key]+' '+esc(x.display_name)+'</b><button class="secondary" data-add="'+x.user_id+'">ADD FRIEND</button></div>').join(''):'<p class="note">No players found.</p>';
 document.querySelectorAll('[data-add]').forEach(b=>b.onclick=async()=>{try{await api('/api/social',{action:'friend_request',targetId:b.dataset.add});b.textContent='REQUEST SENT';b.disabled=true;}catch(e){alertText(e.message);}});
 }catch(e){alertText(e.message);}
}
async function friendReply(id,decision){try{await api('/api/social',{action:'friend_respond',requestId:Number(id),decision});await loadHub();}catch(e){alertText(e.message);}}
async function challenge(id){try{const raw=window.prompt('Choose liquid supply for this duel:\n1 = Small (355 mL)\n2 = Regular (591 mL)\n3 = Large (828 mL)','2');if(raw===null)return;const choices={'1':355,'2':591,'3':828};const bottleSize=choices[String(raw).trim()];if(!bottleSize){alertText('Enter 1, 2, or 3 to choose Small, Regular, or Large.');return;}await api('/api/social',{action:'challenge',targetId:id,bottleSize});await loadHub();toast('Challenge sent with '+({355:'Small',591:'Regular',828:'Large'}[bottleSize])+' supply.');}catch(e){alertText(e.message);}}
async function challengeReply(id,decision){try{const d=await api('/api/social',{action:'challenge_respond',challengeId:Number(id),decision});if(d.matchId)await openMatch(d.matchId);else await loadHub();}catch(e){alertText(e.message);}}
function connectEvents(){
 if(eventClient||!window.hatchable?.events)return;
 try{
  eventClient=window.hatchable.events.connect();
  const sessionPromise=window.hatchable.auth.getSession();
  sessionPromise.then(s=>{
   if(!s?.user)return;
   const channel=eventClient.channel('user:'+s.user.id);
   channel.on('friend_request',()=>{toast('You received a friend request.');if($('social').classList.contains('active'))loadHub();});
   channel.on('friend_accepted',()=>{toast('Your friend request was accepted.');if($('social').classList.contains('active'))loadHub();});
   channel.on('challenge_received',()=>{toast('A friend challenged you to Pour Duel!');if($('social').classList.contains('active'))loadHub();});
   channel.on('challenge_declined',()=>{toast('Your challenge was declined.');if($('social').classList.contains('active'))loadHub();});
   channel.on('match_ready',ev=>{if(ev.data?.matchId)openMatch(ev.data.matchId);});
   channel.on('match_updated',ev=>{if(currentMatch&&Number(ev.data?.matchId)===currentMatch)refreshMatch();});
  }).catch(()=>{});
 }catch(e){eventClient=null;}
}
async function openMatch(id){currentMatch=Number(id);pourValue=0;locked=false;matchRoundSeen=0;pourStarted=0;$('onlineHold').textContent='HOLD TO POUR';$('onlineReveal').textContent='';$('lockPour').textContent='LOCK IN POUR';$('lockPour').disabled=true;screen('onlineMatch');await refreshMatch();}
async function refreshMatch(){
 if(!currentMatch)return;
 try{
  const d=await api('/api/match?id='+currentMatch,null,'GET');matchState=d;
  matchBottleSize=Number(d.bottleSize||355);matchRemaining=Number(d.remaining?.[d.myIndex]??matchBottleSize);
  const bottleDimensions={355:[48,94],591:[54,108],828:[60,122],946:[64,130]}[matchBottleSize]||[54,108];$('onlineBottle').style.width=bottleDimensions[0]+'px';$('onlineBottle').style.height=bottleDimensions[1]+'px';
  $('onlineRound').textContent=String(d.round).padStart(2,'0');
  if(d.round!==matchRoundSeen){matchRoundSeen=d.round;pourValue=0;pourStarted=0;pourLast=0;locked=false;$('onlineHold').textContent='HOLD TO POUR';$('onlineReveal').textContent='';$('onlineGlass').style.height='0%';$('onlineRivalGlass').style.height='0%';$('onlineRivalMeter').textContent='Waiting for reveal';$('lockPour').dataset.next='';}
  $('onlineMyScore').textContent=d.scores[d.myIndex];$('onlineRivalScore').textContent=d.scores[1-d.myIndex];
  $('onlineArena').classList.toggle('round-revealed',!!(d.result&&Object.keys(d.result).length));
  const paint=()=>{const n=Math.min(260,Math.floor(pourValue));$('onlinePourValue').textContent=n+' mL in glass';$('onlineGlass').style.height=(n/260*100)+'%';$('onlineBottleFill').style.height=(Math.max(0,(matchRemaining-pourValue)/matchBottleSize)*100)+'%';$('onlineSupply').textContent=Math.max(0,Math.round(matchRemaining-pourValue))+' mL remaining';};
  if(d.mySubmission){pourValue=Number(d.mySubmission.amount||pourValue);locked=true;paint();}
  else paint();
  if(d.result&&Object.keys(d.result).length){const mine=d.result.amounts[d.myIndex],rival=d.result.amounts[1-d.myIndex];$('onlineRivalGlass').style.height=(Math.min(100,rival/260*100))+'%';$('onlineRivalMeter').textContent=rival+' mL in glass';}
  if(d.status==='completed'){
   $('matchStatus').textContent='DUEL COMPLETE';
   $('onlineReveal').textContent=d.result?.reason==='supply_empty'?(d.result.winner===d.myIndex?'YOU WIN — RIVAL RAN OUT OF SUPPLY':d.result.winner===-1?'BOTH PLAYERS RAN OUT — DRAW':'RIVAL WINS — YOU RAN OUT OF SUPPLY'):(d.scores[d.myIndex]>=5?'YOU WIN THE DUEL! ':'RIVAL WINS THE DUEL! ')+'Final score: '+d.scores.join(' – ');
   $('onlineHold').disabled=true;$('lockPour').disabled=true;return;
  }
  if(d.result&&Object.keys(d.result).length){
   $('matchStatus').textContent='ROUND '+d.round+' · REVEALED';
   $('onlineReveal').textContent='You: '+d.result.amounts[d.myIndex]+' mL · Rival: '+d.result.amounts[1-d.myIndex]+' mL · '+(d.result.winner<0?'TIE':d.result.winner===d.myIndex?'YOU WIN THIS ROUND':'RIVAL WINS THIS ROUND');
   $('onlineHold').disabled=true;
   const ready=Array.isArray(d.ready)&&d.ready.includes(d.myIndex);$('lockPour').textContent=ready?'WAITING FOR RIVAL':'NEXT ROUND →';$('lockPour').disabled=ready;$('lockPour').dataset.next='1';
  }else if(d.mySubmission){
   $('matchStatus').textContent=d.opponentSubmitted?'Both pours locked. Reveal loading…':'Pour locked. Waiting for your rival…';
   $('onlineHold').disabled=true;$('lockPour').disabled=true;
  }else{
   $('matchStatus').textContent='ROUND '+d.round+' · '+(d.opponentSubmitted?'Your rival is ready.':'Hold to pour, release to pause, then lock in.');
   $('onlineHold').disabled=locked||matchRemaining-pourValue<=0.01||pourValue>=260;
   $('lockPour').textContent='LOCK IN POUR';$('lockPour').disabled=locked||pourValue<=0;$('lockPour').dataset.next='';
  }
 }catch(e){$('matchStatus').textContent=e.message;}
}
function paintPour(){const n=Math.min(260,Math.floor(pourValue));$('onlinePourValue').textContent=n+' mL in glass';$('onlineGlass').style.height=(n/260*100)+'%';$('onlineBottleFill').style.height=(Math.max(0,(matchRemaining-pourValue)/matchBottleSize)*100)+'%';$('onlineSupply').textContent=Math.max(0,Math.round(matchRemaining-pourValue))+' mL remaining';}
function stopPour(){if(!pourStarted)return;cancelAnimationFrame(pourFrame);pourStarted=0;pourLast=0;$('onlineBottle').classList.remove('tilt');$('onlineStream').classList.remove('flow');$('onlineHold').textContent='POUR AGAIN';$('lockPour').disabled=locked||pourValue<=0;paintPour();}
function pourTick(t){if(!pourStarted)return;const dt=Math.min(50,Math.max(0,t-pourLast));pourLast=t;const amount=Math.min(260-pourValue,matchRemaining-pourValue,.092*dt);pourValue+=Math.max(0,amount);paintPour();if(pourValue<260&&pourValue<matchRemaining)pourFrame=requestAnimationFrame(pourTick);else stopPour();}
$('onlineHold').addEventListener('pointerdown',e=>{if($('onlineHold').disabled||locked||!currentMatch||matchState?.mySubmission||pourValue>=260||pourValue>=matchRemaining)return;e.preventDefault();pourStarted=1;pourLast=performance.now();$('onlineHold').textContent='POURING…';$('onlineBottle').classList.add('tilt');$('onlineStream').classList.add('flow');try{$('onlineHold').setPointerCapture(e.pointerId);}catch(_){}pourFrame=requestAnimationFrame(pourTick);});
['pointerup','pointercancel','lostpointercapture'].forEach(ev=>$('onlineHold').addEventListener(ev,e=>{e.preventDefault();stopPour();}));
$('lockPour').onclick=async()=>{
 try{
  if($('lockPour').dataset.next==='1'){
   const d=await api('/api/match',{matchId:currentMatch,action:'next'});
   $('lockPour').disabled=true;$('lockPour').dataset.next='';$('onlineReveal').textContent=d.waiting?'Waiting for your rival to ready up…':'';
   await refreshMatch();return;
  }
  if(pourValue<=0){$('matchStatus').textContent='Hold the pour button first.';return;}
  locked=true;$('lockPour').disabled=true;$('onlineHold').disabled=true;
  const d=await api('/api/match',{matchId:currentMatch,amount:Math.round(pourValue*10)/10});
  $('matchStatus').textContent=d.revealed?'Both pours are in!':'Pour locked. Waiting for your rival…';
  await refreshMatch();
 }catch(e){locked=false;$('onlineHold').disabled=false;$('lockPour').disabled=false;$('matchStatus').textContent=e.message;}
};
$('onlineRefresh').onclick=refreshMatch;
setInterval(()=>{if(currentMatch&&$('onlineMatch').classList.contains('active'))refreshMatch();},1800);
$('matchBack').onclick=()=>{currentMatch=null;openHub();};
$('start').addEventListener('click',e=>{
 const friend=document.querySelector('[data-mode="friend"]')?.classList.contains('selected');
 const online=document.querySelector('[data-mode="online"]')?.classList.contains('selected');
 if(friend||online){e.preventDefault();e.stopImmediatePropagation();(async()=>{const s=await window.hatchable.auth.getSession();if(!s?.user){await openAccount('login');return;}await openHub();})(); }
},true);
window.addEventListener('DOMContentLoaded',async()=>{
 updateFeedbackEntry();
 try{const s=await window.hatchable.auth.getSession();if(s?.user){await signedIn();}}catch(e){}
});
if(document.readyState!=='loading'){(async()=>{try{const s=await window.hatchable.auth.getSession();if(s?.user)await signedIn();}catch(e){}})();}
})();