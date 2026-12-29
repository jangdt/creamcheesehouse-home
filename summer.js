/* 크림과 치즈가 앉아 있는 언덕. 모든 좌표는 첫 장면 안의 좌표다. */
(() => {
  'use strict';
  const world = document.querySelector('#top .world');
  if (!world) return;
  const $ = selector => world.querySelector(selector);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const portrait = matchMedia('(max-aspect-ratio: 4/5)');
  const query = new URLSearchParams(location.search).get('t');
  const freeze = query !== null && query.trim() !== '' && Number.isFinite(+query);
  const CAT_FPS = 60, WORLD_FPS = 30;
  const WIND_STRENGTH = 1.0, GUST_TRAVEL = 1.6;
  const REST = 2; // 원화의 기준 프레임(초). 정지·재생 모두 같은 식으로 계산한다.
  // (왼쪽 가장자리에서 가장 강해지는 초, 상대 풍속). 한 주기마다 6.4 / 7.6 / 5.8 / 8.2초 간격.
  const PERIOD = 28, GUSTS = [[3.2, 1], [9.6, .84], [17.2, 1.06], [23, .91]];
  const TAU = Math.PI * 2, {sin, cos, abs, max, min, floor, round, pow} = Math;
  const clamp = n => min(1, max(0, n));
  const loop = (x, m) => x - m * floor(x / m);
  function smooth(a, b, n) {
    const x = clamp((n - a) / (b - a));
    return x * x * (3 - 2 * x);
  }
  function randomStream(seed) {
    return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  }

  // One travelling pressure field. Integrate it once and solve a damped spring
  // against it. Seeking to a frame does not require a previous animation frame.
  function windField() {
    const rate = 120, n = PERIOD * rate;
    const force = new Float32Array(n), gust = new Float32Array(n);
    const crest = new Float32Array(n), bend = new Float32Array(n);
    const distance = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) {
      const t = i / rate, p = t * TAU / PERIOD;
      const soft = .055 + (.5 + .5 * sin(p * 7 - .55)) *
        (.166 + .068 * sin(p * 18 + .6) + .033 * sin(p * 34)) + .042 * (.5 + .5 * sin(p * 23));
      for (const [peak, weight] of GUSTS) {
        const a = t - peak;
        const wave = smooth(-.46, -.015, a) * smooth(.91, .015, a);
        const echo = smooth(.31, .62, a) * smooth(1.46, .64, a);
        gust[i] += weight * (wave + .21 * echo);
        crest[i] += weight * (smooth(-.29, .0, a) * smooth(.38, .035, a) + .35 * echo);
      }
      force[i] = (soft + gust[i]) * WIND_STRENGTH;
      crest[i] *= WIND_STRENGTH;
      gust[i] *= WIND_STRENGTH;
      distance[i + 1] = distance[i] + force[i] / rate;
    }
    let dx = 0, x = 0;
    for (let i = 0; i < n * 2; i++) {
      const j = i % n;
      dx += (135 * (force[j] - x) - 11.3 * dx) / rate;
      x += dx / rate;
      bend[j] = x;
    }
    const sample = (data, t, u = 0) => {
      const phase = loop((t - u * GUST_TRAVEL) * rate, n);
      const a = floor(phase), f = phase - a;
      return data[a] * (1 - f) + data[(a + 1) % n] * f;
    };
    function travel(t, u = 0) {
      const a = t - u * GUST_TRAVEL, phase = loop(a * rate, n), i = floor(phase);
      return distance[n] * floor(a / PERIOD) + distance[i] + (phase - i) * force[i] / rate;
    }
    const line = new Uint8Array(512 * 4);
    function texels(t) {
      for (let i = 0; i < 512; i++) {
        const u = (i + .5) / 256 - .5, k = i * 4;
        line[k] = round(clamp(sample(force, t, u) / 1.6) * 255);
        line[k+1] = round(clamp(sample(crest, t, u)) * 255);
        line[k+2] = round(clamp((sample(bend, t, u) + .1) / 1.7) * 255);
        line[k+3] = round(clamp(sample(gust, t, u)) * 255);
      }
      return line;
    }
    return {strength: (t,u) => sample(force,t,u), gust: (t,u) => sample(gust,t,u),
            bend: (t,u) => sample(bend,t,u), light: (t,u) => sample(crest,t,u), travel, texels};
  }
  const wind = windField();

  const vertex = `
    attribute vec2 position;
    varying vec2 uv;
    void main() {
      uv = position * vec2(.5, -.5) + .5;
      gl_Position = vec4(position, 0., 1.);
    }`;
  const landscape = `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D blue, bank, clouds, coast, pasture, hill, field, breeze;
    uniform float time, horizon, path, phone, age;
    uniform vec4 landBox, hillBox, cloudBox, bankBox;
    uniform vec2 pixel;
    vec4 wind(float x) {
      vec4 w = texture2D(breeze, vec2((x + .5) * .5, .5));
      return w * vec4(1.6,1.,1.7,1.) - vec4(0.,0.,.1,0.);
    }
    vec3 over(vec3 under, vec4 top) {return top.rgb + (1. - top.a) * under;}
    float hash(vec2 p) {
      vec3 q = fract(vec3(p.xyx) * vec3(.1031,.103,.0973));
      q += dot(q, q.yzx + 31.32);
      return fract((q.x + q.y) * q.z);
    }
    float noise(vec2 p) {
      vec2 a = floor(p), f = fract(p); f = f*f*(3.-2.*f);
      return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),
                 mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x), f.y);
    }
    vec3 sky(vec2 p) {
      vec3 air = texture2D(blue, vec2(p.x,p.y/(horizon+.01))).rgb;
      vec2 a = (p-bankBox.xy)/bankBox.zw;
      a.x -= path * .0051;
      a.y += .021 * sin(a.x*18. + time*.27)*sin(age*.29)
           + .007 * sin(a.x*39. - time*.35)*sin(age*.43);
      vec4 far = texture2D(bank, vec2(fract(a.x), a.y));
      air = over(air, far);
      vec2 c = (p-cloudBox.xy)/cloudBox.zw;
      c.x -= path*.0135;
      float rise = sin(c.x*14.5 + time*.30) + .37*sin(c.x*38. - time*.38);
      c.y += (.018 * rise + .009 * sin(c.x*18. - c.y*9. + time*.41)) * (1.1 - .58*c.y) * sin(age*.31);
      c.x += (.005 * sin(c.y*10.+time*.23) + .0027*sin(25.*c.y + 3.*c.x-time*.3))*sin(age*.38);
      vec4 near = texture2D(clouds, vec2(fract(c.x),c.y));
      air = over(air, near * smoothstep(0.,.012,c.y));
      return air;
    }
    // Wavelets travel with the air. Displace the reflected paint, then pick out
    // just a few of the bright facets with a short-lived specular glint.
    vec3 water(vec3 color, vec2 q, vec4 w, float wet) {
      float row = floor(q.y * 380.);
      vec2 tiles = vec2(q.x*136. - time*1.04 - path*.47 + hash(vec2(row,4.))*21.,row);
      float seed = hash(floor(tiles));
      float blink = max(0.,sin(seed*72. + time*(2.5+seed*2.4)));
      blink *= blink; blink *= blink;
      float split = 1.-smoothstep(.04,.39,abs(fract(tiles.x)-.5));
      float shine = split*blink*smoothstep(.7,.97,seed);
      float ripple = sin(q.y*1373.-q.x*53.+time*3.+seed)*.024;
      color += wet * vec3(.84,.94,1.) * (ripple + shine*(.37+.24*w.r));
      return color;
    }
    vec3 valley(vec3 under, vec2 q) {
      vec3 mask = texture2D(field,q).rgb;
      float x = uv.x, y = q.y;
      float ridge = sin(x*14. + 21.*y) * .036 + .014*sin(x*37.-64.*y);
      float front = x + ridge + (y-.67)*.17;
      vec4 w = wind(front);
      float flutter = sin(52.*q.x-14.*q.y-time*5.) + .45*sin(q.x*95.+q.y*52.-time*6.1);
      float wet = smoothstep(.18,.94,mask.r);
      vec2 ripples = vec2(sin(y*1420.-q.x*99.+time*3.2)+.4*flutter, .4*sin(70.*q.x-time*3.+y*610.));
      vec4 ground = texture2D(coast, q + pixel*wet*ripples*(.52+.85*w.r));
      vec3 base = over(under,ground);
      if (wet > .025) base = water(base,q,w,wet);
      float grove = mask.g * smoothstep(.105,.42,y);
      float grass = mask.b * smoothstep(.11,.65,y);
      float bow = (4.35*w.b + w.r*.9*flutter) * grove;
      float sweep = (1.7*w.r + .55*w.b*flutter) * grass;
      vec2 lean = vec2(bow+sweep, .38*abs(bow)+.16*sweep);
      vec4 trees = texture2D(pasture, q - lean*pixel);
      vec3 color = over(base,trees);
      // The cloud shadow uses the cloud's own horizontal displacement, with
      // soft edges projected onto the longer, receding slopes.
      vec2 groundUV = vec2((x-cloudBox.x)/cloudBox.z - path*.0135, y);
      float shade = smoothstep(.31,.74,noise(groundUV * vec2(5.,3.) + vec2(1.8,.6)));
      float canopies = texture2D(clouds, vec2(fract(groundUV.x+.025), .48+y*.36)).a;
      shade *= .6+.4*canopies;
      float vegetation = min(1., mask.g+mask.b);
      color *= 1. - vec3(.118,.077,.022) * (shade-.34) * vegetation;
      float twinkle = clamp(.56 + color.r*1.2 - color.b*.6, .05, 1.);
      float ridges = noise(vec2(x*24.-y*9.,y*90.+sin(x*10.)*2.));
      float ripple = .57 + .63*ridges + .22*flutter;
      float light = w.g * grass * twinkle * ripple;
      color += vec3(.274,.205,.066)*light + vec3(.095,.108,.042)*w.a*grove*(1.+flutter*.4);
      return color;
    }
    vec3 meadow(vec3 under,vec2 q) {
      float x=uv.x;
      float outside = smoothstep(.046, mix(.235,.35,phone),abs(x-.5));
      float stem = 1.-smoothstep(.31,.98,q.y);
      float phase = x + .036*sin(x*19.+q.y*8.) + .05*(q.y-.53);
      vec4 w = wind(phase + .065*stem);
      float cluster = sin(x*43. - time*3.1 + q.y*2.) + .45*sin(x*84.-time*6.+q.y*3.);
      float lift = stem * mix(.09,1.,outside);
      float sway = lift * (.93*w.b + w.r*.22*cluster) * smoothstep(0.,.052,q.x);
      q -= vec2(.024*sway, .065*abs(sway)*(.78+.22*w.a));
      vec4 blade = texture2D(hill,q);
      float grain = noise(vec2(q.x*84. + q.y*8.,q.y*20. + sin(q.x*29.)));
      float tip = smoothstep(.15,.5,blade.g-blade.b);
      float flash = (w.g * (.34 + grain*.94) + .17*w.a) * (.14+tip) * (.25+.75*outside);
      blade.rgb += blade.a * vec3(.235,.18,.07)*flash;
      return over(under,blade);
    }
    void main() {
      vec2 q = (uv - landBox.xy)/landBox.zw;
      vec2 h = (uv - hillBox.xy)/hillBox.zw;
      vec3 rgb = vec3(.78,.9,1.);
      if (uv.y < horizon+.006) rgb = sky(uv);
      if (q.y > 0.) rgb = valley(rgb,q);
      if (h.y > .22) rgb = meadow(rgb,h);
      gl_FragColor = vec4(rgb,1.);
    }`;

  // Coordinates are measured in the 1024 × 1536 character painting. The
  // foreground tail trails the rump, the face rotates about the neck, and
  // the eyelid, ear tips and locks of fur have independent local weights.
  const characters = `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D fur, tips;
    uniform float time;
    uniform vec4 cream, cheese;
    uniform vec2 trail;
    uniform float age;
    float oval(vec2 q, vec2 center, vec2 scale) {
      vec2 r=(q-center)/scale;
      return 1.-smoothstep(.04,1.,dot(r,r));
    }
    float bell(float t, float period, float width) {
      return 1.-smoothstep(.01,width,abs(mod(t+period*.5,period)-period*.5));
    }
    vec2 motion(vec2 p) {
      vec2 delta = vec2(0.);
      float root = smoothstep(.672,.995,p.y);
      float tip = root*root;
      float tail = mix(cream.z,trail.x,smoothstep(.61,.845,p.y));
      tail = mix(tail,trail.y,smoothstep(.78,.995,p.y));
      float swish = sin(age*1.48 + (1.-root)*1.24) * (.039+.009*cos(time*.93));
      delta.x += root*(.51+.49*root) * (swish + .119*tail) * (1.-smoothstep(.51,.74,p.x)*(1.-smoothstep(.701,.75,p.y)));
      delta.y -= tip*(.002+.022*tail + .002*sin(age*1.48-root*1.24));
      float shoulder = oval(p,vec2(.778,.425),vec2(.227,.3));
      delta.y -= shoulder*(.0046*sin(time*1.19+.9)+.004*cheese.z);
      delta.x += shoulder*cheese.x*.006;
      float head = smoothstep(.238,.32,p.x) * (1.-smoothstep(.194,.282,p.y)) *
                   (1.-smoothstep(.66,.78,p.x));
      float angle = .094*cheese.z+.009*sin(time*1.22);
      delta.xy += head*(vec2((.22-p.y)*1.5,(p.x-.595)*.66667)*angle
                         + vec2(.002*cheese.x,-.012*cheese.z));
      float flick = sin(time*18.)*cheese.y*.011 + .028*bell(time-2.3,6.4,.19);
      float ear = oval(p,vec2(.44,.018),vec2(.074,.088));
      delta.x += ear*(.033*cheese.x+flick);
      delta.y += ear*.009*cheese.x;
      delta.x += oval(p,vec2(.569,.033),vec2(.062,.064))*(.027*cheese.z-.45*flick);
      float whisker = oval(p,vec2(.46,.167),vec2(.086,.046));
      delta.y -= whisker * (.002+.007*cheese.x) * (.7+.3*sin(p.x*34.-time*13.));
      delta.x += oval(p,vec2(.546,.622),vec2(.069,.049))*.019*bell(time-4.6,7.4,.26);
      return delta;
    }
    // The empty space between Cream and Cheese on the original cel.
    float parting(float y) {
      return .344 + .071*smoothstep(.174,.225,y) + .009*smoothstep(.258,.286,y);
    }
    void main(){
      vec2 p=uv*vec2(1.36,1.15)-vec2(.18,.105);
      vec2 q = p-motion(p);
      q = p-motion(q);
      q = p-motion(q);
      if (p.y<.286) {
        // Classify the output and the moving source separately. The gap
        // opens when Cheese lifts his chin, without pulling Cream with it.
        if (p.x<parting(p.y)) q=p;
        else if (q.x<parting(q.y)) { gl_FragColor=vec4(0.); return; }
      }
      // Only the hand-marked tufts move. There is zero displacement inside
      // Cream's ears, skull, neck and trunk, even at the peak of a gust.
      if(q.x<.59 && q.y>.115 && q.y<.74) {
        float tip = smoothstep(.04,.96, texture2D(tips,q).r);
        float lag = .64 + .22*sin(46.*q.y+25.*q.x-7.6*time)
                        + .14*sin(103.*q.y-19.*q.x-11.2*time);
        float pull = (.68*cream.x+.32*cream.z) * lag;
        float loft = .56+.35*sin(q.y*68.-time*8.9);
        q -= tip*vec2(.012*pull,-.007*pull*loft);
      }
      vec2 eye = vec2(.392,.122);
      float lid = oval(q,eye,vec2(.018,.024));
      float close = max(.76*cheese.y,bell(time-1.54,6.66,.122));
      q.y += (q.y-eye.y)*lid*close*1.7;
      vec4 cat = texture2D(fur,clamp(q,0.,1.));
      if(q.x<0. || q.x>1. || q.y<0. || q.y>1.) cat = vec4(0.);
      // A narrow soft shadow that follows the moving fluffy tail.
      float tail = smoothstep(.654,.79,q.y)*(1.-smoothstep(.94,1.037,q.y));
      float axis = .408+.021*sin(q.y*18.);
      float shade = tail*(1.-smoothstep(.097,.245,abs(q.x-axis)));
      cat += (1.-cat.a)*vec4(.018,.03,.012,.24)*shade;
      gl_FragColor=cat;
    }`;

  function canvas(name) {
    const el = document.createElement('canvas');
    el.className = name;
    el.setAttribute('aria-hidden','true');
    world.append(el);
    return el;
  }
  const view = canvas('view'), air = canvas('air'), cats = canvas('cat-view'), fringe = canvas('fringe');
  const ink = air.getContext('2d'), near = fringe.getContext('2d');
  const options = {antialias:false, depth:false, stencil:false, premultipliedAlpha:true};
  const bg = view.getContext('webgl', {...options,alpha:false});
  const fg = cats.getContext('webgl', {...options,alpha:true});
  // The same layered WebPs, positioned by CSS, remain visible if either context is unavailable.
  if (!bg || !fg || !ink || !near) return;
  function program(gl, source, names) {
    const handle=gl.createProgram();
    function compile(kind, text) {
      const s=gl.createShader(kind);
      gl.shaderSource(s,text);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(handle,s);
      gl.deleteShader(s);
    }
    compile(gl.VERTEX_SHADER,vertex);
    compile(gl.FRAGMENT_SHADER,source);
    gl.linkProgram(handle);
    if (!gl.getProgramParameter(handle,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(handle));
    gl.useProgram(handle);
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1, 1,-1, -1,1, 1,1]),gl.STATIC_DRAW);
    const pos=gl.getAttribLocation(handle,'position');
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    const locations={};
    const location = name => locations[name] ?? (locations[name]=gl.getUniformLocation(handle,name));
    const textures=names.map((name,i)=>{
      gl.activeTexture(gl.TEXTURE0+i);
      const tex=gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.uniform1i(location(name),i);
      return tex;
    });
    function texture(i, im) {
      gl.activeTexture(gl.TEXTURE0+i);
      gl.bindTexture(gl.TEXTURE_2D,textures[i]);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
    }
    function pressure(row) {
      gl.activeTexture(gl.TEXTURE7);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,512,1,0,gl.RGBA,gl.UNSIGNED_BYTE,row);
    }
    return {texture,pressure,
      value: (name,v)=>gl.uniform1f(location(name),v),
      vec2: (name,x,y)=>gl.uniform2f(location(name),x,y),
      vec4: (name,a,b,c,d)=>gl.uniform4f(location(name),a,b,c,d),
      draw(t) {
        gl.uniform1f(location('time'),t);
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      }};
  }
  let scenery, pair, size, blades;
  let ready=false, onscreen=false, frame=0, previous=null, elapsed=0, lastCat=-1, lastView=-1;
  const still = () => freeze || reduce.matches;
  const clock = () => freeze ? +query : reduce.matches ? 0 : elapsed;
  function measure() {
    const box=world.getBoundingClientRect(), w=box.width, h=box.height;
    const bounds = selector => {
      const r=$(selector).getBoundingClientRect();
      return {x:r.left-box.left,y:r.top-box.top,w:r.width,h:r.height};
    };
    const rect = (name,selector) => {
      const r=bounds(selector);
      scenery.vec4(name,r.x/w,r.y/h,r.w/w,r.h/h);
      return r;
    };
    const coast=rect('landBox','.coast'), hill=rect('hillBox','.hill');
    rect('cloudBox','.clouds');rect('bankBox','.bank');
    const cat=bounds('.cats'), mill=bounds('.mill'), mobile=portrait.matches;
    const horizon=coast.y+coast.h*(mobile?54/1092:70/696);
    const scale=min(1.32,max(.64,w/1400));
    size={w,h,cat,mill,hill,coast,horizon,mobile,scale};
    const dpr=min(2,devicePixelRatio||1);
    function set(el,width,height,ratio) {
      const cw=max(1,round(width*ratio)),ch=max(1,round(height*ratio));
      if(el.width!==cw)el.width=cw;
      if(el.height!==ch)el.height=ch;
    }
    const density=min(dpr,Math.sqrt(2300000/(w*h)));
    set(view,w,h,density);
    set(air,w,h,density);
    set(cats,cat.w*1.36,cat.h*1.15,max(1.5,dpr));
    Object.assign(cats.style,{width:cat.w*1.36+'px',height:cat.h*1.15+'px',
      left:cat.x-cat.w*.18+'px',top:cat.y-cat.h*.105+'px'});
    set(fringe,w,h*.345,density);
    fringe.style.height=h*.345+'px';
    ink.setTransform(air.width/w,0,0,air.height/h,0,0);
    near.setTransform(fringe.width/w,0,0,fringe.height/(h*.345),0,-fringe.height*.655/.345);
    bg.viewport(0,0,view.width,view.height);
    fg.viewport(0,0,cats.width,cats.height);
    scenery.value('phone',+mobile);
    scenery.value('horizon',horizon/h);
    scenery.vec2('pixel',scale/coast.w,scale/coast.h);
    blades=plantGrass();
    lastCat=lastView=-1;
  }
  function paintCats(t) {
    const {cat,w}=size;
    const u=.5-.223*cat.w/w, v=.5+.059*cat.w/w;
    pair.vec4('cream',wind.strength(t,u),wind.gust(t,u),wind.bend(t,u),0);
    pair.vec4('cheese',wind.strength(t,v),wind.gust(t,v),wind.bend(t-.045,v),0);
    pair.vec2('trail',wind.bend(t-.13,u),wind.bend(t-.32,u));
    pair.value('age',t-REST);
    pair.draw(t);
  }

  // Rotate the original painted scene's sails about their fixed hub.
  const rotor = $('.mill i');
  function windmill(t) {
    const {mill,w}=size, u=(mill.x+mill.w*.5)/w;
    const travel=wind.travel(t-.235,u)-wind.travel(REST-.235,u);
    rotor.style.setProperty('--spin',(.315*(t-REST) + 1.19*travel)+'rad');
  }
  function shadows(c) {
    const {cat}=size;
    c.save();
    c.translate(cat.x,cat.y);c.scale(cat.w,cat.h);
    function shadow(x,y,w,h,r,a) {
      c.save(); c.translate(x,y); c.rotate(r); c.scale(w,h);
      const gradient=c.createRadialGradient(0,0,.04,0,0,1);
      gradient.addColorStop(0,'rgba(12,34,28,'+a+')');
      gradient.addColorStop(.53,'rgba(18,44,32,'+(a*.72)+')');
      gradient.addColorStop(1,'rgba(22,45,26,0)');
      c.fillStyle=gradient; c.fillRect(-1,-1,2,2); c.restore();
    }
    shadow(.60,.697,.60,.055,.018,.25);
    shadow(.77,.704,.265,.021,-.025,.48);
    shadow(.29,.682,.285,.042,.048,.51);
    shadow(.72,.734,.42,.04,.044,.09);
    c.restore();
  }

  // Details in the wind.
  // Tapered leaves grouped by root. A short lower segment resists the force,
  // the flag and seed head trail behind it. All lengths stay constant.
  function plantGrass() {
    const {w,h,cat,scale,mobile}=size, rng=randomStream(19521);
    const list=[], unit=min(1.3,h/900)*(mobile?.72:1);
    const count=round(max(62,w/10.6));
    for(let i=0;i<count;i++){
      const x=w*((i+rng()*.72)/count*1.12-.065);
      const side=smooth(.37,.81,abs(x-w*.5)/cat.w);
      const d=rng(), y=h*(.867+.17*d+.036*abs(x/w-.5));
      const reach=(.28+.77*side)*unit;
      if (side<.05 && d<.55) continue;
      const len=(36+67*pow(rng(),1.8))*(.94+d*.28)*reach;
      const slope=rng()*.44+.02;
      const n=4+floor(rng()*5);
      for(let j=0;j<n;j++){
        const spike=j===0 && rng()<.39 && side>.52;
        const l=spike ? (114+rng()*64)*reach : len*(.43+rng()*.8);
        const bottom=y+rng()*9;
        list.push({
          x:x+(rng()-.5)*17*unit,y:bottom, d, spike, side,
          l:min(l,(bottom-h*.657)*.98), width:(spike?1.45:1.25+rng()*3.18)*unit,
          base:slope+(rng()-.55)*(spike?.36:.99), curve:.18+rng()*.94,
          spring:.51+rng()*.44, flex:rng()*.7+.23,
          phase:rng()*TAU, shade:rng(),lit:rng(),front:d>.57,
          lag:rng()*.08, seed:2.8+rng()*2.9
        });
      }
    }
    // Short soft blades in front of the cats' haunches, leaving the tail free.
    for(let i=0;i<115;i++){
      const u=rng()*1.12-.055;
      if(u>.215&&u<.52)continue;
      const x=cat.x+u*cat.w;
      const bottom=cat.y+cat.h*((u<.5?.692:.709)+rng()*.05);
      list.push({x,y:bottom,d:.4,spike:false,side:.1,l:(6+rng()*19)*unit,width:(.9+2.1*rng())*unit,
        base:(rng()-.38)*1.2,curve:.2+rng()*.9,spring:.39+rng()*.42,flex:.6,
        phase:rng()*TAU,shade:rng(),lit:rng(),front:true,lag:rng()*.09});
    }
    return list.sort((a,b)=>a.y-b.y);
  }
  const palette = [
    ['#476423','#668329','#91ae31','#b6c849','#d4dc62'],
    ['#194e35','#326331','#577e30','#85a93b','#b0bf48'],
    ['#163e32','#204f32','#345f32','#64882e','#94aa39']
  ];
  const reedLight=['#adbb52','#d2ce68','#e1dc89','#f6edac','#fff7c6'];
  function strokes(t) {
    const {w,scale}=size;
    for(const b of blades){
      const c=b.front?near:ink, u=b.x/w, side=b.side, l=b.l;
      const delay=b.lag+.033*cos(19*u+b.d*3.3)+b.d*.035;
      const speed=wind.strength(t-delay,u);
      const bend=wind.bend(t-delay,u);
      const flash=wind.light(t-delay,u);
      const vibration=.052*sin(5.3*t-u*47+b.phase)+.042*sin(8.2*t-u*61.+b.phase);
      const force=b.spring*(bend*.85+speed*.22)+vibration*(.37+speed);
      const a=b.base+.335*force, b1=a+b.curve*.44+force*.61;
      const a2=min(2.25,a+b.curve+force*(.77+.45*b.flex));
      const x=b.x,y=b.y;
      const mx=x+sin(a)*l*.37, my=y-cos(a)*l*.37;
      const tx=mx+sin(b1)*l*.37,ty=my-cos(b1)*l*.37;
      const ex=tx+sin(a2)*l*.26,ey=ty-cos(a2)*l*.26;
      const width=b.width*(.71+.38*flash),wx=cos(b1)*width,wy=sin(b1)*width;
      const p=palette[b.d<.37?0:b.d<.77?1:2];
      const tone=min(4,floor(b.shade*4.45+flash*1.9));
      c.fillStyle=b.spike?reedLight[min(4,tone)]:p[tone];
      const visibility=.48+.52*smooth(.1,1.,speed);
      c.globalAlpha=visibility*(b.spike?.78:.38+b.lit*.33);
      c.beginPath();
      c.moveTo(x,y);
      c.bezierCurveTo(mx-wx*.63,my-wy*.63,tx-wx*.48,ty-wy*.48,ex,ey);
      c.bezierCurveTo(tx+wx*.39,ty+wy*.39,mx+wx*.57,my+wy*.57,x+width*.42,y);
      c.fill();
      if(b.lit>.46||b.spike||flash>.35) {
        c.fillStyle=flash>.44?'#fff8ab':b.d>.76?'#c6da68':'#f4ed98';
        c.globalAlpha=visibility*(.22+.32*b.lit)*(.65+.87*flash);
        c.beginPath();c.moveTo(mx-wx*.39,my-wy*.39);
        c.quadraticCurveTo(tx-wx*.4,ty-wy*.4,ex,ey);
        c.quadraticCurveTo(tx,ty,mx-wx*.39,my-wy*.39);c.fill();
      }
      if(b.spike){
        const dx=sin(a2),dy=-cos(a2);
        const grain=b.seed*scale;
        for(let j=0;j<9;j++){
          const d=grain*j*.59, s=j%2===0?1:-1, k=.4+.59*sin((j+1)*.31);
          const px=ex+dx*d,py=ey+dy*d;
          const f=grain*k*s;
          c.fillStyle=reedLight[min(4,floor(b.lit*3+j/4+flash))];
          c.globalAlpha=visibility*(.74+.18*b.lit);
          c.beginPath();c.moveTo(px,py);
          c.quadraticCurveTo(px+dx*grain-.64*dy*f,py+dy*grain+.64*dx*f,
            px+dx*grain*1.83-.55*dy*f,py+dy*grain*1.83+.55*dx*f);
          c.quadraticCurveTo(px+dx*grain-.13*dy*f,py+dy*grain+.13*dx*f,px,py);c.fill();
        }
      }
    }
    ink.globalAlpha=near.globalAlpha=1;
  }

  function background(t) {
    const {w,h}=size;
    scenery.pressure(wind.texels(t));
    scenery.value('age',t-REST);
    scenery.value('path',.65*(t-REST)+1.04*(wind.travel(t,.5)-wind.travel(REST,.5)));
    scenery.draw(t);
    ink.clearRect(0,0,w,h);
    near.clearRect(0,h*.655-1,w,h*.345+2);
    windmill(t);
    shadows(ink);
    strokes(t);
  }
  function draw(t,force=false) {
    // Quantise against the common scene clock, not two independently running timers.
    const a=floor(t*CAT_FPS+.00001),b=floor(t*WORLD_FPS+.00001);
    if(force || lastView!==b){background(t);lastView=b;}
    if(force || lastCat!==a){paintCats(t);lastCat=a;}
  }
  function tick(ms) {
    frame=0;
    if(!ready || document.hidden || !onscreen || still())return;
    if(previous!==null) elapsed+=(ms-previous)/1000;
    previous=ms;
    draw(elapsed);
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    if(frame)cancelAnimationFrame(frame);
    previous=null;frame=0;
    if(!ready || document.hidden || !onscreen)return;
    draw(clock(),true);
    world.classList.add('ready');
    if(!still())frame=requestAnimationFrame(tick);
  }
  function fallback() {
    world.classList.remove('ready');
    rotor.style.removeProperty('--spin');
    ready=false;sync();
  }
  let serial=0;
  const images=['.wash','.bank','.clouds','.coast','.pasture','.hill'];
  function loaded(image) {
    if (image.complete && image.naturalWidth) return Promise.resolve();
    if (image.complete) return Promise.reject(Error(image.currentSrc || image.src));
    return new Promise((resolve,reject)=>{
      const finish = () => {
        image.removeEventListener('load',finish);
        image.removeEventListener('error',finish);
        if(image.naturalWidth) resolve(); else reject(Error(image.currentSrc || image.src));
      };
      image.addEventListener('load',finish);
      image.addEventListener('error',finish);
    });
  }
  async function start() {
    const task=++serial;
    const map=new Image(), tips=new Image();
    tips.src='summer/tips.webp';
    map.src='summer/map'+(portrait.matches?'-m':'')+'.webp';
    const sources=images.map($);
    try {
      await Promise.all([...sources,map,tips,$('.cats'),$('.mill img')].map(loaded));
      if(task!==serial || bg.isContextLost() || fg.isContextLost())return;
      if(!scenery)scenery=program(bg,landscape,['blue','bank','clouds','coast','pasture','hill','field','breeze']);
      if(!pair)pair=program(fg,characters,['fur','tips']);
      [...sources,map].forEach((im,i)=>scenery.texture(i,im));
      pair.texture(0,$('.cats'));
      pair.texture(1,tips);
      measure();
      const bounds=world.getBoundingClientRect();
      onscreen=bounds.bottom>0 && bounds.top<innerHeight;
      ready=true;sync();
      if(bg.getError()!==bg.NO_ERROR || fg.getError()!==fg.NO_ERROR)throw Error('texture upload');
    } catch(e) {
      if(task!==serial)return;
      fallback();
      console.warn('첫 장면 정지 그림 유지',e.message);
    }
  }
  if('IntersectionObserver' in window) {
    new IntersectionObserver(entries=>{
      const entry=entries[entries.length-1];
      onscreen=entry.isIntersecting;
      sync();
    }).observe(world);
  } else onscreen=true;
  const resize=()=>{if(ready){measure();sync();}};
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(world);
  else addEventListener('resize',resize);
  document.addEventListener('visibilitychange',sync);
  reduce.addEventListener('change',sync);
  portrait.addEventListener('change',start);
  for(const layer of [view,cats]){
    layer.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();});
    layer.addEventListener('webglcontextrestored',()=>{if(layer===view)scenery=null;else pair=null;start();});
  }
  start();
})();
