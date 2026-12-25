/* La carte en relief derriere tout le site.
   Une seule image WebGL : quand on change de page, les nouvelles
   couleurs arrivent losange par losange. */
(function () {
  "use strict";

  var SHAPES = { hills: 0, halo: 1, strata: 2, blocks: 3, petals: 4, track: 5, flow: 6 };

  var VERT = "#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";

  var FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes, uMouse, uOrigin;
uniform float uTime, uBump, uP, uPan, uCell;
uniform vec3 uA[7], uB[7];
uniform float uShapeA, uShapeB, uSideA, uSideB;

float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
const mat2 R=mat2(.8,.6,-.6,.8);
float fbm(vec2 p){ float v=0.,a=.5; for(int i=0;i<4;i++){ v+=a*noise(p); p=R*p*2.03+7.1; a*=.5; } return v*1.07; }
float fbm2(vec2 p){ return (noise(p)*.65+noise(R*p*2.1+3.)*.35); }

float height(int s, vec2 p, float side, float t){
  vec2 q=p+vec2(0.,uPan);
  float w=fbm2(q*1.2+t*.05);
  vec2 wq=q+vec2(w,fbm2(q*1.3+11.-t*.04))*.7;
  float n=fbm(wq*1.15+t*.02);
  vec2 c=vec2(side*.42,.12);
  float h;
  if(s==0){ h=n*1.05-.04+p.x*.20-p.y*.10; }
  else if(s==1){ float d=length((p-c)*vec2(1.,1.12)+(vec2(w,n)-.5)*.34); h=.92-d*.62+(n-.5)*.34-.03*sin(t*.35-d*5.); }
  else if(s==2){ vec2 r=R*q; float k=fbm(vec2(r.x*.75,r.y*2.5)+w*.8+t*.015); h=1.-abs(2.*k-1.)*1.5; h=mix(h,n,.35)-p.y*.14-.1; }
  else if(s==3){ vec2 g=vec2(q.x+q.y,q.x-q.y)*3.2; vec2 id=floor(g); float a=noise(id*.42+t*.03); h=mix(a,n,.28)+(max(abs(fract(g.x)-.5),abs(fract(g.y)-.5))-.5)*-.16; }
  else if(s==4){ vec2 d=p-c; float r=length(d), a=atan(d.y,d.x)+r*.9+t*.03; h=.86-r*.55+.16*cos(a*6.)*smoothstep(0.,.5,r)+(n-.5)*.36; }
  else if(s==5){ vec2 d=R*(p-vec2(side*.25,-.05)); d.x-=clamp(d.x,-.62,.62); float r=length(d+(vec2(w,n)-.5)*.16); h=.9-abs(r-.28)*.86+(n-.5)*.2+.02*sin(t*.5); }
  else { h=fbm(vec2(q.x*.7+q.y*.5,q.y*1.9-q.x*.35)+w*1.1+vec2(t*.03,0.))*1.1-.05-p.y*.12; }
  vec2 m=p-uMouse;
  h+=uBump*.17*exp(-dot(m,m)*16.);
  return h;
}

vec3 ramp(vec3 c[7], float x){
  x=clamp(x,0.,1.)*4.;
  vec3 k=mix(c[0],c[1],clamp(x,0.,1.));
  k=mix(k,c[2],clamp(x-1.,0.,1.));
  k=mix(k,c[3],clamp(x-2.,0.,1.));
  return mix(k,c[4],clamp(x-3.,0.,1.));
}

vec3 land(vec3 c[7], float shape, float side, vec2 p){
  int s=int(shape+.5);
  float h=height(s,p,side,uTime);
  float N=s==2?12.:13.;
  float v=h*N, b=floor(v), f=v-b;
  float aa=clamp(fwidth(v),.0005,.5);
  vec3 col=ramp(c,(b+.5)/N+(hash(vec2(b,3.))-.5)*.07);
  col*=1.-.24*smoothstep(.42,0.,f);
  col*=1.+.07*smoothstep(.55,1.,f);
  float e=min(f,1.-f)/aa;
  float wide=mod(b,4.)<.5?1.6:.8;
  col=mix(col,c[5],(1.-smoothstep(wide-.6,wide+.6,e))*.62);
  // riviere
  vec2 q=p+vec2(0.,uPan);
  float rn=fbm2(q*.85+vec2(5.3+shape*3.1,1.7)+(s==1?vec2(1.9,.6):vec2(0.))+fbm2(q*1.7)*.45);
  float rd=abs(rn-.5), rw=.006+.02*fbm2(q*2.3+9.);
  float ra=fwidth(rn)+.0004;
  float inR=1.-smoothstep(rw-ra,rw+ra,rd);
  float bank=(1.-smoothstep(rw+.005,rw+.03,rd))*(1.-inR);
  col=mix(col,col*.68,bank*.8);
  vec3 rc=c[6]*(.88+.2*smoothstep(.45,.55,fract(rd*150.-uTime*.12)));
  col=mix(col,rc,inR);
  // papier et projections de peinture
  float gr=noise(R*q*310.)*.6+noise(q*173.+R*q*60.)*.4;
  float sp=smoothstep(.66,.8,gr)*smoothstep(.46,.8,fbm2(q*3.1+4.));
  col=mix(col,c[4],sp*.42);
  float sd=smoothstep(.36,.2,gr)*smoothstep(.48,.8,fbm2(q*2.6+19.));
  col=mix(col,c[0],sd*.5);
  return col;
}

void main(){
  vec2 frag=gl_FragCoord.xy;
  float unit=mix(min(uRes.x,uRes.y),max(uRes.x,uRes.y),.28);
  vec2 p=(frag-.5*uRes)/unit;
  // vague de losanges
  vec2 g=vec2(p.x/uCell+p.y/uCell, p.x/uCell-p.y/uCell);
  vec2 id=floor(g), l=abs(fract(g)-.5)*2.;
  vec2 cc=vec2((id.x+id.y+1.)*.5,(id.x-id.y)*.5)*uCell;
  float far=length(uRes/unit)*.5+length(uOrigin);
  float th=distance(cc,uOrigin)/far*.82+hash(id)*.18;
  float k=clamp((uP*1.38-th)/.38,0.,1.); k=k*k*(3.-2.*k);
  float m=max(l.x,l.y);
  bool isB=uP>=1.||(uP>0.&&m<k*1.02);
  vec3 c[7];
  for(int i=0;i<7;i++) c[i]=isB?uB[i]:uA[i];
  vec3 col=land(c,isB?uShapeB:uShapeA,isB?uSideB:uSideA,p);
  if(uP>0.&&uP<1.&&k>0.&&k<1.){
    float edge=smoothstep(.0,.03,m-k+.2)*(1.-smoothstep(-.02,.02,m-k));
    col=mix(col,vec3(.969,.949,.898),edge*(1.-k*k*.55));
  }
  vec2 vg=(frag/uRes-.5);
  col*=1.-dot(vg,vg)*.42;
  col+=(hash(frag+.5)-.5)*.055;
  o=vec4(col,1.);
}`;

  function rgb(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }
  function pack(p) {
    return new Float32Array([].concat.apply([], p.ramp.concat([p.line, p.river]).map(rgb)));
  }

  window.Terrain = function (canvas, still) {
    var gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
    var api = { ok: false, go: function (p) { fallback(p); }, peek: function () {}, unpeek: function () {}, pan: function () {} };

    function fallback(p) {
      canvas.parentNode.style.background =
        "linear-gradient(160deg," + p.ramp[1] + "," + p.ramp[2] + " 55%," + p.ramp[3] + ")";
      canvas.style.display = "none";
    }
    if (!gl) return api;

    function sh(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      return s;
    }
    var vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    var par = gl.getExtension("KHR_parallel_shader_compile"), U = {}, built = false;
    function build() {
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) {
        console.warn(gl.getProgramInfoLog(pr) || gl.getShaderInfoLog(fs)); lost = true; if (last_) fallback(last_); return;
      }
      gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var at = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
      ["uRes", "uMouse", "uOrigin", "uTime", "uBump", "uP", "uPan", "uCell", "uA", "uB", "uShapeA", "uShapeB", "uSideA", "uSideB"]
        .forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
      built = true; dirty = true; canvas.classList.add("ready");
    }
    var last_ = null, A = null, B = null, anim = null, P = 0, origin = [0, 0];
    var mouse = [0, 0], target = [0, 0], bump = 0, bumpT = 0;
    var pan = 0, panFrom = 0, panTo = 0, panT = 1;
    var quality = 1, W = 0, H = 0, dirty = true, lost = false, start = performance.now(), last = 0, slow = 0, seen = 0;

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      var w = innerWidth * dpr, h = innerHeight * dpr;
      var k = Math.min(1, Math.sqrt(1.9e6 / (w * h))) * quality;
      W = canvas.width = Math.max(2, Math.round(w * k)); H = canvas.height = Math.max(2, Math.round(h * k));
      gl.viewport(0, 0, W, H); dirty = true;
    }
    function toP(x, y) {
      var a = innerWidth, b = innerHeight, unit = Math.min(a, b) * .72 + Math.max(a, b) * .28;
      return [(x - a / 2) / unit, (b / 2 - y) / unit];
    }
    function ease(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
    function make(p, side) { return { src: p, c: pack(p), s: SHAPES[p.shape] || 0, side: side || 0 }; }

    api.ok = true;
    api.go = function (p, o) {
      o = o || {}; last_ = p; if (lost) return fallback(p);
      var next = make(p, o.side);
      if (!A) { A = B = next; P = 0; dirty = true; return; }
      // on clique sur le jeu qu'on survolait : l'apercu continue sur sa lancee
      if (P > 0 && !(anim && anim.end) && B.src === p && !still) { B = next; anim = { from: P, to: 1, t: performance.now(), d: 950, end: true }; return; }
      if (P > .5 && B) { A = B; P = 0; }
      if (still || o.instant) { A = B = next; P = 0; anim = null; dirty = true; return; }
      B = next; origin = o.at ? toP(o.at[0], o.at[1]) : [0, 0];
      anim = { from: 0, to: 1, t: performance.now(), d: o.duration || 1250, end: true };
    };
    api.pan = function (y) { panFrom = pan; panTo = y; panT = still ? 1 : 0; if (still) pan = y; dirty = true; };
    /* apercu : un coin de la carte prend les couleurs d'un autre jeu */
    api.peek = function (p, side, at) {
      if (still || (anim && anim.end)) return;
      B = make(p, side); origin = toP(at[0], at[1]);
      anim = { from: P, to: .47, t: performance.now(), d: 700, end: false };
    };
    api.unpeek = function () {
      if (still || (anim && anim.end) || P === 0) return;
      anim = { from: P, to: 0, t: performance.now(), d: 500, end: false };
    };

    addEventListener("resize", resize);
    addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      target = toP(e.clientX, e.clientY); bumpT = 1;
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", function () { bumpT = 0; });
    canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); lost = true; canvas.style.visibility = "hidden"; });

    function frame(now) {
      requestAnimationFrame(frame);
      if (lost || document.hidden || !A) return;
      if (!built) { if (!par || gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR)) build(); return; }
      if (still && !dirty) return;
      // rien ne bouge a part la derive lente : 30 images par seconde suffisent
      var calm = !anim && panT >= 1 && Math.abs(target[0] - mouse[0]) + Math.abs(target[1] - mouse[1]) < .004;
      if (calm && now - last < 30) return;
      var dt = Math.min(now - last, 100); last = now;
      // machine un peu juste : on baisse la finesse plutot que la fluidite
      if (!still && !calm && seen < 240 && quality > .5) {
        seen++; if (dt > 26) slow++;
        if (slow > 45) { quality *= .75; slow = 0; seen = 0; resize(); }
      }
      if (anim) {
        var x = Math.min(1, (now - anim.t) / anim.d);
        P = anim.from + (anim.to - anim.from) * (anim.end ? x : ease(x));
        if (x >= 1) { if (anim.end) { A = B; P = 0; } else P = anim.to; anim = null; }
      }
      if (panT < 1) { panT = Math.min(1, panT + dt / 1300); pan = panFrom + (panTo - panFrom) * ease(panT); }
      var s = 1 - Math.pow(.0025, dt / 1000);
      mouse[0] += (target[0] - mouse[0]) * s; mouse[1] += (target[1] - mouse[1]) * s; bump += (bumpT - bump) * s * .6;

      gl.uniform2f(U.uRes, W, H); gl.uniform2f(U.uMouse, mouse[0], mouse[1]); gl.uniform2f(U.uOrigin, origin[0], origin[1]);
      gl.uniform1f(U.uTime, still ? 4 : (now - start) / 1000); gl.uniform1f(U.uBump, bump); gl.uniform1f(U.uP, P);
      gl.uniform1f(U.uPan, pan); gl.uniform1f(U.uCell, .17);
      gl.uniform3fv(U.uA, A.c); gl.uniform3fv(U.uB, B.c);
      gl.uniform1f(U.uShapeA, A.s); gl.uniform1f(U.uShapeB, B.s); gl.uniform1f(U.uSideA, A.side); gl.uniform1f(U.uSideB, B.side);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      dirty = false;
    }
    resize(); requestAnimationFrame(frame);
    return api;
  };
})();
