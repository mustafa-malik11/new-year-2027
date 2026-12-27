const canvas=document.querySelector('#scene');
const ctx=canvas.getContext('2d',{alpha:false});
const countdownEl=document.querySelector('#countdown');
const greeting=document.querySelector('#greeting');
const soundBtn=document.querySelector('#sound');
let W=0,H=0,D=1,stars=[],particles=[],rockets=[],raf=0,phase='idle',started=0;
let audioCtx=null,soundOn=false,lastSecond=-1,lastLaunch=0,lastAmbient=0;
const colors=['#ffd98b','#ff9b65','#ff6f91','#a68cff','#72dcff','#fff1c2','#f5b8df','#b8f4e8'];
const rand=(a,b)=>Math.random()*(b-a)+a;
const choose=a=>a[Math.floor(Math.random()*a.length)];

function resize(){
  D=Math.min(window.devicePixelRatio||1,1.65);W=window.innerWidth;H=window.innerHeight;
  canvas.width=Math.floor(W*D);canvas.height=Math.floor(H*D);canvas.style.width=W+'px';canvas.style.height=H+'px';
  ctx.setTransform(D,0,0,D,0,0);
  stars=Array.from({length:Math.min(150,Math.floor(W*H/5200))},()=>({x:rand(0,W),y:rand(0,H),r:rand(.35,1.25),a:rand(.18,.78),tw:rand(0,6),speed:rand(.15,.55)}));
}
window.addEventListener('resize',resize,{passive:true});resize();
function getAudio(){if(!audioCtx){const AC=window.AudioContext||window.webkitAudioContext;if(AC)audioCtx=new AC();}if(audioCtx&&audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});return audioCtx;}
function tone(freq=780,duration=.13,volume=.045,type='sine'){
  const ac=getAudio();if(!ac)return;const osc=ac.createOscillator(),gain=ac.createGain();
  osc.type=type;osc.frequency.setValueAtTime(freq,ac.currentTime);osc.frequency.exponentialRampToValueAtTime(Math.max(100,freq*.72),ac.currentTime+duration);
  gain.gain.setValueAtTime(.0001,ac.currentTime);gain.gain.exponentialRampToValueAtTime(volume,ac.currentTime+.018);gain.gain.exponentialRampToValueAtTime(.001,ac.currentTime+duration);
  osc.connect(gain);gain.connect(ac.destination);osc.start();osc.stop(ac.currentTime+duration+.02);
}
function countdownBeep(n){tone(n===1?1040:880,.18,.055,'sine');}
function burst(x,y,color=choose(colors),count=105,style='round'){
  const cap=900;if(particles.length>cap)particles.splice(0,particles.length-cap);
  for(let i=0;i<count;i++){
    const angle=rand(0,Math.PI*2),speed=rand(1.1,style==='willow'?5.2:7.2),life=rand(48,style==='willow'?125:92);
    particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life,max:life,r:rand(.8,2.3),color:Math.random()<.2?'#fff8e5':color,drag:style==='willow'?.991:.984,gravity:style==='willow'?.025:.038,twinkle:Math.random()<.35});
  }
  for(let i=0;i<18;i++){const a=rand(0,Math.PI*2),s=rand(4,8),life=rand(20,38);particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life,max:life,r:1.5,color:'#fff0bd',drag:.97,gravity:.045,twinkle:false});}
}
function launch(x=rand(W*.12,W*.88),targetY=rand(H*.12,H*.48),color=choose(colors)){
  rockets.push({x,y:H+8,tx:x+rand(-W*.1,W*.1),ty:targetY,color,trail:[],speed:rand(8.2,11.5)});
}
function drawStars(t){for(const s of stars){const a=s.a*(.64+.36*Math.sin(t*.0015+s.tw));ctx.fillStyle=`rgba(255,245,224,${a})`;ctx.fillRect(s.x,s.y,s.r,s.r);}}
function drawRockets(){
  for(let i=rockets.length-1;i>=0;i--){const r=rockets[i],dx=r.tx-r.x,dy=r.ty-r.y,dist=Math.hypot(dx,dy)||1;r.trail.push([r.x,r.y]);if(r.trail.length>13)r.trail.shift();r.x+=dx/dist*r.speed;r.y+=dy/dist*r.speed;
    r.trail.forEach((p,j)=>{ctx.globalAlpha=(j/r.trail.length)*.7;ctx.fillStyle=r.color;ctx.fillRect(p[0],p[1],2,4);});ctx.globalAlpha=1;ctx.shadowBlur=18;ctx.shadowColor=r.color;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(r.x,r.y,2.2,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
    if(dist<14){burst(r.x,r.y,r.color,rand(90,145),Math.random()<.28?'willow':'round');rockets.splice(i,1);if(soundOn)tone(rand(320,520),.25,.018,'triangle');}
  }
}
function drawParticles(){for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx;p.y+=p.vy;p.vx*=p.drag;p.vy=p.vy*p.drag+p.gravity;p.life--;if(p.life<=0){particles.splice(i,1);continue;}const flicker=p.twinkle&&Math.random()<.12?.25:1;ctx.globalAlpha=Math.min(1,p.life/p.max)*flicker;ctx.fillStyle=p.color;ctx.shadowBlur=9;ctx.shadowColor=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;ctx.shadowBlur=0;}
function paint(t){ctx.fillStyle='rgba(5,8,18,.24)';ctx.fillRect(0,0,W,H);drawStars(t);drawRockets();drawParticles();}
function showNumber(n){countdownEl.textContent=n;countdownEl.classList.remove('pop');void countdownEl.offsetWidth;countdownEl.classList.add('pop');}
function start(){cancelAnimationFrame(raf);particles=[];rockets=[];phase='count';started=performance.now();lastSecond=-1;lastLaunch=0;lastAmbient=0;greeting.classList.remove('show');greeting.setAttribute('aria-hidden','true');countdownEl.textContent='';countdownEl.classList.remove('pop');ctx.fillStyle='#050812';ctx.fillRect(0,0,W,H);raf=requestAnimationFrame(frame);}
function frame(now){paint(now);const elapsed=now-started;
  if(phase==='count'){const second=Math.floor(elapsed/1000),n=3-second;if(n>0){if(second!==lastSecond){lastSecond=second;showNumber(n);countdownBeep(n);}}else{phase='celebrate';countdownEl.classList.remove('pop');countdownEl.textContent='';for(let i=0;i<9;i++)setTimeout(()=>launch(rand(W*.12,W*.88),rand(H*.12,H*.43)),i*105);burst(W*.5,H*.36,'#f8d98b',190,'willow');tone(523,.55,.045,'triangle');}}
  else if(phase==='celebrate'){if(now-lastLaunch>300){launch();lastLaunch=now;}if(elapsed>4900){phase='final';greeting.classList.add('show');greeting.setAttribute('aria-hidden','false');}}
  else if(phase==='final'){if(now-lastLaunch>rand(380,760)){launch();lastLaunch=now;if(Math.random()<.45)setTimeout(()=>launch(),130);}if(now-lastAmbient>6200){burst(rand(W*.15,W*.85),rand(H*.12,H*.48),choose(colors),rand(65,100));lastAmbient=now;}}
  raf=requestAnimationFrame(frame);
}
document.querySelector('#replay').addEventListener('click',()=>{getAudio();start();});
soundBtn.addEventListener('click',()=>{getAudio();soundOn=!soundOn;soundBtn.setAttribute('aria-pressed',String(soundOn));soundBtn.innerHTML=soundOn?'<span class="sound-icon">♫</span> Sound On':'<span class="sound-icon">♪</span> Sound Off';if(soundOn)tone(660,.14,.04);});
document.querySelector('#share').addEventListener('click',async()=>{const message='🎆 Happy New Year 2027! May your year bring happiness, success, peace and endless new opportunities.\n\nWith warm wishes from Ghulam Mustafa Malik.';const btn=document.querySelector('#share');try{if(navigator.share){await navigator.share({title:'Happy New Year 2027',text:message});}else if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(message);btn.innerHTML='<span>✓</span> Copied';setTimeout(()=>btn.innerHTML='<span>↗</span> Share',1800);}else{window.prompt('Copy your greeting:',message);}}catch(err){if(err.name!=='AbortError')window.prompt('Copy your greeting:',message);}});
// Auto-start: browsers may require one tap before allowing countdown audio.
window.addEventListener('load',()=>setTimeout(start,450),{once:true});
