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

  function archGap(z) {
    if (z > 46) return 0;
    if (z <= 23) return 23;
    return 23 * Math.sqrt(Math.max(0, 1 - ((z - 23) / 23) ** 2));
  }

  function uprightSlice(z) {
    const edge = 42 - Math.max(0, z - 51) * 0.65;
    const gap = archGap(z);
    return gap > .4 ? [box(-edge,-gap,-21,21), box(gap,edge,-21,21)] : [box(-edge,edge,-21,21)];
  }

  function flatSlice() {
    const shape = [[23,-30],[42,-30],[42,21],[35.5,30],[-35.5,30],[-42,21],[-42,-30],[-23,-30],[-23,-7]];
    for (let i = 1; i <= 24; i++) {
      const angle = Math.PI - i * Math.PI / 24;
      shape.push([23 * Math.cos(angle), -7 + 23 * Math.sin(angle)]);
    }
    return [shape];
  }

  const archHeights = {upright:[61,24],flat:[42,16.5],inverted:[61,24],split:[21,8.25]};
  const archHeight = layout => archHeights[layout][1];
  const archLayout = settings => settings.layout || (settings.flat ? "flat" : "upright");
  const needsSupports = layout => layout === "upright";

  function slices(z, layout) {
    if (layout === "upright") return uprightSlice(z);
    if (layout === "inverted") return uprightSlice(61-z);
    if (layout === "flat") return flatSlice();
    const [flat] = flatSlice();
    return [
      flat.map(([x,y]) => [x-48,y]),
      flat.map(([x,y]) => [48-x,-y])
    ];
  }

  function brimFootprint(layout) {
    if (layout === "upright") return [box(-47,-18,-26,26),box(18,47,-26,26)];
    if (layout === "inverted") return [box(-41,41,-26,26)];
    if (layout === "split") return [box(-94,-2,-34,34),box(2,94,-34,34)];
    return [box(-47,47,-34,34)];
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

  function crossSection(ctx, w, h, settings) {
    const {brim,supports,walls,infill,progress} = settings;
    const layout = archLayout(settings);
    const full = archHeights[layout][0];
    const extent = layout === "split" ? 98 : 52;
    const z = full * progress;
    const solid = progress <= .035 || progress >= .975;
    const scale = Math.min(w / (extent*2+18),h / 92);
    const project = ([x,y]) => [w / 2 + x * scale, h / 2 - y * scale];
    for (let i = -Math.floor(extent/10)*10; i <= extent; i += 10) {
      path(ctx, [project([i,-37]),project([i,37])], null, "#9470a853", 1, false);
      if (Math.abs(i) <= 30) path(ctx, [project([-extent,i]),project([extent,i])], null, "#9470a853", 1, false);
    }
    if (brim && progress <= .065) {
      for (const outline of brimFootprint(layout)) path(ctx, outline.map(project), null, palette.brim, 2);
    }
    if (supports && needsSupports(layout) && z < 46) {
      const gap = archGap(z);
      path(ctx, box(-gap+1,gap-1,-18,18).map(project), "#38647b", palette.support, 1.2);
      for (let x = -gap + 3; x < gap - 2; x += 4) {
        path(ctx, [project([x,-18]),project([x,18])], null, palette.support, 1.2, false);
      }
    }
    for (const shape of slices(z,layout)) {
      const outer = shape.map(project);
      ctx.save();
      path(ctx, outer, "#472544");
      ctx.clip();
      if (infill || solid) {
        const spacing = scale * (solid ? 1.6 : 9 - infill / 8);
        for (let x = -h; x < w + h; x += spacing) {
          path(ctx, [[x,0],[x+h,h]], null, palette.fill, Math.max(1,scale*.33), false);
          if (!solid && infill >= 20) path(ctx, [[x,h],[x+h,0]], null, palette.fill, Math.max(1,scale*.28), false);
        }
      }
      // Clip the wall strokes so the color bands build toward the inside of the part.
      path(ctx, outer, null, "#5b2c54", 2 * scale * (walls * 1.04 + .6));
      for (let wall = walls; wall > 0; wall--) {
        path(ctx, outer, null, palette.wall, 2 * scale * (wall * 1.04));
        if (wall > 1) path(ctx, outer, null, "#632d59", 2 * scale * (wall * 1.04 - .3));
      }
      ctx.restore();
    }
    label(ctx, solid ? "TOP VIEW · SOLID SKIN" : "TOP VIEW · WALLS AND INFILL", 13, 20, "#dfc3ed");
  }

  function perspective(ctx,w,h, settings) {
    const {brim,supports,progress,count,angle,pitch,view} = settings;
    const layout = archLayout(settings);
    gridBackground(ctx,w,h);
    if (view === "layer") {
      crossSection(ctx,w,h,settings);
      return;
    }

    const full = archHeights[layout][0];
    const height = full * progress;
    const secondColour = z => settings.swapAt !== undefined && z / full >= settings.swapAt;
    const extent = layout === "split" ? 100 : 56;
    const scale = Math.min(w / (extent*2+16),h / 105) * (settings.hero ? 1.06 : 1);
    const c = Math.cos(angle), s = Math.sin(angle);
    const vertical = Math.cos(pitch), floor = Math.sin(pitch);
    const project = ([x,y,z]) => [w / 2 + scale * (x*c - y*s), h*.68 + scale * ((x*s + y*c)*floor - z*vertical)];
    const depth = ([x,y,z]) => (x*s + y*c)*vertical + z*floor;
    const plane = box(-extent,extent,-43,43);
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

    if (supports && needsSupports(layout)) {
      for (let x = -20; x <= 20; x += 5) {
        const top = Math.min(height,23 + Math.sqrt(23**2 - x**2));
        for (const y of [-16,-5,6,16]) {
          const outline = box(x-1.02,x+1.02,y-1.02,y+1.02);
          outline.forEach((point,index) => {
            const next = outline[(index+1) % outline.length];
            add([[...point,0],[...next,0],[...next,top],[...point,top]], index % 2 ? "#4288a8" : "#71c8df", "#a6f2f5", .35);
          });
        }
      }
    }

    const bands = Math.min(54, Math.ceil(count * progress * .40));
    const boundaries = Array.from({length:bands+1}, (_,i) => height * i / bands);
    if (settings.swapAt > 0 && settings.swapAt < progress) {
      boundaries.push(full * settings.swapAt);
      boundaries.sort((a,b) => a-b);
    }
    for (let index = 0; index < boundaries.length-1; index++) {
      const low = boundaries[index], high = boundaries[index+1];
      if (high - low < .0001) continue;
      const changed = secondColour((low+high)/2);
      // The cutout changes within and between bands. Sample just inside both edges.
      const mid = slices((low+high)/2,layout);
      const lower = slices(low + (high-low)*.02,layout);
      const upper = slices(high - (high-low)*.02,layout);
      const merging = lower.length !== upper.length;
      mid.forEach((shape, part) => {
        const bottom = merging ? shape : lower[part];
        const top = merging ? shape : upper[part];
        shape.forEach((point, edge) => {
          const next = (edge+1) % shape.length;
          const dx = shape[next][0] - point[0], dy = shape[next][1] - point[1];
          if (dx*c - dy*s >= 0) return;
          const normalLength = Math.hypot(dx,dy) || 1;
          const brightness = clamp((dy * .7 - dx * .48) / normalLength,-1,1);
          const tone = 63 + brightness * 13 + (settings.prepare ? 0 : (index % 3) * 1.2);
          const hue = changed ? 150 : 325;
          add([[...bottom[edge],low],[...bottom[next],low],[...top[next],high],[...top[edge],high]], `hsl(${hue} 77% ${tone}%)`, settings.prepare ? null : `hsl(${hue} 63% ${tone-10}%)`, .47);
        });
        if (index === boundaries.length - 2 || merging) {
          add(atZ(top,high), changed ? "#aef9d3" : "#ffadd6", changed ? "#c8ffe3" : "#ffcae5", .7);
        }
      });
    }

    faces.sort((a,b) => a.average - b.average);
    for (const face of faces) path(ctx, face.points.map(project), face.fill,face.line,face.width);
    if (progress >= .999) {
      for (const top of slices(full,layout)) path(ctx, atZ(top,full).map(project), null, secondColour(full) ? "#c8ffe3" : "#ffcee6", .88);
    }
  }

  function orbitView(canvas, rotateButton, render, options = {}) {
    const { getHome = () => [-.39,.57], resetButton, canDrag = () => true } = options;
    let [angle,pitch] = getHome();
    const draw = canvasView(canvas,(ctx,w,h) => render(ctx,w,h,angle,pitch));
    let pointer = null;
    function endDrag(event) {
      if (pointer?.id === event.pointerId) pointer = null;
    }
    canvas.addEventListener("pointerdown",event => {
      if (!canDrag() || event.button !== 0) return;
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

  function interactiveArch(canvas, rotateButton, getSettings) {
    return orbitView(canvas, rotateButton, (ctx,w,h,angle,pitch) => {
      perspective(ctx,w,h,{...getSettings(),angle,pitch});
    }, { canDrag:() => getSettings().view !== "layer" });
  }

  function previewArch(canvas, getSettings) {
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

  function tensile(canvas,getForce) {
    return canvasView(canvas,(ctx,w,h) => {
      gridBackground(ctx,w,h);
      const scale=Math.min(w/320,h/195);
      ctx.translate(w/2,h/2);
      ctx.scale(scale,scale);
      const across=getForce()==="across";
      const pink="#fa90c3", lime="#e5fa83";
      for (let row=0;row<10;row++) {
        const y=-35+row*7;
        const split=across && row>=5 ? 9 : 0;
        path(ctx,[[-81,y+split],[81,y+split],[81,y+split+5],[-81,y+split+5]],row%2 ? pink : "#d975ae","#4c2a50",.65);
      }
      function arrow(x,y,dx,dy) {
        const norm=Math.hypot(dx,dy), ux=dx/norm, uy=dy/norm;
        const end=[x+dx,y+dy];
        path(ctx,[[x,y],end],null,lime,2.4,false);
        path(ctx,[end,[end[0]-ux*10+uy*4,end[1]-uy*10-ux*4],[end[0]-ux*10-uy*4,end[1]-uy*10+ux*4]],lime);
      }
      if (across) {
        arrow(0,-45,0,-28);
        arrow(0,52,0,27);
        path(ctx,[[-80,4],[-49,3],[-18,6],[9,4],[30,6],[82,4]],null,"#ffd1ea",1.2,false);
      } else {
        arrow(-89,0,-43,0);
        arrow(89,0,43,0);
      }
      label(ctx,across ? "PULL ACROSS LAYER JOINS" : "PULL ALONG THE LINES",-99,-83,"#eedff4",10);
    });
  }

  return { archHeight, needsSupports, interactiveArch, previewArch, orbitView, canvasView, gridBackground, path, label, media, sampleLayer, tensile };
})();
