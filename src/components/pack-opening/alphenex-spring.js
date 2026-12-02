// Spring from Alphenex Holo Card Pack.
export class AlphenexSpring {
  constructor(v,k=150,c=20){this.v=v;this.t=v;this.vel=0;this.k=k;this.c=c}
  step(dt){const a=this.k*(this.t-this.v)-this.c*this.vel;this.vel+=a*dt;this.v+=this.vel*dt}
  set(v){this.v=this.t=v;this.vel=0}
}
