import {modes, roman, generate, numberOf} from './tasks.js';
import {unlock,enableSound,play,measure,strike,flash,potion,resetActors,callout} from './effects.js';
const $=id=>document.getElementById(id);
const battle=$('battle'), answer=$('answer'), dialog=$('dialog');
const key='magistr-X-v1';
const coarse=matchMedia('(pointer:coarse)');
const format=n=>String(n).replace('.',',').replace('-','−');
const hpText=n=>n>=1000?'1 '+String(n-1000).padStart(3,'0'):String(n);
let store;
try {store=JSON.parse(localStorage.getItem(key))}catch{}
const pref={sound:store?.sound??true, wins:store?.wins||[0,0], best:store?.best||[0,0]};
let state, locked=false, noticeTimer, lastTime=performance.now(), lastSave=0, layer='', restoringFocus=false;
const taskTime=()=>state.timed?60000:0;
function save(){
  try{localStorage.setItem(key,JSON.stringify({...pref,game:state}))}catch{}
}
const firstFight=!store?.game;
function newRun(mode=0,timed=false){
  state={mode,timed,boss:1200,hp:100,combo:0,maxCombo:0,correct:0,potion:1,seen:[],stage:0,errors:[],turn:0,help:0};
  $('notice').hidden=true;locked=false;
  resetActors();
  newQuestion(firstFight&&!store);
  store={};
}
function newQuestion(first=false){
  const phase=Math.min(2,Math.floor((1200-state.boss)/400));
  if(phase!==state.stage)state.seen=[];
  state.stage=phase;state.turn++;state.status='playing';state.assisted=false;
  state.q=generate(state.mode,phase,state.seen,first);state.ms=taskTime();
  renderTurn();save();
}
function updateBar(id,amount,max){
  const m=$(id);
  m.setAttribute('aria-valuenow',amount);
  m.querySelectorAll('div').forEach(e=>e.style.transform='scaleX('+amount/max+')');
}
function hud(){
  updateBar('bossMeter',state.boss,1200);updateBar('heroMeter',state.hp,100);
  $('bossValue').textContent=hpText(state.boss)+' / 1 200';
  $('heroValue').textContent=state.hp+' / 100';
  $('bottles').textContent=state.potion;
  $('heal').classList.toggle('spent',!state.potion);
  $('heal').title=state.potion?'Восстановить 35 здоровья':'Зелье выпито';
  $('hint').title='Подсказка к задаче';
  $('phase').textContent='Фаза '+roman[state.stage];
  $('mode').querySelector('span').textContent=modes[state.mode];
  battle.dataset.phase=state.stage;
  const charge=state.combo%3;
  $('combo').setAttribute('aria-label','До двойного удара осталось верных ответов — '+(3-charge));
  $('combo').title='Каждый третий верный ответ подряд наносит двойной урон';
  $('combo').querySelectorAll('i').forEach((el,i)=>el.classList.toggle('active',i<charge));
  $('attack').classList.toggle('power',charge===2);
  $('attack').querySelector('span').textContent=charge===2?'Удар ×2':'Ударить';
  $('countdown').hidden=!state.timed;
  timeText();
}
function timeText(){
  const t=Math.max(0,Math.ceil(state.ms/1000)), el=$('countdown');
  if(el.lastElementChild.textContent!==String(t))el.lastElementChild.textContent=t;
  el.classList.toggle('urgent',t<=10);
}
function fit(){
  const root=$('form').hidden?$('resolution'):$('question');
  const box=root===$('resolution')?root.querySelector('.resultText'):root;
  const parts=[...box.children].filter(e=>e.textContent);
  parts.forEach(e=>e.style.fontSize='');
  for(let n=0;n<40;n++){
    if(box.scrollHeight<=box.clientHeight+1 && parts.every(e=>e.scrollWidth<=box.clientWidth+1&& (e!==$('formula')||e.clientHeight<parseFloat(getComputedStyle(e).fontSize)*1.6)))break;
    let changed=false;
    for(const e of parts){
      const size=parseFloat(getComputedStyle(e).fontSize);
      if(size> (e===$('formula')?17:14)){e.style.fontSize=(size-1)+'px';changed=true}
    }
    if(!changed)break;
  }
}
function mathText(text){
  const el=$('formula');
  el.replaceChildren();
  for(const p of text.split(/([⁰¹²³⁴⁵⁶⁷⁸⁹ˣ]+|[₀₁₂₃₄₅₆₇₈₉]+)/)){
    if(!p)continue;
    const low='₀₁₂₃₄₅₆₇₈₉',high='⁰¹²³⁴⁵⁶⁷⁸⁹ˣ';
    if(low.includes(p[0])||high.includes(p[0])){
      const isLow=low.includes(p[0]),index=isLow?low:high;
      const exp=document.createElement(isLow?'sub':'sup');exp.textContent=[...p].map(k=>k==='ˣ'?'x':index.indexOf(k)).join('');el.append(exp);
    }else{
      for(const token of p.split(/([xyfabαβ])/)){
        if(/^[xyfabαβ]$/.test(token)){const op=document.createElement('i');op.textContent=token;el.append(op)}
        else el.append(document.createTextNode(token));
      }
    }
  }
}
function renderTurn(){
  hud();locked=false;answer.disabled=false;answer.value='';$('field').classList.remove('invalid');lastTime=performance.now();
  const q=state.q, miss=state.status==='miss';
  $('form').hidden=miss;$('resolution').hidden=!miss;
  $('hint').disabled=miss;$('heal').disabled=miss;
  if(miss){
    const err=state.errors.at(-1);
    $('outcome').textContent=err.timedOut?'Время вышло':'Магистр атакует';
    $('actual').textContent='Верный ответ — '+format(q.result);
    $('method').textContent=q.solution;
    $('continue').textContent=state.hp?'Дальше':'Итоги боя';
  } else {
    $('topic').textContent=q.topic;$('prompt').textContent=q.prompt;
    mathText(q.formula);
    $('question').classList.toggle('words',!q.formula);
    $('question').setAttribute('aria-label',q.prompt+' '+q.formula);
  }
  fit();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    (miss?$('resolution'):$('question')).animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0px)'}],{duration:225});
}
function notice(msg,invalid=false){
  const n=$('notice');
  clearTimeout(noticeTimer);n.hidden=false;n.textContent=msg;
  $('field').classList.toggle('invalid',invalid);
  noticeTimer=setTimeout(()=>{n.hidden=true;$('field').classList.remove('invalid')},2600);
}
function hidePad(){
  battle.classList.remove('typing');$('keypad').hidden=true;
  if(document.activeElement===answer)answer.blur();
}
function showPad(){
  if(locked||dialog.open||!$('resolution').hidden)return;
  answer.setAttribute('inputmode','none');battle.classList.add('typing');$('keypad').hidden=false;
}
function maybeShowPad(ev){
  if(restoringFocus)return;
  if(coarse.matches||ev?.pointerType==='touch'||innerWidth<620)showPad();
}
if(coarse.matches||innerWidth<620)answer.setAttribute('inputmode','none');
answer.addEventListener('pointerdown',maybeShowPad);
answer.addEventListener('focus',maybeShowPad);
answer.addEventListener('input',()=>{$('notice').hidden=true;$('field').classList.remove('invalid')});
$('keypad').addEventListener('pointerdown',e=>e.preventDefault());
$('keypad').addEventListener('click',e=>{
  if(locked)return;
  const k=e.target.closest('button');if(!k)return;
  const v=k.dataset.key||k.textContent;
  if(v==='go'){submit();return}
  if(v==='hide'){hidePad();return}
  const i=answer.selectionStart??answer.value.length,j=answer.selectionEnd??i;
  if(v==='erase'){
    answer.setRangeText('',i===j?Math.max(0,i-1):i,j,'end');
  }else if(v==='neg'){
    answer.value=answer.value.startsWith('-')?answer.value.slice(1):'-'+answer.value;
  }else if(answer.value.length<20)answer.setRangeText(v,i,j,'end');
  answer.dispatchEvent(new Event('input'));
  answer.focus({preventScroll:true});
});
document.addEventListener('pointerdown',e=>{
  unlock();
  if(!$('keypad').hidden&&!e.target.closest('#field,#keypad,#attack'))hidePad();
});
function submit(timedOut=false){
  if(locked||dialog.open||state.status!=='playing')return;
  unlock();const raw=answer.value.trim(), value=numberOf(raw);
  if(!timedOut && value===null){
    notice(raw?'Введи число или дробь, например −2,5 или 3/4.':'Сначала введи ответ.',true);
    answer.focus({preventScroll:true});return;
  }
  locked=true;hidePad();$('notice').hidden=true;
  const good=!timedOut&&Math.abs(value-state.q.result)<1e-8;
  const crit=good&&state.combo%3===2;
  const amount=good?(crit?200:100):25+5*state.stage;
  const fatal=amount>=(good?state.boss:state.hp);
  const oldPhase=state.stage;
  if(timedOut)answer.value='';
  answer.disabled=true;
  strike(good,crit,amount,fatal,()=>{
    if(good){
      state.correct++;state.combo++;
      state.maxCombo=Math.max(state.maxCombo,state.combo);state.boss=Math.max(0,state.boss-amount);
    }else{
      state.combo=0;state.hp=Math.max(0,state.hp-amount);
      state.errors.push({q:state.q,raw,timedOut,stage:oldPhase});
      state.status='miss';
    }
    hud();if(crit)$('combo').querySelectorAll('i').forEach(el=>el.classList.add('active'));
  },()=>{
    if(fatal){battle.classList.add('ended')}
    if(!good){renderTurn();save();return}
    if(!state.boss){finish(true);return}
    const nextPhase=Math.floor((1200-state.boss)/400);
    if(nextPhase>oldPhase){
      battle.dataset.phase=nextPhase;
      play('phase');flash(nextPhase===1?'#a385ff':'#fe8960');
      callout('Фаза '+roman[nextPhase],nextPhase===1?'Магистр усиливает атаки':'Последний рубеж');
      setTimeout(()=>newQuestion(),950);
    }else newQuestion();
  });
}
function advance(){
  if(state.status!=='miss'||locked||dialog.open)return;
  if(!state.hp)finish(false);
  else newQuestion();
}
$('form').addEventListener('submit',e=>{e.preventDefault();submit()});
$('continue').onclick=advance;
function finish(won){
  locked=true;state.status=won?'won':'lost';
  if(won)pref.wins[state.mode]++;
  pref.best[state.mode]=Math.max(pref.best[state.mode],state.maxCombo);
  save();
  play(won?'win':'fail');
  if(won){
    callout('Победа!','Магистр Икс повержен',true);
    setTimeout(()=>{locked=false;results()},1300);
  }else{locked=false;results()}
}
function usePotion(){
  if(locked||dialog.open||state.status!=='playing')return;
  if(!state.potion){notice('Зелье уже выпито. Новое будет в следующем бою.');return}
  if(state.hp>=100){notice('Здоровье полное. Зелье восстанавливает до 35 очков.');return}
  const add=Math.min(35,100-state.hp);state.hp+=add;state.potion=0;hud();potion(add);save();
}
$('heal').onclick=usePotion;
function paintSound(){
  const val=pref.sound;
  $('sound').querySelector('use').setAttribute('href',val?'#i-on':'#i-off');
  const label=val?'Выключить звук':'Включить звук';
  $('sound').setAttribute('aria-label',label);$('sound').title=label;
  enableSound(val);
}
$('sound').onclick=()=>{pref.sound=!pref.sound;paintSound();unlock();play('click');save()};
function resume(){
  restoringFocus=true;dialog.close();restoringFocus=false;layer='';lastTime=performance.now();
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
}
function modal(name,title,content,actions,art='swords',closable=true){
  hidePad();$('notice').hidden=true;
  layer=name;
  $('modalTitle').textContent=title;
  $('modalEmblem').className='modalEmblem art '+art;
  $('modalContent').innerHTML=content;
  $('close').hidden=!closable;
  const buttons=$('modalActions');buttons.replaceChildren();
  actions.forEach(([label,action],i)=>{
    const btn=document.createElement('button');btn.className=i===0?'primary':'other';btn.textContent=label;
    btn.onclick=()=>{play('click');action()};buttons.append(btn);
  });
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;buttons.firstElementChild?.focus({preventScroll:true});
}
function closeModal(){
  if(layer==='review')return results();
  if(layer==='setup-end')return results();
  if(layer==='setup-pause')return pauseMenu();
  if(layer==='results')return;
  resume();
}
$('close').onclick=closeModal;
dialog.addEventListener('cancel',e=>{e.preventDefault();closeModal()});
dialog.onclick=ev=>{if(ev.target===dialog)closeModal()};
function showHint(){
  if(locked||state.status!=='playing'||dialog.open)return;
  if(!state.assisted){state.assisted=true;state.help++;save()}
  play('click');
  const q=state.q;
  modal('hint',q.topic,'<p class="center"><b id="hq"></b></p><p id="tip"></p>',[['К задаче',resume]],'book');
  $('hq').textContent=[q.prompt,q.formula].filter(Boolean).join(' ');
  $('tip').textContent=q.tip;
}
$('hint').onclick=showHint;
function pauseMenu(){
  if(locked)return;
  if(['won','lost'].includes(state.status))return results();
  modal('pause','Пауза',
    '<p>Решай задачи и жми <strong>«Ударить»</strong> или <b>Enter</b>. Можно вводить целые числа, десятичные и обычные дроби.</p>'+
    '<p>Верный ответ наносит <strong>100</strong> урона. Каждый третий подряд — <strong>200</strong>. За ошибку маг отнимает <b>25, 30 или 35</b> здоровья в зависимости от фазы и сбивает комбо.</p>'+
    '<p>Книга подсказывает ход решения. Зелье один раз за бой восстанавливает до <strong>35</strong> здоровья.</p>'+
    '<p class="note">'+modes[state.mode]+' · '+(state.timed?'60 секунд на задачу':'Без таймера')+' · Побед — '+pref.wins[state.mode]+'</p>',
    [['Продолжить',resume],['Настроить новый бой',()=>setup('pause')]]);
}
$('pause').onclick=pauseMenu;
function setup(src='battle'){
  if(locked)return;
  let m=state.mode;
  const confirm=()=>{const t=$('timed').checked;resume();newRun(m,t)};
  const desc=()=>{
    $('modeText').textContent=m?'11 класс. Логарифмы, тригонометрия, производные, параметры и другие темы.':'9 класс. Степени, корни, уравнения, геометрия, параметры и другие темы.';
    [...$('levels').children].forEach((e,i)=>{e.classList.toggle('current',i===m);e.setAttribute('aria-pressed',String(i===m))});
  };
  modal('setup-'+src,'Новый бой',
    '<div class="options" id="levels"><button>ОГЭ<small>9 класс</small></button><button>ЕГЭ<small>11 класс</small></button></div><p id="modeText"></p><label class="timed"><input id="timed" type="checkbox">Блиц · 60 секунд на задачу</label><p class="note">В блице пропуск по времени считается ошибкой.'+(src!=='end'?' Новый бой заменит текущий.':'')+'</p>',
    [['Начать бой',confirm],['Назад',closeModal]],'book');
  $('timed').checked=state.timed;desc();
  [...$('levels').children].forEach((btn,i)=>btn.onclick=()=>{m=i;play('click');desc()});
}
$('mode').onclick=()=>setup();
function results(){
  const won=state.status==='won', n=state.correct+state.errors.length;
  const actions=[['Ещё бой',()=>{resume();newRun(state.mode,state.timed)}]];
  if(state.errors.length)actions.push(['Разобрать ошибки',review]);
  actions.push(['Выбрать уровень',()=>setup('end')]);
  const stat=(n,label)=>'<div><b>'+n+'</b>'+label+'</div>';
  modal('results',won?'Победа!':'Магистр выстоял',
    '<p class="center">'+modes[state.mode]+' · '+(won?'Все три фазы пройдены':'У босса осталось '+state.boss+' здоровья')+'</p>'+
    '<div class="summary">'+stat(state.correct+' / '+n,'Верно')+stat(Math.round(state.correct*100/n)+'%','Точность')+stat(state.maxCombo,'Лучшая серия')+stat(state.help,'Подсказок')+'</div>'+
    '<p class="center note">Твой рекорд серии — '+pref.best[state.mode]+' · Побед — '+pref.wins[state.mode]+'</p>',
    actions,won?'flame':'swords',false);
}
function review(){
  modal('review','Разбор ошибок','',[['К итогам',results]],'book');
  const root=$('modalContent');
  for(const {q,raw,timedOut,stage} of state.errors){
    const node=document.createElement('div');node.className='missed';
    for(const [tag,msg,cls] of [['h3',q.topic+' · Фаза '+roman[stage]],['p',[q.prompt,q.formula].filter(Boolean).join(' ')],['b',timedOut?'Время вышло':'Твой ответ — '+raw],['strong','Верный ответ — '+format(q.result)],['p',q.solution,'sol']]){
      const e=document.createElement(tag);e.className=cls||'';e.textContent=msg;node.append(e);
    }
    root.append(node);
  }
}
function clock(){
  const now=performance.now(),delta=now-lastTime;lastTime=now;
  if(locked||dialog.open||state.status!=='playing'||document.hidden||!state.timed)return;
  state.ms=Math.max(0,state.ms-delta);timeText();
  if(state.ms<=0)submit(true);
  else if(now-lastSave>2000){save();lastSave=now}
}
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||dialog.open||locked)return;
  unlock();
  if(e.key==='Escape'){
    if(!$('keypad').hidden)hidePad();else pauseMenu();return;
  }
  if(e.key==='Enter'&&e.repeat){e.preventDefault();return}
  if(state.status==='miss'){
    if(e.key==='Enter'&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();advance()}
    return;
  }
  if(e.key==='Enter'&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();submit();return}
  if(e.target!==answer&&/^[0-9.,/+\-]$/.test(e.key)){
    e.preventDefault();answer.focus({preventScroll:true});if(answer.value.length<24)answer.value+=e.key;
  }
  if(e.key==='F1'){e.preventDefault();showHint()}
});
window.addEventListener('resize',()=>{fit();measure()});
document.fonts.ready.then(fit);
document.addEventListener('visibilitychange',()=>{
  lastTime=performance.now();
  if(document.hidden && !locked && state.timed && !dialog.open && state.status==='playing'){save();pauseMenu()}
});
paintSound();
if(store?.game?.q && store.game.status){
  state=store.game;
  renderTurn();
  if(['won','lost'].includes(state.status))results();
  else if(state.timed&&state.status==='playing')pauseMenu();
}else newRun();
setInterval(clock,100);

