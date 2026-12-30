(() => {
  const frames = [...document.querySelectorAll('.frame')];
  const dialog = document.querySelector('dialog');
  const film = dialog.querySelector('video');
  const motion = document.querySelector('.motion');
  const visible = new Set();
  let paused = low.matches, tick = 0, elapsed = fixed ? time : 0, last = 0;

  // Both masters use the same 360-column grid. Work in original art pixels.
  const art = document.querySelector('.ending .fallback');
  const source = document.createElement('canvas');
  source.width = 360;
  source.height = 640;
  const src = source.getContext('2d');
  let ready = false;
  const cape=[];
  // Find the green cloth and its ink outline once so the masonry stays still.
  function traceCape(){
    const pixels=src.getImageData(0,0,360,640).data;
    const cloth=new Set([0x335233,0x1c2e2b,0x151d26,0xb58841,0x71763e]);
    for(let col=203;col<312;col++){
      let top=465,bottom=387;
      for(let row=387;row<462;row++){
        const p=(row*360+col)*4;
        const rgb=(pixels[p]<<16)|(pixels[p+1]<<8)|pixels[p+2];
        if(!cloth.has(rgb))continue;
        top=Math.min(top,row);
        bottom=row;
      }
      if(top<bottom){
        cape.push({col,top:top-3,bottom:bottom+4,d:(col-203)/108});
      }else if(col>=307){
        cape.push({col,top:398,bottom:406,d:1});
      }
      if(col>=255 && col<=273 && bottom<456)cape.push({col,top:455,bottom:461,d:(col-203)/108});
    }
  }

  // The same sparks cool from orange to violet as the footage changes.
  function sparks(ctx,w,h,t,cold=false){
    const colors=cold ? ['#ddabff','#fff3d9','#9d9fff'] : ['#ff8632','#ffd57a','#ff6536'];
    for(let i=1;i<=88;i++){
      const phase=(t*(.06+.08*(i%7)/7)+i*.618)%1;
      const a=Math.floor((i*137+t*9+Math.cos(t+i)*5)%w);
      const b=Math.floor(h*(1-phase));
      ctx.globalAlpha=Math.sin(phase*Math.PI)*(.66+.29*Math.cos(i+t*4));
      ctx.fillStyle=colors[i%3];
      ctx.fillRect(a,b,i%10?1:2,i%4?1:2);
      if(i%11===0){
        ctx.fillRect(a+1,b-1,1,1);
        ctx.fillRect(a,b+1,1,1);
      }
    }
    ctx.globalAlpha=1;
  }
  // Keep the blade on the same pixel grid as its scattered glints.
  function sweep(w,h){
    const arc=document.createElement('canvas');
    arc.width=w;arc.height=h;
    const ctx=arc.getContext('2d');
    const wide=w>h;
    const rx=w*(wide ? .426 : .61),ry=h*(wide ? .276 : .34);
    for(let y=0;y<h;y++){
      for(let x=0;x<w;x++){
        const u=(x-w*.5)/rx,v=(y-h*.5)/ry+u*.6;
        const r=Math.hypot(u,v);
        if(r<.66||r>1.16)continue;
        const power=(1+Math.cos(Math.atan2(v,u)+.14))*.5;
        const d=(1-r)/(.03+power**2*.20);
        const fleck=Math.sin(x*21+y*73)*9241;
        const grain=fleck-Math.floor(fleck);
        const fade=wide ? Math.min(1,Math.max(0,(u+.99)*5)) : 1;
        const dust=Math.abs(d-.45)>.56 || grain>fade;
        if(dust && (Math.abs(r-1)>.07 || grain>.057-.03*power))continue;
        ctx.fillStyle=dust ? '#f9dbff' : d<.12 ? '#cda2fc' : d<.34 ? '#fff3ff' : d<.5 ? '#ead6ff' : d<.82 ? '#bd8dfa' : '#9366ec';
        ctx.globalAlpha=(.36+.54*power)*(dust ? .62 : 1);
        ctx.fillRect(x,y,1,1);
      }
    }
    return arc;
  }
  function embers(ctx,w,h,t,cluster){
    const count=cluster ? 21 : 44;
    for(let i=0;i<count;i++){
      const phase=(t*(.07+.01*(i%5))+i*.618)%1;
      const offset=(i*.4142+.17)%1;
      const x=Math.round(w*(cluster ? .10+.36*offset : offset)+8*Math.sin(i+phase*6));
      const y=Math.round(h*(cluster ? .84-.62*phase : 1-phase));
      const s=cluster || i%7 ? 1 : 2;
      const drift=i%2 ? s : -s;
      ctx.globalAlpha=Math.sin(Math.PI*phase)*.94;
      if(cluster || i%3===1){
        ctx.fillStyle=i%3 ? '#ffcf64' : '#fff3d9';
        ctx.fillRect(x,y,s,2*s);
        ctx.fillRect(x+drift,y-2*s,s,s);
        continue;
      }
      ctx.fillStyle='#ff8242';
      ctx.fillRect(x-s,y-3*s,3*s,4*s);
      ctx.fillRect(x,y-5*s,s,2*s);
      ctx.fillRect(x+drift,y-6*s,s,s);
      if(i%4===0){
        ctx.fillRect(x-drift,y-4*s,s,3*s);
        ctx.fillRect(x+2*drift,y-9*s,s,2*s);
      }
      ctx.fillStyle='#ffd571';
      ctx.fillRect(x,y-2*s,s,4*s);
      ctx.fillRect(x-s,y-s,3*s,2*s);
      ctx.fillStyle='#fff3d9';
      ctx.fillRect(x,y-s,s,2*s);
    }
    ctx.globalAlpha=1;
  }
  function atmosphere(canvas){
    const ctx=canvas.getContext('2d');
    const w=canvas.width=Math.round(canvas.clientWidth/Math.max(2,innerWidth/440));
    const h=canvas.height=Math.round(w*canvas.clientHeight/canvas.clientWidth);
    const cold=canvas.parentElement.matches('.woods,.moon');
    const blade=canvas.parentElement.matches('.moon') && sweep(w,h);
    const fire=canvas.parentElement.matches('.blaze');
    const armor=canvas.parentElement.querySelector('.armor')?.offsetWidth>0;
    return t=>{
      ctx.clearRect(0,0,w,h);
      if(blade)ctx.drawImage(blade,0,0);
      if(fire||armor)embers(ctx,w,h,t,armor);
      sparks(ctx,w,h,t,cold);
    };
  }
  function landscape(canvas) {
    const ratio = canvas.clientWidth / canvas.clientHeight;
    const ending = canvas.closest('.ending');
    const vertical = ratio <= 1;
    const w = ending ? Math.min(360,Math.round(640*ratio)) : vertical ? Math.min(360, Math.round(537*ratio)) :
      Math.max(360,Math.min(424,Math.round(ratio*233)));
    const h = Math.min(640, Math.round(w/ratio));
    const x = Math.round(180 - w*(vertical || ending ? .5 : .625));
    const y = ending ? Math.max(0,Math.min(555-h,Math.round(390-h*.5))) :
      vertical ? Math.round((640-h)*.8) : Math.round(344-h*.44);
    canvas.width=w; canvas.height=h;
    const ctx=canvas.getContext('2d');
    ctx.imageSmoothingEnabled=false;
    const plate = document.createElement('canvas');
    plate.width=w; plate.height=h;
    const c=plate.getContext('2d');
    c.drawImage(source,-x,-y);
    // Continue the bands of sky and ground at the left edge of a wide shot.
    c.imageSmoothingEnabled=false;
    c.save();
    c.scale(-1,1);
    if(x<0){
      c.drawImage(source,0,0,-x,300,x,-y,-x,300);
      c.drawImage(source,0,300,63,71,x,300-y,-x,71);
      for(let j=371;j<y+h;j++){
        const from=j<403 ? 0 : 17;
        const row=j>=434 ? 413+(j-434)%19 : j;
        const width=j<403 ? 34 : 16;
        c.drawImage(source,from,row,width,1,x,j-y,-x,1);
        if(j>=456){
          const extra=Math.min(6,Math.ceil((j-455)/4));
          c.drawImage(source,0,Math.min(469,j),1,1,-x-extra,j-y,extra,1);
        }
      }
    }
    c.restore();
    // Reuse the sky's stepped dither to join the field to the first scene.
    const dusk=document.createElement('canvas');
    dusk.width=w;
    dusk.height=Math.round(h*.061);
    const edge=dusk.getContext('2d');
    edge.fillStyle='#723044';
    const pattern=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
    for(let j=0;j<dusk.height;j++){
      for(let i=0;i<w;i++){
        if(pattern[(i%4)+(j%4)*4]<16*((j+1)/dusk.height)**1.65)edge.fillRect(i,j,1,1);
      }
    }
    return t=>{
      ctx.drawImage(plate,0,0);
      ctx.save();
      ctx.translate(-x,-y);
      for(const {col,top,bottom,d} of cape){
        const dy=Math.round(d*(4*Math.sin(t*3-d*7)+2*Math.sin(t*5-d*8)));
        if(!dy)continue;
        if(dy>0)ctx.drawImage(source,col,top-1,1,1,col,top,1,dy);
        else ctx.drawImage(source,col,bottom,1,1,col,bottom+dy,1,-dy);
        ctx.drawImage(source,col,top,1,bottom-top,col,top+dy,1,bottom-top);
      }
      ctx.globalCompositeOperation='lighter';
      for(let i=0;i<3;i++){
        const f=ctx.createRadialGradient(158+52*i,321,0,158+52*i,321,57);
        f.addColorStop(0,'rgba(255,112,32,'+(.16+.07*Math.sin(8*t+i*3)+.04*Math.cos(17*t+i))+')');
        f.addColorStop(1,'rgba(255,64,0,0)');
        ctx.fillStyle=f;ctx.fillRect(100+52*i,264,114,114);
      }
      ctx.restore();
      if(!ending)ctx.drawImage(dusk,0,h-dusk.height);
      sparks(ctx,w,h,t);
    };
  }
  const vistas = [...document.querySelectorAll('.vista')];
  for(const frame of frames){
    const canvas=document.createElement('canvas');
    canvas.className='sparks';
    canvas.setAttribute('aria-hidden','true');
    frame.before(canvas);
    vistas.push(canvas);
  }
  const painters = new Map();
  function resize(){
    if(!ready)return;
    for(const canvas of vistas){
      const paint=canvas.matches('.sparks') ? atmosphere(canvas) : landscape(canvas);
      painters.set(canvas,paint);
      paint(elapsed);
    }
  }
  art.decode().then(()=>{
    src.imageSmoothingEnabled=false;
    src.drawImage(art,0,0,360,640);
    traceCape();
    ready=true;
    resize();sync();
  }).catch(()=>{});
  function draw(now){
    if(last)elapsed+=Math.min(.06,(now-last)/1000);
    last=now;
    for(const [canvas,paint] of painters)if(visible.has(canvas))paint(elapsed);
    tick=requestAnimationFrame(draw);
  }
  function sync(){
    const run=!paused && !document.hidden && !dialog.open;
    motion.classList.toggle('paused',paused);
    motion.setAttribute('aria-label',paused?'움직임 재생':'움직임 멈추기');
    for(const button of frames){
      const v=button.querySelector('video');
      if(!run||!visible.has(button)){v.pause();continue}
      if(!v.src){
        v.muted=true;
        v.src=v.dataset.src;
        v.preload='auto';
        const reveal=()=>v.classList.add('ready');
        if(fixed && time>0){
          v.onloadedmetadata=()=>{
            const target=time%v.duration;
            // Keep the poster until the selected 20 fps frame reaches the compositor.
            if(v.requestVideoFrameCallback){
              function checkFrame(_,frame){
                if(Math.abs(frame.mediaTime-target)<.051)reveal();
                else v.requestVideoFrameCallback(checkFrame);
              }
              v.requestVideoFrameCallback(checkFrame);
            }else v.onseeked=reveal;
            v.currentTime=target;
          };
        }else{
          v.onloadeddata=reveal;
        }
      }
      if(!fixed)v.play().catch(()=>{});
    }
    if(run && !fixed && vistas.some(v=>visible.has(v))){
      if(!tick)tick=requestAnimationFrame(draw);
    }else{
      cancelAnimationFrame(tick);tick=last=0;
    }
  }
  const observer = new IntersectionObserver(entries=>{
    for(const e of entries)e.intersectionRatio>=.001?visible.add(e.target):visible.delete(e.target);
    sync();
  },{threshold:.001});
  [...frames,...vistas].forEach(el=>observer.observe(el));
  const ending=document.querySelector('.ending');
  function checkPosition(){
    document.body.classList.toggle('homeward',ending.getBoundingClientRect().top<innerHeight*.09);
    if(!fixed)return;
    for(const el of [...frames,...vistas]){
      const box=el.getBoundingClientRect();
      if(box.top<innerHeight && box.bottom>0)visible.add(el);else visible.delete(el);
    }
    sync();
  }
  addEventListener('scroll',checkPosition,{passive:true});
  addEventListener('pageshow',checkPosition);
  checkPosition();
  low.addEventListener('change',()=>{paused=low.matches;sync()});
  motion.onclick=()=>{paused=!paused;sync()};
  for(const button of frames)button.onclick=()=>{
    const v=button.querySelector('video');
    film.src=v.dataset.src;
    film.poster=button.querySelector('img').src;
    film.setAttribute('aria-label',button.querySelector('img').alt);
    const colors=getComputedStyle(button);
    for(const name of ['--start','--end'])dialog.style.setProperty(name,colors.getPropertyValue(name));
    dialog.showModal();sync();
    film.currentTime=v.currentTime;
    if(!paused)film.play().catch(()=>{});
  };
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.onclose=()=>{
    film.pause();
    film.removeAttribute('src');
    film.load();
    sync();
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)film.pause();sync()});
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()});
  addEventListener('resize',()=>{resize();checkPosition()});
  addEventListener('pageshow',sync);
  sync();
})();
