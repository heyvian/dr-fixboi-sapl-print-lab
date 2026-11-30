"use strict";

const PrintArt = (() => {
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const palette = { wall: "#fa90c3", fill: "#f9b767", support: "#80d7ef", brim: "#d9f489" };
  const box = (x1, x2, y1, y2) => [[x1,y1],[x2,y1],[x2,y2],[x1,y2]];
  const atZ = (points, z) => points.map(([x,y]) => [x,y,z]);

  function path(ctx, points, fill, stroke, width = 1, closed = true) {
    ctx.beginPath();
    points.forEach(([x,y], index) => index ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    if (closed) ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
  }

  function label(ctx, value, x, y, color, size = 11) {
    ctx.fillStyle = color;
    ctx.font = `500 ${size}px "IBM Plex Mono", monospace`;
    ctx.fillText(value, x, y);
  }

  function canvasView(canvas, render) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return () => {};
    const draw = () => {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (!width || !height) return;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      const pixelWidth = Math.round(width * pixelRatio), pixelHeight = Math.round(height * pixelRatio);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      render(ctx, width, height);
    };
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    draw.disconnect = () => observer.disconnect();
    draw();
    return draw;
  }

  const heights = {
    upright:52, flat:62, split:26
  };
  const sampleHeight = layout => heights[layout]*24/52;
  const needsSupports = layout => layout!=="split";
  const isSkinLayer = (layer,count) => layer<=3 || layer>count-3;

  function circle(x,radius) {
    return Array.from({length:48},(_,i)=>{
      const angle=i*2*Math.PI/48;
      return [x+radius*Math.cos(angle),radius*Math.sin(angle)];
    });
  }

  function spacerSlice(z,layout) {
    if (layout==="split") return [-37,37].map(x=>circle(x,z<8 ? 31 : 13));
    if (layout!=="flat") return [circle(0,z<8 || z>=44 ? 31 : 13)];
    const distance=z-31;
    const rim=Math.max(.42,Math.sqrt(Math.max(0,31**2-distance**2)));
    if (Math.abs(distance)>=13) return [box(-26,-18,-rim,rim),box(18,26,-rim,rim)];
    const core=Math.sqrt(13**2-distance**2);
    return [[[-26,-rim],[-18,-rim],[-18,-core],[18,-core],[18,-rim],[26,-rim],
      [26,rim],[18,rim],[18,core],[-18,core],[-18,rim],[-26,rim]]];
  }

  function brimFootprint(layout) {
    if (layout==="split") return [-37,37].map(x=>circle(x,33));
    if (layout==="flat") return [box(-29,-15,-5,5),box(15,29,-5,5)];
    return [circle(0,33)];
  }

  function gridBackground(ctx,w,h) {
    const background = ctx.createRadialGradient(w * .46,h * .45,10,w * .48,h * .48,w * .67);
    background.addColorStop(0,"#3b2350");
    background.addColorStop(1,"#21132c");
    ctx.fillStyle = background;
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle = "#a68ac94a";
    for (let x = 11; x < w; x += 15) for (let y = 10; y < h; y += 15) ctx.fillRect(x,y,1,1);
  }

  function inset(points,amount) {
    return points.map(([x,y],index)=>{
      const prev=points[(index+points.length-1)%points.length], next=points[(index+1)%points.length];
      const before=[x-prev[0],y-prev[1]], after=[next[0]-x,next[1]-y];
      const a=Math.hypot(...before) || 1, b=Math.hypot(...after) || 1;
      const u=[-before[1]/a,before[0]/a], v=[-after[1]/b,after[0]/b];
      const distance=amount/Math.max(.4,1+u[0]*v[0]+u[1]*v[1]);
      return [x+distance*(u[0]+v[0]),y+distance*(u[1]+v[1])];
    });
  }

  function drawToolpaths(ctx,points,project,scale,settings) {
    const shape=points.map(([x,y])=>[x,y]);
    const z=points[0][2], projectAt=points=>atZ(points,z).map(project);
    const layer=Math.round(settings.progress*settings.count);
    const skin=isSkinLayer(layer,settings.count);
    const outside=projectAt(shape);
    path(ctx,outside,skin ? "#ab5488" : "#493044","#df80b1",.68);
    ctx.save();
    ctx.clip();
    const xs=shape.map(point=>point[0]), ys=shape.map(point=>point[1]);
    const size=Math.min(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));
    const perimeterPitch=Math.min(1.22,size/(settings.walls*2+2));
    if ((skin || settings.infill>0) && size>settings.walls*perimeterPitch*2+1) {
      ctx.save();
      const inner=inset(shape,settings.walls*perimeterPitch+.45);
      path(ctx,projectAt(inner));
      ctx.clip();
      const pitch=skin ? 1.5 : 15-settings.infill*.237;
      const sign=layer%2 ? 1 : -1;
      for (let shift=-141;shift<=141;shift+=pitch) {
        const line=[[-105,-105*sign+shift],[105,105*sign+shift]];
        path(ctx,projectAt(line),null,skin ? "#ffbedf" : palette.fill,Math.max(.7,scale*.35),false);
      }
      ctx.restore();
    }
    for (let wall=0;wall<settings.walls;wall++) {
      path(ctx,projectAt(inset(shape,(wall+.45)*perimeterPitch)),null,palette.wall,Math.max(1.05,scale*.48));
    }
    ctx.restore();
  }

  let sideSurface, sideBuffer, sideDepth;

  function surfaceColor(fill) {
    if (fill.startsWith("#")) return [1,3,5].map(index=>parseInt(fill.slice(index,index+2),16));
    const [hue,saturation,lightness]=fill.match(/[\d.]+/g).map(Number);
    const light=lightness/100, chroma=(1-Math.abs(2*light-1))*saturation/100;
    const secondary=chroma*(1-Math.abs(hue/60%2-1));
    const base=light-chroma/2;
    return (hue===150 ? [0,chroma,secondary] : [chroma,0,secondary]).map(value=>(value+base)*255);
  }

  function drawSideSurfaces(ctx,w,h,faces,project,depth) {
    sideSurface ||= document.createElement("canvas");
    const surface=sideSurface.getContext("2d");
    const ratio=Math.min(1.45,window.devicePixelRatio || 1);
    const width=Math.ceil(w*ratio),height=Math.ceil(h*ratio);
    if (sideSurface.width!==width || sideSurface.height!==height || !sideBuffer) {
      sideSurface.width=width;
      sideSurface.height=height;
      sideBuffer=surface.createImageData(width,height);
      sideDepth=new Float32Array(width*height);
    }
    const pixels=sideBuffer.data;
    pixels.fill(0);
    sideDepth.fill(-Infinity);
    for (const {points,fill} of faces) {
      const vertices=points.map(point=>{
        const [x,y]=project(point);
        return [x*ratio,y*ratio,depth(point)];
      });
      const [red,green,blue]=surfaceColor(fill);
      const [ax,ay,az]=vertices[0];
      for (let i=1;i<vertices.length-1;i++) {
        const [bx,by,bz]=vertices[i], [cx,cy,cz]=vertices[i+1];
        const area=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
        if (Math.abs(area)<.0001) continue;
        const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))), x1=Math.min(width-1,Math.ceil(Math.max(ax,bx,cx)));
        const y0=Math.max(0,Math.floor(Math.min(ay,by,cy))), y1=Math.min(height-1,Math.ceil(Math.max(ay,by,cy)));
        for (let y=y0;y<=y1;y++) for (let x=x0;x<=x1;x++) {
          const dx=x+.5-cx,dy=y+.5-cy;
          const u=((by-cy)*dx+(cx-bx)*dy)/area;
          const v=((cy-ay)*dx+(ax-cx)*dy)/area;
          const t=1-u-v;
          if (Math.min(u,v,t)<-.002) continue;
          const z=u*az+v*bz+t*cz, index=y*width+x;
          if (z<sideDepth[index]) continue;
          sideDepth[index]=z;
          const offset=index*4;
          pixels[offset]=red;
          pixels[offset+1]=green;
          pixels[offset+2]=blue;
          pixels[offset+3]=255;
        }
      }
    }
    surface.putImageData(sideBuffer,0,0);
    ctx.drawImage(sideSurface,0,0,w,h);
  }

  function perspective(ctx,w,h, settings) {
    const {brim,supports,progress,count,angle,pitch,layout="upright"} = settings;
    gridBackground(ctx,w,h);
    const full = heights[layout];
    const height = full * progress;
    const secondColour = z => settings.swapAt !== undefined && z / full >= settings.swapAt;
    const extent = layout === "split" ? 80 : 56;
    const c = Math.cos(angle), s = Math.sin(angle);
    const vertical = Math.cos(pitch), floor = Math.sin(pitch);
    const plane = box(-extent,extent,-43,43);
    const bounds=[...atZ(plane,-1.5),...atZ(box(layout==="split" ? -68 : -31,layout==="split" ? 68 : 31,-31,31),full)];
    const xs=bounds.map(([x,y])=>x*c-y*s);
    const ys=bounds.map(([x,y,z])=>(x*s+y*c)*floor-z*vertical);
    const left=Math.min(...xs), right=Math.max(...xs), bottom=Math.max(...ys), top=Math.min(...ys);
    const scale=Math.min((w-22)/(right-left),(h-22)/(bottom-top));
    const project = ([x,y,z]) => [w/2 + scale*(x*c-y*s-(left+right)/2), h/2 + scale*((x*s+y*c)*floor-z*vertical-(top+bottom)/2)];
    const depth = ([x,y,z]) => (x*s + y*c)*vertical + z*floor;
    path(ctx, atZ(plane,-1.5).map(project), "#27172f", "#9c73b3", 1);
    for (let x=-extent; x<=extent; x+=8) path(ctx, [[x,-43,-1.46],[x,43,-1.46]].map(project), null, "#674777", .74, false);
    for (let y=-43; y<=43; y+=8) path(ctx, [[-extent,y,-1.46],[extent,y,-1.46]].map(project), null, "#674777", .74, false);
    path(ctx, [[-extent,43,-1.1],[extent,43,-1.1]].map(project), null, "#ec8cc1", 1.1, false);
    path(ctx, [[-extent,-43,-1.1],[-extent,43,-1.1]].map(project), null, "#cadd8c", 1.1, false);

    if (brim) {
      for (const ring of brimFootprint(layout)) path(ctx, atZ(ring,0).map(project), "#bfd92645", palette.brim, 1.2);
    }

    const faces = [];
    function add(points, fill, line, width) {
      const average = points.reduce((sum,point) => sum + depth(point),0) / points.length;
      faces.push({points,fill,line,width,average});
    }

    function pillar(x,y,start,end) {
      const top=Math.min(height,end);
      if (top<=start) return;
      const footprint=box(x-1.02,x+1.02,y-1.02,y+1.02);
      footprint.forEach((point,index)=>{
        const next=footprint[(index+1)%footprint.length];
        add([[...point,start],[...next,start],[...next,top],[...point,top]],index%2 ? "#4288a8" : "#71c8df","#a6f2f5",.35);
      });
    }

    if (supports && needsSupports(layout)) {
      if (layout==="flat") {
        for(let x=-18;x<=18;x+=6) for(const y of [-8,0,8]) {
          pillar(x,y,0,31-Math.sqrt(13**2-y**2));
        }
      } else {
        for(let x=-25;x<=25;x+=5) for(let y=-25;y<=25;y+=5) {
          const r=Math.hypot(x,y);
          if(r>15 && r<29) pillar(x,y,8,44);
        }
      }
    }

    const bands = Math.max(1,Math.min(50, Math.ceil(count * progress * .40)));
    const breakpoints = [...(layout==="flat" ? [18,44] : layout==="split" ? [8] : [8,44]),full*settings.swapAt];
    const boundaries = [...Array.from({length:bands+1}, (_,i) => height * i / bands),
      ...breakpoints.filter(z=>z>0 && z<height)].sort((a,b) => a-b);
    if (layout!=="flat" && height>8) {
      for (const center of layout==="split" ? [-37,37] : [0]) {
        const outer=circle(center,31), inner=circle(center,13);
        outer.forEach((point,i)=>{
          const next=(i+1)%outer.length;
          add(atZ([point,outer[next],inner[next],inner[i]],8),secondColour(7.99) ? "#94eec4" : "#ef93c6");
        });
      }
    }
    for (let index = 0; index < boundaries.length-1; index++) {
      const low = boundaries[index], high = boundaries[index+1];
      if (high - low < .0001) continue;
      const changed = secondColour((low+high)/2);
      // The cutout changes within and between bands. Sample just inside both edges.
      const mid = spacerSlice((low+high)/2,layout);
      const edgeOffset=Math.min(.0001,(high-low)*.01);
      const lower = spacerSlice(low + edgeOffset,layout);
      const upper = spacerSlice(high - edgeOffset,layout);
      mid.forEach((shape, part) => {
        const bottom = lower[part];
        const top = upper[part];
        shape.forEach((point, edge) => {
          const next = (edge+1) % shape.length;
          const dx = shape[next][0] - point[0], dy = shape[next][1] - point[1];
          if (layout!=="flat" && dx*c - dy*s >= 0) return;
          const normalLength = Math.hypot(dx,dy) || 1;
          const brightness = clamp((dy * .7 - dx * .48) / normalLength,-1,1);
          const tone = 63 + brightness * 13 + (settings.prepare ? 0 : (index % 3) * 1.2);
          const hue = changed ? 150 : 325;
          add([[...bottom[edge],low],[...bottom[next],low],[...top[next],high],[...top[edge],high]], `hsl(${hue} 77% ${tone}%)`, settings.prepare ? null : `hsl(${hue} 63% ${tone-10}%)`, .47);
        });
      });
    }

    if (layout==="flat") drawSideSurfaces(ctx,w,h,faces,project,depth);
    else {
      faces.sort((a,b) => a.average - b.average);
      for (const face of faces) path(ctx,face.points.map(project),face.fill,face.line,face.width);
    }
    const capHeight=height-.00001;
    const changed=secondColour(capHeight);
    for (const shape of spacerSlice(capHeight,layout)) {
      const top=atZ(shape,height);
      if (settings.toolpaths) drawToolpaths(ctx,top,project,scale,settings);
      else path(ctx,top.map(project),changed ? "#aef9d3" : "#ffadd6",changed ? "#c8ffe3" : "#ffcae5",.7);
    }
  }

  function orbitView(canvas, rotateButton, render, options = {}) {
    const { getHome = () => [-.39,.57], resetButton } = options;
    let [angle,pitch] = getHome();
    const draw = canvasView(canvas,(ctx,w,h) => render(ctx,w,h,angle,pitch));
    let pointer = null;
    function endDrag(event) {
      if (pointer?.id === event.pointerId) pointer = null;
    }
    canvas.addEventListener("pointerdown",event => {
      if (event.button !== 0) return;
      pointer = { id:event.pointerId,x:event.clientX,y:event.clientY };
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener("pointermove",event => {
      if (pointer?.id !== event.pointerId) return;
      angle += (event.clientX - pointer.x) * .011;
      pitch = clamp(pitch + (event.clientY - pointer.y) * .007, .22, 1.03);
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      draw();
    });
    canvas.addEventListener("pointerup",endDrag);
    canvas.addEventListener("pointercancel",endDrag);
    canvas.addEventListener("lostpointercapture",endDrag);
    rotateButton.addEventListener("click",() => { angle += Math.PI / 4; draw(); });
    draw.reset = () => { [angle,pitch] = getHome(); draw(); };
    resetButton?.addEventListener("click",draw.reset);
    return draw;
  }

  function interactiveSpacer(canvas, rotateButton, getSettings) {
    return orbitView(canvas, rotateButton, (ctx,w,h,angle,pitch) => {
      perspective(ctx,w,h,{...getSettings(),angle,pitch});
    });
  }

  function previewSpacer(canvas, getSettings) {
    return canvasView(canvas,(ctx,w,h) => {
      perspective(ctx,w,h,{angle:-.39,pitch:.62,progress:1,count:120,...getSettings()});
    });
  }

  function media(canvas,key) {
    return canvasView(canvas,(ctx,w,h) => {
      const scale = Math.min(w/240,h/157);
      ctx.translate((w-240*scale)/2,(h-157*scale)/2);
      ctx.scale(scale,scale);
      const ink = "#291437";
      ctx.fillStyle = "#e6d8fa";ctx.fillRect(0,0,240,157);
      ctx.fillStyle = "#aa8ac8";
      for (let x=6;x<240;x+=10) for(let y=7;y<157;y+=10) ctx.fillRect(x,y,1,1);
      ctx.fillStyle = "#402954";ctx.fillRect(69,26,102,24);
      ctx.fillStyle = "#221429";ctx.fillRect(91,31,58,14);
      ctx.fillStyle = "#ae8acb";ctx.fillRect(96,35,48,5);
      path(ctx,[[120,77],[120,58]],null,ink,1.5,false);
      path(ctx,[[116,63],[120,58],[124,63]],null,ink,1.5,false);
      if (key === "ke") {
        path(ctx,box(104,136,80,109),"#dcd6e1",ink,1.5);
        ctx.fillStyle="#674c73";ctx.fillRect(109,86,5,5);ctx.fillRect(126,86,5,5);
        path(ctx,box(96,144,101,135),"#e5fa83",ink,1.5);
        label(ctx,"USB",108,124,ink,12);
      } else {
        const left = key === "s1" ? 93 : 100, right = 240 - left;
        const bottom = key === "s1" ? 134 : 122;
        path(ctx,[[left,86],[left+9,78],[right,78],[right,95],[right-3,99],[right,bottom],[left,bottom]],"#47334f",ink,1.5);
        for(let x=left+10; x<right-4;x+=5) {
          ctx.fillStyle="#eac471";ctx.fillRect(x, 83,3,14);
        }
        label(ctx,"CONTACTS UP",89,147,ink,9);
      }
    });
  }

  function sampleLayer(canvas,key) {
    canvasView(canvas,(ctx,w,h) => {
      if (key==="lift") {
        ctx.scale(w/100,h/56);
        path(ctx,[[5,40],[67,29],[94,37],[36,50]],"#d9c6e8","#39254b",1);
        path(ctx,[[55,42],[84,35],[92,38],[68,44]],"#8e749f");
        path(ctx,[[16,36],[53,30],[66,27],[81,15],[93,19],[78,35],[41,44]],"#ec70b2","#63254c",1.1);
        for (let i=1;i<5;i++) {
          path(ctx,[[16+i*4.8,36+i*1.48],[51+i*4.8,30+i*1.48],[67+i*2.7,26+i*2.05],[81+i*2.4,15+i*.8]],null,"#a83175",.55,false);
        }
        path(ctx,[[91,24],[91,34]],null,"#311c40",1.2,false);
        path(ctx,[[88,32],[91,36],[94,32]],null,"#311c40",1.2,false);
        return;
      }
      const gap = key === "gaps" ? 5 : key === "good" ? 0.4 : -1.7;
      const width = w * .67, rows = key === "gaps" ? 4 : 6;
      const startX = (w - width) / 2 - 3;
      const rowGap = 5.5;
      const startY = (h - (rows - 1) * rowGap) / 2;
      for (let i=0;i<rows;i++) {
        ctx.lineCap = "round";
        const y = startY + i * rowGap;
        path(ctx,[[startX,y],[startX+width,y-5]],null,key === "scrape" && i % 2 ? "#8d415b" : "#c04083",rowGap-gap,false);
      }
      if (key === "scrape") {
        path(ctx,[[w*.29,h*.47],[w*.66,h*.51],[w*.76,h*.36]],null,"#fff6f9",1.1,false);
        path(ctx,[[w*.44,h*.27],[w*.64,h*.67]],null,"#632e48",1.2,false);
      }
    });
  }

  function settingIcon(canvas,key) {
    return canvasView(canvas,(ctx,w,h)=>{
      const scale=Math.min(w/58,h/52);
      ctx.translate((w-58*scale)/2,(h-52*scale)/2);
      ctx.scale(scale,scale);
      const ink="#39234a", pink="#fa90c3", mint="#d9ef74", blue="#86d9e9", gold="#e6a956";
      const line=(points,color=ink,width=1.7)=>path(ctx,points,null,color,width,false);
      if(key==="temperature") {
        path(ctx,[[20,8],[36,8],[35,16],[30,24],[26,24],[21,16]],gold,ink);
        path(ctx,[[12,36],[47,36],[45,42],[14,42]],pink,ink);
        for(const x of [19,29,39]) line([[x,33],[x+2,30],[x,27]],ink,1.2);
      } else if(key==="height") {
        for(let i=0;i<3;i++) path(ctx,[[13,20+i*7],[39,20+i*7],[39,24+i*7],[13,24+i*7]],pink,ink);
        line([[46,20],[46,32]]);
        line([[43,23],[46,20],[49,23]]);
        line([[43,29],[46,32],[49,29]]);
      } else if(key==="infill") {
        path(ctx,[[12,12],[46,12],[46,40],[12,40]],pink,ink);
        path(ctx,[[17,17],[41,17],[41,35],[17,35]],"#fff4e5",ink);
        for(const x of [22,28,34]) line([[x,17],[x,35]],gold,1.3);
        for(const y of [23,29]) line([[17,y],[41,y]],gold,1.3);
      } else if(key==="orientation") {
        line([[10,39],[46,39]],ink,2);
        path(ctx,[[19,35],[19,19],[29,10],[36,10],[36,35]],pink,ink);
        line([[42,12],[46,16],[47,24],[43,29]],ink);
        path(ctx,[[40,28],[46,27],[42,34]],mint,ink,1);
      } else if(key==="chamfer") {
        path(ctx,[[12,41],[12,12],[47,12],[47,19],[25,40]],pink,ink);
        line([[23,40],[47,19]],ink,2);
        line([[27,41],[46,41],[46,22]],gold,1.3);
      } else if(key==="split") {
        path(ctx,[[8,38],[8,33],[17,33],[17,22],[23,22],[23,33],[27,33],[27,38]],pink,ink);
        path(ctx,[[33,38],[33,33],[38,33],[38,22],[44,22],[44,33],[50,33],[50,38]],pink,ink);
        line([[7,42],[51,42]]);
        line([[20,16],[10,16],[13,13]]);
        line([[38,16],[48,16],[45,13]]);
      } else if(key==="bridge") {
        for (const x of [10,40]) path(ctx,box(x,x+8,22,39),pink,ink);
        path(ctx,box(10,48,16,22),pink,ink);
        line([[18,23],[40,23]],gold,2);
        line([[8,41],[50,41]]);
      } else if(key==="plate-only" || key==="interface" || key==="tree" || key==="removal") {
        path(ctx,[[10,15],[48,15],[48,21],[17,21],[17,40],[10,40]],pink,ink);
        line([[8,41],[51,41]]);
        if(key==="tree") {
          line([[32,40],[32,29],[23,23]],blue,3.5);
          line([[32,33],[43,23]],blue,3.5);
        } else if(key==="removal") {
          path(ctx,[[34,29],[43,33],[41,38],[32,34]],blue,ink);
          line([[31,25],[45,27],[42,24]],ink,1.5);
        } else {
          for(const x of [27,34,41]) line([[x,26],[x,40]],blue,3);
          if(key==="interface") line([[23,26],[46,26]],gold,3.5);
          else line([[24,23],[30,23]],mint,3);
        }
      } else {
        path(ctx,[[13,14],[45,14],[45,21],[19,21],[19,39],[13,39]],pink,ink);
        for(const x of [25,31,37,43]) line([[x,22],[x,38]],blue,3.2);
        line([[10,39],[48,39]],ink,1.7);
      }
    });
  }

  function feedDiagram(canvas,kind) {
    return canvasView(canvas,(ctx,w,h)=>{
      gridBackground(ctx,w,h);
      const scale=Math.min(w/175,h/105);
      ctx.translate((w-175*scale)/2,(h-105*scale)/2);
      ctx.scale(scale,scale);
      const pale="#f0e2fb", pink="#fa90c3", orange="#ffd59d", mint="#cdec73";
      const filament=(points,color=pink)=>path(ctx,points,null,color,2.5,false);
      const disk=(x,y,r,colour)=>{
        ctx.beginPath(); ctx.arc(x,y,r,0,2*Math.PI);
        ctx.fillStyle=colour; ctx.fill();
      };
      function spool(x,y,colour) {
        disk(x,y,12,pale); disk(x,y,9,colour); disk(x,y,3,"#2d193e");
      }
      function gears(x,y) {
        path(ctx,box(x-15,x+15,y-9,y+9),"#59436d",pale,.7);
        disk(x-6,y,4,orange); disk(x+6,y,4,orange);
      }
      function nozzle(x,y) {
        path(ctx,[[x-9,y],[x+9,y],[x+9,y+7],[x+3,y+7],[x,y+14],[x-3,y+7],[x-9,y+7]],orange,"#774f37",.7);
      }
      if(kind==="direct" || kind==="bowden") {
        const direct=kind==="direct";
        spool(57,25,pink);
        const points=direct ? [[69,25],[91,25],[106,40],[106,78]] : [[69,25],[92,25],[101,16],[127,16],[144,26],[147,43],[139,57],[119,66],[106,78]];
        if(!direct) path(ctx,points,null,"#bddef8",7,false);
        filament(points);
        gears(direct ? 106 : 86,direct ? 61 : 25);
        nozzle(106,78);
        label(ctx,direct ? "HEAD-MOUNTED GEARS" : "FRAME-MOUNTED GEARS",25,102,pale,9);
        if(!direct) label(ctx,"TUBE",116,43,pale,8);
      } else {
        const colours=[pink,mint,"#8fdaed"];
        for (const [index,x] of [44,87,130].entries()) {
          spool(x,22,colours[index]);
          filament([[x,34],[x,41],kind==="swap" ? [87,54] : [x,66]],colours[index]);
          if(kind==="multi") nozzle(x,68);
        }
        if(kind==="swap") {
          gears(87,55); filament([[87,64],[87,78]]); nozzle(87,78);
        } else {
          label(ctx,"EACH TOOL HAS A NOZZLE",27,96,pale,9);
        }
      }
    });
  }

  function terrain(canvas,getLayout) {
    return canvasView(canvas,(ctx,w,h)=>{
      gridBackground(ctx,w,h);
      const split=getLayout()==="tiles";
      const scale=Math.min(w/202,h/151);
      const project=([x,y,z])=>[w/2+scale*(.84*x-.67*y),h*.48+scale*(.30*x+.48*y-z)];
      const palette=["#8c6dbb","#9b7ccc","#a88dd4","#bfa7df","#d6c4ec","#e9dcf3"];
      const elevation=(x,y)=>Math.max(0,Math.round(5*Math.exp(-((x-28)**2+(y+12)**2)/2600)-Math.abs(y)/48));
      const points=[];
      const corner=split ? [32,32] : [0,0];
      const plate=atZ(box(corner[0]-36.7,corner[0]+36.7,corner[1]-36.7,corner[1]+36.7),-7).map(project);
      path(ctx,plate,"#41364c","#e5fa83",1.85);
      for(let y=-50;y<50;y+=5) for(let x=-50;x<50;x+=5) {
        const dx=split ? Math.sign(x+.5)*6.5 : 0;
        const dy=split ? Math.sign(y+.5)*6.5 : 0;
        const step=elevation(x+2.5,y+2.5);
        const z=step*3.4;
        points.push({x,y,dx,dy,z,shade:palette[step]});
      }
      points.sort((a,b)=>(a.x+a.dx)*.3+(a.y+a.dy)*.48-(b.x+b.dx)*.3-(b.y+b.dy)*.48);
      for(const cell of points) {
        const {x,y,dx,dy,z,shade}=cell, left=x+dx, top=y+dy;
        const corners=box(left,left+5,top,top+5);
        for(const [endA,endB] of [[1,2],[2,3]]) {
          path(ctx,[...atZ([corners[endA],corners[endB]],z),...atZ([corners[endB],corners[endA]],-5)].map(project),
            endA===1 ? "#5c417f" : "#775699");
        }
        path(ctx,atZ(corners,z).map(project),shade,"#947cb5",.38);
      }
      if (split) {
        for (const [index,[x,y]] of [[-32,-32],[32,-32],[-32,32],[32,32]].entries()) {
          const [tx,ty]=project([x,y,15+elevation(x,y)*3.4]);
          ctx.fillStyle="#332145";
          ctx.fillRect(tx-8,ty-10,16,16);
          label(ctx,String(index+1),tx-3,ty+2,"#f4ffbb",10);
        }
      } else {
        ctx.save();
        ctx.setLineDash([4,4]);
        path(ctx,atZ(box(-36.7,36.7,-36.7,36.7),8).map(project),null,"#e5fa83",1.45);
        ctx.restore();
      }
      const caption=split ? "4 TILES × 150 MM" : "300 MM SITE / 220 MM BED";
      label(ctx,caption,14,h-13,"#efffa8",10);
    });
  }

  function joint(canvas,getType) {
    return canvasView(canvas,(ctx,w,h)=>{
      gridBackground(ctx,w,h);
      const scale=Math.min(w/230,h/138);
      ctx.translate(w/2,h*.44);
      ctx.scale(scale,scale);
      const mode=getType(), snap=mode==="snap", pressed=mode==="press";
      const pink="#f18bbe", blue="#8acdde", ink="#231638", pale="#f8edfa", lime="#e8fb86";
      const opening=snap ? 8 : pressed ? 8 : 15;
      const profile=snap
        ? [[-80,-8],[-39,-8],[-39,-15],[-31,-15],[-20,-7],[-20,7],[-31,15],[-39,15],[-39,8],[-80,8]]
        : [[-80,-9],[-27,-9],[-20,-7],[-20,7],[-27,9],[-80,9]];
      path(ctx,profile,pink,ink,1.2);
      if (snap) {
        path(ctx,[[20,-29],[87,-29],[87,-8],[56,-8],[56,-17],[44,-17],[44,-8],[20,-8]],blue,ink,1.2);
        path(ctx,[[20,29],[87,29],[87,8],[56,8],[56,17],[44,17],[44,8],[20,8]],blue,ink,1.2);
      } else {
        path(ctx,box(20,87,-29,-opening),blue,ink,1.2);
        path(ctx,box(20,87,opening,29),blue,ink,1.2);
      }
      path(ctx,[[-13,0],[11,0]],null,lime,2.2,false);
      path(ctx,[[7,-4],[13,0],[7,4]],lime);
      if (snap) {
        path(ctx,[[50,-16],[50,-38],[69,-47]],null,pale,1,false);
        label(ctx,"CATCH",69,-44,pale,9);
      } else {
        const color=pressed ? "#ffdaa2" : lime;
        path(ctx,[[34,-opening],[34,opening]],null,color,1.2,false);
        path(ctx,[[31,-opening+3],[34,-opening],[37,-opening+3]],null,color,1.2,false);
        path(ctx,[[31,opening-3],[34,opening],[37,opening-3]],null,color,1.2,false);
      }
      label(ctx,"TAB",-70,53,pale,10);
      label(ctx,snap ? "SNAP SOCKET" : pressed ? "SNUG SLOT" : "CLEARANCE SLOT",18,53,pale,10);
    });
  }

  function strength(canvas,getState) {
    return canvasView(canvas,(ctx,w,h) => {
      gridBackground(ctx,w,h);
      const scale=Math.min(w/330,h/190);
      ctx.translate(w/2,h/2);
      ctx.scale(scale,scale);
      const {load,across}=getState();
      const lime="#e5fa83", pale="#f4e3fa", seam="#411c42";
      function arrow(x,y,dx,dy) {
        const norm=Math.hypot(dx,dy), ux=dx/norm, uy=dy/norm;
        const end=[x+dx,y+dy];
        path(ctx,[[x,y],end],null,lime,2.4,false);
        path(ctx,[end,[end[0]-ux*10+uy*4,end[1]-uy*10-ux*4],[end[0]-ux*10-uy*4,end[1]-uy*10+ux*4]],lime);
      }
      function slab(x1,x2,y1,y2,warp = (x,y) => [x,y]) {
        const count=across ? 12 : 6;
        for (let i=0;i<count;i++) {
          const t=i/count, next=(i+1)/count;
          const left=across ? x1+(x2-x1)*t : x1;
          const right=across ? x1+(x2-x1)*next : x2;
          const top=across ? y1 : y1+(y2-y1)*t;
          const bottom=across ? y2 : y1+(y2-y1)*next;
          const xs=Array.from({length:9},(_,j)=>left+(right-left)*j/8);
          const shape=[...xs.map(x=>warp(x,top)),...xs.reverse().map(x=>warp(x,bottom))];
          path(ctx,shape,i%2 ? "#fa90c3" : "#d975ae",seam,.72);
        }
      }
      if (load==="bend") {
        const flex=(x,y)=>[x,y+Math.max(0,x+88)**2/980];
        path(ctx,box(-109,-88,-49,48),"#634773","#c69ed5");
        for(let y=-37;y<50;y+=11) path(ctx,[[-109,y],[-88,y-9]],null,"#c69ed5",1,false);
        slab(-88,95,-25,20,flex);
        arrow(95,-57,0,45);
        const upper=(x)=>flex(x,-25)[1]-4;
        path(ctx,[[-81,upper(-81)],[-51,upper(-51)],[-18,upper(-18)],[15,upper(15)]],null,"#ffd79a",2.2,false);
        if (across) {
          const x=-57, y=flex(x,-25)[1];
          path(ctx,[[x-4,y-2],[x+4,y-2],[x+1,y+10],[x-3,y+15],[x+2,y+26],[x-4,y+32],[x-3,y+20],[x-8,y+14],[x-4,y+8]],"#291839","#ffd79a",1);
        }
        label(ctx,"FIXED END",-118,66,pale,10);
        label(ctx,across ? "LAYER JOIN CAN OPEN" : "TOP EDGE STRETCHES",-76,-52,"#ffd79a",10);
      } else if (load==="shear") {
        const slip=across ? 0 : 12;
        slab(-86+slip,86+slip,-44,-2);
        slab(-86-slip,86-slip,across ? -2 : 3,45);
        arrow(-34,-59,68,0);
        arrow(34,60,-68,0);
        for(let x=-94;x<96;x+=13) path(ctx,[[x,0],[x+7,0]],null,"#ffd79a",1.45,false);
        label(ctx,"SLIDING PLANE",-44,80,"#ffd79a",10);
      } else {
        if (across) {
          slab(-85,-5,-34,34);
          slab(5,85,-34,34);
          path(ctx,[[-2,-31],[2,-16],[-2,0],[1,15],[-2,32]],null,"#ffd79a",1.7,false);
        } else {
          slab(-83,83,-34,34);
        }
        arrow(-91,0,-45,0);
        arrow(91,0,45,0);
      }
      label(ctx,(load==="pull" ? "PULL" : load==="bend" ? "BEND" : "SHEAR")+" / "+(across ? "CROSSWISE LAYERS" : "LENGTHWISE LAYERS"),-97,-77,pale,10);
    });
  }

  return { sampleHeight, needsSupports, isSkinLayer, interactiveSpacer, previewSpacer, orbitView, canvasView, gridBackground, path, label, media, sampleLayer, settingIcon, strength, feedDiagram, terrain, joint };
})();
