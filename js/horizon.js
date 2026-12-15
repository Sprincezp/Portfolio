/* SKYVYON STUDIO: the last scene. Scroll is the clock.
   Night with a setting moon, then first light, then the sun comes up behind the name. */
(() => {
const S = window.SKY, box = document.querySelector('.horizon'), cv = document.querySelector('#dawn'); if (!S || !box) return;
const st = { p: S.motion ? 0 : 1, mx: 0, tx: 0 };
const gl = cv.getContext('webgl', { antialias: false, alpha: false });
if (!gl) { box.classList.add('no-gl'); return; }

const frag = `precision highp float;
uniform vec2 r;uniform float t,p,mx,sea;
float H(vec2 q){q=fract(q*vec2(123.34,456.21));q+=dot(q,q+45.32);return fract(q.x*q.y);}
float N(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}
float F(vec2 q){float a=.5,v=0.;for(int i=0;i<5;i++){v+=a*N(q);q=mat2(1.6,1.2,-1.2,1.6)*q;a*=.5;}return v;}
// light is added up in linear HDR and exposed like film at the end, so the sun burns out to white
const vec3 INK=vec3(.0045),WM=vec3(.82,.78,.70);
float as,up;vec2 sun,moon;float R,RM;
vec3 ext(){return mix(vec3(1.,.20,.03),vec3(1.,.50,.15),up);} // air reddens a low sun
float day(){return smoothstep(.26,.95,p);}
vec3 air(vec2 q){
  float y=max(q.y,0.),a=day(),dx=(q.x-sun.x)/max(as,.9);
  float side=exp(-dx*dx*2.6),ds=length((q-sun)*vec2(.8,1.));
  vec3 c=INK*(1.+y);
  c+=a*mix(.3,1.,side)*(vec3(.95,.20,.035)*exp(-y*6.)+vec3(.20,.035,.018)*exp(-y*2.1)+vec3(.018,.010,.016));
  c+=a*ext()*(exp(-ds*3.2)*.26+exp(-ds*8.)*.66);
  return c;
}
vec3 scene(vec2 q){
  float a=day(),y=q.y;vec3 c=air(q);vec2 e=q-sun;e.y*=1.+.10*(1.-up);float ds=length(e);
  // stars
  vec2 g=q*330.;float h=H(floor(g));
  c+=WM*step(.9985,h)*(.5+.5*sin(t*(1.+h*2.)+h*80.))*(1.-smoothstep(.2,.55,p))*smoothstep(.05,.3,y)*.6;
  // moon
  vec2 d=q-moon;float dm=length(d);
  if(dm<RM*1.02){
    float cr=smoothstep(.3,.72,F(d/RM*1.5+vec2(3.1,9.4)))*.8+F(d/RM*5.)*.35;
    vec3 m=WM*pow((.46+.55*cr)*(1.-.4*smoothstep(.55,1.,dm/RM))*smoothstep(1.5,-.2,dot(d/RM,vec2(.75,-.45))),2.)*1.5;
    c=mix(c,m,smoothstep(RM+.0025,RM-.0025,dm));
  }
  c+=WM*exp(-max(dm-RM,0.)*9.)*.035*(1.-a);
  // sun: disc with a darker limb, then the glare around it
  float lim=sqrt(max(1.-ds*ds/(R*R),0.));
  vec3 disc=ext()*(5.+9.*up)*(.45+.55*lim);
  vec3 sunl=disc*smoothstep(R+.004,R-.004,ds)+ext()*(R*R*1.5/(ds*ds+R*R*.5))*smoothstep(.9,.1,ds);
  // cloud deck seen in perspective, plus long low bands near the line
  float w=1./(y+.16);
  float hi=F(vec2((q.x-as*.5)*w*1.15+t*.012,w*2.3-t*.006));
  hi=smoothstep(.50,.86,hi+.10*F(vec2(q.x*9.,y*26.)))*smoothstep(.05,.22,y);
  float lo=smoothstep(.54,.80,F(vec2(q.x*1.25-t*.008,y*15.+2.)))*smoothstep(.50,.16,y)*smoothstep(-.01,.05,y);
  float den=clamp(hi*.8+lo*.75,0.,1.);
  float near=exp(-ds*2.5),thin=den*(1.-den)*4.;
  vec3 lit=ext()*(near*1.25*thin+near*.30)+vec3(.40,.075,.028)*exp(-y*2.2)*(.35+.65*thin);
  c=mix(c,lit*a+INK*1.3,den*.86);
  c+=sunl*smoothstep(.30,.50,p)*exp(-den*1.9);
  // haze on the line
  c+=a*ext()*exp(-abs(y)*38.)*.26*exp(-pow((q.x-sun.x)/max(as*.4,.4),2.));
  return c;
}
float path(float dx,float d,float per,float amt){ // sparkle column under a light
  float wd=.022+.17*d;
  float n=N(vec2(dx*per*9.+t*.35,per*9.-t*1.5))*.6+N(vec2(dx*per*26.-t*.5,per*23.-t*2.4))*.4;
  float col=exp(-dx*dx/(wd*wd));
  return col*(smoothstep(.62-.22*col,.80,n)*amt+.10);
}
void main(){
  vec2 q=gl_FragCoord.xy/r.y;float z=1.-sea;as=r.x/r.y/z;vec3 c;
  up=smoothstep(.40,1.,p);R=min(.092,as*.15);RM=min(.16,as*.17);
  sun=vec2(as*.5+mx*.015,mix(-.16,.385,up));
  moon=vec2(as*mix(.36,.2,smoothstep(0.,.5,p)),mix(.62,-.24,smoothstep(.02,.52,p)));
  if(q.y>sea){c=scene(vec2(q.x/z,(q.y-sea)/z));}
  else{
    float d=(sea-q.y)/sea,per=1./(d+.055),x=q.x/z;
    float n1=N(vec2(x*per*1.7+t*.22,per*4.6-t*.7))-.5,n2=N(vec2(x*per*6.-t*.3,per*13.-t*1.3))-.5;
    float sl=n1+n2*.6;
    // swell tilts the mirror: darker troughs, brighter faces
    vec2 m=vec2(x+sl*.10*(.2+d),d*.55+.02+abs(sl)*.42);
    c=air(m)*mix(.62,.16,smoothstep(0.,.9,d))*(1.+sl*1.1);
    float pw=smoothstep(.36,.62,p);
    c+=ext()*path(x-sun.x+sl*.02,d,per,7.)*pw*mix(1.,.45,d)*(.35+.65*up);
    c+=WM*path(x-moon.x+sl*.02,d,per,.75)*.5*smoothstep(-.12,.2,moon.y)*(1.-day());
    c*=1.-.35*smoothstep(.5,1.,d);
  }
  c*=1.-.5*smoothstep(.55,1.,q.y);
  c=1.-exp(-c*1.5);
  c=pow(c,vec3(1./2.2));c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.16);c=clamp(c,0.,1.);
  c+=(H(gl_FragCoord.xy+fract(t)*61.)-.5)*.022;
  gl_FragColor=vec4(c,1.);
}`;
const sh = (ty, src) => { const o = gl.createShader(ty); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
const pr = gl.createProgram();
gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, frag)); gl.linkProgram(pr);
if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { box.classList.add('no-gl'); return; }
gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
const at = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
const u = {}; ['r', 't', 'p', 'mx', 'sea'].forEach(n => u[n] = gl.getUniformLocation(pr, n));
let q = Math.min(devicePixelRatio || 1, 1.25) * .8, on = false, prev = 0, slow = 0;
const flare = box.querySelector('.hz-flare'), ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const draw = ms => {
  st.mx += (st.tx - st.mx) * .05;
  gl.uniform2f(u.r, cv.width, cv.height); gl.uniform1f(u.t, ms / 1000 % 900); gl.uniform1f(u.p, st.p); gl.uniform1f(u.mx, st.mx); gl.uniform1f(u.sea, .24);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  // light spilling over the edges of the letters, always centered on the sun
  const up = ss(.4, 1, st.p), y = .24 + .76 * (-.16 + .545 * up);
  flare.style.opacity = ss(.5, .9, st.p); flare.style.transform = `translate(-50%,50%) translate(${st.mx * .0114 * cv.clientHeight}px,${-y * cv.clientHeight}px)`;
};
const size = () => { cv.width = Math.max(2, cv.clientWidth * q); cv.height = Math.max(2, cv.clientHeight * q); gl.viewport(0, 0, cv.width, cv.height); if (!S.motion) draw(9000); };
addEventListener('resize', size); size();
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); on = false; box.classList.add('no-gl'); });
if (!S.motion) return;

const loop = ms => {
  if (!on) return; draw(ms);
  if (prev && ms - prev > 30 && ms - prev < 400) { if (++slow > 30 && q > .5) { q *= .7; slow = 0; size(); } } else if (slow > 0) slow -= .5;
  prev = ms; requestAnimationFrame(loop);
};
new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { prev = 0; requestAnimationFrame(loop); } }).observe(box);
box.addEventListener('pointermove', e => st.tx = e.clientX / innerWidth * 2 - 1, { passive: true });

const G = window.gsap;
G.timeline({ scrollTrigger: { trigger: box, start: 'top 60%', end: 'bottom bottom', scrub: .5, refreshPriority: -10 } })
  .to(st, { p: 1, duration: 1, ease: 'none' }, 0)
  .fromTo('.hz-word svg', { scaleY: 0 }, { scaleY: 1, duration: .55, ease: 'power2.out' }, .4)
  .fromTo('.hz-copy', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: .16 }, .3);
const settle = () => { ScrollTrigger.sort(); ScrollTrigger.refresh(); };
addEventListener('load', () => setTimeout(settle, 300)); document.fonts && document.fonts.ready.then(() => setTimeout(settle, 300));
})();
