(()=>{
'use strict';
let size=355,mode='solo',difficulty='easy',displayMode='blind',round=1,score=[0,0],left=[355,355],glass=[0,0];
let active=[false,false],done=[false,false],raf=[0,0],aiTarget=0,finished=false,aiHistory=[];
const $=id=>document.getElementById(id),rate=92,cap=260;
function screen(id){document.querySelectorAll('.screen').forEach(x=>x.classList.remove('active'));$(id).classList.add('active')}
// Guest onboarding and device-local progress.
let tutorialStep=0,tutorialPour=0,tutorialTimer=0;
const tutorialSteps=[
 {k:'01 / THE GOAL',t:'FIRST TO FIVE.',p:'You and your rival pour at the same time. Each round, the glass closest to the target wins a point. First player to 5 points wins the duel.',d:'<div style="font-size:34px">🏆</div><b>5 POINTS = VICTORY</b>'},
 {k:'02 / THE CONTROLS',t:'HOLD. POUR. RELEASE.',p:'Press and hold the demo button to pour. Your bottle drains as your glass fills. Release whenever you want to stop.',d:'<div style="font-size:30px">🥤</div><div class="tutorial-progress"><span id="demoFill" style="width:0"></span></div><button class="tutorial-hold" id="demoHold">HOLD TO POUR</button><p class="note" id="demoAmount">Try it now.</p>'},
 {k:'03 / THE BLIND DUEL',t:'NO PEEKING.',p:'Both players pour simultaneously. Your rival stays hidden behind a barrier until both players finish. Then the results are revealed.',d:'<div style="font-size:34px">🙈 ⚡ 🥤</div><b>THE BARRIER LIFTS AT THE REVEAL</b>'},
 {k:'04 / YOUR SETUP',t:'PICK YOUR CHALLENGE.',p:'Choose your bottle size and play Solo AI or Friend mode. Blind Duel is always on. Then start your first match!',d:'<div style="font-size:30px">🎮</div><b>YOU’RE READY TO PLAY</b>'}
];
function renderTutorial(){const s=tutorialSteps[tutorialStep];$('tutorialKicker').textContent=s.k;$('tutorialTitle').textContent=s.t;$('tutorialText').textContent=s.p;$('tutorialDemo').innerHTML=s.d;$('tutorialProgress').style.width=((tutorialStep+1)*25)+'%';$('tutorialDots').innerHTML=tutorialSteps.map((_,i)=>'<i class="'+(i===tutorialStep?'on':'')+'"></i>').join('');$('tutorialNext').textContent=tutorialStep===3?'LET’S PLAY ↗':'NEXT →';if(tutorialStep===1)bindTutorialDemo();}
function bindTutorialDemo(){const b=$('demoHold');if(!b)return;const down=e=>{e.preventDefault();if(tutorialTimer)return;let start=Date.now();tutorialTimer=setInterval(()=>{tutorialPour=Math.min(100,Math.round((Date.now()-start)/18));const f=$('demoFill');if(f)f.style.width=tutorialPour+'%';const m=$('demoAmount');if(m)m.textContent='Glass filling: '+tutorialPour+'%';if(tutorialPour>=100)clearInterval(tutorialTimer);},30)};const up=()=>{if(tutorialTimer){clearInterval(tutorialTimer);tutorialTimer=0;}b.textContent='POUR AGAIN';};b.addEventListener('pointerdown',down);['pointerup','pointercancel','lostpointercapture'].forEach(e=>b.addEventListener(e,up));}
$('guestStart').onclick=()=>{if(localStorage.getItem('pd_tutorial_done')==='1'){screen('home')}else{tutorialStep=0;renderTutorial();screen('tutorial')}};$('tutorialExit').onclick=()=>screen('welcome');$('tutorialNext').onclick=()=>{if(tutorialStep<3){tutorialStep++;renderTutorial()}else{localStorage.setItem('pd_tutorial_done','1');screen('home')}};
function saveGuestProgress(){try{if(score[0]>=5||score[1]>=5||left[0]<=0||left[1]<=0){localStorage.removeItem('pd_guest_progress');$('resumeNote').style.display='none';return;}const progress={round,score,left,size,mode,difficulty,displayMode,aiHistory};localStorage.setItem('pd_guest_progress',JSON.stringify(progress));$('resumeNote').style.display='block';if(mode==='solo'&&window.hatchable?.auth)window.hatchable.auth.getSession().then(s=>{if(s?.user)fetch('/api/progress',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({progress})}).catch(()=>{});}).catch(()=>{});}catch(e){}}
function resumeGuestProgress(){try{const s=JSON.parse(localStorage.getItem('pd_guest_progress')||'null');if(!s)return;size=s.size;mode=s.mode;difficulty=s.difficulty;displayMode=s.displayMode||'blind';choose('displayModeChoices','display',displayMode);round=s.round+1;score=s.score;left=s.left;aiHistory=Array.isArray(s.aiHistory)?s.aiHistory:[];glass=[0,0];active=[false,false];done=[false,false];finished=false;$('leftName').textContent=mode==='friend'?'PLAYER 1':'YOU';$('rightName').textContent=mode==='friend'?'PLAYER 2':'AI RIVAL';$('leftTitle').textContent=mode==='friend'?'PLAYER 1':'YOUR BOTTLE';$('rightTitle').textContent=mode==='friend'?'PLAYER 2':'AI RIVAL';$('rightHold').style.display=mode==='friend'?'block':'none';$('rightLock').style.display=mode==='friend'?'block':'none';$('gameArena').classList.add('blind');$('gameArena').classList.toggle('hide-opponent-supply',displayMode==='blind');$('gameArena').classList.remove('round-revealed');$('leftHold').disabled=false;$('rightHold').disabled=false;$('result').textContent='';$('nextBtn').style.display='none';$('roundLabel').textContent='ROUND '+String(round).padStart(2,'0');$('status').textContent='Welcome back! Your guest duel was saved on this device.';draw();screen('game');}catch(e){localStorage.removeItem('pd_guest_progress');}}
if(localStorage.getItem('pd_tutorial_done')==='1')$('resumeNote').style.display=localStorage.getItem('pd_guest_progress')?'block':'none';$('resumeGame').onclick=resumeGuestProgress;
function choose(group,key,val){document.querySelectorAll('#'+group+' .choice').forEach(b=>b.classList.toggle('selected',b.dataset[key]===val))}
document.querySelectorAll('[data-supply]').forEach(b=>b.onclick=()=>{size=+b.dataset.supply;choose('supplyChoices','supply',String(size))});
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;choose('modeChoices','mode',mode);$('difficultyBox').style.display=mode==='solo'?'block':'none'});
document.querySelectorAll('[data-diff]').forEach(b=>b.onclick=()=>{difficulty=b.dataset.diff;choose('difficultyBox','diff',difficulty)});
document.querySelectorAll('[data-display]').forEach(b=>b.onclick=()=>{displayMode=b.dataset.display;choose('displayModeChoices','display',displayMode)});
$('start').onclick=()=>mode==='online'?screen('online'):startGame();
$('onlineBack').onclick=()=>screen('home');
$('homeBtn').onclick=()=>{stopAll();screen('home')};
function startGame(){
 stopAll();round=1;score=[0,0];left=[size,size];glass=[0,0];active=[false,false];done=[false,false];finished=false;aiHistory=[];
 $('leftName').textContent=mode==='friend'?'PLAYER 1':'YOU';$('rightName').textContent=mode==='friend'?'PLAYER 2':'AI RIVAL';
 $('leftTitle').textContent=mode==='friend'?'PLAYER 1':'YOUR BOTTLE';$('rightTitle').textContent=mode==='friend'?'PLAYER 2':'AI RIVAL';
 $('rightHold').style.display=mode==='friend'?'block':'none';$('rightLock').style.display=mode==='friend'?'block':'none';
 $('gameArena').classList.add('blind');$('gameArena').classList.toggle('hide-opponent-supply',displayMode==='blind');$('gameArena').classList.remove('round-revealed');
 $('leftHold').disabled=false;$('rightHold').disabled=false;$('result').textContent='';$('nextBtn').style.display='none';
 $('roundLabel').textContent='ROUND 01';
 $('status').textContent=mode==='solo'?'Hold to pour. Your rival starts at the exact same time.':'Both players: press and hold your own button to pour simultaneously.';
 $('gameSub').textContent='Both pours begin together. Release to stop. The barrier lifts when both are finished.';
 draw();screen('game');
}
function draw(){
 for(let i=0;i<2;i++){
  const p=i?'right':'left';
  const bottleDimensions={355:[48,94],591:[54,108],828:[60,122],946:[64,130]}[size]||[54,108];
  $(p+'Bottle').style.width=bottleDimensions[0]+'px';
  $(p+'Bottle').style.height=bottleDimensions[1]+'px';
  $(p+'BottleFill').style.height=(Math.max(0,left[i]/size)*100)+'%';
  $(p+'Glass').style.height=(Math.min(100,glass[i]/cap*100))+'%';
  $(p+'Meter').textContent=Math.round(glass[i])+' mL in glass';
  $(p+'Supply').textContent=Math.round(left[i])+' mL remaining';
  $(p+'Score').textContent=score[i];
  const lock=$(p+'Lock');if(lock)lock.disabled=done[i]||glass[i]<=0;
 }
}
function visuals(i,on){
 const p=i?'right':'left';
 $(p+'Bottle').classList.toggle('tilt',on);$(p+'Stream').classList.toggle('flow',on);
 if(i===0||finished)$(p+'Hold').textContent=on?'POURING…':'HOLD TO POUR';
}
function updatePour(i,delta){
 const amount=Math.max(0,Math.min(delta,left[i],cap-glass[i]));
 glass[i]+=amount;left[i]-=amount;
}
function begin(i){
 if(finished||active[i]||done[i]||left[i]<=0||glass[i]>=cap)return;
 active[i]=true;visuals(i,true);
 if(mode==='solo'&&i===0&&!active[1]&&!done[1])startAI();
 $('status').textContent='Pour in progress. Release your button to stop.';
 let previous=0;
 const tick=t=>{
  if(!active[i])return;
  if(!previous)previous=t;
  const dt=Math.min(50,Math.max(0,t-previous));previous=t;
  updatePour(i,rate*dt/1000);draw();
  if(left[i]<=0.001||glass[i]>=cap-0.001){stop(i,true);return}
  raf[i]=requestAnimationFrame(tick);
 };
 raf[i]=requestAnimationFrame(tick);
}
function stop(i,finalize=false){
 if(active[i]){active[i]=false;if(raf[i])cancelAnimationFrame(raf[i]);raf[i]=0;visuals(i,false);}
 if(finalize&&!done[i]){done[i]=true;checkFinished();}
}
function lockPour(i){
 if(finished||done[i])return;
 stop(i,false);done[i]=true;$(i?'rightHold':'leftHold').disabled=true;checkFinished();
}
function startAI(){
 if(finished||active[1]||done[1])return;
 const reserveRounds=Math.max(1,7-round);
 const perRoundBudget=left[1]/reserveRounds;
 const average=aiHistory.length?aiHistory.reduce((a,b)=>a+b,0)/aiHistory.length:size*(difficulty==='easy'?.10:difficulty==='medium'?.13:.16);
 const multiplier=difficulty==='easy'?.94:difficulty==='medium'?1.04:1.14;
 const base=size*(difficulty==='easy'?.08:difficulty==='medium'?.10:.12);
 const strategicTarget=Math.max(base,average*multiplier);
 aiTarget=Math.max(1,Math.min(left[1],cap-glass[1],perRoundBudget,strategicTarget));
 active[1]=true;visuals(1,true);
 let previous=0;
 const tick=t=>{
  if(!active[1])return;
  if(!previous)previous=t;
  const dt=Math.min(50,Math.max(0,t-previous));previous=t;
  updatePour(1,Math.min(rate*dt/1000,Math.max(0,aiTarget-glass[1])));draw();
  if(glass[1]>=aiTarget-0.001||left[1]<=0.001||glass[1]>=cap-0.001){stop(1,true);return}
  raf[1]=requestAnimationFrame(tick);
 };
 raf[1]=requestAnimationFrame(tick);
}
function checkFinished(){
 if(done[0]&&done[1])finishRound();
 else $('status').textContent='Pour locked. Waiting for the round reveal…';
}
function finishRound(){
 if(finished)return;finished=true;
 $('gameArena').classList.add('round-revealed');visuals(1,false);
 if(Math.abs(glass[0]-glass[1])<1){$('result').textContent='TIE ROUND — NO POINT'}
 else if(glass[0]>glass[1]){score[0]++;$('result').textContent=(mode==='friend'?'PLAYER 1':'YOU')+' WIN THE ROUND'}
 else{score[1]++;$('result').textContent=(mode==='friend'?'PLAYER 2':'AI')+' WIN THE ROUND'}
 if(mode==='solo')aiHistory.push(glass[0]);
 draw();$('status').textContent='REVEAL! '+Math.round(glass[0])+' mL vs '+Math.round(glass[1])+' mL';
 if(score[0]>=5||score[1]>=5){$('result').textContent=(score[0]>=5?(mode==='friend'?'PLAYER 1':'YOU'):(mode==='friend'?'PLAYER 2':'AI'))+' WIN THE DUEL!';$('nextBtn').textContent='PLAY AGAIN'}
 else {
  const roundLoser=glass[0]>glass[1]?1:glass[1]>glass[0]?0:-1;
  if(roundLoser>=0&&left[roundLoser]<=0){
   $('result').textContent=roundLoser===0?(mode==='friend'?'PLAYER 2 WINS — PLAYER 1 RAN OUT':'AI WINS — YOU RAN OUT OF SUPPLY'):(mode==='friend'?'PLAYER 1 WINS — PLAYER 2 RAN OUT':'YOU WIN — AI RAN OUT OF SUPPLY');
   $('nextBtn').textContent='PLAY AGAIN';
  } else $('nextBtn').textContent='NEXT ROUND →';
 }
 $('nextBtn').style.display='block';
 saveGuestProgress();
}
function stopAll(){
 for(let i=0;i<2;i++){active[i]=false;if(raf[i])cancelAnimationFrame(raf[i]);raf[i]=0;visuals(i,false)}
}
function next(){
 if(score[0]>=5||score[1]>=5||left[0]<=0||left[1]<=0){startGame();return}
 round++;glass=[0,0];active=[false,false];done=[false,false];finished=false;
 $('roundLabel').textContent='ROUND '+String(round).padStart(2,'0');$('result').textContent='';$('nextBtn').style.display='none';
 $('leftHold').disabled=false;$('rightHold').disabled=false;$('gameArena').classList.remove('round-revealed');
 $('status').textContent=mode==='solo'?'Hold to pour. Your rival starts at the exact same time.':'Both players: press and hold your own button to pour simultaneously.';
 draw();
}
$('nextBtn').onclick=next;
['leftLock','rightLock'].forEach((id,i)=>{const el=$(id);if(el)el.onclick=()=>lockPour(i);});
function bind(id,i){
 const el=$(id);
 el.addEventListener('pointerdown',e=>{
  if(e.button!==undefined&&e.button!==0)return;
  e.preventDefault();
  try{el.setPointerCapture(e.pointerId)}catch(_){}
  begin(i);
 });
 const release=e=>{if(e)e.preventDefault();stop(i)};
 el.addEventListener('pointerup',release);
 el.addEventListener('pointercancel',release);
 el.addEventListener('lostpointercapture',release);
 el.addEventListener('contextmenu',e=>e.preventDefault());
}
bind('leftHold',0);bind('rightHold',1);
window.pourDuelSettings=()=>({size,mode,difficulty});
})();