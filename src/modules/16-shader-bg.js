/* SHADER BG: animated WebGL glow (orange flares on a dark base) drawn on a canvas that the script puts inside each [data-shader-bg] element. Used in the CTA section (.cta_shader over the background image, mix-blend-mode screen set natively on the class) and the problem section (.problem_shader in place of the mountain image, inside the parallax mover). Settings in CONFIG. Pauses off screen; static with prefers-reduced-motion. Hooks: [data-shader-bg] */
(function(){
  var CONFIG = {"bg":"#0b0706","c1":"#a4522a","c2":"#d9582f","c3":"#a0301f","speed":0.74,"scale":1,"size":0.99,"warp":0,"intensity":0.61,"grain":0.055,"vignette":0.22,"rotation":-180,"offsetX":-0.59,"offsetY":0.06,"seed":0,"quality":0.55,"flares":5,"drift":0.95,"pulse":0.48,"spread":0.2};
  var ShaderBG = function ShaderBG(host, opts) {
  var DEF = {bg:'#0b0706',c1:'#a4522a',c2:'#d9582f',c3:'#a0301f',speed:0.35,scale:1,size:0.9,warp:0.2,intensity:1.05,grain:0.035,vignette:0.35,rotation:0,offsetX:0,offsetY:0,seed:0,quality:0.6,flares:7,drift:0.5,pulse:0.4,spread:1,paused:false};
  var cfg = {}, k;
  for (k in DEF) cfg[k] = DEF[k];
  for (k in opts) cfg[k] = opts[k];

  var canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:-1;';
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  host.style.isolation = 'isolate';
  host.insertBefore(canvas, host.firstChild);

  var gl = canvas.getContext('webgl', {antialias:false, alpha:false, depth:false, stencil:false, powerPreference:'low-power'});
  if (!gl) { host.style.backgroundColor = cfg.bg; return {set:function(){}, destroy:function(){ canvas.remove(); }}; }

  var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var FS = [
    'precision highp float;',
    'uniform vec2 uRes;uniform vec2 uOff;uniform float uT,uScale,uSize,uWarp,uInt,uGrain,uVig,uRot,uSeed;',
    'uniform vec3 uBg,uC1,uC2,uC3;uniform float uCount,uDrift,uPulse,uSpread;',
    'float h1(float n){return fract(sin(n*127.1+uSeed*13.7)*43758.5453);}',
    'vec3 m289(vec3 x){return x-floor(x*(1./289.))*289.;}vec2 m289(vec2 x){return x-floor(x*(1./289.))*289.;}',
    'vec3 perm(vec3 x){return m289(((x*34.)+1.)*x);}',
    'float sn(vec2 v){const vec4 C=vec4(.211324865405187,.366025403784439,-.577350269189626,.024390243902439);',
    'vec2 i=floor(v+dot(v,C.yy));vec2 x0=v-i+dot(i,C.xx);vec2 i1=(x0.x>x0.y)?vec2(1.,0.):vec2(0.,1.);',
    'vec4 x12=x0.xyxy+C.xxzz;x12.xy-=i1;i=m289(i);',
    'vec3 p=perm(perm(i.y+vec3(0.,i1.y,1.))+i.x+vec3(0.,i1.x,1.));',
    'vec3 m=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.);m=m*m;m=m*m;',
    'vec3 x=2.*fract(p*C.www)-1.;vec3 h=abs(x)-.5;vec3 ox=floor(x+.5);vec3 a0=x-ox;',
    'm*=1.79284291400159-.85373472095314*(a0*a0+h*h);vec3 g;g.x=a0.x*x0.x+h.x*x0.y;g.yz=a0.yz*x12.xz+h.yz*x12.yw;',
    'return 130.*dot(m,g);}',
    'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*sn(p);p=p*2.03+17.1;a*=.5;}return v;}',
    'mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}',
    'float blob(vec2 p,vec2 c,vec2 r,float a){vec2 d=rot(a)*(p-c);d/=r;return exp(-dot(d,d));}',
    'float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}',
    'vec3 scr(vec3 a,vec3 b){return 1.-(1.-a)*(1.-clamp(b,0.,1.));}',
    'void main(){',
    ' vec2 uv=gl_FragCoord.xy/uRes;float asp=uRes.x/uRes.y;',
    ' vec2 p=uv-.5;p.x*=asp;p=rot(uRot)*p;p=p/uScale-uOff;',
    ' float t=uT+uSeed*37.;float R=.5*asp;',
    ' vec2 q=vec2(fbm(p*1.1+vec2(uSeed,t*.15)),fbm(p*1.1+vec2(5.2-uSeed,-t*.12)));',
    ' vec2 w=p+uWarp*q;float s=uSize;',
    ' float n=.75+.5*(fbm(w*1.6+t*.05)*.5+.5);',
    ' vec3 col=uBg;',
    ' float amb=blob(w,vec2(R*.35+.1*sin(t*.13),0.),vec2(.8,.6)*s,0.);',
    ' col=scr(col,uC3*.25*amb*uInt);',
    ' for(int i=0;i<16;i++){',
    '  if(float(i)>=uCount)break;',
    '  float fi=float(i)+1.;',
    '  float a=h1(fi*1.3),b=h1(fi*2.7),c=h1(fi*4.1),d=h1(fi*5.9),e=h1(fi*7.3),f=h1(fi*9.1);',
    '  vec2 base=vec2((a*2.-1.)*R*uSpread,(b-.5)*.8*uSpread);',
    '  vec2 mv=vec2(sin(t*(.25+.35*c)+d*6.283)*.6,cos(t*(.2+.3*e)+f*6.283)*.4)*uDrift;',
    '  vec2 r=vec2(.22+.3*c,.07+.12*e)*s;',
    '  float ang=-.9+1.2*d+.5*sin(t*(.15+.2*a)+b*6.283)*uDrift;',
    '  float br=(.75+.25*f)*(1.-uPulse*.5+uPulse*.5*sin(t*(.3+.4*b)+a*6.283));',
    '  float k=blob(w,base+mv,r,ang)*n*br;',
    '  float pick=h1(fi*11.7);',
    '  vec3 cc=pick<.34?uC1:(pick<.67?uC2:uC3);',
    '  col=scr(col,cc*k*uInt);',
    ' }',
    ' vec2 vv=uv-.5;vv.x*=.8;col*=1.-uVig*smoothstep(.25,.85,length(vv));',
    ' col+=(hash(gl_FragCoord.xy+fract(uT*3.7)*391.)-.5)*uGrain;',
    ' gl_FragColor=vec4(clamp(col,0.,1.),1.);',
    '}'
  ].join('\n');

  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s)); return s; }
  var prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(prog, 'a');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = {};
  ['uRes','uOff','uT','uScale','uSize','uWarp','uInt','uGrain','uVig','uRot','uSeed','uCount','uDrift','uPulse','uSpread','uBg','uC1','uC2','uC3'].forEach(function(n){ U[n] = gl.getUniformLocation(prog, n); });

  function rgb(hex) { hex = String(hex).replace('#',''); if (hex.length === 3) hex = hex.replace(/(.)/g,'$1$1'); var v = parseInt(hex,16) || 0; return [(v>>16&255)/255,(v>>8&255)/255,(v&255)/255]; }

  var t = 0, last = performance.now(), visible = true, dirty = true, raf = 0, dead = false;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resize() {
    var q = Math.max(0.2, Math.min(1, +cfg.quality));
    var w = Math.max(1, Math.round(host.clientWidth * q)), h = Math.max(1, Math.round(host.clientHeight * q));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0,0,w,h); dirty = true; }
  }
  function draw() {
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform2f(U.uOff, +cfg.offsetX, +cfg.offsetY);
    gl.uniform1f(U.uT, t);
    gl.uniform1f(U.uScale, Math.max(0.05, +cfg.scale));
    gl.uniform1f(U.uSize, Math.max(0.05, +cfg.size));
    gl.uniform1f(U.uWarp, +cfg.warp);
    gl.uniform1f(U.uInt, +cfg.intensity);
    gl.uniform1f(U.uGrain, +cfg.grain);
    gl.uniform1f(U.uVig, +cfg.vignette);
    gl.uniform1f(U.uRot, (+cfg.rotation) * Math.PI / 180);
    gl.uniform1f(U.uSeed, +cfg.seed);
    gl.uniform1f(U.uCount, Math.round(+cfg.flares));
    gl.uniform1f(U.uDrift, +cfg.drift);
    gl.uniform1f(U.uPulse, +cfg.pulse);
    gl.uniform1f(U.uSpread, +cfg.spread);
    gl.uniform3fv(U.uBg, rgb(cfg.bg));
    gl.uniform3fv(U.uC1, rgb(cfg.c1));
    gl.uniform3fv(U.uC2, rgb(cfg.c2));
    gl.uniform3fv(U.uC3, rgb(cfg.c3));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    dirty = false;
  }
  function frame(now) {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    var dt = Math.min((now - last) / 1000, 0.1); last = now;
    if (!visible) return;
    var moving = !cfg.paused && !reduce && +cfg.speed > 0;
    if (moving) t += dt * cfg.speed;
    if (moving || dirty) draw();
  }

  var ro = window.ResizeObserver ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(host); else window.addEventListener('resize', resize);
  var io = window.IntersectionObserver ? new IntersectionObserver(function(e){ visible = e[0].isIntersecting; }) : null;
  if (io) io.observe(host);
  resize();
  raf = requestAnimationFrame(frame);

  return {
    set: function(o) { for (var k in o) cfg[k] = o[k]; resize(); dirty = true; },
    destroy: function() { dead = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); if (io) io.disconnect(); canvas.remove(); }
  };
};
  function init(){
    var els = document.querySelectorAll('[data-shader-bg]');
    for (var i = 0; i < els.length; i++) { if (!els[i].__shaderBG) els[i].__shaderBG = ShaderBG(els[i], CONFIG); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
