// Particle and rainbow routines from Alphenex Holo Card Pack.
// Source: https://alphenex.com/lab/holo-card-pack
export function createAlphenexEffects(originX, originY) {
  const W = 1920, H = 1080, SLOW = 1.5, deg = Math.PI / 180;
  const confetti = [];
  const rand = Math.random;
  const rr = (a,b) => a + (b-a) * rand();
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const lerp = (a,b,t) => a + (b-a)*t;
  const smooth = (a,b,x) => { const t = clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); };
  const easeInOut = t => t<.5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2;
  let T = 0, wave = 0;
const CONF_COLORS=['#ff3b6b','#ff8a1f','#ffcf1f','#2ed47a','#2fa8ff','#7a5cff','#ff4fd8','#ffffff','#ff2d55','#18c6a3','#ffb800','#4b6bff'];
function spawnConfetti(x,y,big){
  const ang=-Math.PI/2+rr(-1.5,1.5);const sp=big?rr(500,2600):rr(200,600);
  const shapes=['rect','rect','rect','round','pill','spark','spark','dot','line'];
  confetti.push({x,y,vx:Math.cos(ang)*sp,vy:Math.sin(ang)*sp*.42-rr(0,250),rot:rr(0,6),vr:rr(-9,9),flip:rr(0,6),vf:rr(4,13),sh:shapes[(rand()*shapes.length)|0],
    col:CONF_COLORS[(rand()*CONF_COLORS.length)|0],s:rr(.6,1.05),dr:rr(2.3,4.6),ph:rr(0,6),fl:rr(18,60),life:0,tw:rr(0,6)});
}
function updConfetti(dt){
  for(let i=confetti.length-1;i>=0;i--){const p=confetti[i];p.life+=dt;
    p.vy+=1100*dt;const dr=Math.exp(-p.dr*dt);p.vx*=dr;p.vy*=dr;
    p.x+=(p.vx+Math.sin(p.life*3+p.ph)*p.fl)*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;p.flip+=p.vf*dt;
    if(p.y>H+60||p.life>9)confetti.splice(i,1);}
}
function drawConfetti(c){
  for(const p of confetti){c.save();c.translate(p.x,p.y);c.rotate(p.rot);const fs=Math.cos(p.flip);c.scale(p.s,p.s*(p.sh==='spark'||p.sh==='dot'||p.sh==='round'?1:Math.max(.15,Math.abs(fs))));
    c.fillStyle=p.col;
    if(p.sh==='rect'){c.beginPath();c.roundRect(-7,-4.5,14,9,2.5);c.fill()}
    else if(p.sh==='pill'){c.beginPath();c.roundRect(-8,-3.5,16,7,3.5);c.fill()}
    else if(p.sh==='round'){c.beginPath();c.ellipse(0,0,6,6*Math.max(.3,Math.abs(fs)),0,0,7);c.fill()}
    else if(p.sh==='dot'){c.beginPath();c.arc(0,0,3.6,0,7);c.fill()}
    else if(p.sh==='line'){c.fillRect(-9,-1.2,18,2.4)}
    else {const a=9*(.8+.35*Math.sin(p.life*9+p.tw)),b=2.2;c.beginPath();c.moveTo(0,-a);c.quadraticCurveTo(b,-b,a,0);c.quadraticCurveTo(b,b,0,a);c.quadraticCurveTo(-b,b,-a,0);c.quadraticCurveTo(-b,-b,0,-a);c.fill()}
    c.restore();}
}

