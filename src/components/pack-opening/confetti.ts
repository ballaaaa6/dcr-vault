// Particle motion and palette adapted from Alphenex Holo Card Pack.
const colors = ['#ff3b6b','#ff8a1f','#ffcf1f','#2ed47a','#2fa8ff','#7a5cff','#ff4fd8','#ffffff','#ff2d55','#18c6a3','#ffb800','#4b6bff'];
const shapes = ['rect','rect','rect','round','pill','spark','spark','dot','line'] as const;
type Particle = {x:number;y:number;vx:number;vy:number;rot:number;vr:number;flip:number;vf:number;shape:typeof shapes[number];color:string;scale:number;drag:number;phase:number;flutter:number;life:number;twinkle:number};
const random = (min:number,max:number) => min + Math.random() * (max - min);
export function spawnConfetti(particles: Particle[], count: number, ox: number, oy: number, spread: number, velocity = 1) {
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + random(-1.5, 1.5), speed = random(500,2600);
    particles.push({x:ox+random(-spread,spread),y:oy+random(-10,20),vx:Math.cos(angle)*speed*velocity,vy:Math.sin(angle)*speed*.42-random(0,250),rot:random(0,6),vr:random(-9,9),flip:random(0,6),vf:random(4,13),shape:shapes[Math.floor(Math.random()*shapes.length)],color:colors[Math.floor(Math.random()*colors.length)],scale:random(.6,1.05),drag:random(2.3,4.6),phase:random(0,6),flutter:random(18,60),life:0,twinkle:random(0,6)});
  }
}
export function updateConfetti(particles: Particle[], dt: number) {
  for (let i=particles.length-1;i>=0;i--) {
    const p=particles[i]; p.life+=dt; p.vy+=1100*dt;
    const drag=Math.exp(-p.drag*dt); p.vx*=drag; p.vy*=drag;
    p.x+=(p.vx+Math.sin(p.life*3+p.phase)*p.flutter)*dt; p.y+=p.vy*dt; p.rot+=p.vr*dt; p.flip+=p.vf*dt;
    if (p.y>1140 || p.life>9) particles.splice(i,1);
  }
}
export function drawConfetti(context: CanvasRenderingContext2D, particles: Particle[]) {
  for (const p of particles) {
    context.save(); context.translate(p.x,p.y); context.rotate(p.rot);
    const flip=Math.abs(Math.cos(p.flip)); context.scale(p.scale,p.scale*(['spark','dot','round'].includes(p.shape)?1:Math.max(.15,flip))); context.fillStyle=p.color;
    context.beginPath();
    if (p.shape==='rect') context.roundRect(-7,-4.5,14,9,2.5);
    else if (p.shape==='pill') context.roundRect(-8,-3.5,16,7,3.5);
    else if (p.shape==='round') context.ellipse(0,0,6,6*Math.max(.3,flip),0,0,7);
    else if (p.shape==='dot') context.arc(0,0,3.6,0,7);
    else if (p.shape==='line') context.rect(-9,-1.2,18,2.4);
    else { const a=9*(.8+.35*Math.sin(p.life*9+p.twinkle)),b=2.2; context.moveTo(0,-a); context.quadraticCurveTo(b,-b,a,0); context.quadraticCurveTo(b,b,0,a); context.quadraticCurveTo(-b,b,-a,0); context.quadraticCurveTo(-b,-b,0,-a); }
    context.fill(); context.restore();
  }
}
export type {Particle};
