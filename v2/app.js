const KEY='gym2';
const blank=()=>({profile:{goal:'build',focus:'Chest',kg:'',partner:'Partner'},session:null,history:[],weights:[],timer:0,tab:'today',pick:{gym:'revo',mins:60,hit:'auto',game:false,partner:false,say:''}});
let S=blank(), broken=false;
try{const raw=localStorage.getItem(KEY); if(raw) S=Object.assign(blank(),JSON.parse(raw));}catch(e){broken=true;}
function save(){ if(broken) return; try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){toast('Phone storage is full. Copy your backup now.');} }
const $=s=>document.querySelector(s);
const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d);
const num=v=>{const n=parseFloat(String(v).replace(',','.'));return isFinite(n)&&n>=0&&n<1000?n:null;};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const daysAgo=d=>Math.round((new Date(today())-new Date(d))/864e5);
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(t._h);t._h=setTimeout(()=>t.hidden=true,3000);}

// ---- history and progression ----
// Cable and machine weights differ between gyms, so their history is per gym.
const hkey=(id,who,gym)=>who+':'+id+(EX[id][7]?':'+gym:'');
function past(id,who,gym){
  const k=hkey(id,who,gym), out=[];
  for(let i=S.history.length-1;i>=0&&out.length<4;i--){
    const e=S.history[i].items.find(x=>x.key===k&&x.sets.length);
    if(e) out.push({date:S.history[i].date,sets:e.sets});
  }
  return out;
}
function suggest(id,who,gym){
  const [, , ,low,high,,step]=EX[id], p=past(id,who,gym);
  if(!p.length){
    const w=who==='me'?((START[gym]||{})[id]??START.any[id]??null):null;
    return {w:step?w:null,r:low,last:'',note:step&&w==null?'New here: pick a weight you could lift '+(low+2)+' times.':''};
  }
  const s=p[0].sets, top=Math.max(...s.map(x=>x.w||0)), avg=a=>a.reduce((n,x)=>n+x.r,0)/a.length;
  const full=s.length>=EX[id][2], help=id==='assdip';
  let w=step?top:(top||null), r=low, note='';
  const stalled=p.length>3&&avg(p[0].sets)<=avg(p[3].sets)&&Math.max(...p[3].sets.map(x=>x.w||0))>=top;
  if(full&&s.every(x=>x.r>=high)){ if(help){w=Math.max(0,top-step);note='Less help: you hit every set.';} else if(step){w=top+step;note='Up '+step+' kg: you hit '+high+' on every set.';} else note='Top reps hit. Add weight or slow it down.'; }
  else if(step&&!help&&s[0].r<low){w=Math.max(0,top-step);note='Down '+step+' kg to get back into range.';}
  else if(step&&!help&&stalled){w=Math.round(top*0.9*2)/2;note='Stuck 3 sessions: drop 10% and build back.';}
  else {r=Math.min(high,Math.max(low,s[0].r+1));note='Same weight, get 1 more rep.';}
  if(daysAgo(p[0].date)>14&&w&&step&&!help){w=Math.round(w*0.9*2)/2;r=low;note='Over 2 weeks off: start 10% lighter.';}
  return {w,r,note,last:p[0].date+': '+s.map(x=>(x.w!=null?x.w+'kg x ':'')+x.r).join(', ')};
}

