(function(){
  var thresholds=[1,15,30,60,80,100];
  var icons=['🎨','🐌','✨','🔥','💫','👑'];
  var prizes=[
    {pos:0,icon:'⭐',reward:'All Rewards Pack'},
    {pos:1,icon:'🧸',reward:'Plush'},
    {pos:2,icon:'🏅',reward:'Standee'},
    {pos:3,icon:'🎁',reward:'Merch Pick'},
    {pos:4,icon:'📐',reward:'Design Pack'},
    {pos:5,icon:'🐚',reward:'Shelly Pack'},
    {pos:6,icon:'💗',reward:'Thank You'},
    {pos:7,icon:'💗',reward:'Thank You'}
  ];
  var currentState={workCount:0,tier:'certified',period:'monthly',claimed:{missions:[],tier:false},records:[]};

  function playGameCue(kind){
    try{
      var AudioContextClass=window.AudioContext||window.webkitAudioContext;if(!AudioContextClass)return;
      var audio=new AudioContextClass();var master=audio.createGain();var compressor=audio.createDynamicsCompressor();
      master.gain.value=.78;master.connect(compressor);compressor.connect(audio.destination);
      var patterns={claim:[659.25,880,1174.66],mission:[392,523.25,659.25,783.99,1046.5],jackpot:[261.63,392,523.25,659.25,1046.5,1318.51]};
      var notes=patterns[kind]||patterns.claim;var gap=kind==='jackpot'?.09:kind==='mission'?.085:.065;
      notes.forEach(function(frequency,index){
        var start=audio.currentTime+index*gap;var oscillator=audio.createOscillator();var gain=audio.createGain();
        oscillator.type=index%2?'triangle':'square';oscillator.frequency.setValueAtTime(frequency*.94,start);oscillator.frequency.exponentialRampToValueAtTime(frequency,start+.035);
        gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(kind==='jackpot'?.15:.105,start+.008);gain.gain.exponentialRampToValueAtTime(.0001,start+(kind==='jackpot'?.32:.2));
        oscillator.connect(gain);gain.connect(master);oscillator.start(start);oscillator.stop(start+(kind==='jackpot'?.34:.22));
      });
      var sampleRate=audio.sampleRate;var buffer=audio.createBuffer(1,Math.floor(sampleRate*.055),sampleRate);var data=buffer.getChannelData(0);
      for(var sample=0;sample<data.length;sample++)data[sample]=(Math.random()*2-1)*Math.pow(1-sample/data.length,3);
      var noise=audio.createBufferSource();var noiseGain=audio.createGain();noise.buffer=buffer;noiseGain.gain.value=kind==='jackpot'?.17:.08;noise.connect(noiseGain);noiseGain.connect(master);noise.start(audio.currentTime);noise.stop(audio.currentTime+.06);
      if(kind==='jackpot'){
        var bass=audio.createOscillator();var bassGain=audio.createGain();bass.type='sine';bass.frequency.setValueAtTime(145,audio.currentTime);bass.frequency.exponentialRampToValueAtTime(72,audio.currentTime+.28);bassGain.gain.setValueAtTime(.2,audio.currentTime);bassGain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.32);bass.connect(bassGain);bassGain.connect(master);bass.start();bass.stop(audio.currentTime+.34);
      }
      if(audio.state==='suspended')audio.resume();setTimeout(function(){audio.close();},1400);
    }catch(error){}
  }
  function playPortalRewardEffect(type,payload){
    payload=payload||{};var existing=document.getElementById('portal-reward-effect');if(existing)existing.remove();
    var overlay=document.createElement('div');overlay.id='portal-reward-effect';overlay.className='portal-reward-effect '+type;
    if(type==='tier-upgrade'){
      var platinum=payload.to==='platinum';overlay.innerHTML='<div class="portal-spotlight"></div><div class="portal-effect-card"><small>TIER UPGRADE</small><span>'+(platinum?'💎':'⭐')+'</span><strong>'+(platinum?'PLATINUM':'GOLD')+'</strong><em>'+(platinum?'A new level of creator prestige':'Your creator journey shines brighter')+'</em></div>';playGameCue('jackpot');
    }else if(type==='redeemed'){
      overlay.innerHTML='<div class="portal-effect-card redeemed-card"><small>REWARD ORDER</small><span>🎁</span><strong>REDEEMED</strong><em>'+Number(payload.points||0)+' POINTS RESERVED</em></div>';playGameCue('mission');
    }else if(type==='submission'){
      var count=Math.max(1,Number(payload.count)||1);var from=Math.max(0,Number(payload.from)||0);var to=Math.max(from+count,Number(payload.to)||0);overlay.innerHTML='<div class="submission-chip-rain">'+Array.from({length:Math.min(8,count+3)},function(_,index){return '<i style="--i:'+index+'">🔗</i>';}).join('')+'</div><div class="portal-effect-card submission-card"><small>WORKS RECEIVED</small><span>🎨</span><strong><b id="submission-effect-count">'+from+'</b> → '+to+'</strong><em>MISSION PROGRESS UPDATED</em></div>';playGameCue('claim');
    }else if(type==='chest'){
      overlay.innerHTML='<div class="portal-effect-card chest-card"><small>15-WORK CHEST</small><span>🎁</span><strong>UNLOCKED</strong><div class="chest-rewards"><b>🎫 Monthly Card</b><b>🐚 Shelly Coin ×500</b><b>🪙 Gold ×1000</b></div></div>';playGameCue('jackpot');
    }else if(type==='season'){
      overlay.innerHTML='<div class="portal-effect-card season-card"><small>NEW CREATOR SEASON</small><span>🎯</span><strong>'+String(payload.period||'NEW MONTH')+'</strong><div class="season-task-cards"><b>CREATE</b><b>CLAIM</b><b>DRAW</b></div></div>';playGameCue('mission');
    }else{return;}
    document.body.appendChild(overlay);requestAnimationFrame(function(){overlay.classList.add('show');});
    if(type==='submission'){
      var countNode=document.getElementById('submission-effect-count');var started=performance.now();
      requestAnimationFrame(function roll(now){var progress=Math.min(1,(now-started)/700);if(countNode)countNode.textContent=Math.round(from+(to-from)*progress);if(progress<1)requestAnimationFrame(roll);});
    }
    setTimeout(function(){overlay.classList.remove('show');setTimeout(function(){overlay.remove();},350);},type==='season'?2600:2200);
  }
  window.playCreatorRewardEffect=playPortalRewardEffect;
  window.playCreatorRewardEventQueue=function(events,onDisplayed,onComplete){
    var queue=Array.isArray(events)?events.slice(0,20):[];
    function next(){
      if(!queue.length){if(typeof onComplete==='function')onComplete();return;}
      var event=queue.shift();var payload=event&&event.payload||{};var delay=2500;
      if(event.event_type==='new_creator_month')playPortalRewardEffect('season',{period:event.period||payload.new_creator_period||'NEW MONTH'});
      else if(event.event_type==='tier_upgrade')playPortalRewardEffect('tier-upgrade',{from:payload.from_tier,to:payload.to_tier});
      else if(event.event_type==='mission_threshold'){
        var target=Number(payload.target)||Number(String(event.event_key||'').replace(/\D/g,''))||1;
        playMissionComplete(target);
        if(target===15){delay=4400;setTimeout(function(){playPortalRewardEffect('chest');},1850);}
      }else{next();return;}
      setTimeout(function(){if(typeof onDisplayed==='function')onDisplayed([event.id]);setTimeout(next,220);},delay);
    }
    next();
  };
  window.getCreatorMissionWorkCount=function(){return Number(currentState.workCount)||0;};
  window.animateCreatorPointSpend=function(amount){
    var node=document.getElementById('display-points');if(!node)return;var end=Number(String(node.textContent).replace(/[^0-9.-]/g,''));if(!Number.isFinite(end))return;
    var start=end+Math.max(0,Number(amount)||0);var began=performance.now();node.classList.add('points-slot-spend');
    requestAnimationFrame(function roll(now){var progress=Math.min(1,(now-began)/780);node.textContent=Math.round(start-(start-end)*progress);if(progress<1)requestAnimationFrame(roll);else setTimeout(function(){node.classList.remove('points-slot-spend');},260);});
  };

  function claimStorageKey(period){
    var uid=typeof currentUser!=='undefined'&&currentUser&&currentUser.uid?currentUser.uid:'preview-creator';
    return 'creator-lucky-claims:'+uid+':'+period;
  }
  function readClaims(period){
    try{
      var saved=JSON.parse(localStorage.getItem(claimStorageKey(period))||'{}');
      return {missions:Array.isArray(saved.missions)?saved.missions.map(Number):[],tier:saved.tier===true};
    }catch(error){return {missions:[],tier:false};}
  }
  function writeClaims(){
    try{localStorage.setItem(claimStorageKey(currentState.period),JSON.stringify(currentState.claimed));}catch(error){}
  }
  function drawStorageKey(period){
    var uid=typeof currentUser!=='undefined'&&currentUser&&currentUser.uid?currentUser.uid:'preview-creator';
    return 'creator-lucky-draws:'+uid+':'+period;
  }
  function readDraws(period){
    try{
      var saved=JSON.parse(localStorage.getItem(drawStorageKey(period))||'[]');
      return Array.isArray(saved)?saved:[];
    }catch(error){return [];}
  }
  function writeDraws(){
    try{localStorage.setItem(drawStorageKey(currentState.period),JSON.stringify(currentState.records));}catch(error){}
  }
  function earnedTicketCount(){
    var tierTickets=currentState.claimed.tier?(currentState.tier==='platinum'?2:currentState.tier==='gold'?1:0):0;
    return currentState.claimed.missions.length+tierTickets;
  }
  function claimedTicketCount(){
    try{
      var params=new URLSearchParams(window.location.search);
      var previewTickets=Number(params.get('draw-test-tickets'));
      if(params.has('preview')&&previewTickets>0)return Math.max(0,Math.floor(previewTickets)-currentState.records.length);
    }catch(error){}
    return Math.max(0,earnedTicketCount()-currentState.records.length);
  }
  function claimButton(label,disabled,claimed,action){
    return '<button class="lucky-claim-button'+(claimed?' claimed':'')+'" type="button"'+(disabled?' disabled':'')+(action?' onclick="'+action+'"':'')+'>'+label+'</button>';
  }
  function missionGroup(title,subtitle,groupClass,items){
    return '<section class="lucky-mission-group '+groupClass+'"><div class="lucky-mission-group-head"><span><strong>'+title+'</strong><small>'+subtitle+'</small></span><b>'+items.filter(function(item){return item.done;}).length+' / '+items.length+'</b></div><div class="lucky-mission-group-list">'+items.map(function(item){return item.html;}).join('')+'</div></section>';
  }
  function playClaimFeedback(amount){
    var root=document.getElementById('creator-lucky-draw');var effects=document.getElementById('lucky-claim-effects');
    if(root){root.classList.remove('claim-celebration');void root.offsetWidth;root.classList.add('claim-celebration');setTimeout(function(){root.classList.remove('claim-celebration');},900);}
    if(effects){effects.innerHTML='<div class="lucky-ticket-fly">🎟 <strong>+'+amount+'</strong></div><i>✦</i><i>✧</i><i>✦</i><i>✧</i><i>✦</i>';effects.classList.remove('show');void effects.offsetWidth;effects.classList.add('show');setTimeout(function(){effects.classList.remove('show');effects.innerHTML='';},1000);}
    playGameCue('claim');
  }
  function playMissionComplete(target){
    var root=document.getElementById('creator-lucky-draw');var effects=document.getElementById('lucky-claim-effects');if(!root||!effects)return;
    var colors=['#ffe56f','#ff72bd','#6ff4e5','#a985ff','#ffffff','#ff9b58'];
    effects.innerHTML='<div class="mission-complete-burst"><small>MISSION COMPLETE</small><strong>'+target+' WORKS!</strong></div>'+Array.from({length:24},function(_,index){var angle=Math.PI*2*index/24;var distance=90+(index%4)*18;return '<span class="mission-confetti" style="--x:'+Math.round(Math.cos(angle)*distance)+'px;--y:'+Math.round(Math.sin(angle)*distance)+'px;--c:'+colors[index%colors.length]+';--r:'+(index*37%180)+'deg"></span>';}).join('');
    effects.classList.remove('achievement');void effects.offsetWidth;effects.classList.add('achievement');root.classList.add('achievement-celebration');setTimeout(function(){effects.classList.remove('achievement');effects.innerHTML='';root.classList.remove('achievement-celebration');},1800);
    playGameCue('mission');
  }
  function playJackpot(reward,icon){
    var root=document.getElementById('creator-lucky-draw');var effects=document.getElementById('lucky-claim-effects');if(!root||!effects)return;
    effects.innerHTML='<div class="jackpot-rays"></div><div class="jackpot-burst"><small>★ JACKPOT ★</small><span>'+String(icon||'⭐')+'</span><strong>'+String(reward||'RARE REWARD')+'</strong></div>';
    effects.classList.remove('jackpot');void effects.offsetWidth;effects.classList.add('jackpot');root.classList.add('jackpot-celebration');
    setTimeout(function(){effects.classList.remove('jackpot');effects.innerHTML='';root.classList.remove('jackpot-celebration');},2400);
    playGameCue('jackpot');
  }
  function renderEffectTestPanel(root){
    try{
      var params=new URLSearchParams(window.location.search);
      if(!params.has('preview')||params.get('effect-tests')!=='1'||document.getElementById('lucky-effect-test-panel'))return;
      var panel=document.createElement('div');
      panel.id='lucky-effect-test-panel';panel.className='lucky-effect-test-panel';
      panel.innerHTML='<strong>FX TEST</strong><button type="button" onclick="previewMissionComplete(15)">🎉 MISSION</button><button type="button" onclick="previewClaimFeedback(1)">🎟 +1</button><button type="button" onclick="previewClaimFeedback(2)">🎟 +2</button><button type="button" onclick="previewJackpot()">⭐ JACKPOT</button><button type="button" onclick="playCreatorRewardEffect(\'tier-upgrade\',{to:\'gold\'})">⭐ GOLD UP</button><button type="button" onclick="playCreatorRewardEffect(\'redeemed\',{points:10})">🎁 REDEEM</button><button type="button" onclick="playCreatorRewardEffect(\'submission\',{count:5})">🎨 SUBMIT</button><button type="button" onclick="playCreatorRewardEffect(\'chest\')">🧰 CHEST</button><button type="button" onclick="playCreatorRewardEffect(\'season\',{period:\'DECEMBER\'})">🎯 SEASON</button><button type="button" onclick="previewLuckyDraw()">🎲 DRAW</button>';
      root.insertBefore(panel,root.children[1]||null);
    }catch(error){}
  }
  window.renderCreatorLuckyDraw=function(workCount,tier,period){
    var root=document.getElementById('creator-lucky-draw');
    if(!root)return;
    renderEffectTestPanel(root);
    workCount=Math.max(0,Number(workCount)||0);
    tier=String(tier||'certified').toLowerCase();
    var completed=thresholds.filter(function(value){return workCount>=value;}).length;
    currentState={workCount:workCount,tier:tier,period:period||'monthly',claimed:readClaims(period||'monthly'),records:readDraws(period||'monthly')};
    currentState.claimed.missions=currentState.claimed.missions.filter(function(target){return thresholds.indexOf(target)>=0&&workCount>=target;});
    if(tier!=='platinum'&&tier!=='gold')currentState.claimed.tier=false;
    var missionList=document.getElementById('lucky-mission-list');
    var missionItems=thresholds.map(function(target,index){
      var done=workCount>=target;
      var claimed=currentState.claimed.missions.indexOf(target)>=0;
      var progress=Math.min(100,Math.round(workCount/target*100));
      var extra=target===15?'Monthly Card · Shelly Coin ×500 · Gold ×1000':'';
      var remaining=Math.max(0,target-workCount);
      var button=claimed?claimButton('CLAIMED',true,true,''):done?claimButton('CLAIM +1',false,false,'claimCreatorMission('+target+')'):claimButton(remaining+' TO GO',true,false,'');
      return {done:done,html:'<div class="lucky-task'+(done?' done':'')+(claimed?' claimed':'')+(done&&!claimed?' claimable':'')+'"><span class="lucky-task-icon">'+icons[index]+'</span><div class="lucky-task-main"><div class="lucky-task-row"><span>'+target+' WORK'+(target===1?'':'S')+'</span><span>'+Math.min(workCount,target)+' / '+target+'</span></div><div class="lucky-task-track"><div class="lucky-task-fill" style="width:'+progress+'%"></div></div>'+(extra?'<div class="lucky-task-extra">'+extra+'</div>':'')+'</div>'+button+'</div>'};
    });
    missionList.innerHTML=missionGroup('START CREATING','Your first steps','starter',missionItems.slice(0,2))+missionGroup('BUILD MOMENTUM','Grow your monthly output','momentum',missionItems.slice(2,4))+missionGroup('CREATOR MASTERY','High-output creator goals','mastery',missionItems.slice(4,6));
    document.getElementById('lucky-ticket-count').textContent=claimedTicketCount();
    document.getElementById('lucky-mission-summary').textContent=completed+' / '+thresholds.length;
    document.getElementById('lucky-period-label').textContent=(period||'Monthly')+' progress';
    document.getElementById('lucky-tier-icon').textContent=tier==='platinum'?'💎':tier==='gold'?'⭐':'✅';
    document.getElementById('lucky-tier-title').textContent=tier==='platinum'?'Platinum Creator':tier==='gold'?'Gold Creator':'Certified Creator';
    var tierEligible=tier==='platinum'||tier==='gold';
    document.getElementById('lucky-tier-copy').textContent=tierEligible?'Verified from your current Discord creator role.':'Reach Gold or Platinum to unlock this monthly ticket.';
    var tierButton=document.getElementById('lucky-tier-ticket');
    var tierReward=tier==='platinum'?2:tier==='gold'?1:0;
    tierButton.textContent=currentState.claimed.tier?'CLAIMED':tierEligible?'CLAIM +'+tierReward:'LOCKED';
    tierButton.disabled=!tierEligible||currentState.claimed.tier;
    tierButton.classList.toggle('claimed',currentState.claimed.tier);
    tierButton.onclick=tierEligible&&!currentState.claimed.tier?window.claimCreatorTierTicket:null;
  };
  window.previewMissionComplete=function(target){playMissionComplete(Number(target)||15);};
  window.previewClaimFeedback=function(amount){playClaimFeedback(Number(amount)||1);};
  window.previewJackpot=function(){playJackpot('ALL REWARDS PACK','⭐');};
  window.claimCreatorMission=function(target){
    target=Number(target);
    if(thresholds.indexOf(target)<0||currentState.workCount<target||currentState.claimed.missions.indexOf(target)>=0)return;
    currentState.claimed.missions.push(target);
    writeClaims();
    window.renderCreatorLuckyDraw(currentState.workCount,currentState.tier,currentState.period);
    playClaimFeedback(1);
  };
  window.claimCreatorTierTicket=function(){
    if((currentState.tier!=='gold'&&currentState.tier!=='platinum')||currentState.claimed.tier)return;
    currentState.claimed.tier=true;
    var amount=currentState.tier==='platinum'?2:1;
    writeClaims();
    window.renderCreatorLuckyDraw(currentState.workCount,currentState.tier,currentState.period);
    playClaimFeedback(amount);
  };
  window.toggleLuckyDrawRecords=function(force){
    var panel=document.getElementById('lucky-records');
    var list=document.getElementById('lucky-records-list');
    if(!panel||!list)return;
    var shouldOpen=typeof force==='boolean'?force:panel.hidden;
    panel.hidden=!shouldOpen;
    if(!shouldOpen)return;
    var records=currentState.records||[];
    list.innerHTML=records.length?records.map(function(record){
      var date=record.created_at?new Date(record.created_at).toLocaleString():'Date unavailable';
      return '<div class="lucky-record-item"><span>'+String(record.icon||'🎁')+'</span><div><strong>'+String(record.reward||'Reward')+'</strong><small>'+String(record.period||'')+' · '+date+'</small></div></div>';
    }).join(''):'<div class="lucky-record-empty"><span>🎟</span><strong>No draws yet</strong><small>Every draw result, including Thank You, will appear here.</small></div>';
  };
  window.previewLuckyDraw=function(){
    var button=document.getElementById('lucky-grid-roll');
    var cells=Array.prototype.slice.call(document.querySelectorAll('#lucky-nine-grid .lucky-grid-cell')).sort(function(a,b){return Number(a.dataset.pos)-Number(b.dataset.pos);});
    var result=document.getElementById('lucky-result');
    if(!button||button.disabled||!cells.length)return;
    if(claimedTicketCount()<1){result.classList.remove('won');result.textContent='No tickets available. Complete and claim a mission first.';return;}
    var prize=prizes[Math.floor(Math.random()*prizes.length)];
    currentState.records.unshift({id:String(Date.now()),period:currentState.period,pos:prize.pos,icon:prize.icon,reward:prize.reward,created_at:new Date().toISOString()});
    writeDraws();
    document.getElementById('lucky-ticket-count').textContent=claimedTicketCount();
    button.disabled=true;result.classList.remove('won');result.textContent='Drawing...';
    var audio=null;
    try{var AudioContextClass=window.AudioContext||window.webkitAudioContext;if(AudioContextClass)audio=new AudioContextClass();}catch(error){}
    function playSpinTick(index,remaining){
      if(!audio)return;
      try{var oscillator=audio.createOscillator();var gain=audio.createGain();oscillator.type='square';oscillator.frequency.value=360+(index%cells.length)*22+(remaining<8?45:0);gain.gain.setValueAtTime(.0001,audio.currentTime);gain.gain.exponentialRampToValueAtTime(remaining<8?.12:.075,audio.currentTime+.004);gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.06);oscillator.connect(gain);gain.connect(audio.destination);oscillator.start();oscillator.stop(audio.currentTime+.065);}catch(error){}
    }
    function playResultSound(){
      if(!audio)return;
      var won=prize.reward!=='Thank You';var notes=won?[523.25,659.25,783.99,1046.5]:[440,392,329.63];
      notes.forEach(function(frequency,index){try{var oscillator=audio.createOscillator();var gain=audio.createGain();oscillator.type=won?'triangle':'sine';oscillator.frequency.value=frequency;var start=audio.currentTime+index*(won?.09:.12);gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(won?.13:.075,start+.015);gain.gain.exponentialRampToValueAtTime(.0001,start+(won?.32:.24));oscillator.connect(gain);gain.connect(audio.destination);oscillator.start(start);oscillator.stop(start+(won?.34:.26));}catch(error){}});
      setTimeout(function(){try{audio.close();}catch(error){}},900);
    }
    var target=prize.pos,total=41+target,step=0;
    function tick(){
      cells.forEach(function(cell){cell.classList.remove('active');});
      cells[step%cells.length].classList.add('active');step++;
      playSpinTick(step,total-step);
      if(step>=total){setTimeout(function(){result.textContent=prize.icon+' '+prize.reward;result.classList.add('won');button.disabled=false;if(prize.pos===0||prize.pos===1)playJackpot(prize.reward,prize.icon);else playResultSound();if(!document.getElementById('lucky-records').hidden)window.toggleLuckyDrawRecords(true);},240);return;}
      var remaining=total-step;
      setTimeout(tick,remaining>15?48:65+Math.pow(15-remaining,1.55)*4);
    }
    function startSpin(){
      if(audio&&audio.state!=='running'){result.textContent='Sound unavailable · Drawing...';}
      tick();
    }
    if(audio&&audio.state==='suspended'){
      var resumed=audio.resume();
      if(resumed&&typeof resumed.then==='function')resumed.then(startSpin).catch(startSpin);else startSpin();
    }else startSpin();
  };
  window.dispatchEvent(new Event('creator-reward-effects-ready'));
})();
