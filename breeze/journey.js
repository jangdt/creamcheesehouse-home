(() => {
  "use strict";
  const sources = Object.fromEntries(
    [
      "field",
      "road",
      "porch",
      "room",
      "quiet",
      "cream",
      "ginger",
      "run",
      "door",
    ].map((name) => [name, "/breeze/" + name + ".webp"]),
  );
  const glsl =
    "#version 300 es\nprecision highp float;\nin vec2 v;\nout vec4 rgba;\nuniform sampler2D field, road, porch, room, quiet;\nuniform float t, clock, scale, swing, press, arrival, focus;\nuniform vec2 center;\nuniform int phase;\nconst vec2 size=vec2(1672.,941.);\n#define s(a,b,x) smoothstep(float(a),float(b),x)\nfloat ellipse(vec2 p, float x,float y,float rx,float ry){return 1.-s(.34,1.,length((p-vec2(x,y))/vec2(rx,ry)));}\nfloat windowlight(vec2 p){return sin(p.x*.014+p.y*.027-clock*1.6)+.5*sin(-p.x*.043+p.y*.019+clock*2.5);}\nfloat gust(vec2 p){\n return sin(p.x*.013+p.y*.026-clock*3.)*.53+sin(p.x*.028-p.y*.044-clock*3.4)*.26+.44*sin(p.x*.006+p.y*.02-clock*1.92);\n}\nvec3 exterior(vec2 p, bool meadow){\n vec2 u=p; float y=p.y;\n float air=gust(p);\n if(meadow){\n  u.x-=(t-2.0)*19.*(1.-s(380,555,y))*s(95,330,p.x);\n  u.y+=2.0*air*(1.-s(420,545,y))*s(0,70,y);\n  float grass=s(582.,900.,y);\n  u.x-=grass*(9.*air+6.*sin(p.x*.01-clock*3.2)) + ellipse(p,97.,560.,230.,220.)*air*8.;\n  u.y+=grass*air*3.;\n }else{\n  float sky=(1.-s(240,350,y))*(1.-s(880,1085,p.x))*(1.-ellipse(p,582.,375.,50.,120.));\n  u.x-=(t-5.85)*12.*sky;\n  float hill=s(445.,720.,y);\n  float path=1.-s(25.,140.,abs(p.x-(870.-390.*tanh((y-628.)*.017))));\n  float blades=hill*(1.-path);\n  u.x-=blades*(6.*air+4.*sin(p.x*.008-clock*3.0));\n  u.y+=blades*air*1.9;\n  float curtain=ellipse(p,1050.,383.,48.,44.)+ellipse(p,1392.,370.,42.,49.);\n  u.x+=curtain*sin(clock*3.5+y*.034)*4.;\n  u.y+=curtain*air*3.;\n  u.x+=2.7*air*s(1080,1400,p.x)*(1.-s(75.,205.,y));\n }\n vec3 c=meadow?texture(field,u/size).rgb:texture(road,u/size).rgb;\n float d=(meadow?s(545,700,p.y):s(340,605,p.y));\n float shade=s(.28,.98,sin(p.x*.009+p.y*.018-clock*1.62)+.3*sin(p.x*.004-p.y*.013-clock*2.1));\n c*=1.-d*shade*vec3(.092,.061,.005);\n if(!meadow){\n  float river=(1.-s(345.,512.,p.x))*s(452.,490.,p.y)*(1.-s(516.,536.,p.y));\n  c+=.21*river*pow(max(0.,sin(2.7*p.y+clock*5.)*sin(p.x*.33+p.y*.2-clock*3.3)),5.);\n }\n return c;\n}\nvec3 inside(vec2 p){\n float wave=sin(clock*2.12-.014*p.y+.005*p.x);\n float cloth=ellipse(p,600.,164.,114.,147.)+ellipse(p,1525.,81.,208.,94.);\n vec2 u=p+vec2(7.8*wave+3.*sin(clock*3.7-p.y*.03),5.5*sin(.024*p.x-clock*1.9))*cloth;\n u.x+=gust(p)*3.*ellipse(p,874.,98.,214.,95.);\n u.x-=8.*sin(clock*.38)*ellipse(p,322.,80.,162.,83.);\n float flag=ellipse(p,1215.,186.,31.,16.);\n u.y+=sin(clock*7.-p.x*.127)*flag*3.;\n float timing=mix(13.91,13.58,s(660.,1070.,p.x));\n vec3 c=mix(texture(quiet,u/size).rgb,texture(room,u/size).rgb,s(timing-.026,timing+.032,t));\n float sh=windowlight(p)*.013;\n c+=sh*s(480,680,p.y)*vec3(1.,.83,.51)+cloth*wave*.024;\n float fall=ellipse(p,1144.,397.,11.,39.);\n c+=vec3(.23,.19,.14)*fall*sin(clock*13.-p.y*.4+p.x*.21);\n float river=ellipse(p,201.,275.,101.,32.);\n c+=river*.16*pow(max(0.,sin(1.99*p.y-clock*4.)*sin(p.x*.38-clock*3.3)),5.);\n return c;\n}\nfloat portal(vec2 p){return max(length(vec2(p.x-835.,min(p.y-304.,0.)))-205.,p.y-760.);}\nvec3 doorway(vec2 p){\n vec2 q=p;\n float curtain=ellipse(p,72.,312.,136.,217.)+ellipse(p,1620.,310.,138.,214.);\n q.x+=curtain*8.*sin(.017*p.y-clock*2.4);\n q.y+=curtain*6.*sin(.022*p.x-clock*2.);\n float leaves=1.-s(0,155,p.y);\n q.x+=gust(p)*leaves*2.4;\n vec3 c=texture(porch,q/size).rgb;\n c*=1.+.023*windowlight(p);\n float dist=portal(p);\n if(dist>0.)return c;\n // Project a hinged, solid oak door into the camera plane.\n vec2 ray=(p-vec2(836.,545.))/1190.;\n float co=cos(swing),si=sin(swing);\n float denom=co-ray.x*si;\n float local=(p.x-630.)/max(.000001,denom);\n vec2 d=vec2(630.+local,p.y+ray.y*local*si);\n float edge=portal(d);\n if(edge<=0. && denom>0.){\n   vec2 pt=d;\n   if(press>0.&&d.x>930.&&d.x<1013.&&d.y>430.&&d.y<485.){\n     vec2 rel=d-vec2(1013.,448.);\n     float a=.34*press;\n     vec2 g=mat2(cos(a),sin(a),-sin(a),cos(a))*rel+vec2(1013.,448.);\n     if(g.y>435.&&g.y<460.&&g.x>936.)pt=g;\n     else if(d.x<1000.&&d.y>434.&&d.y<461.)pt=vec2(d.x,d.y+36.);\n   }\n   c=texture(porch,pt/size).rgb;\n   return c*(1.-.26*si)+vec3(.033,.021,.006)*si;\n }\n vec2 sp=(v-.5)*size;\n float zoom=1.02+.054*s(10.35,12.28,t)-.074*s(12.28,13.52,t);\n vec2 b=sp/zoom+vec2(836.,470.5);\n vec3 base=inside(b);\n float glow=(.097+.035*sin(3.14159*arrival))*(1.-arrival);\n base=mix(base,vec3(1.,.958,.814),glow);\n base*=1.-(.3*(1.-s(0.,53.,-dist)))*(1.-arrival);\n if(denom>0. && edge*denom<18.*si)base=mix(vec3(.295,.108,.029),vec3(.72,.33,.10),s(0.,18.,edge*denom));\n return base;\n}\nvoid main(){\n vec2 p=center+(v-.5)*size/scale;\n vec3 c;\n if(phase<2)c=exterior(p,phase==0);\n else if(phase==2)c=doorway(p);\n else c=inside(p);\n rgba=vec4(c,1.);\n}\n\n\n\r\n";
  const W = 1672,
    H = 941,
    DUR = 18,
    C = document.querySelector("#film"),
    ctx = C.getContext("2d");
  const layer = document.createElement("canvas"),
    pics = {},
    sprites = {};
  const abs = Math.abs,
    sin = Math.sin,
    cos = Math.cos,
    PI = Math.PI,
    TAU = PI * 2,
    min = Math.min,
    max = Math.max,
    mix = (x, y, r) => x + (y - x) * r,
    clamp = (x, lo = 0, hi = 1) => min(hi, max(lo, x)),
    progress = (a, b, t) => clamp((t - a) / (b - a)),
    ease = (x) => x * x * (3 - 2 * x),
    sm = (a, b, t) => ease(progress(a, b, t)),
    frac = (x) => x - Math.floor(x);
  const rand = (i) => frac(sin(41.687 * i + 151.5) * 27915.31);
  function curve(t, k) {
    let i = 0;
    while (i + 2 < k.length - 1 && k[i + 2] < t) i += 2;
    const v = progress(k[i], k[i + 2], t),
      q = k[i + 1],
      r = k[i + 3],
      p = k[max(1, i - 1)],
      s = k[min(k.length - 1, i + 5)];
    return (
      q +
      0.5 *
        v *
        (r - p + v * (2 * p - 5 * q + 4 * r - s + v * (-p + 3 * q - 3 * r + s)))
    );
  }
  let gl,
    pr,
    loc = {},
    focal = 0;
  function initGL() {
    gl = layer.getContext("webgl2", {
      alpha: false,
      antialias: false,
      preserveDrawingBuffer: true,
    });
    if (!gl) throw Error("WebGL 2");
    pr = gl.createProgram();
    for (const [type, src] of [
      [
        gl.VERTEX_SHADER,
        `#version 300 es
 out vec2 v;
 void main(){vec2 u=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v=vec2(u.x,1.-u.y);gl_Position=vec4(u*2.-1.,0.,1.);}`,
      ],
      [gl.FRAGMENT_SHADER, glsl],
    ]) {
      let sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(pr, sh);
    }
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    for (const name of [
      "phase",
      "center",
      "scale",
      "t",
      "clock",
      "swing",
      "press",
      "arrival",
    ])
      loc[name] = gl.getUniformLocation(pr, name);
    ["field", "road", "porch", "room", "quiet"].forEach((key, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      const tex = gl.createTexture(),
        tg = gl.TEXTURE_2D;
      gl.bindTexture(tg, tex);
      gl.texImage2D(tg, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pics[key]);
      for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
        gl.texParameteri(tg, p, gl.CLAMP_TO_EDGE);
      gl.texParameteri(tg, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(tg, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.uniform1i(gl.getUniformLocation(pr, key), i);
    });
  }
  function resize(w) {
    C.width = layer.width = w;
    C.height = layer.height = Math.round((w * 9) / 16);
    gl.viewport(0, 0, C.width, C.height);
  }
  function shot(ph, t, tm, scale = 1, x = 836, y = 470.5, alpha = 1) {
    gl.uniform1i(loc.phase, ph);
    gl.uniform2f(loc.center, x, y);
    for (const [k, val] of Object.entries({
      scale,
      t,
      clock: tm,
      swing: sm(9.96, 11.42, t) * 1.786,
      press: sm(9.78, 10, t) * (1 - sm(10.1, 10.43, t)),
      arrival: sm(11.58, 13.52, t),
    }))
      gl.uniform1f(loc[k], val);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(layer, 0, 0, W, H);
    ctx.translate(W / 2, H / 2);
    ctx.scale(scale, scale);
    ctx.translate(-x, -y);
  }
  function sprite(f, x, y, z, theta = 0, flip = false) {
    let [pic, l, t, w, h, px, py] = f;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(theta);
    ctx.scale(flip ? -z : z, z);
    ctx.drawImage(pic, l, t, w, h, l - px, t - py, w, h);
    ctx.restore();
  }
  function frames(name, n, yy, centers) {
    const im = pics[name],
      dx = im.width / n;
    sprites[name] = centers.map(([cx, cy], i) => {
      let row = Math.floor(i / n),
        left = Math.round(dx * (i % n)),
        r = Math.round(dx * ((i % n) + 1)),
        top = yy[row],
        bot = yy[row + 1];
      return [im, left, top, r - left, bot - top, cx, cy];
    });
  }
  function oval(x, y, rx, ry, c, rot = 0) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
    ctx.fill();
  }
  function blur(x, y, rx, ry, c, a) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    ctx.globalAlpha *= a;
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    grad.addColorStop(0, c);
    grad.addColorStop(0.4, c + "bb");
    grad.addColorStop(1, c + "00");
    ctx.fillStyle = grad;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  function shadow(x, y, w, k = 1) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    blur(x - w * 0.08, y - 4, w * 0.75, w * 0.128, "#3c2f52", 0.4 * k);
    blur(x, y - 6, w * 0.52, w * 0.067, "#472626", 0.51 * k * k);
    ctx.restore();
  }
  function butterfly(x, y, sz, t, r) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sz, sz);
    ctx.rotate(r);
    const flap =
      0.12 + 0.88 * Math.pow((1 + sin(t * 29 + sin(t * 4) * 1.8)) / 2, 0.72);
    for (let sign of [-1, 1]) {
      ctx.save();
      ctx.scale(sign * flap, 1);
      ctx.rotate(0.06 * sin(t * 10));
      let col = ctx.createLinearGradient(1, 9, 18, -22);
      col.addColorStop(0, "#ee8810");
      col.addColorStop(0.64, "#ffdc41");
      col.addColorStop(1, "#fff491");
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(9, -17, 32, -36, 34, -22);
      ctx.bezierCurveTo(38, -3, 27, 0, 20, 4);
      ctx.bezierCurveTo(32, 18, 6, 23, 0, 5);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = "#8d5415";
      ctx.lineWidth = 1.7;
      ctx.stroke();
      oval(27, -16, 3.4, 5, "#9e560e", 0.55);
      oval(27, -17, 1.8, 2, "#ffe495");
      oval(17, 9, 2, 2, "#b5761d");
      ctx.beginPath();
      ctx.moveTo(1, 2);
      ctx.quadraticCurveTo(8, -5, 28, -10);
      ctx.moveTo(0, -4);
      ctx.quadraticCurveTo(3, -14, 9, -15);
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();
    }
    oval(0, 1, 2.3, 11, "#63340e");
    ctx.restore();
  }
  function air(t, strength = 1) {
    ctx.save();
    for (let i = 0; i < 55; i++) {
      let z = rand(2 * i + 41),
        x = ((1800 * rand(i + 400) + (42 + z * 133) * t) % 1852) - 95,
        y =
          rand(i + 510) * 956 +
          42 * sin(t * 0.73 + i * 7) +
          19 * cos(t * 2.48 + i);
      ctx.globalAlpha = strength * (0.54 + 0.29 * sin(t * 3 + i * 19));
      if (i < 11) {
        let k = 4 + 11 * z,
          r = sin(t * 2.1 + i) * 1.1;
        oval(
          x,
          y,
          k,
          k * (0.06 + 0.31 * abs(sin(t * 4.3 + i))),
          i % 4 == 1 ? "#ffdc66" : "#fffce7",
          r,
        );
      } else {
        oval(x, y, 1 + 2 * z, 1 + 1.1 * z, "#fff8d5", 0.25);
      }
    }
    ctx.restore();
  }
  function flowers(t) {
    ctx.save();
    const colors = [
      "#9dc33b",
      "#b7cf36",
      "#74a442",
      "#5d9744",
      "#cedd49",
      "#e3e060",
      "#f7ee8a",
      "#7ba541",
    ];
    for (let i = 0; i < 660; i++) {
      let x = rand(3 * i) * 1690,
        y = 768 + rand(i + 880) * 246;
      let z = (y - 750) / 240,
        h = (30 + 145 * rand(i + 220)) * (0.24 + 0.89 * z),
        bend =
          (0.34 +
            0.42 * rand(i + 168) +
            0.16 * sin(t * 2.8 - x * 0.008) +
            0.095 * sin(t * 4.4 - x * 0.022 + y / 24)) *
          h;
      let w = (1.5 + 6 * rand(i + 166)) * (0.48 + z);
      ctx.globalAlpha = 0.67 + rand(236 + i) * 0.32;
      ctx.fillStyle = colors[i % 8];
      ctx.beginPath();
      ctx.moveTo(x - w, y);
      ctx.quadraticCurveTo(x + 0.24 * bend - w, y - h * 0.61, x + bend, y - h);
      ctx.quadraticCurveTo(x + 0.24 * bend + w, y - h * 0.56, x + w, y);
      ctx.fill();
    }
    for (let i = 0; i < 27; i++) {
      let x = rand(i + 519) * 1700 - 45,
        y = 893 + rand(i + 96) * 112,
        k = 0.42 + 0.85 * rand(i + 55),
        h = (76 + rand(i + 312) * 82) * k;
      let bend =
        h * (0.4 + 0.19 * sin(x * 0.012 - t * 2.6) + 0.078 * cos(i + t * 3.7));
      let xx = x + bend,
        yy = y - h;
      ctx.strokeStyle = "#81a337";
      ctx.lineWidth = 3 * k;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 0.13 * bend, y - h * 0.61, xx, yy);
      ctx.stroke();
      ctx.save();
      ctx.translate(xx, yy);
      ctx.rotate(0.32 * sin(t * 2.48 + i));
      ctx.scale(k, k * 0.62);
      const white = i % 4 < 3;
      for (let j = 0; j < 10; j++) {
        ctx.rotate(TAU / 10);
        oval(
          13,
          1,
          10 + rand(i + j) * 6,
          4 + rand(j + i * 3) * 2,
          white
            ? j % 3
              ? "#fffdf3"
              : "#fff2df"
            : j % 3
              ? "#ffe772"
              : "#ffcf23",
        );
      }
      oval(0, 0, 9, 8, "#e79304");
      oval(-1, -3, 7, 5, "#ffcc28");
      ctx.restore();
    }
    ctx.restore();
  }

  function cels() {
    frames(
      "cream",
      3,
      [0, 320, 669, 1024],
      [
        [260, 305],
        [751, 303],
        [1248, 296],
        [222, 652],
        [750, 649],
        [1260, 614],
        [245, 950],
        [742, 991],
        [1250, 989],
      ],
    );
    frames(
      "ginger",
      3,
      [0, 322, 679, 1024],
      [
        [250, 305],
        [748, 304],
        [1272, 306],
        [233, 660],
        [739, 644],
        [1260, 610],
        [226, 991],
        [720, 990],
        [1259, 989],
      ],
    );
    sprites.ginger[3][3] = 480;
    sprites.ginger[4][1] = 480;
    sprites.ginger[4][3] = 544;
    frames(
      "run",
      4,
      [0, 309, 618, 932, 1254],
      [
        [173, 285],
        [493, 284],
        [800, 275],
        [1110, 253],
        [181, 537],
        [498, 584],
        [803, 574],
        [1115, 596],
        [169, 910],
        [494, 908],
        [797, 883],
        [1118, 860],
        [174, 1156],
        [498, 1214],
        [804, 1193],
        [1113, 1219],
      ],
    );
    frames(
      "door",
      3,
      [0, 450, 1024],
      [
        [290, 438],
        [772, 429],
        [1261, 403],
        [258, 948],
        [743, 970],
        [1245, 984],
      ],
    );
    sprites.door[0][4] = 479;
    sprites.door[3][2] = 479;
    sprites.door[3][4] = 545;
  }
  const sel = (t, arr) => arr.reduce((s, [u, f]) => (t >= u ? f : s), 0);
  function jump(t, a, b) {
    let u = progress(a, b, t);
    return u * (1 - u) * 4;
  }
  // The butterfly, the lettering and the cats use the same camera and clock.
  // Keeping the source in the heading also gives stills and screen readers the same copy.
  const phrase = document.querySelector("#motto").textContent.trim();
  const titleFont = "810 100px House, sans-serif";
  const titleAspect = 0.86;
  let lettering;
  function typeset() {
    ctx.save();
    ctx.font = titleFont;
    const glyphs = [];
    let x = 0;
    for (const ch of phrase) {
      if (ch === " ") {
        x += 26;
        continue;
      }
      const width = ctx.measureText(ch).width;
      glyphs.push({ ch, x: x + width / 2 });
      x += width + 1.2;
    }
    ctx.restore();
    return { glyphs, width: x - 1.2 };
  }

  function glint(x, y, r, opacity) {
    if (opacity <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = "#fffbe3";
    ctx.beginPath();
    ctx.moveTo(0, -r);
    for (let n = 0; n < 4; n++) {
      ctx.quadraticCurveTo(r * 0.12, -r * 0.12, r, 0);
      ctx.rotate(PI / 2);
    }
    ctx.fill();
    ctx.restore();
  }

  function meadowWords(t, width, lead) {
    if (!lettering) lettering = typeset();
    const k = width / lettering.width;
    ctx.save();
    ctx.translate(818 + 10 * t, 181 + max(0, width - 900) * 0.04);
    ctx.scale(k, k / titleAspect);
    ctx.font = titleFont;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const unit = ctx.getTransform().d;
    for (const g of lettering.glyphs) {
      const u = g.x / lettering.width;
      const enter = sparse.matches ? 1 : sm(u - 0.014, u + 0.11, lead);
      const leave = sparse.matches ? 0 : sm(3.49 + u * 0.32, 3.98 + u * 0.3, t);
      if (enter === 0 || leave === 1) continue;
      const x = g.x - lettering.width / 2;
      const y = 36 + 18 * (1 - enter) - 15 * leave;
      ctx.globalAlpha = enter * (1 - leave);
      // Recessed edge: shade the upper cut, catch daylight along the lower lip.
      ctx.shadowBlur = unit * 3;
      ctx.shadowColor = "rgba(12,25,32,.36)";
      ctx.fillStyle = "rgba(11,23,28,.64)";
      ctx.fillText(g.ch, x, y - 1.6);
      ctx.shadowBlur = unit * 12;
      ctx.shadowColor = "rgba(255,253,240,.82)";
      ctx.fillStyle = "rgba(255,255,248,.93)";
      ctx.fillText(g.ch, x, y + 2.7);
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#000";
      ctx.fillText(g.ch, x, y);
    }
    ctx.restore();
  }

  function flutter(t, width) {
    const flight = clamp(width, 775, 1040);
    const start = 816 - flight / 2;
    const lead = curve(
      t,
      [
        0, -0.045, 0.23, 0.196, 0.54, 0.56, 0.82, 0.868, 1.09, 1.085, 1.42,
        1.035,
      ],
    );
    const b =
      t < 1.09
        ? start + flight * lead
        : curve(t, [
            1.09,
            816 + flight * 0.585,
            1.25,
            1210,
            1.6,
            737,
            1.94,
            682,
            2.43,
            800,
            2.93,
            881,
            3.4,
            921,
            3.82,
            833,
            4.44,
            1130,
          ]);
    const h =
      curve(
        t,
        [
          0, 270, 0.28, 251, 0.57, 260, 0.92, 244, 1.09, 249, 1.24, 288, 1.6,
          345, 1.94, 312, 2.43, 269, 2.93, 320, 3.4, 368, 3.82, 252, 4.44, 128,
        ],
      ) +
      sin(t * 15) * 7;
    meadowWords(t, width, t < 1.09 ? lead : 1.2);
    // A brief trail of pollen picks up the sunlight between the wings.
    if (t < 1.65 && !sparse.matches) {
      for (let j = 0; j < 32; j++) {
        const u = (j + 0.5) / 32,
          age = t - (0.04 + u * 0.93);
        if (age < 0 || age > 0.54) continue;
        const d = age / 0.54;
        const x = start + flight * u + d * 41;
        const y = 237 + sin(u * 12) * 12 + rand(j + 1) * 26 + 18 * d;
        glint(x, y, 3 + rand(j) * 6, sin(d * PI) * 0.94);
      }
    }
    return [b, h];
  }

  function play(t, tm) {
    let z = 1.044 + 0.075 * sm(0, 3.95, t),
      x = 823 + 18 * sm(0.63, 2.83, t) + 34 * sm(3.48, 4.38, t);
    shot(0, t, tm, z, x, 484 + 8 * sin(t * 1.2));
    // Extend the sky on portrait screens, then paint the lettering over it.
    if (skyFade) {
      ctx.save();
      ctx.setTransform(C.width / W, 0, 0, C.height / H, 0, 0);
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = skyFade;
      ctx.fillRect(0, 0, W, 370);
      ctx.restore();
    }
    const [b, h] = flutter(t, inkWidth);
    const g1 = jump(t, 0.84, 1.55),
      c1 = jump(t, 2.025, 2.816),
      g2 = jump(t, 3.18, 3.78);
    const gc = sel(t, [
      [0, 0],
      [0.37, 1],
      [0.74, 2],
      [0.865, 3],
      [1.02, 4],
      [1.265, 5],
      [1.397, 6],
      [1.52, 7],
      [1.67, 8],
      [2.16, 0],
      [2.9, 1],
      [3.11, 2],
      [3.2, 3],
      [3.33, 4],
      [3.535, 5],
      [3.65, 6],
      [3.76, 7],
      [3.87, 8],
      [4.1, 0],
    ]);
    const cc = sel(t, [
      [0, 1],
      [0.48, 2],
      [0.9, 1],
      [1.36, 2],
      [1.78, 1],
      [1.945, 3],
      [2.09, 4],
      [2.36, 5],
      [2.63, 6],
      [2.79, 7],
      [2.97, 8],
      [3.4, 2],
      [3.76, 0],
      [4.18, 1],
    ]);
    let xg = 1300 - 143 * sm(0.79, 1.65, t) - 64 * sm(3.13, 3.86, t),
      xc = 389 + 137 * sm(1.99, 2.95, t);
    let yg = 755 - 164 * g1 - 124 * g2,
      yc = 761 - 155 * c1;
    let cg = 1.107,
      cr = 1.218;
    shadow(xc, 760, 470, 1 - 0.53 * c1);
    shadow(xg, 758, 411, 1 - 0.53 * (g1 + g2));
    sprite(sprites.cream[cc], xc, yc, cr, 0.009 * sin(t * 4));
    sprite(sprites.ginger[gc], xg, yg, cg, 0.01 * sin(t * 4.5));
    butterfly(b, h, 1.1 - 0.34 * sm(3.69, 4.3, t), t, 0.54 * cos(t * 2.82));
    flowers(tm);
    ctx.restore();
    air(tm);
  }
  const roadX = [
    0, 477, 0.13, 542, 0.28, 630, 0.41, 776, 0.58, 1004, 0.72, 1195, 0.79, 1263,
    0.848, 1270, 0.94, 1195, 1, 1194,
  ];
  const roadY = [
    0, 865, 0.13, 762, 0.28, 696, 0.41, 649, 0.58, 612, 0.72, 580, 0.79, 553,
    0.848, 517, 0.94, 491, 1, 475,
  ];
  function dash(idx, x, y, k, cycle, flip = false) {
    let u = frac(cycle),
      f = Math.floor(8 * u),
      lift = jump(u, 0.044, 0.83),
      rise = [0, 3, 14, 23, 39, 2, 8, 0][f];
    const dy = (lift * 37 + rise) * k;
    let ground = (idx ? 217 : 249) * k;
    shadow(x, y, ground, 1 - 0.42 * lift);
    sprite(
      sprites.run[idx * 8 + f],
      x,
      y - dy,
      k,
      0.038 * sin(TAU * cycle),
      flip,
    );
  }
  function run(t, tm) {
    let u = progress(4.32, 8.55, t),
      v = u * 0.84 + 0.16 * ease(u);
    let z = 1.055 + 0.76 * v + 1.12 * v * v * v,
      x = clamp(
        curve(v, [0, 797, 0.24, 811, 0.48, 923, 0.75, 1128, 1, 1215]),
        836 / z + 4,
        W - 836 / z - 4,
      ),
      y = curve(v, [0, 487, 0.32, 485, 0.59, 463, 0.82, 427, 1, 410]);
    shot(1, t, tm, z, x, y);
    for (const i of [0, 1]) {
      let q = clamp(v + (i ? -0.004 : 0.003) * sin(3.14 * v)),
        px = curve(q, roadX),
        py = curve(q, roadY);
      let k = (0.17 + 0.99 * Math.pow(1 - q, 1.79)) * (i ? 0.965 : 1);
      let offset = 126 * k + 7,
        dir = i ? 1 : -1;
      let travel = t - 4.32;
      dash(
        i,
        px + offset * dir,
        py + dir * 8 * k,
        k,
        travel * (i ? 2.21 : 1.99) + 0.27 + i * 0.45,
        q > 0.824,
      );
    }
    ctx.restore();
    air(tm, 0.69);
    let fl = sm(4.3, 5.48, t);
    if (fl < 1)
      butterfly(
        1089 + 192 * fl,
        152 - 53 * fl + 18 * sin(tm * 6),
        0.72 - 0.72 * fl,
        tm,
        0.69,
      );
  }
  function threshold(t, tm) {
    let near = sm(8.49, 10.31, t),
      adv = sm(11.16, 13.35, t),
      z = 1.016 + 0.235 * near + 4.63 * Math.pow(adv, 1.63);
    let x = 835 + 35 * near * (1 - adv),
      y = 475 + 60 * near - 61 * adv;
    shot(2, t, tm, z, x, y);
    if (t < 11.72) {
      let e = t - 8.55;
      if (e < 0.48) {
        let v = progress(0, 0.48, e);
        dash(0, 667 + 66 * v, 952 - 153 * v, 1.17 - 0.32 * v, 0.05 + v * 0.91);
      } else if (t < 10.96) {
        shadow(735, 799, 227);
        sprite(
          sprites.door[t < 9.19 || t > 10.81 ? 1 : 0],
          733,
          796,
          0.666,
          0.01 * sin(4.4 * t),
        );
      } else {
        let u = progress(10.96, 12.41, t);
        dash(
          0,
          734 + 74 * sm(0, 0.4, u) + 50 * u,
          791 - 227 * u,
          0.83 - 0.39 * u,
          (t - 10.96) * 2.15,
          0.92 < u,
        );
      }
      if (e < 0.6) {
        let v = progress(0.08, 0.6, e);
        dash(
          1,
          905 + 21 * v,
          994 - 196 * v,
          1.2 - 0.36 * v,
          0.037 + v * 0.93,
          true,
        );
      } else if (t < 11.14) {
        let f = sel(t, [
            [0, 3],
            [9.38, 4],
            [9.68, 5],
            [10.21, 4],
            [10.43, 3],
          ]),
          v = sm(9.28, 9.72, t) * (1 - sm(10.02, 10.46, t));
        let press = sm(9.78, 10, t) * (1 - sm(10.1, 10.43, t));
        let px = 919 + 57 * v;
        shadow(px, 798, 177);
        let k = f == 5 ? 0.684 - 0.038 * press : 0.625;
        sprite(sprites.door[f], px, 797, k, 0.007 * cos(t * 3));
      } else {
        let u = progress(11.14, 12.61, t);
        dash(
          1,
          926 - 38 * u - 9 * u * u,
          799 - 140 * u,
          0.83 - 0.3 * u,
          (t - 11.14) * 2.3,
          true,
        );
      }
    }
    ctx.restore();
    air(tm, 0.48 * (1 - adv));
    if (t >= 11.72) insideCats(t);
    if (adv > 0)
      blur(859, 481, 1220, 850, "#fff8dc", 0.15 * Math.pow(sin(adv * PI), 4));
  }
  function insideCats(t) {
    if (t < 13.615) {
      const u = progress(11.72, 12.48, t),
        j = progress(12.48, 13.34, t),
        p = sm(13.553, 13.612, t);
      let x = curve(u, [0, 786, 0.36, 872, 0.74, 1006, 1, 1085]),
        y = curve(u, [0, 711, 0.4, 677, 1, 798]);
      ctx.save();
      ctx.globalAlpha = 1 - p;
      if (t < 12.44) dash(0, x, y, 0.94 + 0.135 * u, (t - 10.96) * 2.15);
      else {
        let k = sel(j, [
          [0, 1],
          [0.095, 3],
          [0.22, 4],
          [0.43, 5],
          [0.68, 6],
          [0.86, 7],
          [0.94, 8],
        ]);
        let px = 1072 + 389 * sm(0.07, 0.97, j),
          py =
            mix(795, 612, progress(0.13, 0.93, j)) - 178 * jump(j, 0.13, 0.93);
        shadow(
          px,
          j < 0.52 ? 796 : 612,
          255,
          0.85 - 0.48 * jump(j, 0.07, 0.94),
        );
        if (t < 13.29) sprite(sprites.cream[k], px, py, 0.938 + 0.045 * j);
        else if (t < 13.405) sprite(sprites.door[1], 1506, 609, 0.781);
        else sprite(sprites.door[0], 1497, 610, 0.825);
      }
      ctx.restore();
    }
    if (t < 13.96) {
      const u = progress(11.72, 12.73, t),
        j = progress(12.73, 13.63, t),
        p = sm(13.876, 13.94, t);
      let x = curve(u, [0, 901, 0.32, 850, 0.6, 746, 1, 561]),
        y = curve(u, [0, 814, 0.5, 852, 1, 842]);
      ctx.save();
      ctx.globalAlpha = 1 - p;
      if (t < 12.73) dash(1, x, y, 1.04 + 0.06 * u, (t - 11.14) * 2.3, true);
      else {
        let k = sel(j, [
          [0, 1],
          [0.125, 2],
          [0.24, 3],
          [0.4, 4],
          [0.56, 5],
          [0.7, 6],
          [0.87, 7],
          [0.96, 8],
        ]);
        let px = 576 - 263 * sm(0.05, 0.98, j),
          py =
            mix(842, 577, progress(0.14, 0.94, j)) - 171 * jump(j, 0.14, 0.94);
        shadow(
          px,
          j < 0.51 ? 842 : 577,
          315,
          0.86 - 0.54 * jump(j, 0.09, 0.94),
        );
        if (t < 13.605) sprite(sprites.ginger[k], px, py, 1.014);
        else if (t < 13.724) sprite(sprites.run[8], 287, 565, 1.09);
        else sprite(sprites.ginger[8], 304, 574, 1.04, 0, true);
      }
      ctx.restore();
    }
  }
  function roomEffects(t) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < 29; i++) {
      const a = frac(t * 0.258 + rand(163 + i)),
        xx = 1189 + sin(i * 19 + t * 0.9) * 99 + (rand(i) - 0.5) * 181,
        yy = 470 - 311 * a;
      const k = (1 + sin(3.3 * t + i * 1.81)) * 0.5 * sin(a * PI),
        w = 2 + 5 * rand(350 + i);
      blur(xx, yy, w * 3.5, w * 3.5, "#ffb647", k * 0.88);
      ctx.globalAlpha = k;
      ctx.fillStyle = "#fff5a2";
      ctx.fillRect(xx - w / 2, yy - w / 2, w, w);
      ctx.globalAlpha = 1;
    }
    for (let i = 0; i < 3; i++) {
      let q = frac(0.32 * t + i / 3);
      blur(
        605 + sin(t * 2 - 7 * q) * 10,
        473 - 89 * q,
        7 + q * 7,
        16 + 14 * q,
        "#fffefa",
        0.33 * sin(PI * q),
      );
    }
    let q = frac(t * 0.24);
    if (q < 0.74) {
      let u = q / 0.74;
      blur(
        429 + 161 * u,
        394 - u * 116 + sin(u * 8) * 8,
        18,
        18,
        "#fffbbd",
        0.46 * sin(u * PI),
      );
    }
    ctx.restore();
  }
  function render(t, tm = t) {
    ctx.setTransform(C.width / W, 0, 0, C.height / H, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.globalAlpha = 1;
    if (t < 4.32) play(t, tm);
    else if (t < 8.55) run(t, tm);
    else if (t < 13.52) threshold(t, tm);
    else {
      let f = abs(focal);
      shot(3, t, tm, 1 + f * 1.01, 836 + focal * 414, 470.5 - f * 94);
      roomEffects(tm);
      ctx.restore();
      if (t < 13.96) insideCats(t);
      air(tm, 0.28);
    }
  }
  async function loadFilm() {
    await Promise.all(
      Object.entries(sources).map(async ([k, src]) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        pics[k] = img;
      }),
    );

    initGL();
    cels();
  }

  // The illustration and the controls share a timeline. The final beat leaves
  // the two desks in view so ordinary scrolling takes the reader to the footer.
  const el = (q) => document.querySelector(q);
  const frame = el("#scene"),
    journey = el(".journey"),
    still = el("#still");
  const toggle = el("#play"),
    advance = el("#advance"),
    guide = el("#guide"),
    menuButton = el("#menu");
  const choices = el("#choices"),
    story = el(".story"),
    back = el("#back"),
    about = el("#about");
  const steps = Array.from(el("#scenes").children);
  const sparse = matchMedia("(prefers-reduced-motion: reduce)");
  const finalShot = 16.4;
  let at = 0,
    auto = !sparse.matches,
    room = 0,
    track = 1,
    lockedY = 0,
    ready = false,
    animated = false;
  let previous = 0,
    raf = 0,
    lastScene = -1,
    lastControl = "",
    lastPoster = "";
  const posters = ["hello", "path", "steps", "room"];
  const dims = () =>
    Math.ceil(
      min(
        1680,
        max(800, el(".painting").clientWidth * min(devicePixelRatio, 2)),
      ),
    );
  let inkWidth = 754,
    skyFade;
  function measure() {
    const surface = el(".painting");
    const w = frame.clientWidth,
      h = frame.clientHeight;
    skyFade = null;
    if (w / h <= 1.5) {
      skyFade = ctx.createLinearGradient(0, 0, 0, 370);
      skyFade.addColorStop(0, "#fff");
      skyFade.addColorStop(0.12, "#fffffff7");
      skyFade.addColorStop(0.46, "#ffffff96");
      skyFade.addColorStop(1, "#ffffff00");
    }
    const px = max(surface.clientWidth / W, surface.clientHeight / H);
    const head = el("header");
    const ceiling = head.offsetTop + head.offsetHeight;
    const left = head.offsetLeft + el(".wordmark").offsetWidth;
    const right = head.offsetLeft + el(".tools").offsetLeft;
    const clear = min(w / 2 - left, right - w / 2);
    const ideal = 754 + 358 * (1 - sm(470, 1100, w));
    // Tall viewports have free sky below the controls. Wide ones share a row.
    inkWidth =
      ceiling + 8 < h / 2 - 385 * px
        ? ideal
        : clamp(((clear - 13) * 2) / (1.14 * px), 490, ideal);
    frame.style.setProperty(
      "--ink-size",
      Math.max(14, (inkWidth * px) / 10.6) + "px",
    );
    track = max(1, journey.offsetHeight - frame.offsetHeight);
    if (animated) resize(dims());
  }
  function sync() {
    lockedY = Math.round(track * clamp(at / finalShot));
    if (Math.abs(scrollY - lockedY) > 1)
      scrollTo({ top: lockedY, behavior: "instant" });
  }
  function playbackControl() {
    const state = auto ? "pause" : at >= finalShot ? "again" : "play";
    if (state === lastControl) return;
    const label = {
      pause: "애니메이션 일시 정지",
      again: "애니메이션 다시 보기",
      play: "애니메이션 재생",
    }[state];
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
    toggle.dataset.state = lastControl = state;
  }
  function present() {
    const s = at < 4.32 ? 0 : at < 8.55 ? 1 : at < 13.52 ? 2 : 3;
    const arrived = sm(13.91, 15.2, at);
    if (lastScene !== s) {
      frame.dataset.scene = s;
      lastScene = s;
      steps.forEach((b, i) => {
        if (i === s) b.setAttribute("aria-current", "step");
        else b.removeAttribute("aria-current");
      });
    }
    frame.style.setProperty("--intro", 1 - sm(3.15, 4.14, at));
    frame.style.setProperty("--arrived", arrived);
    const inside = at >= 14.45;
    advance.hidden = inside;
    choices.hidden = arrived === 0 || !!room;
    choices.inert = !inside;
    story.hidden = !room;
    frame.classList.toggle("focused", !!room);
    el("#invest").hidden = room !== -1;
    el("#games").hidden = room !== 1;
    playbackControl();
    if (animated) {
      render(at);
      frame.classList.add("drawing");
    } else {
      frame.classList.remove("drawing");
      const image = posters[s];
      if (lastPoster !== image) {
        still.src = "/breeze/" + image + ".webp";
        lastPoster = image;
      }
      still.style.transformOrigin = room < 0 ? "0% 31%" : "100% 32%";
      still.style.transform = room ? "scale(1.85)" : "none";
    }
  }
  function queue() {
    if (
      !raf &&
      ready &&
      !document.hidden &&
      !guide.open &&
      (auto || room !== focal)
    )
      raf = requestAnimationFrame(tick);
  }
  function tick(now) {
    raf = 0;
    if (!ready || guide.open || document.hidden) return;
    if (!previous) previous = now;
    const dt = clamp((now - previous) / 1000, 0, 0.125);
    if (dt < 0.039) {
      queue();
      return;
    }
    previous = now;
    if (auto) {
      at = min(DUR, at + dt);
      sync();
      if (at >= DUR) auto = false;
    }
    if (focal !== room) {
      focal = mix(focal, room, 1 - Math.exp(-dt * 7));
      if (abs(room - focal) < 0.003 || sparse.matches || !animated)
        focal = room;
    }
    present();
    queue();
  }
  function seek(time, run = false, desk = 0) {
    at = time;
    room = desk;
    auto = run;
    previous = 0;
    if (at < 14 || sparse.matches || !animated) focal = desk;
    sync();
    present();
    queue();
  }
  function pause() {
    auto = false;
    playbackControl();
  }
  function manual() {
    if (guide.open) return;
    if (Math.abs(lockedY - scrollY) <= 1) return;
    lockedY = scrollY;
    pause();
    at = clamp(scrollY / track) * finalShot;
    if (at < finalShot - 0.02) {
      room = focal = 0;
    }
    if (sparse.matches)
      at = at >= 13.52 ? finalShot : at >= 8.55 ? 9.25 : at >= 4.32 ? 5 : 0;
    present();
  }
  function showInfo() {
    if (guide.open) guide.close();
    if (at < finalShot) seek(finalShot);
    pause();
    about.focus({ preventScroll: true });
    about.scrollIntoView({
      behavior: sparse.matches ? "instant" : "smooth",
      block: "start",
    });
  }
  function restart() {
    if (guide.open) guide.close();
    seek(0, true);
    toggle.focus({ preventScroll: true });
  }
  function visit(desk) {
    if (guide.open) guide.close();
    seek(finalShot, false, desk);
    back.focus({ preventScroll: true });
  }
  function both() {
    const from = room;
    seek(finalShot);
    choices
      .querySelector('[data-room="' + from + '"]')
      ?.focus({ preventScroll: true });
  }
  function nav() {
    switch (location.hash) {
      case "#investment":
        visit(-1);
        break;
      case "#game":
        visit(1);
        break;
      case "#contact":
      case "#about":
        showInfo();
        break;
      // Return links from the existing product sites.
      case "#today":
      case "#legion":
      case "#odyssey":
        seek(finalShot);
        break;
      default:
        seek(sparse.matches ? finalShot : 0, !sparse.matches);
    }
  }
  function showMenu() {
    guide.showModal();
    menuButton.setAttribute("aria-expanded", "true");
  }
  history.scrollRestoration = "manual";
  document.documentElement.classList.add("enhanced");
  measure();
  el(".bar").hidden = false;
  toggle.hidden = false;
  menuButton.onclick = showMenu;
  guide.onclose = () => {
    menuButton.setAttribute("aria-expanded", "false");
    previous = 0;
    queue();
  };
  guide.addEventListener("click", (e) => {
    if (e.target === guide && e.clientX < guide.getBoundingClientRect().left)
      guide.close();
  });
  toggle.onclick = () =>
    auto ? pause() : seek(at >= finalShot ? 0 : at, true);
  steps.forEach(
    (b) =>
      (b.onclick = () =>
        seek(+b.dataset.time, !sparse.matches && +b.dataset.time < finalShot)),
  );
  advance.onclick = (event) => {
    seek(finalShot);
    if (event.detail === 0)
      choices.querySelector("button").focus({ preventScroll: true });
  };
  back.onclick = both;
  document.querySelectorAll('a[href="#about"]').forEach(
    (a) =>
      (a.onclick = (e) => {
        e.preventDefault();
        showInfo();
      }),
  );
  document.querySelectorAll(".wordmark,.restart").forEach(
    (a) =>
      (a.onclick = (e) => {
        e.preventDefault();
        restart();
      }),
  );
  document.querySelectorAll("[data-room]").forEach(
    (b) =>
      (b.onclick = (e) => {
        e.preventDefault();
        visit(+b.dataset.room);
      }),
  );
  addEventListener("keydown", (e) => {
    if (guide.open) return;
    if (e.key === "Escape" && room) {
      both();
      return;
    }
    if (
      ["PageDown", "PageUp", "Home", "End", "ArrowUp", "ArrowDown"].includes(
        e.key,
      ) ||
      (e.key === " " && e.target === document.body)
    )
      pause();
  });
  addEventListener(
    "wheel",
    (e) => {
      if (!guide.open && e.deltaY && !e.ctrlKey) pause();
    },
    { passive: true },
  );
  addEventListener(
    "touchmove",
    () => {
      if (!guide.open) pause();
    },
    { passive: true },
  );
  addEventListener("scroll", manual, { passive: true });
  addEventListener("resize", () => {
    const past = scrollY > track + 1;
    measure();
    if (!past) sync();
    else lockedY = scrollY;
    present();
  });
  document.addEventListener("visibilitychange", () => {
    previous = 0;
    queue();
  });
  addEventListener("hashchange", nav);
  sparse.addEventListener?.("change", () => {
    if (sparse.matches && scrollY <= track) seek(finalShot);
  });
  layer.addEventListener("webglcontextlost", () => {
    animated = false;
    present();
  });
  frame.classList.toggle("loading-title", auto);
  nav();
  if (new URLSearchParams(location.search).get("menu") === "1") showMenu();
  async function start() {
    try {
      await Promise.all([
        loadFilm(),
        document.fonts.load(titleFont, phrase).catch(() => {}),
        document.fonts.load('700 25px "Barlow Condensed"').catch(() => {}),
      ]);
      measure();
      resize(dims());
      animated = true;
    } catch {
      // Low-power browsers can still follow the story via four painted scenes.
      animated = false;
    }
    frame.classList.remove("loading-title");
    ready = true;
    present();
    queue();
  }
  start();
})();