// ---- building a session ----
function nextDay(){
  for(let i=S.history.length-1;i>=0;i--){const j=ROTATION.indexOf(S.history[i].day); if(j>=0) return ROTATION[(j+1)%4];}
  return 'chest';
}
function readSay(t){ // plain words -> picks
  t=t.toLowerCase().replace(/[’']/g,''); const p={};
  const m=t.match(/(\d{2})\s*(m|min)/); if(m) p.mins=+m[1];
  if(/quick|short|no time/.test(t)) p.mins=p.mins||30;
  const words=[['Chest','chest'],['Back','back|lats'],['Triceps','tris?|triceps?|arms?'],['Biceps','bis?|biceps?|arms?'],['Shoulders','shoulders?|delts?'],['Legs','legs?|glutes?'],['Abs','abs|core'],['Jump','jumps?|jumping|dunk\\w*|plyos?']];
  const no='\\b(no|not|skip|sore|dont want|dont wanna|dont do) +(to +)?(do +|hit +|train +)?(my +|any +)?';
  const is=(w,re)=>new RegExp(re).test(w);
  p.avoid=words.filter(([,w])=>is(t,no+'('+w+')\\b')||is(t,'\\b('+w+') +(is |are |feels? )?(a bit |really |still )?sore')).map(x=>x[0]);
  if(p.avoid.includes('Legs')) p.avoid.push('Jump');
  p.hits=words.filter(([m2,w])=>!p.avoid.includes(m2)&&is(t,'\\b('+w+')\\b')).map(x=>x[0]);
  if(/\b(home|mate)/.test(t)) p.gym='home'; if(/\brevo\b/.test(t)) p.gym='revo';
  return p;
}
function makeItem(id,who,gym,sup,extra){
  const s=suggest(id,who,gym), n=EX[id][2]+(extra||0);
  return {id,key:hkey(id,who,gym),who,sup:sup||'',skip:false,sets:Array.from({length:n},()=>({w:s.w==null?'':s.w,r:s.r,done:false}))};
}
function plan(){
  const P=S.pick, said=readSay(P.say), gym=said.gym||P.gym, mins=said.mins||P.mins;
  const hits=said.hits.length?said.hits:(P.hit!=='auto'?(P.hit==='Arms'?['Triceps','Biceps']:P.hit==='Legs'?['Legs','Jump','Abs']:[P.hit]):[]);
  let day=nextDay(), why='Next in your rotation';
  if(P.game&&day==='legs'){day='upper';why='Game within 2 days, so legs wait';}
  let list;
  if(hits.length){
    day='custom'; why='Built from what you asked for';
    const all=[].concat(...ROTATION.map(d=>DAYS[d].list.map(x=>x[0])));
    const extras={Shoulders:['dbshoulder','latraise'],Back:['pulldown'],Abs:['crunch','knee']};
    const pool=[...new Set(all.concat(...Object.values(extras)))].filter(id=>hits.includes(EX[id][1]));
    // take one per muscle in turn so a mixed request stays mixed
    const by=hits.map(h=>pool.filter(id=>EX[id][1]===h)), mixed=[];
    for(let i=0;mixed.length<pool.length&&i<20;i++) by.forEach(a=>a[i]&&mixed.push(a[i]));
    list=mixed.slice(0,6).map(id=>[id]);
  } else list=DAYS[day].list.slice();
  list=list.filter(x=>!said.avoid.includes(EX[x[0]][1])&&!(P.game&&['Legs','Jump'].includes(EX[x[0]][1])));
  const max=mins<=30?3:mins<=45?4:6;
  list=list.slice(0,max);
  const extraSet=id=>S.profile.focus===EX[id][1]&&mins>=60?1:0;
  const items=list.map(([id,sup])=>makeItem(id,'me',gym,sup,extraSet(id)));
  if(P.partner){
    const theirs=(day==='legs'||hits.includes('Legs')?DAYS.partner.list.slice(0,max):list)
      .filter(x=>!said.avoid.includes(EX[x[0]][1])&&!(P.game&&['Legs','Jump'].includes(EX[x[0]][1])));
    theirs.forEach(([id,sup])=>items.push(makeItem(id,'them',gym,sup)));
  }
  return {day,why,gym,mins,items};
}

// ---- screens ----
const chips=(name,opts,cur)=>'<div class="chips">'+opts.map(([v,l])=>`<button class="chip${String(v)===String(cur)?' on':''}" data-a="pick" data-k="${name}" data-v="${v}">${l}</button>`).join('')+'</div>';
function viewStart(){
  const P=S.pick, p=plan();
  return `<h1>Today</h1>
  <label>Say what you want</label><input id="say" value="${esc(P.say)}" placeholder="e.g. 30 min arms, legs sore">
  <label>Gym</label>${chips('gym',[['revo','Revo'],['home','Home gym']],P.gym)}
  <label>Time</label>${chips('mins',[[30,'30 min'],[45,'45'],[60,'60'],[75,'75']],P.mins)}
  <label>Hit</label>${chips('hit',[['auto','Auto'],['Chest','Chest'],['Back','Back'],['Arms','Arms'],['Shoulders','Shoulders'],['Legs','Legs'],['Abs','Abs']],P.hit)}
  <div class="chips"><button class="chip${P.game?' on':''}" data-a="toggle" data-k="game">Game in next 2 days</button><button class="chip${P.partner?' on':''}" data-a="toggle" data-k="partner">With ${esc(S.profile.partner)}</button></div>
  <div class="card" id="preview">${preview(p)}</div>
  <button class="big" data-a="start">Start workout</button>`;
}
function preview(p){
  return `<b>${p.day==='custom'?'Your pick':DAYS[p.day].name}</b><p class="dim">${p.why} · ${p.mins} min</p>`+
    (p.items.filter(i=>i.who==='me').map(i=>`<div>${EX[i.id][0]} <span class="dim">${i.sets.length} sets</span></div>`).join('')||'<div>Nothing left. Change your words.</div>');
}
let who='me';
function viewSession(){
  const s=S.session, partner=s.items.some(i=>i.who==='them');
  if(!partner) who='me';
  const mine=s.items.map((it,n)=>[it,n]).filter(([it])=>it.who===who);
  const done=mine.reduce((a,[i])=>a+i.sets.filter(x=>x.done).length,0), all=mine.reduce((a,[i])=>a+(i.skip?0:i.sets.length),0);
  return `<h1>${s.day==='custom'?'Your pick':DAYS[s.day].name}</h1>
  <p class="dim">${s.gym==='home'?'Home gym':'Revo'} · ${done}/${all} sets · saved as you go</p>
  ${partner?`<div class="chips"><button class="chip${who==='me'?' on':''}" data-a="who" data-v="me">Me</button><button class="chip${who==='them'?' on':''}" data-a="who" data-v="them">${esc(S.profile.partner)}</button></div>`:''}
  <p class="dim">Warm up: 5 min easy, then 2 lighter sets of the first lift.</p>
  ${mine.map(([it,n])=>card(it,n,s)).join('')}
  <button class="chip" data-a="add">+ Add exercise</button>
  <button class="big" data-a="finish">Finish workout</button>
  <button class="link" data-a="cancel">Throw this session away</button>`;
}
function card(it,n,s){
  const [name,muscle,,low,high,rest,step,,, cue]=EX[it.id], g=suggest(it.id,it.who,s.gym);
  const full=it.sets.every(x=>x.done), open=s.open===n;
  return `<div class="card${it.skip?' skip':''}">
  <button class="head" data-a="open" data-n="${n}"><span>${it.sup?'<em>'+it.sup+'</em> ':''}${name}</span><span class="dim">${it.skip?'skipped':it.sets.filter(x=>x.done).length+'/'+it.sets.length+(full?' done':'')}</span></button>
  ${open?`<p class="dim">${muscle} · ${low===high?low:low+'-'+high} reps · rest ${rest}s${it.sup?' · superset '+it.sup:''}<br>${cue}</p>
  ${g.last?`<p class="dim">Last: ${esc(g.last)}</p>`:''}${g.note?`<p class="note">${g.note}</p>`:''}
  ${it.sets.map((x,j)=>`<div class="set"><span>${j+1}</span>
    <input inputmode="decimal" aria-label="kg" data-n="${n}" data-j="${j}" data-f="w" value="${esc(x.w)}" placeholder="${step?'kg':'+kg'}">
    <input inputmode="numeric" aria-label="reps" data-n="${n}" data-j="${j}" data-f="r" value="${esc(x.r)}" placeholder="reps">
    <button class="tick${x.done?' on':''}" aria-label="set ${j+1} done" data-a="tick" data-n="${n}" data-j="${j}">${x.done?'✓':''}</button></div>`).join('')}
  <div class="chips"><button class="chip" data-a="set+" data-n="${n}">+ set</button><button class="chip" data-a="set-" data-n="${n}">- set</button>
  <button class="chip" data-a="swap" data-n="${n}">Swap</button><button class="chip" data-a="skip" data-n="${n}">${it.skip?'Unskip':'Skip'}</button></div>`:''}
  </div>`;
}
function sheet(title,ids,act,n){
  $('#sheet').innerHTML=`<div class="panel"><b>${title}</b>${ids.map(id=>`<button class="row" data-a="${act}" data-v="${id}" data-n="${n??''}">${EX[id][0]} <span class="dim">${EX[id][1]}</span></button>`).join('')}<button class="link" data-a="close">Close</button></div>`;
  $('#sheet').hidden=false;
}
function stats(){
  const week={}; let done=0, first=0;
  for(const s of S.history){
    const d=daysAgo(s.date); first=Math.max(first,d);
    for(const i of s.items){ if(i.who!=='me'||!EX[i.id]) continue;
      if(d<7) week[EX[i.id][1]]=(week[EX[i.id][1]]||0)+i.sets.length;
      if(d<28) done+=i.sets.length; }
  }
  // share of planned sets (4 days x about 16) over the time logged, up to 4 weeks
  const days=Math.min(28,first+1);
  return {week,done,days:first+1,A:Math.min(1,done/(days/7*4*16))};
}
function viewProgress(){
  const {week,A,done,days}=stats(), r=(a,b,k)=>(a*k).toFixed(1)+' to '+(b*k).toFixed(1);
  const best={};
  S.history.forEach(s=>s.items.forEach(i=>{if(i.who==='me'&&EX[i.id])i.sets.forEach(x=>{if(x.w&&(!best[i.key]||x.w>best[i.key].w))best[i.key]={w:x.w,r:x.r,id:i.id,gym:s.gym};});}));
  return `<h1>Progress</h1>
  <div class="card"><b>Sets in the last 7 days</b>${Object.entries(TARGET).map(([m,t])=>`<div class="bar"><span>${m}</span><i><u style="width:${Math.min(100,(week[m]||0)/t*100)}%"></u></i><span>${week[m]||0}/${t}</span></div>`).join('')}</div>
  <div class="card"><b>Honest muscle forecast</b>${done&&days>=14?`<p class="dim">You did ${Math.round(A*100)}% of your planned sets lately.</p>
   <div>3 months: ${r(0.3,1,Math.sqrt(A))} kg</div><div>6 months: ${r(0.6,1.8,Math.sqrt(A))} kg</div><div>12 months: ${r(1,3,Math.sqrt(A))} kg</div>
   <p class="dim">A rough estimate, not a promise. Assumes hard sets, about 130 g+ protein, 8+ hours sleep and slowly rising bodyweight. Genetics, sleep and injury change it.</p>`:'<p class="dim">Shows after 2 weeks of logged workouts.</p>'}</div>
  <div class="card"><b>Best lifts</b>${Object.values(best).map(b=>`<div>${EX[b.id][0]}${EX[b.id][7]?' ('+(b.gym==='home'?'home':'Revo')+')':''}: ${b.w} kg x ${b.r}</div>`).join('')||'<p class="dim">None yet.</p>'}</div>
  <div class="card"><b>Past workouts</b>${S.history.slice().reverse().slice(0,20).map(s=>`<details><summary>${esc(s.date)} · ${s.day==='custom'?'Your pick':(DAYS[s.day]||{}).name||''}</summary>${s.items.filter(i=>i.sets.length&&EX[i.id]).map(i=>`<div class="dim">${i.who==='them'?esc(S.profile.partner)+': ':''}${EX[i.id][0]}: ${i.sets.map(x=>(x.w!=null?x.w+'x':'')+x.r).join(', ')}</div>`).join('')}</details>`).join('')||'<p class="dim">None yet.</p>'}</div>`;
}
function viewMe(){
  const P=S.profile, kg=num(P.kg);
  const food={build:'Eat a bit over: aim to gain about 0.2 kg a week.',cut:'Eat a bit under: lose no more than 0.5 to 0.7 kg a week.',hold:'Eat to stay the same weight.'}[P.goal];
  return `<h1>Me</h1>
  <label>Goal</label><div class="chips">${[['build','Get big'],['cut','Lean out'],['hold','Stay + perform']].map(([v,l])=>`<button class="chip${P.goal===v?' on':''}" data-a="prof" data-k="goal" data-v="${v}">${l}</button>`).join('')}</div>
  <label>Muscle I want most (gets an extra set)</label><div class="chips">${['Chest','Triceps','Biceps','Back','Shoulders','Abs'].map(v=>`<button class="chip${P.focus===v?' on':''}" data-a="prof" data-k="focus" data-v="${v}">${v}</button>`).join('')}</div>
  <label>Today's bodyweight (kg)</label><input id="kg" inputmode="decimal" value="${esc(P.kg)}"><button class="chip" data-a="weigh">Save weight</button>
  <p class="dim">${S.weights.slice(-6).map(w=>esc(w.date)+': '+w.kg).join('<br>')}</p>
  <label>Partner's name (stays on this phone)</label><input id="pname" value="${esc(P.partner)}" maxlength="20">
  <div class="card"><b>Food</b><p>${food}</p><p>${kg?'Protein: at least '+Math.round(kg*1.6)+' g a day.':'Save your weight to see protein.'}</p></div>
  <div class="card"><b>Backup</b><p class="dim">Your workouts live only on this phone. Copy a backup and paste it to Claude now and then.</p>
  <button class="chip" data-a="copy">Copy backup</button><textarea id="imp" placeholder="Paste a backup here to restore"></textarea><button class="chip" data-a="restore">Restore</button></div>`;
}
function render(){
  const y=scrollY;
  $('#app').innerHTML=(broken?'<div class="card note">Saved data could not be read. Nothing will be overwritten.</div>':'')+(S.tab==='progress'?viewProgress():S.tab==='me'?viewMe():S.session?viewSession():viewStart());
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===S.tab));
  scrollTo(0,y); tickTimer();
}

