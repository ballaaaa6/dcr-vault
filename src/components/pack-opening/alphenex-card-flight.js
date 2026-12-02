// Card path from Alphenex Holo Card Pack.
// Source: https://alphenex.com/lab/holo-card-pack
const deg = Math.PI / 180;
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const lerp = (a,b,t) => a + (b-a)*t;
const smooth = (a,b,x) => { const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); };
const ROW_RZ=[-2.2,-1.2,0,1.6,3],ROW_RY=[9,4,0,-4,-9],ROW_Y=528,D0=[230,210,200,175,130];
function cardPose(c,bt){
  // 1) shoot out of the pack, 2) swing round on a tilted carousel ring, 3) flatten into the row
  const k=c.k,j=c.slot;
  const ue=clamp((bt-.025*k)/.3,0,1),ee=1-Math.pow(1-ue,3);
  const ex=lerp(c.start[0],c.top[0],ee),ey=lerp(c.start[1],c.top[1],ee)-Math.sin(ue*Math.PI)*40;
  const u=clamp((bt-.3)/1.15,0,1),e=1-Math.pow(1-u,2.3);
  const phi=(180-45*j+D0[j]*(1-e))*deg;
  const Rx=lerp(300,630,e),Ry=170*(1-smooth(.45,.88,u));
  const Cx=lerp(910,960,e),Cy=lerp(470,ROW_Y,smooth(.25,.9,u));
  const rowX=330+j*315,flat=smooth(.52,1,u);
  const rx=lerp(Cx+Rx*Math.cos(phi),rowX,flat),ry=Cy+Ry*Math.sin(phi)+(j===0||j===4?6*flat:0);
  const w=smooth(.24,.52,bt);
  const depth=Math.sin(phi)*(Ry/170);
  const x=lerp(ex,rx,w),y=lerp(ey,ry,w);
  const sc=lerp(lerp(.94,1.06,ee),lerp(1.08,1,smooth(.55,1,u))+.2*depth,w);
  const rz=lerp(c.top[2]*ee,lerp(6*Math.cos(phi),ROW_RZ[j],smooth(.55,1,u)),w);
  const rY=lerp(c.spinY*25*(1-ee),lerp(-Math.cos(phi)*14,ROW_RY[j],smooth(.5,1,u)),w);
  const rX=lerp(8*(1-ee),2,w);
  const z=lerp(10-k,depth*10+10,w)*(1-smooth(.85,1,u))+(10-Math.abs(j-2))*smooth(.85,1,u);
  return {x,y,sc,rz,ry:rY,rx:rX,z,done:u>=1&&bt>1.46};
}

const TOP=[[780,345,-3],[1007,421,3],[650,313,-6],[1104,324,5],[953,216,-2]];
export function createAlphenexCardFlight(slot) {
  const c={k:slot,slot,top:TOP[slot],start:[963+(Math.random()*10-5),605+slot*5],spinY:Math.random()*2-1};
  return bt => cardPose(c,bt);
}
