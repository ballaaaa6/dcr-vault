// Foil physics and drawing from Alphenex Holo Card Pack.
// Source: https://alphenex.com/lab/holo-card-pack
export function createAlphenexRibbon(startX, startY, color) {
  const PW=356, PH=498, TEAR_Y=54, H=2000;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const packRect=()=>({l:0,t:0});
  const tear={x:PW*.78};
  const theme={c:color};
  const input={x:startX,y:startY,down:true};
  let ribbon=null;
function stripChain(tx){
  // spine from hinge (tx,TEAR_Y) going left over length tx, curling upward
  const p=clamp(tx/PW,0,1),pts=[{d:0,x:tx,y:TEAR_Y,a:0}];const step=3;let x=tx,y=TEAR_Y,d=0;
  const a0=.06+p*.42,k=.0012+p*.0018,amax=.85;
  while(d<tx){const a=Math.min(amax,a0+k*d);x-=Math.cos(a)*step;y-=Math.sin(a)*step;d+=step;pts.push({d,x,y,a})}
  return pts;
}
function chainAt(ch,d){const i=Math.min(ch.length-1,Math.floor(d/3));return ch[i]}
function makeRibbon(){
  const r=packRect(),N=24,seg=PW/(N-1),pts=[];const tx=Math.min(tear.x,PW);const ch=stripChain(tx);
  for(let i=0;i<N;i++){const xs=PW-i*seg;let px,py;
    if(xs>=tx){px=xs;py=TEAR_Y-26}else{const sp=chainAt(ch,tx-xs);px=sp.x-Math.sin(sp.a)*26;py=sp.y-Math.cos(sp.a)*26}
    const X=r.l+px,Y=r.t+py;pts.push({x:X,y:Y,px:X,py:Y})}
  return {pts,seg,held:true,t:0,off:{x:pts[0].x-input.x,y:pts[0].y-input.y},color:theme.c};
}
function updRibbon(dt){
  if(!ribbon)return;const R=ribbon,P=R.pts;R.t+=dt;
  if(R.held&&!input.down)R.held=false;
  const g=2600*dt*dt,damp=R.held?.975:Math.exp(-2.2*dt);
  for(let i=0;i<P.length;i++){const p=P[i];const vx=(p.x-p.px)*damp,vy=(p.y-p.py)*damp;p.px=p.x;p.py=p.y;p.x+=vx;p.y+=vy+g}
  if(R.held){R.off.x*=Math.exp(-6*dt);R.off.y*=Math.exp(-6*dt);const p=P[0];p.x=input.x+R.off.x+4;p.y=input.y+R.off.y+6;}
  for(let it=0;it<12;it++){
    for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i];const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;const df=(d-R.seg)/d;
      if(i===1&&R.held){b.x-=dx*df;b.y-=dy*df}else{a.x+=dx*df*.5;a.y+=dy*df*.5;b.x-=dx*df*.5;b.y-=dy*df*.5}}
    for(let i=2;i<P.length;i++){const a=P[i-2],b=P[i];const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;const L=R.seg*1.82;if(d<L){const df=(d-L)/d*.25;a.x+=dx*df;a.y+=dy*df;b.x-=dx*df;b.y-=dy*df}}
    if(R.held){P[0].x=input.x+R.off.x+4;P[0].y=input.y+R.off.y+6}
  }
  if(!R.held&&P.every(p=>p.y>H+40))ribbon=null;
}
function drawRibbon(c){
  if(!ribbon)return;const P=ribbon.pts,t=ribbon.t;
  for(let i=1;i<P.length;i++){
    const a=P[i-1],b=P[i];const s0=(i-1)/(P.length-1),s1=i/(P.length-1);
    const tw0=Math.cos(s0*2.6+t*7+.4),tw1=Math.cos(s1*2.6+t*7+.4);
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d;
    const w0=11*tw0,w1=11*tw1;const front=(tw0+tw1)>0;const shade=.62+.38*Math.abs((tw0+tw1)/2);
    c.fillStyle=front?mixCol(ribbon.color,shade):`rgb(${(165*shade+50)|0},${(170*shade+50)|0},${(188*shade+50)|0})`;
    c.beginPath();c.moveTo(a.x+nx*w0,a.y+ny*w0);c.lineTo(b.x+nx*w1,b.y+ny*w1);c.lineTo(b.x-nx*w1,b.y-ny*w1);c.lineTo(a.x-nx*w0,a.y-ny*w0);c.closePath();c.fill();c.strokeStyle=c.fillStyle;c.lineWidth=.8;c.stroke();
    c.strokeStyle=front?'rgba(0,0,40,.30)':'rgba(70,70,95,.32)';c.lineWidth=1.3;
    for(const f of [.25,.75]){const x0=lerp(a.x,b.x,f),y0=lerp(a.y,b.y,f),w=lerp(w0,w1,f);c.beginPath();c.moveTo(x0+nx*w,y0+ny*w);c.lineTo(x0-nx*w,y0-ny*w);c.stroke()}
    const sg=Math.sign(w0||1);c.fillStyle=front?mixCol(ribbon.color,shade*.92):`rgb(${(150*shade+50)|0},${(155*shade+50)|0},${(172*shade+50)|0})`;
    for(const f of [0,.5]){const x0=lerp(a.x,b.x,f),y0=lerp(a.y,b.y,f),x1=lerp(a.x,b.x,f+.5),y1=lerp(a.y,b.y,f+.5),w=lerp(w0,w1,f+.25);
      c.beginPath();c.moveTo(x0+nx*lerp(w0,w1,f),y0+ny*lerp(w0,w1,f));c.lineTo((x0+x1)/2+nx*(w+4*sg),(y0+y1)/2+ny*(w+4*sg));c.lineTo(x1+nx*lerp(w0,w1,f+.5),y1+ny*lerp(w0,w1,f+.5));c.fill()}
  }
}
function mixCol(hex,k){const n=parseInt(hex.slice(1),16);const r=n>>16,g=n>>8&255,b=n&255;return `rgb(${(r*k)|0},${(g*k)|0},${(b*k)|0})`}


  ribbon=makeRibbon();
  return {
    update(dt, x, y, held, context) {
      input.down=held;
      if(held){input.x=x;input.y=y;}
      updRibbon(dt);
      drawRibbon(context);
    },
    get active(){return !!ribbon;}
  };
}
