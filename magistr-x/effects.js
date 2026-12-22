const $ = id=>document.getElementById(id);
const tau=Math.PI*2;
const canvas=$('magic'), ctx=canvas.getContext('2d',{alpha:true});
const hero=$('hero'),mage=$('mage');
const quiet=matchMedia('(prefers-reduced-motion: reduce)');
let width=1,height=1,dpr=1, h, b, duel=null, particles=[], sound=true, ac, last=0;
const clamp=t=>Math.max(0, Math.min(1,t));
const rand=(x,y)=>x+Math.random()*(y-x);
const sparks=Array.from({length:72},()=>[Math.random(),Math.random(),rand(0,6),rand(.5,1.7),rand(7,23)]);
const stars = ['π','√','∑','∞','α','Δ','x²','β','≠','φ','π','ƒ'];
const anchors=[[9,35],[35,43],[85,32],[56,73],[16,52],[64,29],[30,25],[91,60],[41,65],[70,55],[8,71],[60,47]];
stars.forEach((s,i)=>{
  const e=document.createElement('span');e.textContent=s;
  e.style.cssText='left:'+anchors[i][0]+'%;top:calc(var(--action) * '+anchors[i][1]/100+');animation-delay:-'+i*1.77+'s;font-size:'+(i%3*.19+.72)+'em';
  $('runes').append(e);
});
export function measure(){
  width=canvas.clientWidth; height=canvas.clientHeight;
  dpr=Math.min(window.devicePixelRatio || 1,1.6);
  canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  [h,b]=[hero,mage].map(e=>{
    const z=e.getBoundingClientRect();
    return {x:z.left+z.width*.47,y:z.top+z.height*.43,w:z.width,top:z.top,l:z.left};
  });
}
new ResizeObserver(measure).observe(canvas);
measure();
const palette={
 ice:['#a4faff','#fff','#25bafc','#508fff'],
 fire:['#fff4a8','#fff','#ff922a','#ffce50'],
 evil:['#f39aff','#fff','#a45cff','#e34ed3'],
 heal:['#66ffd4','#eaffda','#7cedb4']
};
function light(x,y,r,color,alpha=1){
  if(r<=0 || alpha<=0)return;
  ctx.globalAlpha=clamp(alpha);
  const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(.28,color+'88');g.addColorStop(1,color+'00');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.globalAlpha=1;
}
function emit(x,y,n,colors,power=1,up=false) {
  if(quiet.matches)return;
  for(let i=0;i<n;i++){
    const a=rand(0,tau),speed=rand(50,420)*Math.min(1,width/820)*power;
    const dx=Math.cos(a)*speed,dy=Math.sin(a)*speed;
    particles.push({x,y,vx:dx,vy:up?-Math.abs(dy)-60:dy-42,life:rand(.22,.75),age:0,r:rand(1.2,3.8),color:colors[i%colors.length],up});
  }
}
function trail(dt){
  particles=particles.filter(p=>p.age<p.life);
  for(const p of particles){
    p.age+=dt;p.x+=dt*p.vx;p.y+=dt*p.vy;
    p.vx*=Math.exp(-1.6*dt);p.vy+=dt*(p.up?-45:410);
    ctx.globalAlpha=clamp(1-p.age/p.life);ctx.lineWidth=p.r;ctx.strokeStyle=p.color;
    ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx*.028,p.y-p.vy*.028);ctx.stroke();
  }
  ctx.globalAlpha=1;
}
function atmosphere(t){
  const n=width>680?72:31;
  for(let i=0;i<n;i++){
    const [u,v,f,r,s]=sparks[i], x=u*width+Math.sin(t*.56+f)*9,y=((v-t*s*.0012+5000)%1)*(h.top+h.w);
    ctx.globalAlpha=.46+.36*Math.sin(t*1.9+f*10);
    ctx.fillStyle=i%2?'#ffcd70':'#b0eaff';
    ctx.beginPath();ctx.arc(x,y,r*(width>600?1:.74),0,tau);ctx.fill();
  }
  ctx.globalAlpha=1;
  if(!duel && !$('battle').matches('.ended,.typing')){
    const swing=quiet.matches?0:Math.sin(t*1.85)*Math.min(10,b.w*.024);
    mage.lastElementChild.style.translate='0 '+swing+'px';
    const orb=[b.l+.148*b.w,b.top+.41*b.w+swing];
    light(...orb,b.w*(.14+.022*Math.sin(t*3)),'#d560fc',.78);
    light(h.l+h.w*.97,h.top+.07*h.w,h.w*.095,'#5fe9ff',.46+.19*Math.sin(t*4));
    for(let i=0;i<7;i++){
      const a=i/7*tau+t*1.6,r=b.w*(.089+.016*Math.sin(i+t));
      light(orb[0]+Math.cos(a)*r,orb[1]+Math.sin(a)*r,2.4,'#ffb7ff',.8);
    }
  }
}
function spell(x,y,size,time,color){
  ctx.save();ctx.translate(x,y);ctx.rotate(time);ctx.lineWidth=1.6;ctx.strokeStyle=color;
  for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(0,0,size*(.58+i*.21),0,tau);ctx.stroke()}
  for(let j=0;j<2;j++){ctx.rotate(Math.PI/3);ctx.beginPath();for(let i=0;i<=3;i++)ctx.lineTo(Math.cos(i*tau/3)*size,Math.sin(i*tau/3)*size);ctx.stroke()}
  for(let i=0;i<18;i++){ctx.rotate(tau/18);ctx.beginPath();ctx.moveTo(0,size*.94);ctx.lineTo(0,size*1.035);ctx.stroke()}
  ctx.restore();
}
function shine(x,y,n,angle,pal){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  for(let i=0;i<4;i++){ctx.fillStyle=pal[i];ctx.beginPath();ctx.moveTo(-n,0);ctx.lineTo(0,-n*.045);ctx.lineTo(n,0);ctx.lineTo(0,n*.045);ctx.closePath();ctx.fill();ctx.rotate(Math.PI*.25);n*=.84}
  ctx.restore();
}
function curve(q,source,dest){
  const u=clamp(q);
  return [source.x+(dest.x-source.x)*u,source.y+(dest.y-source.y)*u-Math.sin(u*Math.PI)*Math.min(65,width*.053)];
}
function drawAttack(d,t){
  const {ok,crit,color,target,origin}=d;
  const scale=Math.min(1.25,Math.max(.5,width/1100));
  const wind=clamp(t/.27), fly=clamp((t-.24)/.28),hit=clamp((t-.52)/.38);
  if(!quiet.matches){
    if(t<.42){
      ctx.globalAlpha=1-clamp((t-.22)/.2);
      spell(origin.x,origin.y,wind*(crit?97:67)*scale,t*4,color[0]);ctx.globalAlpha=1;
      light(origin.x,origin.y,wind*100*scale,color[2],.85);
    }
    if(t>=.24 && t<.69){
      for(let j=0;j<3;j++){
        ctx.strokeStyle=color[j];ctx.lineWidth=scale*[17,8,3][j];
        ctx.globalAlpha=[.35,.8,1][j]*(1-clamp((t-.52)/.17));
        ctx.beginPath();
        for(let i=0;i<21;i++){
          const [x,y]=curve(fly-(1-i/20)*.4,origin,target);
          ctx.lineTo(x,y+Math.sin(i*.35+j*2+t*18)*scale*(ok?5:13));
        }
        ctx.stroke();
      }
      ctx.globalAlpha=1;
      const [x,y]=curve(fly,origin,target);
      light(x,y,66*scale,color[2]);light(x,y,22*scale,color[0]);
      shine(x,y,52*scale,t*7,color);emit(x,y,2,color,.5);
    }
    if(t>=.52&&hit<1){
      light(target.x,target.y,(crit?240:162)*scale,color[2],1-hit);
      const size=(crit?217:154)*scale*(1-Math.pow(1-hit,4));
      ctx.globalAlpha=1-hit;ctx.lineWidth=4*(1-hit);ctx.strokeStyle=color[0];ctx.beginPath();ctx.arc(target.x,target.y,size,0,tau);ctx.stroke();
      shine(target.x,target.y,(crit?290:180)*(1-hit)*scale,-.64+hit*.3,color);ctx.globalAlpha=1;
    }
  }
}
function floatAt(x,y,num,message,color){
  const el=document.createElement('div');el.className='hitvalue';el.style.cssText='top:'+y+'px;left:'+x+'px;color:'+color;
  if(message){let label=document.createElement('b');label.textContent=message;el.append(label)}
  el.append(document.createTextNode(num));$('battle').append(el);
  const anim=el.animate(quiet.matches?[{opacity:1},{opacity:0}]:[
    {transform:'translate(-50%,0) scale(.6)',opacity:0},
    {transform:'translate(-50%,-24%) scale(1.18)',opacity:1,offset:.12},
    {transform:'translate(-50%,-54%) scale(1)',opacity:1,offset:.55},
    {transform:'translate(-50%,-120%) scale(.96)',opacity:0}],
    {duration:1050,easing:'ease-out'});
  anim.onfinish=()=>el.remove();
}
export function flash(color='#d0efff'){
  if(quiet.matches)return;
  $('tint').animate([{opacity:.34,background:color},{opacity:0,background:color}],{duration:380,easing:'ease-out'});
}
function tick(t0){
  requestAnimationFrame(tick);
  if(!duel && (document.hidden || t0-last<(quiet.matches?300:31)))return;
  const dt=Math.min(.05,(t0-last)/1000);last=t0;
  ctx.clearRect(0,0,width,height);ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
  atmosphere(t0/1000);
  if(duel){
    const d=duel,t=(t0-d.time)/1000;
    const {ok,crit,attacker,defender,target,color}=d;
    if(t>=.22&&!d.fired){
      d.fired=true;attacker.dataset.pose=2;
      if(!quiet.matches)attacker.lastElementChild.animate([{translate:ok?'0 0':'0 0'},{translate:ok?'15% 0':'-8% 0',offset:.27},{translate:'0 0'}],{duration:480,easing:'ease-out'});
      play(ok?'slash':'curse');
    }
    if(t>=.52&&!d.hit){
      d.hit=true;defender.dataset.pose=3;
      emit(target.x,target.y,crit?86:46,color,crit?1.39:1);
      const distance=ok?7:-9;
      if(!quiet.matches){
        defender.lastElementChild.animate([{translate:'0 0',filter:'brightness(3)'},{translate:distance+'% -3%',offset:.33,filter:'brightness(1.35)'},{translate:'0 0',filter:'brightness(1)'}],{duration:390});
        const dx=crit?10:5;
        $('scene').animate([{translate:'0px'},{translate:dx+'px 2px'},{translate:-dx+'px -3px'},{translate:'2px 2px'},{translate:'0px'}],{duration:200});
      }
      if(!ok||crit)flash(ok?'#ffc55d':'#e32c62');
      floatAt(target.x,target.y,'−'+d.amount,crit?'Крит!':ok?'Верно!':'',crit?'#ffdf67':ok?'#c2faff':'#ff9997');
      play(ok?crit?'crit':'hit':'ouch');d.impact();
    }
    if(t>.68)attacker.dataset.pose=0;
    drawAttack(d,t);
    if(t>.97){
      if(!d.fatal)defender.dataset.pose=0;
      else if(!quiet.matches)defender.animate([{opacity:1},{opacity:0,translate:'0 6%'}],{duration:450,fill:'forwards'});
      duel=null;d.finished();
    }
  }
  trail(dt);
}
requestAnimationFrame(tick);
export function strike(ok,crit,amount,fatal,impact,finished){
  measure();
  const attacker=ok?hero:mage, defender=ok?mage:hero;
  mage.lastElementChild.style.translate='0 0';
  attacker.dataset.pose=1;
  const origin=ok?{x:h.x+h.w*.54,y:h.top+h.w*.29}:{x:b.l+b.w*.16,y:b.top+.32*b.w};
  duel={ok,crit,amount,fatal,impact,finished,attacker,defender,origin,target:ok?b:h,time:performance.now(),color:ok?crit?palette.fire:palette.ice:palette.evil};
  play(ok?'wind':'dark');
}
export function potion(n){
  emit(h.x,h.y+h.w*.3,50,palette.heal,1,true);floatAt(h.x,h.y,'+'+n,'','#78ffd3');play('heal');
}
export function resetActors(){
  for(const e of [hero,mage]){
    for(const a of e.getAnimations({subtree:true}))a.cancel();e.dataset.pose=0;
  }
  $('battle').classList.remove('ended');duel=null;particles=[];measure();
}
export function callout(label,subtitle,won=false){
  const el=$('callout');
  el.replaceChildren(document.createTextNode(label));const sub=document.createElement('small');sub.textContent=subtitle;el.append(sub);
  const anim=el.animate([{opacity:0},{opacity:1,offset:.18},{opacity:1,offset:.79},{opacity:0}],{duration:1290,fill:'both'});
  if(won){for(let i=0;i<7;i++)emit(width*(.1+.13*i),height*.35,36,palette.fire,1.45,true)}
  anim.onfinish=()=>el.replaceChildren();
}
export function enableSound(enabled){sound=enabled}
export function unlock(){
  if(!sound)return;
  try {ac ||= new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume().catch(()=>{});}catch{}
}
function tone(f,to,dur,amplitude,delay=0,wave='sine'){
  const time=ac.currentTime+delay, osc=ac.createOscillator(),gain=ac.createGain();
  osc.type=wave;osc.frequency.setValueAtTime(f,time);osc.frequency.exponentialRampToValueAtTime(to,time+dur);
  gain.gain.setValueAtTime(.0001,time);gain.gain.exponentialRampToValueAtTime(amplitude,time+.014);gain.gain.exponentialRampToValueAtTime(.0001,time+dur);
  osc.connect(gain);gain.connect(ac.destination);osc.start(time);osc.stop(time+dur+.02);
}
function noise(dur,hz){
  const buf=ac.createBuffer(1,Math.floor(ac.sampleRate*dur),ac.sampleRate),data=buf.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=rand(-.4,.4)*Math.sin(i/data.length*Math.PI)*(1-i/data.length);
  const s=ac.createBufferSource(),filter=ac.createBiquadFilter();filter.type='bandpass';filter.frequency.value=hz;
  filter.frequency.exponentialRampToValueAtTime(190,ac.currentTime+dur);s.buffer=buf;s.connect(filter);filter.connect(ac.destination);s.start();
}
export function play(type){
  if(!sound||!ac)return;
  if(type==='wind')tone(290,870,.28,.09);
  if(type==='dark')tone(130,320,.31,.16,0,'triangle');
  if(type==='slash'){noise(.28,7500);tone(1400,320,.3,.08)}
  if(type==='curse'){tone(500,75,.39,.2,0,'triangle');noise(.36,2200)}
  if(['hit','crit','ouch'].includes(type)){
    noise(.25,1350);tone(140,32,.34,.31);
    if(type==='ouch'){tone(174,65,.66,.14,.08,'triangle');return}
  }
  const tune={click:[740],heal:[523,659,784,1047],hit:[622,932],crit:[659,988,1318],phase:[196,247,294,392],win:[392,494,587,784,988,1175,1568],fail:[330,294,247,165]}[type];
  tune?.forEach((n,i)=>{const wait=i*(type==='fail'?.19:.075);tone(n,n,type==='click'?.17:.68,.092,wait,'triangle');tone(n*2,n*2,.24,.028,wait)});
}

