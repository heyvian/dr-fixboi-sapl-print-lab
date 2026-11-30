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

  function slices(z, flat) {
    return flat ? flatSlice() : uprightSlice(z);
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
    const { flat, brim, supports, walls, infill, progress } = settings;
    const full = flat ? 42 : 61;
    const z = full * progress;
    const solid = progress <= .035 || progress >= .975;
    const scale = Math.min(w / 122, h / 92);
    const project = ([x,y]) => [w / 2 + x * scale, h / 2 - y * scale];
    for (let i = -50; i <= 50; i += 10) {
      path(ctx, [project([i,-37]),project([i,37])], null, "#9470a853", 1, false);
      if (Math.abs(i) <= 30) path(ctx, [project([-52,i]),project([52,i])], null, "#9470a853", 1, false);
    }
    if (brim && progress <= .065) {
      const outlines = flat ? [box(-47,47,-35,35)] : [box(-46,-19,-25,25),box(19,46,-25,25)];
      for (const outline of outlines) path(ctx, outline.map(project), null, palette.brim, 2);
    }
    if (supports && !flat && z < 46) {
      const gap = archGap(z);
      path(ctx, box(-gap+1,gap-1,-18,18).map(project), "#38647b", palette.support, 1.2);
      for (let x = -gap + 3; x < gap - 2; x += 4) {
        path(ctx, [project([x,-18]),project([x,18])], null, palette.support, 1.2, false);
      }
    }
    for (const shape of slices(z,flat)) {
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
    const { flat, brim, supports, progress, count, angle, pitch, view } = settings;
    gridBackground(ctx,w,h);
    if (view === "layer") {
      crossSection(ctx,w,h,settings);
      return;
    }

    const full = flat ? 42 : 61;
    const height = full * progress;
    const secondColour = z => settings.swapAt !== undefined && z / full >= settings.swapAt;
    const scale = Math.min(w / 128, h / 105) * (settings.hero ? 1.06 : 1);
    const c = Math.cos(angle), s = Math.sin(angle);
    const vertical = Math.cos(pitch), floor = Math.sin(pitch);
    const project = ([x,y,z]) => [w / 2 + scale * (x*c - y*s), h*.68 + scale * ((x*s + y*c)*floor - z*vertical)];
    const depth = ([x,y,z]) => (x*s + y*c)*vertical + z*floor;
    const plane = box(-56,56,-43,43);
    path(ctx, atZ(plane,-1.5).map(project), "#27172f", "#9c73b3", 1);
    for (let x=-56; x<=56; x+=8) path(ctx, [[x,-43,-1.46],[x,43,-1.46]].map(project), null, "#674777", .74, false);
    for (let y=-43; y<=43; y+=8) path(ctx, [[-56,y,-1.46],[56,y,-1.46]].map(project), null, "#674777", .74, false);
    path(ctx, [[-56,43,-1.1],[56,43,-1.1]].map(project), null, "#ec8cc1", 1.1, false);
    path(ctx, [[-56,-43,-1.1],[-56,43,-1.1]].map(project), null, "#cadd8c", 1.1, false);

    if (brim) {
      const rings = flat ? [box(-47,47,-34,34)] : [box(-47,-18,-26,26),box(18,47,-26,26)];
      for (const ring of rings) path(ctx, atZ(ring,0).map(project), "#bfd92645", palette.brim, 1.2);
    }

    const faces = [];
    function add(points, fill, line, width) {
      const average = points.reduce((sum,point) => sum + depth(point),0) / points.length;
      faces.push({points,fill,line,width,average});
    }

    if (supports && !flat) {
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
      const mid = slices((low+high)/2,flat);
      const lower = slices(low + (high-low)*.02,flat);
      const upper = slices(high - (high-low)*.02,flat);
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
          const tone = 63 + brightness * 13 + (index % 3) * 1.2;
          const hue = changed ? 150 : 325;
          add([[...bottom[edge],low],[...bottom[next],low],[...top[next],high],[...top[edge],high]], `hsl(${hue} 77% ${tone}%)`, `hsl(${hue} 63% ${tone-10}%)`, .47);
        });
        if (index === boundaries.length - 2 || merging) {
          add(atZ(top,high), changed ? "#aef9d3" : "#ffadd6", changed ? "#c8ffe3" : "#ffcae5", .7);
        }
      });
    }

    faces.sort((a,b) => a.average - b.average);
    for (const face of faces) path(ctx, face.points.map(project), face.fill,face.line,face.width);
    if (progress >= .999) {
      for (const top of slices(full,flat)) path(ctx, atZ(top,full).map(project), null, secondColour(full) ? "#c8ffe3" : "#ffcee6", .88);
    }
  }

  function orbitView(canvas, rotateButton, render, options = {}) {
    const { yaw = -.39, elevation = .57, resetButton, canDrag = () => true } = options;
    let angle = yaw, pitch = elevation;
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
    resetButton?.addEventListener("click", () => { angle = yaw; pitch = elevation; draw(); });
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

  function printer(canvas, model) {
    canvasView(canvas,(ctx,w,h) => {
      const scale = Math.min((w-10)/192,(h-8)/158);
      ctx.translate(w / 2 - 96 * scale + (w > 190 ? 8 : 0), h / 2 - 77 * scale + 5);
      ctx.scale(scale,scale);
      const body = "#32263f", dark = "#21172b", rail = "#52455f", highlight = "#857294";
      const accent = model === "ke" ? "#8ae1f0" : model === "s1" ? "#f9a1ce" : "#ddef90";
      const line = (points,color,width) => path(ctx,points,null,color,width,false);
      const face = (points,color) => path(ctx,points,color,dark,1.2);
      function beam(points,width=7) {
        line(points,dark,width + 2);
        line(points,body,width);
        line(points,highlight,.68);
      }
      function display(x,y,screen,knob) {
        face([[x,y],[x+28,y-4],[x+31,y+13],[x+4,y+17]],body);
        face([[x+3,y+2],[x+knob,y-1],[x+knob+2,y+9],[x+5,y+12]],screen);
        line([[x+7,y+5],[x+15,y+4]],"#e3f7ff",.8);
        if (knob < 24) {
          ctx.beginPath();ctx.arc(x+26,y+7,2.6,0,Math.PI*2);ctx.fillStyle=highlight;ctx.fill();
        }
      }
      function bed(y) {
        face([[46,y+6],[126,y-7],[152,y+15],[65,y+32]],rail);
        face([[46,y+1],[126,y-12],[152,y+10],[65,y+27]],"#51425f");
        for (let i=0;i<4;i++) line([[51+i*5,y+4+i*6],[132+i*6,y-10+i*6]],"#a58db0",.5);
        line([[65,y+27],[152,y+10]],accent,1.15);
      }
      face([[19,134],[129,113],[177,132],[66,154]],"#3b24582b");
      if (model === "e5") {
        const bl=[37,124], br=[125,137], fr=[159,116], fl=[71,103];
        beam([bl,br,fr,fl,bl]);
        beam([fl,[71,21],[159,35],fr]);
        beam([bl,[37,41],[125,54],br]);
        bed(86);
        beam([[37,41],[71,21],[159,35],[125,54],[37,41]],7);
        beam([[52,45],[141,60]],5);
        face([[89,47],[102,49],[102,62],[90,60]],rail);
        line([[94,61],[95,68]],"#cfa263",2);
        line([[148,30],[146,20],[128,23],[97,48]],highlight,1.6);
        display(130,119,"#6f9cdc",18);
      } else {
        face([[37,112],[113,96],[153,118],[68,137]],rail);
        face([[37,112],[68,137],[68,148],[37,123]],dark);
        face([[68,137],[153,118],[153,130],[68,148]],body);
        beam([[49,112],[49,34],[132,18],[132,104]],9);
        line([[53,109],[53,35]],"#a58bad",1.3);
        line([[128,103],[128,21]],"#a58bad",1.3);
        beam([[49,65],[132,49]],7);
        face([[86,54],[111,49],[111,69],[87,74]],body);
        face([[88,56],[103,53],[103,68],[88,70]],rail);
        ctx.beginPath();ctx.arc(96,62,5,0,Math.PI*2);ctx.fillStyle=dark;ctx.fill();
        line([[95,74],[95,79]],"#d9a46f",2.5);
        line([[105,52],[120,28],[117,13],[106,9]],highlight,1.6);
        line([[106,14],[106,7],[121,4]],dark,3.1);
        ctx.beginPath();ctx.ellipse(120,9,9,6,.2,0,Math.PI*2);ctx.fillStyle=body;ctx.fill();ctx.strokeStyle=highlight;ctx.stroke();
        bed(99);
        display(143,105,accent,model === "ke" ? 24 : 18);
        line([[75,142],[84,140]],accent,1);
      }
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

  return { interactiveArch, previewArch, orbitView, gridBackground, path, label, printer, media, sampleLayer };
})();