// ---- rest timer (clock based, survives closing the app) ----
function tickTimer(){
  const left=Math.ceil((S.timer-Date.now())/1000), el=$('#timer');
  if(!S.timer||left<-60){el.hidden=true;return;}
  el.hidden=false;
  el.textContent=left>0?'Rest '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+'  (tap to skip)':'Go: next set';
}
setInterval(tickTimer,500);

// ---- actions ----
function finish(){
  const s=S.session;
  const items=s.items.map(i=>({id:i.id,key:i.key,who:i.who,sets:i.sets.filter(x=>x.done).map(x=>({w:num(x.w),r:num(x.r)})).filter(x=>x.r>0)})).filter(i=>i.sets.length);
  if(!items.length){toast('Tick at least one set first.');return;}
  S.history.push({date:s.date,day:s.day,gym:s.gym,items});
  S.session=null;S.timer=0;S.pick.say='';S.pick.game=false;S.pick.hit='auto';
  save();render();scrollTo(0,0);toast('Saved. Next time it knows these numbers.');
}
document.addEventListener('click',e=>{
  if(e.target.id==='timer'){S.timer=0;save();tickTimer();return;}
  const b=e.target.closest('[data-a]'); if(!b) return;
  const {a,k,v}=b.dataset, n=+b.dataset.n, j=+b.dataset.j, s=S.session, it=s&&s.items[n];
  if(a==='tab'){S.tab=v;save();render();scrollTo(0,0);return;}
  if(a==='pick'){S.pick[k]=k==='mins'?+v:v;if(k==='hit')S.pick.say='';}
  else if(a==='toggle')S.pick[k]=!S.pick[k];
  else if(a==='start'){const p=plan();if(!p.items.length){toast('Nothing to do with those words.');return;}who='me';S.session={date:today(),day:p.day,gym:p.gym,items:p.items,open:0};S.pick.gym=p.gym;save();render();scrollTo(0,0);return;}
  else if(a==='who'){who=v;s.open=s.items.findIndex(x=>x.who===v);}
  else if(a==='open')s.open=s.open===n?-1:n;
  else if(a==='tick'){
    const x=it.sets[j];
    if(!x.done){
      if(num(x.r)===null||num(x.r)===0){toast('Type your reps first.');return;}
      if(EX[it.id][6]&&num(x.w)===null){toast('Type the weight first.');return;}
      x.done=true;it.skip=false;S.timer=Date.now()+EX[it.id][5]*1000;
    } else {x.done=false;S.timer=0;}
  }
  else if(a==='set+'){const l=it.sets[it.sets.length-1]||{w:'',r:EX[it.id][3]};it.sets.push({w:l.w,r:l.r,done:false});}
  else if(a==='set-'){if(it.sets.length>1&&!it.sets[it.sets.length-1].done)it.sets.pop();else toast('Untick the last set first.');}
  else if(a==='skip')it.skip=!it.skip;
  else if(a==='swap'){sheet('Swap for',EX[it.id][8].concat(Object.keys(EX).filter(x=>EX[x][1]===EX[it.id][1]&&x!==it.id&&!EX[it.id][8].includes(x))),'doswap',n);return;}
  else if(a==='doswap'){
    // ticked sets stay on the old exercise; the new one goes right after it
    const fresh=makeItem(v,it.who,s.gym,it.sup), did=it.sets.filter(x=>x.done);
    fresh.sets=fresh.sets.slice(0,Math.max(1,it.sets.length-did.length));
    if(did.length){it.sets=did;s.items.splice(n+1,0,fresh);s.open=n+1;}else s.items[n]=fresh;
    $('#sheet').hidden=true;
  }
  else if(a==='add'){sheet('Add exercise',Object.keys(EX),'doadd');return;}
  else if(a==='doadd'){s.items.push(makeItem(v,who,s.gym));s.open=s.items.length-1;$('#sheet').hidden=true;}
  else if(a==='close'){$('#sheet').hidden=true;return;}
  else if(a==='finish'){finish();return;}
  else if(a==='cancel'){ if(b.dataset.sure){S.session=null;S.timer=0;}else{b.dataset.sure=1;b.textContent='Tap again to throw it away';return;} }
  else if(a==='prof')S.profile[k]=v;
  else if(a==='weigh'){const kg=num($('#kg').value);if(!kg||kg<30){toast('Type your weight in kg.');return;}S.profile.kg=kg;S.weights=S.weights.filter(w=>w.date!==today()).concat({date:today(),kg});toast('Weight saved.');}
  else if(a==='copy'){const t=JSON.stringify(S);(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('Copied.'),()=>{$('#imp').value=t;toast('Select the text and copy it.');});return;}
  else if(a==='restore'){
    try{const d=JSON.parse($('#imp').value);
      const ok=d&&d.profile&&Array.isArray(d.weights)&&Array.isArray(d.history)&&d.history.every(h=>isDate(h.date)&&Array.isArray(h.items)&&h.items.every(i=>EX[i.id]&&Array.isArray(i.sets)&&i.sets.every(x=>(x.w===null||typeof x.w==='number')&&typeof x.r==='number')));
      if(!ok) throw 0;
      if((S.history.length||S.session)&&!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to replace everything on this phone';return;}
      S=Object.assign(blank(),{profile:Object.assign(blank().profile,d.profile),history:d.history,weights:d.weights.filter(w=>isDate(w.date)&&typeof w.kg==='number'),tab:'me',session:S.session});broken=false;toast('Restored.');
    }catch(err){toast('That is not a gym backup.');return;}
  }
  save();render();
});
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset.f){S.session.items[+t.dataset.n].sets[+t.dataset.j][t.dataset.f]=t.value;save();}
  else if(t.id==='say'){S.pick.say=t.value;save();$('#preview').innerHTML=preview(plan());}
  else if(t.id==='pname'){S.profile.partner=t.value||'Partner';save();}
});
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
render();
