(function(){
  var thresholds=[1,15,30,60,80,100];
  var tierTicketCounts=[1,2,3,4,5,6];
  var icons=['🎨','🐌','✨','🔥','💫','👑'];
  var prizes=[
    {pos:0,icon:'⭐',reward:'All Rewards Pack',weight:.3,kind:'jackpot'},
    {pos:1,icon:'🧸',reward:'Plush Toy ×1',weight:.7,kind:'plush'},
    {pos:2,icon:'💎',reward:'Diamonds ×1500',weight:1.5,kind:'diamonds'},
    {pos:3,icon:'✦',reward:'2 Points',weight:3,kind:'points'},
    {pos:4,icon:'✦',reward:'1 Point',weight:5,kind:'points'},
    {pos:5,icon:'🐚',reward:'Shelly Coins ×200',weight:9.5,kind:'shelly'},
    {pos:6,icon:'🐚',reward:'Shelly Coins ×100',weight:30,kind:'shelly'},
    {pos:7,icon:'💗',reward:'Thank You',weight:50,kind:'none'}
  ];
  var currentState={workCount:0,submittedWorkCount:0,reviewFinal:false,tier:'certified',period:'monthly',access:{submissionsOpen:false,rewardsOpen:false},claimed:{missions:[],tier:false,continuous:false,quiz:false},records:[],ticketBalance:null,serverManaged:false,annualEngagement:{report_year:2026,reward_period:'2026-12',reserved:false,ballot_count:0,completed_steps:0,total_steps:3,eligible:false,claimed:false,tickets:1}};
  var annualEngagementLoading=false;
  var activeDraw=null;
  var drawOwner=null;
  var drawNeedsRefresh=false;
  var drawCloseTimer=null;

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
    }else if(type==='ballot'){
      var completed=Math.max(1,Math.min(2,Number(payload.completed)||1));overlay.innerHTML='<div class="portal-effect-card ballot-card"><small>ANNUAL AWARDS</small><span>🗳️</span><strong>BALLOT SEALED</strong><em>'+completed+' / 2 BALLOTS COMPLETED</em><div class="ballot-seal">✓ FINAL</div></div>';playGameCue(completed===2?'jackpot':'claim');
    }else if(type==='access-granted'){
      overlay.innerHTML='<div class="portal-effect-card access-card"><small>WELCOME TO YOYO CREATIVE STUDIO</small><span>✉️</span><strong>CREATOR ACCESS GRANTED</strong><em>YOUR CREATOR JOURNEY STARTS NOW</em><div class="access-pass">KOC · VERIFIED</div></div>';playGameCue('jackpot');
    }else if(type==='points-awarded'){
      var points=Math.max(0,Number(payload.points)||0);overlay.innerHTML='<div class="portal-effect-card points-awarded-card"><small>WORK REVIEW COMPLETE</small><span>✅</span><strong>APPROVED</strong><em>+'+points+' POINT'+(points===1?'':'S')+' ADDED</em><div class="point-counter">+'+points+'</div></div>';playGameCue('mission');
    }else if(type==='referral'){
      overlay.innerHTML='<div class="portal-effect-card referral-card"><small>CREATOR CONNECTION</small><div class="referral-link"><span>👤</span><i></i><span>👤</span></div><strong>REFERRAL CONFIRMED</strong><em>+1 BONUS POINT · PENDING SETTLEMENT</em></div>';playGameCue('claim');
    }else if(type==='shipped'){
      overlay.innerHTML='<div class="portal-effect-card shipped-card"><small>REWARD DELIVERY</small><span>📦</span><strong>SHIPPED</strong><em>'+String(payload.tracking||'TRACKING NUMBER READY')+'</em><div class="shipped-stamp">ON THE WAY</div></div>';playGameCue('mission');
    }else if(type==='community-milestone'){
      var target = Number(payload.target) === 600 ? 600 : 300;
      var unlockText = target === 600 ? 'ALL THREE REWARD TYPES UNLOCKED' : 'TWO REWARD TYPES UNLOCKED';
      var creatorCount=Math.max(target,Number(payload.active_creator_count)||target);overlay.innerHTML='<div class="milestone-confetti">'+Array.from({length:18},function(_,index){return '<i style="--i:'+index+'"></i>';}).join('')+'</div><div class="portal-spotlight"></div><div class="portal-effect-card community-milestone-card"><small>COMMUNITY MILESTONE</small><span>🎊</span><strong>'+creatorCount+' CREATORS</strong><em>WE REACHED IT TOGETHER</em><div class="milestone-unlock">🔓 '+unlockText+'</div></div>';playGameCue('jackpot');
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
      else if(event.event_type==='tier_upgrade'){
        delay=5200;
        showTierUpgradeNotice({from:payload.from_tier,to:payload.to_tier},function(){playPortalRewardEffect('tier-upgrade',{from:payload.from_tier,to:payload.to_tier});});
      }
      else if(event.event_type==='mission_threshold'){
        var target=Number(payload.target)||Number(String(event.event_key||'').replace(/\D/g,''))||1;
        playMissionComplete(target);
        if(target===15){delay=4400;setTimeout(function(){playPortalRewardEffect('chest');},1850);}
      }else if(event.event_type==='work_approved')playPortalRewardEffect('points-awarded',{points:payload.points||0});
      else if(event.event_type==='referral_confirmed')playPortalRewardEffect('referral',payload);
      else if(event.event_type==='reward_shipped')playPortalRewardEffect('shipped',{tracking:payload.tracking_number||''});
      else if(event.event_type==='community_milestone'){delay=3300;playPortalRewardEffect('community-milestone',payload);}
      else{next();return;}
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
  function showTierUpgradeNotice(payload,onConfirmed){
    var existing=document.getElementById('tier-upgrade-notice');if(existing)existing.remove();
    var platinum=String(payload&&payload.to||'').toLowerCase()==='platinum';var notice=document.createElement('div');notice.id='tier-upgrade-notice';notice.className='tier-upgrade-notice '+(platinum?'platinum':'gold');
    notice.innerHTML='<section role="dialog" aria-modal="true" aria-labelledby="tier-upgrade-notice-title"><small>CREATOR TIER UPGRADE</small><span>'+(platinum?'💎':'⭐')+'</span><strong id="tier-upgrade-notice-title">WELCOME TO '+(platinum?'PLATINUM':'GOLD')+'</strong><p>Your new tier is active. Claim '+(platinum?'3 monthly bonus draw tickets':'1 monthly bonus draw ticket')+' anytime from My Missions.</p><button type="button">REVEAL MY NEW TIER</button></section>';
    notice.querySelector('button').onclick=function(){notice.classList.remove('show');setTimeout(function(){notice.remove();if(typeof onConfirmed==='function')onConfirmed();},220);};
    document.body.appendChild(notice);requestAnimationFrame(function(){notice.classList.add('show');});
  }
  window.previewTierUpgradeNotice=function(tier){showTierUpgradeNotice({to:tier||'gold'},function(){playPortalRewardEffect('tier-upgrade',{to:tier||'gold'});});};
  function weightedPrize(){
    var roll=Math.random()*100;var cumulative=0;
    for(var index=0;index<prizes.length;index++){cumulative+=Number(prizes[index].weight)||0;if(roll<cumulative)return prizes[index];}
    return prizes[prizes.length-1];
  }

  function claimStorageKey(period){
    var uid=typeof currentUser!=='undefined'&&currentUser&&currentUser.uid?currentUser.uid:'preview-creator';
    var testRun='';try{var params=new URLSearchParams(window.location.search);if(params.has('preview')&&params.get('claim-test'))testRun=':'+params.get('claim-test').replace(/[^a-z0-9_-]/gi,'').slice(0,32);}catch(error){}
    return 'creator-lucky-claims:'+uid+':'+period+testRun;
  }
  function readClaims(period){
    try{
      var saved=JSON.parse(localStorage.getItem(claimStorageKey(period))||'{}');
      var legacyMissions=Array.isArray(saved.missions)?saved.missions.map(Number):[];
      var claimedMissions=Array.isArray(saved.missions)?saved.missions.map(Number):legacyMissions;
      if(saved.missionTier&&!claimedMissions.includes(Number(saved.missionTier)))claimedMissions.push(Number(saved.missionTier));
      return {missions:claimedMissions,tier:saved.tier===true,continuous:saved.continuous===true,quiz:saved.quiz===true};
    }catch(error){return {missions:[],tier:false,continuous:false,quiz:false};}
  }
  function writeClaims(){
    try{localStorage.setItem(claimStorageKey(currentState.period),JSON.stringify(currentState.claimed));}catch(error){}
  }
  function drawStorageKey(period){
    var uid=typeof currentUser!=='undefined'&&currentUser&&currentUser.uid?currentUser.uid:'preview-creator';
    var testRun='';try{var params=new URLSearchParams(window.location.search);if(params.has('preview')&&params.get('claim-test'))testRun=':'+params.get('claim-test').replace(/[^a-z0-9_-]/gi,'').slice(0,32);}catch(error){}
    return 'creator-lucky-draws:'+uid+':'+period+testRun;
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
    var tierTickets=currentState.claimed.tier?(currentState.tier==='platinum'?3:currentState.tier==='gold'?1:0):0;
    return currentState.claimed.missions.reduce(function(total,target){var index=thresholds.indexOf(Number(target));return total+(index>=0?tierTicketCounts[index]:0);},tierTickets);
  }
  function highestMissionTier(workCount){
    var eligible=thresholds.filter(function(target){return workCount>=target;});
    return eligible.length?eligible[eligible.length-1]:0;
  }
  function drawWindowOpen(){
    var closeAt=currentState.access.rewardsCloseAt;
    return currentState.access.rewardsOpen&&(!closeAt||Date.now()<Date.parse(closeAt));
  }
  function waitingForDrawState(){
    return !window._localDashboardPreview&&typeof window.creatorLuckyDrawRequest==='function'&&!currentState.serverManaged;
  }
  function drawTime(timestamp){
    var date=new Date(timestamp);
    if(!timestamp||!Number.isFinite(date.getTime()))return 'Date unavailable';
    return date.toLocaleString('en-US',{timeZone:'Etc/GMT+7',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' (UTC−7)';
  }
  function renderDrawStatus(){
    if(drawCloseTimer!==null)clearTimeout(drawCloseTimer);
    drawCloseTimer=null;
    var open=drawWindowOpen();
    var status=document.getElementById('lucky-activity-status');
    var closeAt=Date.parse(currentState.access.rewardsCloseAt);
    var message='Mission tickets can still be claimed. Draw when reward redemption opens.';
    if(open){
      if(Number.isFinite(closeAt)){
        drawCloseTimer=setTimeout(function(){
          drawCloseTimer=null;
          if(typeof currentUser!=='undefined'&&currentUser!==drawOwner)return;
          window.renderCreatorLuckyDraw(currentState.workCount,currentState.tier,currentState.period,currentState.access);
        },Math.min(2147483647,Math.max(1,closeAt-Date.now())));
      }
      message=Number.isFinite(closeAt)
        ?'Closes '+drawTime(closeAt)
        :'Draw during reward redemption. Check Discord for the deadline.';
    }
    if(status)status.innerHTML='<strong>'+(open?'Open':'Closed')+'</strong><span>'+message+'</span>';
    document.getElementById('creator-lucky-draw').classList.toggle('draw-locked',!open);
    var button=document.getElementById('lucky-grid-roll');
    if(button)button.disabled=drawDisabled();
  }
  function renderDrawSummary(){
    var records=currentState.records;
    var latest=document.getElementById('lucky-latest-draw');
    var count=document.getElementById('lucky-history-count');
    var waiting=waitingForDrawState();
    document.getElementById('lucky-ticket-count').textContent=waiting?'–':claimedTicketCount();
    if(count)count.textContent=waiting?'':'('+records.length+')';
    if(latest)latest.textContent=waiting?'Loading results…':records.length?'Latest · '+records[0].reward:'No draws yet';
    var history=document.getElementById('lucky-records');
    if(history&&!history.hidden)window.toggleLuckyDrawRecords(true);
  }
  function claimedTicketCount(){
    try{
      var params=new URLSearchParams(window.location.search);
      var previewTickets=Number(params.get('draw-test-tickets'));
      if(params.has('preview')&&previewTickets>0)return Math.max(0,Math.floor(previewTickets)-currentState.records.length);
    }catch(error){}
    if(currentState.serverManaged&&Number.isFinite(Number(currentState.ticketBalance)))return Math.max(0,Number(currentState.ticketBalance));
    return Math.max(0,earnedTicketCount()-currentState.records.length);
  }
  function claimButton(label,disabled,claimed,action){
    return '<button class="lucky-claim-button'+(claimed?' claimed':'')+'" type="button"'+(disabled?' disabled':'')+(action?' onclick="'+action+'"':'')+'>'+label+'</button>';
  }
  function missionGroup(title,subtitle,groupClass,items){
    return '<section class="lucky-mission-group '+groupClass+'"><div class="lucky-mission-group-head"><span><strong>'+title+'</strong><small>'+subtitle+'</small></span><b>'+items.filter(function(item){return item.done;}).length+' / '+items.length+'</b></div><div class="lucky-mission-group-list">'+items.map(function(item){return item.html;}).join('')+'</div></section>';
  }
  function annualShareMission(){
    var state=typeof window.getAnnualShareMissionState==='function'?window.getAnnualShareMissionState():{status:'not_submitted'};
    var status=String(state.status||'not_submitted');
    var released=state.released!==false;
    var approved=status==='approved';var claimed=approved&&state.claimed===true;var pending=status==='pending';
    var label=!released?'LOCKED':claimed?'REWARDS CLAIMED':approved?'CLAIM REWARDS':pending?'UNDER REVIEW':'SHARE REPORT';
    var action=!released?'':approved&&!claimed?'claimAnnualShareReward()':!pending&&!claimed?'openAnnualShareSubmission()':'';
    var showBonus=(!approved&&!pending)||state.platform==='TikTok';
    var note=!released?(state.opening?'Opens '+state.opening:'Yearbook reservation required'):claimed?'Claim recorded':approved?'Your post was approved. Claim below.':pending?'Return here after approval':'Share anywhere for the card. TikTok adds 2 draw tickets.';
    var bonus=showBonus?'<article class="annual-share-bonus"><span class="annual-share-bonus-chip">TIKTOK ONLY</span><b>🎟 ×2</b><span>EXTRA DRAW TICKETS</span></article>':'';
    return '<section class="annual-share-mission'+(claimed?' complete':approved?' claimable':pending?' pending':'')+'">'+
      '<div class="annual-share-mission-head"><span>2026 YEARBOOK</span><div><strong>SHARE YOUR ANNUAL REPORT</strong><small>'+note+'</small></div></div>'+
      '<div class="annual-share-rewards"><article class="annual-badge-reward"><img src="assets/rewards/annual-creator-badge.jpg" alt="Limited-edition anniversary Creator ID card"><div><small>ANY SUPPORTED PLATFORM</small><b>CREATOR ID CARD</b><span>FREE · LIMITED PHYSICAL EDITION</span></div></article>'+bonus+'</div>'+
      '<button type="button"'+(action?' onclick="'+action+'"':' disabled')+'>'+label+'</button></section>';
  }
  window.refreshAnnualShareMission=function(){
    var current=document.querySelector('.annual-share-mission');
    if(current)current.outerHTML=annualShareMission();
    updateMissionNotificationDot();
  };
  function faqQuizMission(){
    var claimed=currentState.claimed.quiz===true;
    return '<section class="faq-quiz-mission'+(claimed?' complete':'')+'"><span class="faq-quiz-icon">🧠</span><div><small>KNOWLEDGE CHALLENGE</small><strong>FAQ QUICK QUIZ</strong><p>5 / 5 TO WIN</p></div><button class="lucky-ticket-chip faq-quiz-ticket '+(claimed?'claimed':'claimable')+'" type="button"'+(claimed?' disabled':' onclick="openCreatorFaqQuiz()"')+'><i>🎟</i><b>×1</b><small>'+(claimed?'CLAIMED':'PLAY QUIZ')+'</small></button></section>';
  }
  function annualEngagementMission(){
    var state=currentState.annualEngagement||{};var ballots=Math.max(0,Math.min(2,Number(state.ballot_count)||0));var reserved=state.reserved===true;var complete=state.eligible===true;var claimed=state.claimed===true;
    var label=claimed?'CLAIMED':complete?'CLAIM +1':annualEngagementLoading?'CHECKING...':((reserved?1:0)+ballots)+' / 3';
    var note=claimed?'Added to your December draw tickets':complete?'Both ballots and your report reservation are complete':!reserved?'Reserve your Yearbook and submit both award ballots':'Submit both annual award ballots to finish';
    if (!claimed && !complete && !annualEngagementLoading && typeof isAnnualVotingClosed === 'function' && isAnnualVotingClosed()) {
      note=ballots===2?'Reserve your Yearbook to finish this mission':reserved?'Voting is closed. Your Yearbook reservation is saved.':'Voting is closed. You can still reserve your Yearbook.';
    }
    return '<section class="annual-engagement-mission'+(claimed?' complete':complete?' claimable':'')+'"><span class="annual-engagement-icon">🏆</span><div><small>2026 ANNUAL PARTICIPATION</small><strong>VOTE + RESERVE</strong><p>'+note+'</p><div class="annual-engagement-checks"><b class="'+(ballots===2?'done':'')+'">'+(ballots===2?'✓':'○')+' VOTES '+ballots+'/2</b><b class="'+(reserved?'done':'')+'">'+(reserved?'✓':'○')+' YEARBOOK RESERVED</b></div></div><button class="lucky-ticket-chip '+(claimed?'claimed':complete?'claimable':'locked')+'" type="button"'+(complete&&!claimed?' onclick="claimAnnualEngagementTicket()"':' disabled')+'><i>🎟</i><b>×1</b><small>'+label+'</small></button></section>';
  }
  function renderAnnualEngagementMission(){
    var specialList=document.getElementById('lucky-special-mission-list');if(!specialList)return;
    var existing=specialList.querySelector('.annual-engagement-mission');if(existing)existing.outerHTML=annualEngagementMission();
  }
  async function loadAnnualEngagementMission(){
    if(annualEngagementLoading||typeof creatorAuthSession==='undefined'||!creatorAuthSession||typeof supabaseFetch!=='function')return;
    annualEngagementLoading=true;renderAnnualEngagementMission();
    try{
      var response=await supabaseFetch(SUPABASE_URL+'/rest/v1/rpc/get_creator_annual_engagement_mission',{method:'POST',body:JSON.stringify({p_project_key:PROJECT_KEY,p_report_year:2026})});
      if(!response.ok)throw new Error(await response.text()||'Unable to load annual participation mission');
      currentState.annualEngagement=await response.json()||currentState.annualEngagement;
    }catch(error){console.error('Annual engagement mission failed:',error);}finally{annualEngagementLoading=false;renderAnnualEngagementMission();updateMissionNotificationDot();}
  }
  window.claimAnnualEngagementTicket=async function(){
    if(!currentState.annualEngagement||!currentState.annualEngagement.eligible||currentState.annualEngagement.claimed)return;
    try{
      var response=await supabaseFetch(SUPABASE_URL+'/rest/v1/rpc/claim_creator_annual_engagement_ticket',{method:'POST',body:JSON.stringify({p_project_key:PROJECT_KEY,p_report_year:2026})});
      if(!response.ok)throw new Error(await response.text()||'Unable to claim annual participation ticket');
      var result=await response.json()||{};currentState.annualEngagement.claimed=true;currentState.annualEngagement.reward_period=result.reward_period||'2026-12';
      if(typeof window.creatorLuckyDrawRequest==='function'){var refreshed=await window.creatorLuckyDrawRequest('state');window.setCreatorLuckyDrawServerState(refreshed.state||{});}else{renderAnnualEngagementMission();}
      updateMissionNotificationDot();playClaimFeedback(1);
      if(typeof showToast==='function')showToast('1 ticket added to your December Lucky Draw.','success');
    }catch(error){showLuckyError(error);}
  };
  function updateMissionNotificationDot(){
    var annualState=typeof window.getAnnualShareMissionState==='function'?window.getAnnualShareMissionState():{status:'not_submitted',claimed:false};
    var categoryState={
      tier:(currentState.tier==='gold'||currentState.tier==='platinum')&&!currentState.claimed.tier,
      works:currentState.reviewFinal&&(
        thresholds.some(function(target){return currentState.workCount>=target&&!currentState.claimed.missions.includes(target);})||
        drawWindowOpen()&&currentState.workCount>=15&&!currentState.claimed.continuous
      ),
      special:String(annualState.status||'')==='approved'&&annualState.claimed!==true||!currentState.claimed.quiz||currentState.annualEngagement&&currentState.annualEngagement.eligible===true&&currentState.annualEngagement.claimed!==true
    };
    var hasUnclaimed=categoryState.tier||categoryState.works||categoryState.special;
    ['creator-missions-dot','lucky-missions-panel-dot'].forEach(function(id){var dot=document.getElementById(id);if(dot)dot.hidden=!hasUnclaimed;});
    Object.keys(categoryState).forEach(function(category){var dot=document.getElementById('mission-category-dot-'+category);if(dot)dot.hidden=!categoryState[category];});
    var tab=document.getElementById('creator-missions-tab');if(tab)tab.classList.toggle('has-unclaimed',hasUnclaimed);
    return hasUnclaimed;
  }
  window.updateMissionNotificationDot=updateMissionNotificationDot;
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
  function showDrawResult(prize){
    var existing=document.getElementById('lucky-draw-result-modal');if(existing)existing.remove();
    var won=prize.reward!=='Thank You';var jackpot=prize.pos===0;
    var modal=document.createElement('div');modal.id='lucky-draw-result-modal';modal.className='lucky-draw-result-modal'+(won?' won':' missed')+(jackpot?' jackpot-result':'');
    modal.innerHTML='<div class="lucky-draw-result-card" role="dialog" aria-modal="true" aria-labelledby="lucky-draw-result-title"><button class="lucky-draw-result-close" type="button" aria-label="Close result">×</button><small>'+(jackpot?'★ JACKPOT ★':won?'YOU WON':'DRAW RESULT')+'</small><span>'+String(prize.icon||'🎁')+'</span><strong id="lucky-draw-result-title">'+String(prize.reward||'Reward')+'</strong><em>'+(won?'Added to your draw history.':'Better luck on your next draw!')+'</em><button class="lucky-draw-result-confirm" type="button">OK</button></div>';
    function close(){modal.classList.remove('show');setTimeout(function(){modal.remove();},220);}
    modal.querySelector('.lucky-draw-result-close').onclick=close;modal.querySelector('.lucky-draw-result-confirm').onclick=close;
    modal.addEventListener('click',function(event){if(event.target===modal)close();});
    document.body.appendChild(modal);requestAnimationFrame(function(){modal.classList.add('show');});
  }
  function renderEffectTestPanel(root){
    try{
      var params=new URLSearchParams(window.location.search);
      if(!params.has('preview')||params.get('effect-tests')==='0'||document.getElementById('lucky-effect-test-panel'))return;
      var panel=document.createElement('div');
      panel.id='lucky-effect-test-panel';panel.className='lucky-effect-test-panel';
      panel.innerHTML='<strong>FX TEST</strong><button type="button" onclick="previewMissionTier(1)">1W</button><button type="button" onclick="previewMissionTier(15)">15W</button><button type="button" onclick="previewMissionTier(30)">30W</button><button type="button" onclick="previewMissionTier(60)">60W</button><button type="button" onclick="previewMissionTier(80)">80W</button><button type="button" onclick="previewMissionTier(100)">100W</button><button type="button" onclick="previewMissionComplete(15)">🎉 MISSION</button><button type="button" onclick="previewClaimFeedback(1)">🎟 +1</button><button type="button" onclick="previewClaimFeedback(2)">🎟 +2</button><button type="button" onclick="previewClaimFeedback(3)">🎟 +3</button><button type="button" onclick="previewJackpot()">⭐ JACKPOT</button><button type="button" onclick="previewDrawResult(2)">🎁 WIN POPUP</button><button type="button" onclick="previewDrawResult(7)">💗 THANK YOU</button><button type="button" onclick="previewTierUpgradeNotice(\'gold\')">⭐ GOLD UP</button><button type="button" onclick="previewTierUpgradeNotice(\'platinum\')">💎 PLATINUM UP</button><button type="button" onclick="playCreatorRewardEffect(\'redeemed\',{points:10})">🎁 REDEEM</button><button type="button" onclick="playCreatorRewardEffect(\'submission\',{count:5})">🎨 SUBMIT</button><button type="button" onclick="playCreatorRewardEffect(\'chest\')">🧰 CHEST</button><button type="button" onclick="playCreatorRewardEffect(\'season\',{period:\'DECEMBER\'})">🎯 SEASON</button><button type="button" onclick="playCreatorRewardEffect(\'ballot\',{completed:2})">🗳️ VOTE</button><button type="button" onclick="playCreatorRewardEffect(\'access-granted\')">✉️ WELCOME</button><button type="button" onclick="playCreatorRewardEffect(\'points-awarded\',{points:18})">✅ APPROVED</button><button type="button" onclick="playCreatorRewardEffect(\'referral\')">🤝 REFERRAL</button><button type="button" onclick="playCreatorRewardEffect(\'shipped\',{tracking:\'YT20261208001\'})">📦 SHIPPED</button><button type="button" onclick="playCreatorRewardEffect(\'community-milestone\',{active_creator_count:300})">🎊 300 CREATORS</button><button type="button" onclick="previewFaqQuiz()">🧠 FAQ QUIZ</button><button type="button" onclick="previewLuckyDraw()">🎲 DRAW</button>';
      root.insertBefore(panel,root.children[1]||null);
    }catch(error){}
  }
  window.previewMissionTier=function(target){
    target=thresholds.indexOf(Number(target))>=0?Number(target):1;
    currentState.serverManaged=false;
    currentState.claimed={missions:[],tier:false,continuous:false,quiz:false};
    currentState.records=[];
    try{localStorage.removeItem(claimStorageKey(currentState.period));localStorage.removeItem(drawStorageKey(currentState.period));}catch(error){}
    window.renderCreatorLuckyDraw(target,currentState.tier,currentState.period,{submissionsOpen:false,rewardsOpen:true,reviewFinal:true,submittedWorkCount:target});
    var task=document.querySelector('.lucky-task.final-tier');if(task)task.scrollIntoView({behavior:'smooth',block:'center'});
  };
  function renderContinuousProgress(state){
    var progress=document.getElementById('cc-work-progress');
    if(!progress)return;
    var final=state.reviewFinal&&(!state.access.submissionsOpen||state.submittedWorkCount>0);
    var count=final?state.workCount:state.submittedWorkCount;
    var percent=Math.min(100,count*100/15);
    var unlocked=0,unclaimed=0;
    thresholds.forEach(function(target,index){
      if(!final||count<target)return;
      unlocked+=tierTicketCounts[index];
      if(!state.claimed.missions.includes(target))unclaimed+=tierTicketCounts[index];
    });
    var next=thresholds.find(function(target){return count<target;});
    var note=final
      ? (unclaimed?'Claim '+unclaimed+' ticket'+(unclaimed===1?'':'s')+' in Works. ':unlocked?'All work tickets claimed. ':'')+
        (next?'Next tier at '+next+' valid work'+(next===1?'':'s')+'.':'All tiers reached.')
      : 'We combine all batches and count each link once. Work tickets unlock after review.';
    progress.innerHTML='<div class="lucky-work-totals">'+
      '<span><strong>'+state.submittedWorkCount+'</strong>Unique links</span>'+
      '<span><strong>'+(final?count:'–')+'</strong>Valid works</span>'+
      '<span><strong>'+(final?unlocked:'–')+'</strong>Work tickets</span></div>'+
      '<div class="cc-heading"><span>Continuous Creation</span><strong>'+(final&&count>=15?'15 / 15 reached':Math.min(15,count)+' / 15 '+(final?'valid':'submitted'))+'</strong></div>'+
      '<div class="submission-progress-track cc-snail-track" role="progressbar" aria-label="'+(final?'Valid works':'Submitted links')+'" aria-valuemin="0" aria-valuemax="15" aria-valuenow="'+Math.min(count,15)+'">'+
      '<div class="submission-progress-fill" style="width:'+percent+'%"></div>'+
      '<img class="cc-snail-marker" src="assets/yoyo-snail-logo.webp" alt="" style="left:clamp(21px,'+percent+'%,calc(100% - 21px))"></div>'+
      '<div class="cc-note">'+note+'</div>';
  }

  window.renderCreatorLuckyDraw=function(workCount,tier,period,access){
    var root=document.getElementById('creator-lucky-draw');
    if(!root)return;
    renderEffectTestPanel(root);
    workCount=Math.max(0,Number(workCount)||0);
    tier=String(tier||'certified').toLowerCase();
    var completed=thresholds.filter(function(value){return workCount>=value;}).length;
    access=access||{};
    var owner=typeof currentUser==='undefined'?null:currentUser;
    var changed=owner!==drawOwner||currentState.period!==(period||'monthly');
    if(changed){
      activeDraw=null;
      drawNeedsRefresh=false;
      drawOwner=owner;
      var previousResult=document.getElementById('lucky-result');
      if(previousResult){previousResult.classList.remove('won');previousResult.textContent='';}
      var modal=document.getElementById('lucky-draw-result-modal');
      if(modal)modal.remove();
      window.toggleLuckyDrawRecords(false);
    }
    var previousServerState=currentState.serverManaged&&!changed?currentState:null;var annualEngagement=currentState.annualEngagement;
    currentState={workCount:workCount,submittedWorkCount:Math.max(workCount,Number(access.submittedWorkCount)||0),reviewFinal:access.reviewFinal===true,tier:tier,period:period||'monthly',access:{submissionsOpen:access.submissionsOpen===true,rewardsOpen:access.rewardsOpen===true,submissionsCloseAt:access.submissionsCloseAt||null,rewardsCloseAt:access.rewardsCloseAt||null,submittedWorkCount:Math.max(workCount,Number(access.submittedWorkCount)||0),reviewFinal:access.reviewFinal===true},claimed:previousServerState?previousServerState.claimed:readClaims(period||'monthly'),records:previousServerState?previousServerState.records:readDraws(period||'monthly'),ticketBalance:previousServerState?previousServerState.ticketBalance:null,serverManaged:Boolean(previousServerState),annualEngagement:annualEngagement};
    renderContinuousProgress(currentState);
    var finalTier=highestMissionTier(workCount);
    if(workCount<15)currentState.claimed.continuous=false;
    if(tier!=='platinum'&&tier!=='gold')currentState.claimed.tier=false;
    var missionList=document.getElementById('lucky-mission-list');
    var missionItems=thresholds.map(function(target,index){
      var done=workCount>=target;
      var claimed=currentState.claimed.missions.includes(target);
      var progress=Math.min(100,Math.round(workCount/target*100));
      var isFinal=target===finalTier;
      var canClaim=currentState.reviewFinal&&done&&!claimed;
      var ticketAction=canClaim?' onclick="claimCreatorMission('+target+')"':'';
      var ticketState=claimed?' claimed':canClaim?' claimable':' locked';
      var ticketStatus=claimed?'CLAIMED':canClaim?'CLAIM':!currentState.reviewFinal?'REVIEW':'LOCKED';
      var ticketChip='<button class="lucky-ticket-chip'+ticketState+'" type="button"'+ticketAction+(canClaim?'':' disabled')+'><i>🎟</i><b>×'+tierTicketCounts[index]+'</b><small>'+ticketStatus+'</small></button>';
      return {done:done,ticketChip:ticketChip,html:'<div class="lucky-task'+(done?' done':'')+(claimed?' claimed':'')+(isFinal?' final-tier':'')+(canClaim?' claimable':'')+'"><span class="lucky-task-icon">'+icons[index]+'</span><div class="lucky-task-main"><div class="lucky-task-row"><span>'+target+' VALID WORK'+(target===1?'':'S')+'</span>'+ticketChip+'</div><div class="lucky-task-track"><div class="lucky-task-fill" style="width:'+progress+'%"></div></div></div></div>'};
    });
    var continuousClaimed=currentState.claimed.continuous;
    var ticketClaimed=currentState.claimed.missions.includes(15);
    var qualified=currentState.reviewFinal&&workCount>=15;
    var continuousReady=qualified&&drawWindowOpen()&&!continuousClaimed;
    var ticketReady=qualified&&!ticketClaimed;
    var lockedLabel=currentState.reviewFinal?Math.max(0,15-workCount)+' TO GO':'WAITING FOR REVIEW';
    var ticketButton=claimButton(ticketClaimed?'TICKETS CLAIMED':ticketReady?'CLAIM ×2':lockedLabel,!ticketReady,ticketClaimed,ticketReady?'claimCreatorMission(15)':'');
    var continuousButton=claimButton(continuousClaimed?'REWARD CLAIMED':continuousReady?'CLAIM PACK':qualified?'REWARDS CLOSED':lockedLabel,!continuousReady,continuousClaimed,continuousReady?'claimContinuousCreationReward()':'');
    var continuous='<section class="continuous-reward-card'+(workCount>=15?' unlocked':'')+(ticketReady||continuousReady?' claimable':'')+'"><div class="continuous-reward-title"><span>✦</span><div><strong>15 WORKS</strong><em>DOUBLE WIN</em></div></div><div class="continuous-reward-actions"><article><span>🎟 ×2 TICKETS</span>'+ticketButton+'</article><article><div><span>🎁 CREATION PACK</span><small>Monthly Card · 500 Shelly · 1000 Gold</small></div>'+continuousButton+'</article></div></section>';
    missionList.innerHTML=missionGroup('START CREATING','Final valid-work results','starter',missionItems.slice(0,1))+continuous+missionGroup('BUILD MOMENTUM','Grow your verified monthly output','momentum',missionItems.slice(2,4))+missionGroup('CREATOR MASTERY','High-output creator goals','mastery',missionItems.slice(4,6));
    var specialList=document.getElementById('lucky-special-mission-list');if(specialList)specialList.innerHTML=annualEngagementMission()+faqQuizMission()+annualShareMission();
    renderDrawSummary();
    document.getElementById('lucky-mission-summary').textContent=completed+' / '+thresholds.length;
    document.getElementById('lucky-period-label').textContent=(period||'Monthly')+' progress';
    renderDrawStatus();
    var tierList=document.getElementById('lucky-tier-benefit-list');
    if(tierList)tierList.innerHTML=[
      {key:'gold',icon:'⭐',title:'Gold Creator',tickets:1},
      {key:'platinum',icon:'💎',title:'Platinum Creator',tickets:3}
    ].map(function(item){
      var isCurrent=tier===item.key;var canClaim=isCurrent&&!currentState.claimed.tier;
      var label=isCurrent&&currentState.claimed.tier?'CLAIMED':canClaim?'CLAIM +'+item.tickets:tier==='certified'?item.title.toUpperCase()+' ONLY':tier==='gold'&&item.key==='platinum'?'UPGRADE TO UNLOCK':'PLATINUM BENEFIT ACTIVE';
      return '<div class="lucky-tier-benefit tier-'+item.key+(isCurrent?' current':' locked')+'"><span>'+item.icon+'</span><div><strong>'+item.title+'</strong><small>Monthly tier benefit · 🎟 ×'+item.tickets+(isCurrent?' · Verified from Discord':'')+'</small></div><button class="lucky-claim-button'+(isCurrent&&currentState.claimed.tier?' claimed':'')+'" type="button"'+(canClaim?' onclick="claimCreatorTierTicket()"':' disabled')+'>'+label+'</button></div>';
    }).join('');
    updateMissionNotificationDot();
    loadAnnualEngagementMission();
  };
  window.previewMissionComplete=function(target){playMissionComplete(Number(target)||15);};
  window.previewClaimFeedback=function(amount){playClaimFeedback(Number(amount)||1);};
  window.previewJackpot=function(){playJackpot('ALL REWARDS PACK','⭐');};
  window.previewDrawResult=function(position){var prize=prizes.find(function(item){return item.pos===Number(position);})||prizes[2];showDrawResult(prize);};
  window.setCreatorLuckyDrawServerState=function(state){
    state=state||{};var claims=state.claims||{};
    if(currentState.serverManaged&&Array.isArray(state.records)&&state.records.length<currentState.records.length)return;
    drawNeedsRefresh=false;
    currentState.workCount=Math.max(0,Number(state.work_count)||0);
    currentState.submittedWorkCount=Math.max(currentState.workCount,Number(state.submitted_work_count)||0);
    currentState.reviewFinal=state.review_final===true;
    currentState.tier=String(state.tier||currentState.tier||'certified').toLowerCase();
    currentState.claimed={missions:thresholds.filter(function(target){return Boolean(claims['mission_'+target])||Number(claims.mission&&claims.mission.threshold)===target;}),tier:Boolean(claims.tier),continuous:Boolean(claims.continuous),quiz:Boolean(claims.faq_quiz)};
    currentState.records=Array.isArray(state.records)?state.records:[];
    currentState.ticketBalance=Math.max(0,Number(state.ticket_balance)||0);currentState.serverManaged=true;
    currentState.access.submittedWorkCount=currentState.submittedWorkCount;currentState.access.reviewFinal=currentState.reviewFinal;
    window.renderCreatorLuckyDraw(currentState.workCount,currentState.tier,currentState.period,currentState.access);
  };
  window.selectCreatorMissionCategory=function(category){
    category=['tier','works','special'].indexOf(category)>=0?category:'tier';
    document.querySelectorAll('[data-mission-category]').forEach(function(button){button.classList.toggle('active',button.dataset.missionCategory===category);button.setAttribute('aria-selected',button.dataset.missionCategory===category?'true':'false');});
    document.querySelectorAll('[data-mission-panel]').forEach(function(panel){panel.classList.toggle('active',panel.dataset.missionPanel===category);});
  };
  function claimServerReward(type){
    if(typeof window.creatorLuckyDrawRequest!=='function')return Promise.reject(new Error('Reward service unavailable'));
    return window.creatorLuckyDrawRequest('claim',{claim_type:type}).then(function(){return window.creatorLuckyDrawRequest('state');}).then(function(result){window.setCreatorLuckyDrawServerState(result.state||{});return result;});
  }
  window.claimCreatorMission=function(target){
    target=Number(target);
    if(!currentState.reviewFinal||!thresholds.includes(target)||currentState.workCount<target||currentState.claimed.missions.includes(target))return;
    if(currentState.serverManaged){claimServerReward('mission_'+target).then(function(){playClaimFeedback(tierTicketCounts[thresholds.indexOf(target)]);}).catch(showLuckyError);return;}
    currentState.claimed.missions.push(target);
    writeClaims();
    window.renderCreatorLuckyDraw(currentState.workCount,currentState.tier,currentState.period,currentState.access);
    playClaimFeedback(tierTicketCounts[thresholds.indexOf(target)]);
  };
  window.claimContinuousCreationReward=function(){
    if(!drawWindowOpen()||!currentState.reviewFinal||currentState.workCount<15||currentState.claimed.continuous)return;
    if(currentState.serverManaged){claimServerReward('continuous').then(function(){playPortalRewardEffect('chest');}).catch(showLuckyError);return;}
    if(typeof window.createContinuousCreationRewardOrder==='function'){
      window.createContinuousCreationRewardOrder(currentState.period).then(function(){currentState.claimed.continuous=true;writeClaims();window.renderCreatorLuckyDraw(currentState.workCount,currentState.tier,currentState.period,currentState.access);playPortalRewardEffect('chest');}).catch(function(error){var result=document.getElementById('lucky-result');if(result)result.textContent=error&&error.message?error.message:'Unable to claim reward.';});
      return;
    }
    var result=document.getElementById('lucky-result');if(result)result.textContent='Reward ordering is not available in this preview yet.';
  };
  window.claimCreatorTierTicket=function(){
    if((currentState.tier!=='gold'&&currentState.tier!=='platinum')||currentState.claimed.tier)return;
    if(currentState.serverManaged){var serverAmount=currentState.tier==='platinum'?3:1;claimServerReward('tier').then(function(){playClaimFeedback(serverAmount);}).catch(showLuckyError);return;}
    currentState.claimed.tier=true;
    var amount=currentState.tier==='platinum'?3:1;
    writeClaims();
    window.renderCreatorLuckyDraw(currentState.workCount,currentState.tier,currentState.period,currentState.access);
    playClaimFeedback(amount);
  };
  window.openCreatorFaqQuiz=function(){
    if(currentState.claimed.quiz)return;
    try{if(new URLSearchParams(window.location.search).has('preview')){window.previewFaqQuiz();return;}}catch(error){}
    if(!currentState.serverManaged||typeof window.creatorLuckyDrawRequest!=='function'){showLuckyError(new Error('Quiz is available after the update is published.'));return;}
    window.creatorLuckyDrawRequest('quiz_start').then(function(result){
      if(result.attempted){currentState.claimed.quiz=true;window.renderCreatorLuckyDraw(currentState.workCount,currentState.tier,currentState.period,currentState.access);showLuckyError(new Error(result.passed?'Monthly quiz completed · ticket earned.':'Monthly quiz attempt used · answer all 5 correctly next month.'));return;}
      showFaqQuizModal(result);
    }).catch(showLuckyError);
  };
  function showFaqQuizModal(payload){
    var existing=document.getElementById('creator-faq-quiz-modal');if(existing)existing.remove();
    var questions=Array.isArray(payload.questions)?payload.questions:[];var modal=document.createElement('div');modal.id='creator-faq-quiz-modal';modal.className='creator-faq-quiz-modal';
    modal.innerHTML='<form class="creator-faq-quiz-card"><button class="faq-quiz-close" type="button" aria-label="Close">×</button><header><small>MONTHLY KNOWLEDGE CHALLENGE</small><h3>FAQ QUICK QUIZ</h3><p>One attempt each month · Get all 5 correct to earn 🎟 ×1</p></header><div class="faq-quiz-questions">'+questions.map(function(item,index){return '<fieldset><legend><b>'+(index+1)+'</b>'+String(item.question)+'</legend>'+item.options.map(function(option,optionIndex){return '<label><input type="radio" name="quiz-'+index+'" value="'+optionIndex+'"><span>'+String(option)+'</span></label>';}).join('')+'</fieldset>';}).join('')+'</div><div class="faq-quiz-result" aria-live="polite"></div><button class="faq-quiz-submit" type="submit">SUBMIT MY ONE ATTEMPT</button></form>';
    function close(){modal.classList.remove('show');setTimeout(function(){modal.remove();},180);}
    modal.querySelector('.faq-quiz-close').onclick=close;modal.addEventListener('click',function(event){if(event.target===modal)close();});
    modal.querySelector('form').onsubmit=function(event){event.preventDefault();var answers=questions.map(function(_,index){var checked=modal.querySelector('input[name="quiz-'+index+'"]:checked');return checked?Number(checked.value):-1;});var resultNode=modal.querySelector('.faq-quiz-result');if(answers.some(function(value){return value<0;})){resultNode.textContent='Please answer all 5 questions.';return;}var button=modal.querySelector('.faq-quiz-submit');button.disabled=true;button.textContent='CHECKING...';var request=Array.isArray(payload.preview_answers)?Promise.resolve((function(){var score=answers.reduce(function(total,answer,index){return total+(answer===payload.preview_answers[index]?1:0);},0);return {passed:score===5,score:score,ticket_balance:claimedTicketCount()+1};})()):window.creatorLuckyDrawRequest('quiz_submit',{session_id:payload.session_id,answers:answers});request.then(function(result){currentState.claimed.quiz=true;if(!result.passed){resultNode.innerHTML='<strong>'+Number(result.score||0)+' / 5 correct</strong> · This month\'s attempt has been used.';button.textContent='DONE · CLOSE';button.disabled=false;button.type='button';button.onclick=close;window.renderCreatorLuckyDraw(currentState.workCount,currentState.tier,currentState.period,currentState.access);return;}if(!Array.isArray(payload.preview_answers)){currentState.ticketBalance=Math.max(0,Number(result.ticket_balance)||claimedTicketCount()+1);window.renderCreatorLuckyDraw(currentState.workCount,currentState.tier,currentState.period,currentState.access);}playClaimFeedback(1);resultNode.innerHTML='<strong>5 / 5!</strong> Ticket added.';button.textContent='DONE · CLOSE';button.disabled=false;button.type='button';button.onclick=close;}).catch(function(error){resultNode.textContent=error&&error.message?error.message:'Unable to check answers.';button.disabled=false;button.textContent='SUBMIT MY ONE ATTEMPT';});};
    document.body.appendChild(modal);requestAnimationFrame(function(){modal.classList.add('show');});
  }
  window.previewFaqQuiz=function(){showFaqQuizModal({session_id:'preview-session',preview_answers:[2,1,2,1,1],questions:[
    {question:'What should you never post publicly when asking for login help?',options:['Your Game UID','Your Discord display name','Your System ID or verification code','Your server region']},
    {question:'When should you submit monthly work links?',options:['Any day','After submissions officially open','After rewards arrive','Before publishing']},
    {question:'How many valid works unlock the Continuous Creation Reward?',options:['5','10','15','20']},
    {question:'What happens to unused points?',options:['They expire','They carry over','They become diamonds','They are donated']},
    {question:'Which digital gift cards are available?',options:['Steam only','Google Play, Amazon, Steam Wallet Code, or Razer Gold','Amazon only','PlayStation only']}
  ]});};
  window.toggleLuckyDrawRecords=function(force){
    var panel=document.getElementById('lucky-records');
    var list=document.getElementById('lucky-records-list');
    if(!panel||!list)return;
    var shouldOpen=typeof force==='boolean'?force:panel.hidden;
    var toggle=document.getElementById('lucky-history-toggle');
    if(toggle)toggle.setAttribute('aria-expanded',String(shouldOpen));
    panel.hidden=!shouldOpen;
    if(!shouldOpen){list.textContent='';return;}
    if(waitingForDrawState()){list.textContent='Loading results…';return;}
    var records=currentState.records||[];
    list.innerHTML=records.length?records.map(function(record){
      var icon=String(record.icon||'🎁').replaceAll('&','&amp;').replaceAll('<','&lt;');
      var reward=String(record.reward||'Reward').replaceAll('&','&amp;').replaceAll('<','&lt;');
      return '<div class="lucky-record-item"><span>'+icon+'</span><div><strong>'+reward+'</strong><small>'+drawTime(record.created_at)+'</small></div></div>';
    }).join(''):'<div class="lucky-record-empty"><span>🎟</span><strong>No draws yet</strong><small>Every draw result, including Thank You, will appear here.</small></div>';
  };
  function showLuckyError(error){var message=error&&error.message?error.message:'Unable to update reward.';var result=document.getElementById('lucky-result');if(result)result.textContent=message;if(typeof showToast==='function')showToast(message,'error');}
  function drawDisabled(){
    return Boolean(activeDraw)||drawNeedsRefresh||waitingForDrawState()||!drawWindowOpen()||claimedTicketCount()<1;
  }
  async function requestDrawData(mode){
    var timer;
    try{
      var deadline=new Promise(function(resolve,reject){
        timer=setTimeout(function(){reject(new Error('Draw request timed out'));},21000);
      });
      return await Promise.race([window.creatorLuckyDrawRequest(mode),deadline]);
    }finally{clearTimeout(timer);}
  }
  window.previewLuckyDraw=async function(){
    if(!drawWindowOpen()){renderDrawStatus();return;}
    var button=document.getElementById('lucky-grid-roll');
    var cells=Array.prototype.slice.call(document.querySelectorAll('#lucky-nine-grid .lucky-grid-cell')).sort(function(a,b){return Number(a.dataset.pos)-Number(b.dataset.pos);});
    var result=document.getElementById('lucky-result');
    if(!button||!result||button.disabled||!cells.length||drawDisabled())return;
    var attempt={};
    activeDraw=attempt;
    function isCurrent(){
      return activeDraw===attempt&&(typeof currentUser==='undefined'||currentUser===drawOwner);
    }
    function release(){
      if(activeDraw!==attempt)return;
      activeDraw=null;
      button.disabled=drawDisabled();
    }
    button.disabled=true;result.classList.remove('won');result.textContent='Drawing...';
    var prize;
    if(currentState.serverManaged){
      var previousCount=currentState.records.length;
      try{
        var response=await requestDrawData('draw');
        if(!isCurrent())return;
        var draw=response.draw;
        if(!draw||!draw.id||!draw.reward||!Number.isInteger(response.ticket_balance))throw new Error('Missing draw result');
        var matched=prizes.find(function(item){return item.reward===draw.reward;})||prizes[7];
        prize=Object.assign({},matched,{icon:draw.icon||matched.icon,reward:draw.reward});
        if(!currentState.records.some(function(record){return record.id===draw.id;})){
          currentState.ticketBalance=response.ticket_balance;
          currentState.records.unshift({id:draw.id,period:draw.period||currentState.period,icon:prize.icon,reward:prize.reward,created_at:draw.created_at});
        }
      }catch(error){
        if(!isCurrent())return;
        result.textContent='Checking your draw history…';
        try{
          var refreshed=await requestDrawData('state');
          if(!isCurrent())return;
          var state=refreshed.state;
          if(!state||!Array.isArray(state.records)||!Number.isInteger(state.ticket_balance))throw new Error('Missing draw history');
          window.setCreatorLuckyDrawServerState(state);
          window.toggleLuckyDrawRecords(true);
          result.textContent=currentState.records.length>previousCount
            ?'Draw saved. Check your latest result in My Draw History.'
            :'No new result yet. Check My Draw History before drawing again.';
        }catch(refreshError){
          if(!isCurrent())return;
          drawNeedsRefresh=true;
          result.textContent='Unable to confirm your draw. Refresh and check My Draw History before drawing again.';
        }finally{release();}
        return;
      }
    }else{
      prize=weightedPrize();
      currentState.records.unshift({id:String(Date.now()),period:currentState.period,pos:prize.pos,icon:prize.icon,reward:prize.reward,created_at:new Date().toISOString()});
      writeDraws();
    }
    document.getElementById('lucky-ticket-count').textContent=claimedTicketCount();
    var history=document.getElementById('lucky-records');
    if(history&&!history.hidden)window.toggleLuckyDrawRecords(true);
    startDrawAnimation(prize);
    function startDrawAnimation(prize){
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
    var fallback=setTimeout(finish,6000);
    function finish(){
      clearTimeout(fallback);
      if(!isCurrent())return;
      release();
      renderDrawSummary();
      result.textContent=prize.icon+' '+prize.reward;
      result.classList.add('won');
      cells.forEach(function(cell){cell.classList.toggle('active',Number(cell.dataset.pos)===target);});
      showDrawResult(prize);
      if(prize.pos===0)playJackpot(prize.reward,prize.icon);else playResultSound();
    }
    function tick(){
      if(!isCurrent())return;
      cells.forEach(function(cell){cell.classList.remove('active');});
      cells[step%cells.length].classList.add('active');step++;
      playSpinTick(step,total-step);
      if(step>=total){setTimeout(finish,240);return;}
      var remaining=total-step;
      setTimeout(tick,remaining>15?48:65+Math.pow(15-remaining,1.55)*4);
    }
    if(audio&&audio.state==='suspended'){
      try{Promise.resolve(audio.resume()).catch(function(){});}catch(error){}
    }
    tick();
    }
  };
  window.dispatchEvent(new Event('creator-reward-effects-ready'));
})();