const rays={ox:963,oy:300,spark:[]};
const RAY_COLS=['#ff6b9a','#ff9d52','#ffd95a','#86e39a','#62d4f4','#7389ff','#b386ff','#ff82d6'];
function rayPath(u,s0,s1,t,amp){
  const th=lerp(-64,64,u)*deg;const pts=[];let x=rays.ox+(u-.5)*230,y=rays.oy+10,s=0;const ds=3;
  const A=8*amp,lam=46,om=t*11;
  while(s<=s1){
    const k=clamp(s/380,0,1);const phi=th*(1-.62*(k*k*(3-2*k)));
    const dx=Math.sin(phi),dy=-Math.cos(phi);
    if(s>=s0){const off=A*Math.min(1,s/90)*Math.sin(s/lam*Math.PI*2-om);pts.push([x+(-dy)*off,y+dx*off])}
    x+=dx*ds;y+=dy*ds;s+=ds;
  }
  return pts;
}
function drawRays(c,tb){
  if(tb<0||tb>1.5)return;
  const grow=1-Math.pow(1-clamp(tb/.26,0,1),3),retract=easeInOut(clamp((tb-.78)/.62,0,1));
  const amp=.55+.45*smooth(0,.3,tb);
  const sMax=1150;const s1=grow*sMax,s0=retract*sMax;if(s1-s0<6)return;
  const K=30;const B=[];for(let j=0;j<=K;j++)B.push(rayPath(j/K,s0,s1,T,amp));
  c.save();c.lineJoin='round';c.lineCap='round';
  for(let j=0;j<K;j++){const a=B[j],b=B[j+1];const n=Math.min(a.length,b.length);if(n<2)continue;
    c.fillStyle=RAY_COLS[j%RAY_COLS.length];c.beginPath();c.moveTo(a[0][0],a[0][1]);
    for(let i=1;i<n;i++)c.lineTo(a[i][0],a[i][1]);for(let i=n-1;i>=0;i--)c.lineTo(b[i][0],b[i][1]);c.closePath();c.fill();
    // glossy centre highlight on every ribbon
    c.strokeStyle='rgba(255,255,255,.22)';c.lineWidth=4;c.beginPath();
    for(let i=0;i<n;i++){const X=(a[i][0]*.62+b[i][0]*.38),Y=(a[i][1]*.62+b[i][1]*.38);i?c.lineTo(X,Y):c.moveTo(X,Y)}c.stroke();}
  c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=1.8;
  for(let j=1;j<K;j++){const a=B[j];if(a.length<2)continue;c.beginPath();c.moveTo(a[0][0],a[0][1]);for(let i=1;i<a.length;i++)c.lineTo(a[i][0],a[i][1]);c.stroke();}
  // soften: inner end, far tips and the outermost ribbons
  c.globalCompositeOperation='destination-out';
  let g=c.createRadialGradient(rays.ox,rays.oy,Math.max(0,s0-30),rays.ox,rays.oy,s0+150);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
  g=c.createRadialGradient(rays.ox,rays.oy,560,rays.ox,rays.oy,980);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,1)');c.fillStyle=g;c.fillRect(0,0,W,H);
  c.globalCompositeOperation='source-over';
  // white haze/glow at the mouth
  const ha=.9*(1-smooth(.5,1.1,tb));
  const gg=c.createRadialGradient(rays.ox,rays.oy+20,0,rays.ox,rays.oy+20,270);gg.addColorStop(0,`rgba(255,255,255,${ha})`);gg.addColorStop(.55,`rgba(255,255,255,${ha*.4})`);gg.addColorStop(1,'rgba(255,255,255,0)');
  c.fillStyle=gg;c.fillRect(0,0,W,H);
  // twinkles riding the rainbow
  if(tb<1.1&&rand()<.9){const u=rand(),sp=s0+rand()*(s1-s0);const pth=rayPath(u,sp,sp+4,T,amp);if(pth.length)rays.spark.push({x:pth[0][0],y:pth[0][1],life:0,r:rr(5,10)})}
  for(let i=rays.spark.length-1;i>=0;i--){const p=rays.spark[i];p.life+=1/60;if(p.life>.5){rays.spark.splice(i,1);continue}
    const a=Math.sin(p.life/.5*Math.PI),R=p.r*a;c.fillStyle=`rgba(255,255,255,${.95*a})`;c.beginPath();c.moveTo(p.x,p.y-R);c.quadraticCurveTo(p.x+R*.18,p.y-R*.18,p.x+R,p.y);c.quadraticCurveTo(p.x+R*.18,p.y+R*.18,p.x,p.y+R);c.quadraticCurveTo(p.x-R*.18,p.y+R*.18,p.x-R,p.y);c.quadraticCurveTo(p.x-R*.18,p.y-R*.18,p.x,p.y-R);c.fill()}
  c.restore();
}


  rays.ox = originX; rays.oy = originY;
  return {
    update(dt, raysContext, effectsContext) {
      T += dt;
      const bt = T / SLOW;
      if (!wave) { for(let i=0;i<240;i++) spawnConfetti(originX+rr(-120,120),originY+rr(-10,20),true); wave=1; }
      if (wave===1 && bt>=.14) { for(let i=0;i<90;i++){spawnConfetti(originX+rr(-150,150),originY-60,true);confetti[confetti.length-1].vx*=1.6;} wave=2; }
      if (wave===2 && bt>=.34) { for(let i=0;i<70;i++) spawnConfetti(originX+rr(-260,260),originY-140,true); wave=3; }
      updConfetti(bt <= 1.46 ? dt/SLOW : dt);
      drawRays(raysContext,bt);
      drawConfetti(effectsContext);
    }
  };
}
