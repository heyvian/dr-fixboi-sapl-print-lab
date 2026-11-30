"use strict";

const PrinterModels = (() => {
  const {path, label, gridBackground, orbitView, canvasView} = PrintArt;
  const shell = [269, 18, 39], frame = [270, 18, 47], bed = [278, 17, 55];
  const metal = [258, 16, 65], cyan = [193, 64, 54], purple = [290, 42, 54], blue = [226, 68, 57];

  function cuboid(faces, x, y, z, width, depth, height, color) {
    const a = [x,y,z], b = [x+width,y,z], c = [x+width,y+depth,z], d = [x,y+depth,z];
    const A = [x,y,z+height], B = [x+width,y,z+height], C = [x+width,y+depth,z+height], D = [x,y+depth,z+height];
    for (const points of [[A,B,C,D],[d,c,b,a],[a,b,B,A],[b,c,C,B],[c,d,D,C],[d,a,A,D]]) {
      faces.push({points,color});
    }
  }

  function cylinder(faces, center, length, radius, axis, color) {
    const ring = end => Array.from({length:20}, (_,i) => {
      const angle = i * Math.PI / 10;
      const coordinates = [radius*Math.cos(angle),radius*Math.sin(angle),length*end];
      const [u,v,w] = coordinates;
      const [x,y,z] = axis === "x" ? [w,u,v] : axis === "y" ? [v,w,u] : [u,v,w];
      return [center[0]+x,center[1]+y,center[2]+z];
    });
    const low = ring(-.5), high = ring(.5);
    faces.push({points:[...low].reverse(),color},{points:high,color});
    low.forEach((point,i) => {
      const n = (i+1)%low.length;
      faces.push({points:[point,low[n],high[n],high[i]],color});
    });
  }

  function makePrinter(key) {
    const faces = [];
    const addBox = (...params) => cuboid(faces,...params);
    const addCylinder = (...params) => cylinder(faces,...params);
    const isCube = key === "e5", isKE = key === "ke";
    const housing = isKE ? cyan : isCube ? blue : purple;

    for (const x of [-56,48]) for (const y of [-51,42]) addBox(x,y,0,10,12,4,shell);
    if (isCube) {
      for (const z of [5,153]) {
        for (const y of [-57,50]) addBox(-63,y,z,126,7,8,frame);
        for (const x of [-63,56]) addBox(x,-50,z,7,100,8,frame);
      }
      for (const x of [-63,56]) for (const y of [-57,50]) addBox(x,y,13,7,7,140,frame);
      addBox(-55,14,7,110,40,18,shell);
      addBox(-49,-44,63,98,88,5,bed);
      addCylinder([0,-47,83],125,2.1,"z",metal);
      for (const x of [-27,27]) addCylinder([x,-45,81],128,1.5,"z",frame);
      addBox(-59,19,146,118,9,7,metal);
      addBox(53,-50,122,16,15,16,shell);
      addBox(66,-46,126,5,9,7,purple);
    } else {
      addBox(-62,-54,4,124,108,17,shell);
      addBox(-44,-54,21,88,108,4,frame);
      addBox(-52,-46,28,104,100,4,bed);
      for (const x of [-61,54]) {
        addBox(x,-18,21,7,10,146,frame);
        addBox(x+9,-11,32,2,2,124,metal);
      }
      addBox(-61,-18,163,122,10,8,frame);
      addBox(-58,-12,113,116,8,7,isKE ? metal : frame);
      addBox(isKE ? -9 : -15,-21,169,11,5,isKE ? 32 : 23,frame);
      addBox(isKE ? -9 : -15,-19,173,11,.15,isKE ? 22 : 13,metal);
    }

    const head = isCube ? [6,24,142] : isKE ? [6,4,107] : [-9,4,106];
    const [hx,hy,hz] = head;
    addBox(hx-9,hy-9,hz-14,18,18,24,frame);
    addBox(hx-7,hy+9,hz-12,14,2,14,shell);
    addCylinder([hx,hy+11,hz-5],1.5,5,"y",shell);
    addCylinder([hx,hy,hz-17],6,2.7,"z",[34,64,59]);
    if (!isCube) addBox(hx+6,hy+2,hz+8,6,6,3,metal);

    const spool = isCube ? [76,-48,55] : [isKE ? -3 : -9,-11,isKE ? 202 : 194];
    const [sx,sy,sz] = spool;
    addCylinder(spool,16,15,"y",[322,61,55]);
    for (const offset of [-9,9]) addCylinder([sx,sy+offset,sz],3.5,20,"y",frame);
    addCylinder([sx,sy+13,sz],9,4.3,"y",metal);

    const sensor = isCube ? null : isKE ? [13,4,169] : [-20,-6,161];
    if (sensor) addBox(sensor[0]-5,sensor[1]-4,sensor[2]-5,10,8,9,shell);
    const display = isCube ? [56,54,18] : [74,38,isKE ? 32 : 24];
    const [dx,dy,dz] = display;
    const screenHeight = isKE ? 33 : 18;
    addBox(dx-13,dy-7,dz-8,28,8,screenHeight+6,shell);
    addBox(dx-10,dy+1,dz-5,isKE ? 22 : 17,1.2,screenHeight,housing);
    if (!isKE) addCylinder([dx+11,dy+2,dz+2],4,3.7,"y",metal);

    const slot = isCube ? [45,55,16] : isKE ? [dx+15,dy,22] : [-46,54,12];
    if (isKE) addBox(slot[0]-.15,slot[1]-2,slot[2]-3,.3,5,6,metal);
    else addBox(slot[0]-(isCube ? 3 : 5.6),slot[1]-.18,slot[2]-.45,isCube ? 6 : 11.2,.33,.9,shell);

    const inlet = isCube ? [64,-45,140] : [hx,hy,hz+12];
    const nozzle = [hx,hy,hz-20];
    const route = isCube
      ? [[sx+9,sy,sz+9],inlet,[57,-42,157],[43,-32,171],[27,-8,176],[hx,hy,hz+19],nozzle]
      : [[sx+13,sy+1,sz-8],sensor,[hx-3,hy+1,hz+24],inlet,nozzle];
    const tube = isCube ? route.slice(1,-1) : [];
    const points = {spool, sensor, inlet, nozzle, screen:display, slot, tube:isCube ? route[3] : null};
    return {faces, route, tube, points, floor:-4, center:isCube ? [6,0,82] : [0,0,106]};
  }

  const models = Object.fromEntries(["ke","s1","e5"].map(key => [key,makePrinter(key)]));

  function drawPrinter(ctx,w,h,angle,pitch,key,part,thumbnail=false) {
    if (!thumbnail) gridBackground(ctx,w,h);
    const model = models[key];
    const scale = Math.min(w/199,h/(key === "e5" ? 225 : 261));
    const c = Math.cos(angle), s = Math.sin(angle), up = Math.cos(pitch), side = Math.sin(pitch);
    const [cx,cy,cz] = model.center;
    const project = ([x,y,z]) => [w*.50 + scale*((x-cx)*c-(y-cy)*s),h*.50 + scale*(((x-cx)*s+(y-cy)*c)*side-(z-cz)*up)];
    const view = [s*up,c*up,side];
    const dot = (a,b) => a.reduce((sum,value,i) => sum + value*b[i],0);
    const z = model.floor;
    path(ctx,[[-88,-72,z],[88,-72,z],[88,72,z],[-88,72,z]].map(project),"#2c1c36","#6d527d");
    for (let x=-70;x<=70;x+=14) path(ctx,[[x,-72,z],[x,72,z]].map(project),null,"#543961",.7,false);
    for (let y=-56;y<=56;y+=14) path(ctx,[[-88,y,z],[88,y,z]].map(project),null,"#543961",.7,false);

    const faces = model.faces.map(face => {
      const [a,b,c] = face.points;
      const u = b.map((v,i) => v-a[i]), v = c.map((v,i) => v-a[i]);
      const normal = [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      const size = Math.hypot(...normal);
      return {face, normal:normal.map(n => n/size), depth:face.points.reduce((sum,p) => sum+dot(p,view),0)/face.points.length};
    }).filter(({normal}) => dot(normal,view) > .0001);
    faces.sort((a,b) => a.depth-b.depth);
    for (const {face,normal} of faces) {
      const [hue,saturation,tone] = face.color;
      const shade = tone + 17*dot(normal,[-.45,-.28,.8]);
      path(ctx,face.points.map(project),`hsl(${hue} ${saturation}% ${shade}%)`,"#23152c",.62);
    }

    ctx.lineJoin = "round";
    if (model.tube.length) path(ctx,model.tube.map(project),null,"#c2b5d3",4,false);
    if (!thumbnail && part !== "slot") {
      const route = model.route.map(project);
      ctx.setLineDash([4,4]);
      path(ctx,route,null,"#291437",4,false);
      path(ctx,route,null,"#e5fa83",2,false);
      ctx.setLineDash([]);
    }

    const pin = model.points[part];
    if (pin) {
      const [x,y] = project(pin);
      ctx.beginPath();
      ctx.arc(x,y,8,0,Math.PI*2);
      ctx.fillStyle="#2c1b39";
      ctx.fill();
      ctx.lineWidth=2.5;
      ctx.strokeStyle="#e5fa83";
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x,y,2.2,0,Math.PI*2);
      ctx.fillStyle="#e5fa83";
      ctx.fill();
    }
    if (!thumbnail) label(ctx,part === "slot" ? "FILE SLOT" : "3D STOCK LAYOUT",12,19,"#e6d4f6");
  }

  function render(canvas,ctx,w,h,key,part,yaw,elevation,thumbnail) {
    const drawn=PrinterStudio.draw(ctx,w,h,key,part,yaw,elevation,thumbnail);
    canvas.dataset.renderer=drawn ? "webgl" : "canvas";
    if (!drawn) drawPrinter(ctx,w,h,yaw,elevation,key,part,thumbnail);
  }

  function attach(canvas,rotate,reset,getState) {
    return orbitView(canvas,rotate,(ctx,w,h,yaw,elevation) => {
      const {key,part}=getState();
      render(canvas,ctx,w,h,key,part,yaw,elevation,false);
    }, {resetButton:reset,getHome:() => {
      const {key,part}=getState();
      return [PrinterStudio.angle(key,part),part === "slot" ? .22 : .40];
    }});
  }

  function thumbnail(canvas,key) {
    canvasView(canvas,(ctx,w,h) => render(canvas,ctx,w,h,key,null,PrinterStudio.angle(key),.37,true));
  }

  return {attach,thumbnail};
})();
