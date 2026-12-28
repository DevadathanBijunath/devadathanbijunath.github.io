/* Glass for the name. Takes a flat picture of the letters, works out their rounded edges, and bends the light behind them. */
window.Glass = canvas => {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) return null;
  // Finer numbers for the blurred edges where the graphics chip allows it, so bent light stays smooth.
  const hf = gl.getExtension('OES_texture_half_float'); gl.getExtension('OES_texture_half_float_linear'); gl.getExtension('EXT_color_buffer_half_float'); let kind = gl.UNSIGNED_BYTE;
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const SOFT = 'precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec4 c=texture2D(t,v)*.227;c+=(texture2D(t,v+d*1.385)+texture2D(t,v-d*1.385))*.316;c+=(texture2D(t,v+d*3.231)+texture2D(t,v-d*3.231))*.0703;gl_FragColor=c;}';
  const MAIN = `precision highp float;varying vec2 v;uniform sampler2D t,b,w;uniform vec2 size,px,light;uniform vec4 box;uniform vec3 c0,c1,c2,c3,name,lit;uniform float pale,edge;
  // One sheet of light: soft on one side, crisp on the other, like light through a gap.
  float sheet(vec2 p,float a,float at,float soft){float x=dot(p,vec2(cos(a),sin(a)))-at;return x>0.?1.-smoothstep(0.,.012,x):exp(x/soft);}
  vec3 back(vec2 p){vec2 l=(light-.5)*vec2(.10,.06);vec3 c=c0;
    c=mix(c,c1,.95*sheet(p+l,-.42,.46,.42));c=mix(c,c2,.62*sheet(p+l*1.7,-.42,1.00,.17));c=mix(c,c1,.60*sheet(p+l*.6,-.42,1.52,.30));
    c=mix(c,c3,sheet(p+l*1.7,-.42,1.012,.008));return mix(c,c0,.72*smoothstep(.62,1.02,p.y));}
  void main(){
    vec2 q=vec2(v.x,1.-v.y),p=vec2(q.x*max(size.x/size.y,1.),q.y);if(size.x<size.y)p=vec2(q.x*1.05+.28,q.y);
    vec3 c=back(p);vec2 u=(q*size-box.xy)/box.zw;float m=0.;
    if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){
      vec2 s=vec2(u.x,1.-u.y);vec4 a=texture2D(t,s);m=a.r;
      vec2 e=smoothstep(vec2(0.),vec2(.09,.14),u)*smoothstep(vec2(0.),vec2(.09,.14),1.-u);
      float drop=texture2D(w,s+vec2(-.004,.035)).r*e.x*e.y;c=mix(c,c*mix(.45,.84,pale),drop*(1.-m));
      if(m>.003){
        float h=texture2D(b,s).r,x=texture2D(b,s+vec2(px.x,0.)).r-texture2D(b,s-vec2(px.x,0.)).r,y=texture2D(b,s-vec2(0.,px.y)).r-texture2D(b,s+vec2(0.,px.y)).r;
        vec2 n=vec2(x,y);float g=length(n),rim=smoothstep(.04,.62,g),line=smoothstep(.64,.50,h)*smoothstep(.22,.46,h);
        vec2 o=n*.17+vec2(0.,(u.y-.5)*.12);
        vec3 r=vec3(back(p+o*.86).r,back(p+o).g,back(p+o*1.16).b);
        // clear body: the light behind, lifted by the colour of that light, brighter towards the top
        vec3 glow=mix(c1,c2,.62),body=mix(mix(r*1.15+glow*.16,mix(c2,vec3(1.),.38),.40+.24*(1.-u.y)),mix(r,name,.66+.16*u.y),pale);
        vec2 to=normalize(light-vec2(.5,.9)+vec2(-.18,-.35));float face=g>.001?dot(-n/g,to):0.;
        body+=glow*rim*(.16+.22*max(-face,0.))*(1.-pale);
        body=mix(body,vec3(1.),line*(.30+.62*pow(max(face,0.),1.5)+.30*pow(max(-face,0.),3.)));
        body=mix(body,vec3(1.),rim*pow(max(face,0.),6.)*.38);
        body=mix(body,lit,clamp(a.g/max(a.r,.01),0.,1.)*(.62+.2*(1.-u.y)));
        c=mix(c,body,m);
      }
    }
    c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/160.;gl_FragColor=vec4(c,1.);}`;
  const make = fs => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); } gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('glass off:', gl.getAttachedShaders(p).map(x => gl.getShaderInfoLog(x)).join(' ')); return null; } const u = {}; return { p, u: n => u[n] || (u[n] = gl.getUniformLocation(p, n)) }; };
  const soft = make(SOFT), main = make(MAIN); if (!soft || !main) return null;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const sharp = tex(), T = [0, 1, 2, 3, 4, 5].map(() => ({ t: tex(), f: gl.createFramebuffer(), w: 0, h: 0 })), size = (o, w, h) => { if (o.w === w && o.h === h) return; o.w = w; o.h = h; gl.bindTexture(gl.TEXTURE_2D, o.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, kind, null); gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0); };
  const pass = (from, to, x, y) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); gl.bindTexture(gl.TEXTURE_2D, from); gl.uniform2f(soft.u('d'), x / to.w, y / to.h); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  if (hf && gl.getExtension('OES_texture_half_float_linear')) { kind = hf.HALF_FLOAT_OES; size(T[0], 4, 4); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { kind = gl.UNSIGNED_BYTE; T[0].w = 0; } }
  let lost = false; canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; canvas.dispatchEvent(new Event('glasslost')); });
  return {
    // mask: canvas with the letters (red = letter, green = being played). at: where it sits, in page pixels. bevel: rounded edge width in page pixels.
    draw(mask, at, W, H, bevel, colours, light, fresh) {
      if (lost) return; gl.activeTexture(gl.TEXTURE0);
      if (fresh) {
        gl.bindTexture(gl.TEXTURE_2D, sharp); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
        const s = 2.6 / bevel, w = Math.max(8, Math.round(at[2] * s)), h = Math.max(8, Math.round(at[3] * s)); size(T[0], w * 2, h * 2); size(T[1], w * 2, h * 2); size(T[2], w >> 1, h >> 1); size(T[3], w >> 1, h >> 1);
        size(T[4], w * 4, h * 4); size(T[5], w * 4, h * 4);
        gl.useProgram(soft.p); pass(sharp, T[4], .8, 0); pass(T[4].t, T[5], 0, .8); pass(T[5].t, T[4], 1.1, 0); pass(T[4].t, T[5], 0, 1.1); pass(T[5].t, T[0], .8, 0); pass(T[0].t, T[1], 0, .8); pass(T[1].t, T[0], 1.6, 0); pass(T[0].t, T[1], 0, 1.6); pass(T[1].t, T[2], 1.2, 0); pass(T[2].t, T[3], 0, 1.2); pass(T[3].t, T[2], 1.6, 0); pass(T[2].t, T[3], 0, 1.6);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(main.p);
      [[sharp, 't'], [T[1].t, 'b'], [T[3].t, 'w']].forEach(([x, n], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(main.u(n), i); });
      gl.uniform2f(main.u('size'), W, H); gl.uniform4f(main.u('box'), ...at); gl.uniform2f(main.u('px'), bevel * .42 / at[2], bevel * .42 / at[3]); gl.uniform2f(main.u('light'), ...light);
      for (const n of ['c0', 'c1', 'c2', 'c3', 'name', 'lit']) gl.uniform3f(main.u(n), ...colours[n].map(x => x / 255)); gl.uniform1f(main.u('pale'), colours.pale); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
    }
  };
};
