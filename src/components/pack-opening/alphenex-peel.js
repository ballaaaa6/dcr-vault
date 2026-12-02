// Strip peel and wisps from Alphenex Holo Card Pack.
// Source: https://alphenex.com/lab/holo-card-pack
export function createAlphenexPeel(image, PH=498, TEAR_Y=54) {
  const PW=356,PQ=1;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const rr=(a,b)=>a+(b-a)*Math.random();
  const tear={x:0,done:false};
  const wisps=[];let wispAcc=0;
  const jag=[];for(let x=0;x<=PW;x+=5)jag.push([x,TEAR_Y+rr(-3.2,3.2)]);
  const stripC=document.createElement('canvas');stripC.width=876;stripC.height=380;
  const stripX=stripC.getContext('2d');
  const stripImg=document.createElement('canvas');stripImg.width=PW;stripImg.height=TEAR_Y+10;
  const ctx=stripImg.getContext('2d');
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(PW,0);ctx.lineTo(PW,jag[jag.length-1][1]);
  for(const [x,y] of [...jag].reverse())ctx.lineTo(x,y);
  ctx.closePath();ctx.clip();ctx.drawImage(image,0,0,PW,PH);
function stripChain(tx){
  // spine from hinge (tx,TEAR_Y) going left over length tx, curling upward
  const p=clamp(tx/PW,0,1),pts=[{d:0,x:tx,y:TEAR_Y,a:0}];const step=3;let x=tx,y=TEAR_Y,d=0;
  const a0=.06+p*.42,k=.0012+p*.0018,amax=.85;
  while(d<tx){const a=Math.min(amax,a0+k*d);x-=Math.cos(a)*step;y-=Math.sin(a)*step;d+=step;pts.push({d,x,y,a})}
  return pts;
}
function chainAt(ch,d){const i=Math.min(ch.length-1,Math.floor(d/3));return ch[i]}
function drawStrip(){
  const c=stripX;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,stripC.width,stripC.height);
  if(tear.done)return;
  const OXs=260,OYs=300;const tx=tear.x;
  c.setTransform(PQ,0,0,PQ,OXs*PQ,OYs*PQ);
  if(tx<=0.5)return;
  // attached part
  if(tx<PW){c.drawImage(stripImg,tx*PQ,0,(PW-tx)*PQ,stripImg.height,tx,0,PW-tx,stripImg.height/PQ);}
  if(tx<=0.5)return;
  // rainbow light leaking out of the opening
  const gl=c.createLinearGradient(0,0,tx,0);['#ff4f8b','#ffb03a','#ffe14a','#5ff08a','#4fd6ff','#8a6bff','#ff6bd6'].forEach((col,i,a)=>gl.addColorStop(i/(a.length-1),col));
  c.save();c.globalAlpha=.75;c.filter=`blur(${5*PQ}px)`;c.fillStyle=gl;
  c.beginPath();c.moveTo(0,TEAR_Y+3);for(const p of jag){if(p[0]>tx)break;c.lineTo(p[0],p[1]-9)}c.lineTo(Math.min(tx,PW),TEAR_Y+3);c.closePath();c.fill();c.filter='none';c.globalAlpha=.9;
  c.beginPath();c.moveTo(0,TEAR_Y+2);for(const p of jag){if(p[0]>tx)break;c.lineTo(p[0],p[1]-2.5)}c.lineTo(Math.min(tx,PW),TEAR_Y+3);c.closePath();c.fill();c.restore();
  // peeled part: slices along a curling spine
  const ch=stripChain(tx);const sw=3;
  for(let xs=0;xs<tx;xs+=sw){
    const dl=tx-xs;const sp=chainAt(ch,dl);const a=sp.a;
    const X=[Math.cos(a),Math.sin(a)],Y=[-Math.sin(a),Math.cos(a)];
    const e=sp.x-xs*X[0]-TEAR_Y*Y[0], f=sp.y-xs*X[1]-TEAR_Y*Y[1];
    c.setTransform(PQ*X[0],PQ*X[1],PQ*Y[0],PQ*Y[1],(OXs+e)*PQ,(OYs+f)*PQ);
    c.drawImage(stripImg,xs*PQ,0,(sw+.8)*PQ,stripImg.height,xs,0,sw+.8,stripImg.height/PQ);
    const sh=Math.sin(a)*.22;if(sh>.01){c.fillStyle=`rgba(0,0,20,${sh})`;c.fillRect(xs,0,sw+.8,TEAR_Y+4)}
  }
}

function spawnWisp(x,y){wisps.push({pts:[{x,y}],x,y,vx:rr(-90,60),vy:rr(-260,-160),life:0,max:rr(.45,.8),hue:rr(0,360),w:rr(5,9),ph:rr(0,6)})}
function updWisps(dt){for(let i=wisps.length-1;i>=0;i--){const w=wisps[i];w.life+=dt;w.vx+=Math.sin(w.life*9+w.ph)*500*dt;w.x+=w.vx*dt;w.y+=w.vy*dt;w.pts.unshift({x:w.x,y:w.y});if(w.pts.length>12)w.pts.pop();if(w.life>w.max)wisps.splice(i,1)}}
function drawWisps(c){c.save();c.lineCap='round';c.lineJoin='round';
  for(const w of wisps){const a=1-w.life/w.max;for(let i=1;i<w.pts.length;i++){const p0=w.pts[i-1],p1=w.pts[i];c.strokeStyle=`hsla(${(w.hue+i*28)%360},100%,68%,${a*(1-i/w.pts.length)})`;c.lineWidth=w.w*(1-i/w.pts.length*.6);c.beginPath();c.moveTo(p0.x,p0.y);c.lineTo(p1.x,p1.y);c.stroke()}}
  c.restore();}


  return { draw(context, progress, dt, target) {
    tear.x=clamp(progress,0,1)*PW;
    if(tear.x>8){wispAcc+=dt*(18+Math.max(0,target*PW-tear.x)*.6);while(wispAcc>1){wispAcc-=1;spawnWisp(rr(0,Math.min(tear.x,PW)),TEAR_Y+rr(-4,2));}}
    updWisps(dt);drawStrip();
    context.drawImage(stripC,-260,-300);
    drawWisps(context);
  }};
}
