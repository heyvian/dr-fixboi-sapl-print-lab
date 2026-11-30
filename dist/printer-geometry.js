"use strict";

const PrinterGeometry = (() => {
  const T = THREE;
  const { PI, sin, cos } = Math;
  const material = (color, roughness = .54, metalness = 0) => new T.MeshStandardMaterial({color, roughness, metalness});
  const m = {
    black:material(0x252530,.62),
    frame:material(0x353641,.48),
    dark:material(0x11121b,.67),
    panel:material(0x3b3d46,.54),
    edge:material(0x565864,.48,.15),
    metal:material(0x9e9da4,.33,.42),
    steel:material(0xc0c4ce,.32,.5),
    glass:material(0x101823,.27,.14),
    plate:material(0x434044,.82),
    sheetEdge:material(0x8e8586,.44,.25),
    bronze:material(0xc18f56,.35,.39),
    red:material(0xa12e40,.45,.18),
    green:material(0xe5fa83,.55),
    tube:material(0x9dbae9,.45),
    spool:material(0x363640,.56),
    spoolLip:material(0x535360,.47)
  };
  const geometry = new Map();

  function cached(key, make) {
    if (!geometry.has(key)) geometry.set(key, make());
    return geometry.get(key);
  }

  function piece(parent, geo, finish, x, y, z) {
    const part = new T.Mesh(geo,finish);
    part.position.set(x,y,z);
    part.castShadow = true;
    part.receiveShadow = true;
    parent.add(part);
    return part;
  }

  function group(parent,x=0,y=0,z=0) {
    const g = new T.Group();
    g.position.set(x,y,z);
    parent.add(g);
    return g;
  }

  function box(parent,x,y,z,w,h,d,finish=m.frame,bevel=0) {
    const geo = cached(["box",w,h,d,bevel].join(","),() => {
      const b = Math.min(bevel,w/4,h/4,d/4);
      if (!b) return new T.BoxGeometry(w,h,d);
      const X = w/2-b, Y = h/2-b;
      const shape = new T.Shape();
      shape.moveTo(-X,-Y); shape.lineTo(X,-Y); shape.lineTo(X,Y); shape.lineTo(-X,Y); shape.closePath();
      const result = new T.ExtrudeGeometry(shape,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:3,steps:1});
      result.center();
      return result;
    });
    return piece(parent,geo,finish,x,y,z);
  }

  function cylinder(parent,x,y,z,r,length,finish=m.frame,axis="y",sides=28,r2=r) {
    const geo = cached(["round",r,r2,length,sides].join(","),() => new T.CylinderGeometry(r2,r,length,sides));
    const mesh = piece(parent,geo,finish,x,y,z);
    if (axis === "z") mesh.rotation.x = PI/2;
    if (axis === "x") mesh.rotation.z = PI/2;
    return mesh;
  }

  function ring(parent,x,y,z,r,t,finish=m.edge,axis="z") {
    const geo = cached(["ring",r,t].join(","),() => new T.TorusGeometry(r,t,6,36));
    const mesh = piece(parent,geo,finish,x,y,z);
    if (axis === "y") mesh.rotation.x = PI/2;
    if (axis === "x") mesh.rotation.y = PI/2;
    return mesh;
  }

  function screw(parent,x,y,z,axis="z",size=.9) {
    cylinder(parent,x,y,z,size,.55,m.metal,axis,16);
    const bar = box(parent,x,y,z,size*.98,.15,.09,m.dark);
    if (axis === "y") { bar.rotation.x = PI/2; bar.position.y += .32; }
    else if (axis === "x") { bar.rotation.y = PI/2; bar.position.x += .32; }
    else bar.position.z += .32;
  }

  function cable(parent,points,r,finish) {
    const curve = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    return piece(parent,new T.TubeGeometry(curve,32,r,7,false),finish,0,0,0);
  }

  function extrusion(parent,x,y,z,length,axis,thickness=8,slots=1) {
    const p = {x,y,z};
    const dims = {x:thickness,y:thickness,z:thickness};
    dims[axis] = length;
    box(parent,...Object.values(p),dims.x,dims.y,dims.z,m.frame,.55);
    const [a,b] = ["x","y","z"].filter(side=>side!==axis);
    for (let slot=0;slot<slots;slot++) {
      const offset = (slot-(slots-1)/2)*2.5;
      for (const sign of [-1,1]) {
        for (const [face,along] of [[a,b],[b,a]]) {
          const at = {...p,[face]:p[face]+sign*(thickness/2+.025),[along]:p[along]+offset};
          const groove = {...dims,[axis]:length-2.2,[face]:.08,[along]:1.05};
          box(parent,at.x,at.y,at.z,groove.x,groove.y,groove.z,m.dark);
        }
      }
    }
  }

  function annulus(parent,x,y,z,r,inner,depth,finish) {
    const geo = cached(["annulus",r,inner,depth].join(","),() => {
      const shape = new T.Shape();
      const hole = new T.Shape();
      shape.absarc(0,0,r,0,2*PI,false);
      hole.absarc(0,0,inner,0,2*PI,true);
      shape.holes.push(hole);
      const result = new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:40});
      result.translate(0,0,-depth/2);
      return result;
    });
    return piece(parent,geo,finish,x,y,z);
  }

  function spool(parent,x,y,z,colour,axis="z",radius=23) {
    const g = group(parent,x,y,z);
    if (axis==="x") g.rotation.y=PI/2;
    const width=18.5;
    const fill = material(colour,.66);
    const ridge = material(new T.Color(colour).multiplyScalar(.87),.65);
    const flange = cached("spool-"+radius,() => {
      const shape = new T.Shape();
      shape.absarc(0,0,radius,0,2*PI,false);
      const cut = (x,y,r) => {
        const hole = new T.Shape();
        hole.absarc(x,y,r,0,2*PI,true);
        shape.holes.push(hole);
      };
      cut(0,0,5.2);
      for (let i=0;i<5;i++) {
        const a = i*2*PI/5+PI/2;
        cut(cos(a)*radius*.62,sin(a)*radius*.62,radius*.235);
      }
      return new T.ExtrudeGeometry(shape,{depth:1.2,bevelEnabled:true,bevelThickness:.27,bevelSize:.27,bevelSegments:2,curveSegments:18});
    });
    for (const side of [-1,1]) {
      const z = side*(width/2+1);
      piece(g,flange,m.spool,0,0,z-.6);
      ring(g,0,0,z+side*.78,radius-.64,.46,m.spoolLip);
      ring(g,0,0,z+side*.78,6.0,.51,m.spoolLip);
    }
    annulus(g,0,0,0,radius-3.55,7.4,width,fill);
    for (let i=0;i<28;i++) {
      ring(g,0,0,-8.75+i*.66,radius-3.45,.17,i%5===0 ? fill : ridge);
    }
    annulus(g,0,0,0,4.48,3.54,width+9,m.dark);
    ring(g,0,0,width/2+4.1,4.08,.48,m.edge);
  }

  function fan(parent,x,y,z,r,axis="z") {
    const g = group(parent,x,y,z);
    if (axis==="x") g.rotation.y=PI/2;
    cylinder(g,0,0,0,r,.8,m.dark,"z");
    ring(g,0,0,.5,r-.37,.46,m.edge);
    for (let i=0;i<7;i++) {
      const a=i*2*PI/7;
      const blade=box(g,cos(a)*r*.48,sin(a)*r*.48,.43,r*.62,.78,.2,m.frame,.08);
      blade.rotation.z=a+.31;
    }
    cylinder(g,0,0,.65,r*.26,.63,m.edge,"z");
  }

  function wheel(parent,x,y,z,r=7) {
    cylinder(parent,x,y,z,r,2.9,m.dark);
    for (let i=0;i<14;i++) {
      const a=i*2*PI/14;
      const groove=box(parent,x+cos(a)*r,y,z+sin(a)*r,1.45,2.65,.85,m.edge);
      groove.rotation.y=-a;
    }
  }

  function plate(parent,y,{springs=false,width=100,depth=100}={}) {
    box(parent,0,y-1,1,width,1.6,depth,m.sheetEdge,.34);
    box(parent,0,y+.04,1,width+.15,.64,depth+.15,m.plate,.19);
    for (const x of [-width/2+5,width/2-5]) {
      box(parent,x,y+.40,1,.2,.08,depth-8,m.edge);
    }
    for (const z of [5-depth/2,depth/2-3]) box(parent,0,y+.4,z,width-10,.08,.2,m.edge);
    box(parent,0,y-.04,depth/2+3,15,1.35,3.5,m.black,.28);
    for (const x of [-35,35]) for (const z of [-32,34]) {
      cylinder(parent,x,y-4.7,z,.76,8,m.steel);
      if (springs) {
        for (let turn=0;turn<6;turn++) ring(parent,x,y-2.3-turn*.81,z,1.75,.27,m.sheetEdge,"y");
        wheel(parent,x,y-8.15,z);
      } else cylinder(parent,x,y-3.75,z,2,4.9,m.frame);
    }
  }

  function motor(parent,x,y,z,size=11) {
    box(parent,x,y,z,size,size,10,m.dark,.45);
    box(parent,x,y,z+5.1,size-1.1,size-1.1,.65,m.edge,.12);
    for (const dx of [-1,1]) for (const dy of [-1,1]) screw(parent,x+dx*(size/2-1.6),y+dy*(size/2-1.6),z+5.6,"z",.46);
  }

  function beltDrive(parent,x,y,z,radius=3) {
    cylinder(parent,x,y,z,radius,1.45,m.dark,"z");
    ring(parent,x,y,z+.74,radius-.45,.24,m.edge);
    cylinder(parent,x,y,z+.73,.74,1.7,m.metal,"z");
  }

  function nozzle(parent,x,y,z) {
    box(parent,x,y+2.7,z,6,4.2,6.5,m.black,.5);
    cylinder(parent,x,y-.4,z,2.3,2.1,m.bronze,"y",6);
    cylinder(parent,x,y-2,z,.39,1.8,m.bronze,"y",16,1.57);
  }

  function displayGraphic(style) {
    const canvas = document.createElement("canvas");
    canvas.width=192;
    canvas.height=128;
    const ctx=canvas.getContext("2d");
    const mono = style==="e5";
    ctx.fillStyle=mono ? "#2d528e" : "#152635";
    ctx.fillRect(0,0,192,128);
    ctx.fillStyle=mono ? "#d5e5fc" : "#8aaaef";
    ctx.font="bold 15px monospace";
    ctx.fillText(mono ? "ENDER-5 PRO" : "PRINT",14,24);
    ctx.lineWidth=2;
    if (mono) {
      ctx.fillText("NOZZLE    BED",14,51);
      ctx.fillText("  24       22",14,72);
      ctx.fillText("READY",14,111);
    } else {
      ctx.strokeStyle=style==="ke" ? "#76dddb" : "#c2a2ed";
      ctx.strokeRect(14,35,164,59);
      ctx.beginPath();
      for (const [i,y] of [82,79,82,65,68,54,55,45,54].entries()) {
        const x=22+i*18;
        if (i) ctx.lineTo(x,y); else ctx.moveTo(x,y);
      }
      ctx.stroke();
      for (let i=0;i<4;i++) ctx.fillRect(24+i*46,107,13,4);
    }
    const map = new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    return new T.MeshBasicMaterial({map});
  }

  function controls(parent,key,x,y,z) {
    const ke=key==="ke", s1=key==="s1", e5=key==="e5";
    const mount=group(parent,x,y,z);
    mount.rotation.x=ke ? -PI*.31 : -PI*.24;
    const w=ke ? 25 : e5 ? 37 : 32;
    const h=ke ? 39 : 22;
    box(mount,0,0,0,w,h,5.5,m.black,1.8);
    box(mount,ke ? 0 : -2,0,2.91,w-(ke ? 4.6 : 10),h-4.4,.28,m.glass,.14);
    piece(mount,new T.PlaneGeometry(w-(ke ? 6.4 : 11.3),h-6.8),displayGraphic(key),ke ? 0 : -2,0,3.16);
    if (e5 || s1) {
      cylinder(mount,w/2-4,0,3.65,2.9,2.9,m.edge,"z",24);
      ring(mount,w/2-4,0,5.03,2.2,.18,m.metal);
    }
    if (ke) {
      for (const pos of [-5.5,4.7]) {
        box(mount,w/2+.025,pos,0,.13,5.85,2.95,m.metal);
        box(mount,w/2+.116,pos,0,.09,4.7,2.13,m.dark);
        box(mount,w/2+.18,pos,.22,.05,3.54,.31,m.edge);
      }
    }
    const toWorld = (a,b,c) => mount.localToWorld(new T.Vector3(a,b,c)).toArray();
    return { screen:toWorld(0,0,3.3), slot:ke ? toWorld(w/2+.35,0,0) : null };
  }

  function cardPort(parent,x,y,z,width) {
    box(parent,x,y,z,width+1.4,2.42,.43,m.edge,.16);
    box(parent,x,y,z+.27,width,1.38,.14,m.dark,.065);
    const USB=x+width/2+4;
    box(parent,USB,y,z,3.9,1.95,.43,m.metal,.15);
    box(parent,USB,y,z+.31,2.91,.91,.12,m.dark);
    return [x,y,z+.65];
  }

  function aluminumUprights(parent,top,isKE) {
    const upright=top-15;
    for (const x of [-54,54]) {
      if (isKE) {
        box(parent,x,upright/2+11,-20,12.7,upright,8.55,m.panel,1);
        box(parent,x+(x<0?3:-3),upright/2+11,-15.72,1.1,upright-8,.2,m.black);
      } else {
        extrusion(parent,x,upright/2+11,-20,upright,"y",12,2);
      }
      for (const y of [22,31,top-8]) screw(parent,x,y,-15.28,"z",.85);
      motor(parent,x,20,-28,10);
      cylinder(parent,x+(x<0?6:-6),(top+24)/2,-27,.95,top-24,m.steel);
      cylinder(parent,x+(x<0?6:-6),29,-27,2.2,6,m.edge);
    }
    if (isKE) {
      box(parent,0,top,-20,119,8.7,9.75,m.frame,1.8);
    } else {
      extrusion(parent,0,top,-20,119,"x",8.7,2);
      for (const x of [-53,53]) {
        cylinder(parent,x,top+1,-27,2.6,3,m.edge);
        box(parent,x,top+.6,-20,11,3,11,m.black,.4);
      }
      box(parent,0,top+1.9,-28,103,1.5,.95,m.dark);
    }
  }

  function topSpool(parent,key,top) {
    const ke=key==="ke";
    const x=ke ? 0 : -9;
    const height=ke ? 40 : 31;
    const bracket=group(parent,x,top+4,-21);
    if (!ke) bracket.rotation.x=-PI/9;
    box(bracket,0,0,0,16,4,11,m.frame,.65);
    box(bracket,0,height-1,0,13,5,3.7,m.panel,.48);
    for (const offset of [-5.2,-1.7,1.7,5.2]) box(bracket,offset,height/2,0,1.6,height-5,3.5,m.panel,.28);
    box(bracket,0,4,0,13,5.3,3.6,m.panel,.45);
    box(bracket,0,height-3,6,8.5,8.5,13,m.panel,1);
    const spoolPos=bracket.localToWorld(new T.Vector3(0,height-3,13)).toArray();
    spool(parent,...spoolPos,ke ? 0xce6b9e : 0xc5a64e,"z",23);
    const sensor=ke ? [15,top+7,-16] : [6,top+2,-14];
    const sensorCase=group(parent,...sensor);
    sensorCase.rotation.z=.33;
    box(sensorCase,0,0,0,8.5,9,6,m.black,1);
    screw(sensorCase,-2.3,2,3.13,"z",.49);
    box(sensorCase,1.4,-.4,3.13,1.2,.55,.12,m.green);
    cable(parent,[[sensor[0],sensor[1]-3,sensor[2]-2],[14,top-4,-25],[-4,top-7,-29]],.61,m.dark);
    return {spool:spoolPos,sensor};
  }

  function bedslinger(key) {
    const ke=key==="ke", root=new T.Group();
    const top=156, y=91;
    box(root,0,8,0,132,13,122,m.black,2.7);
    box(root,0,13.5,0,130,4.6,120,m.panel,1.7);
    box(root,0,7.5,60.8,130,9.3,1.55,m.frame,.75);
    for (const x of [-55,55]) for (const z of [-49,49]) {
      box(root,x,1.3,z,15,2.6,11,m.dark,.5);
    }
    const frontRight=controls(root,key,79,12.5,51);
    const slot=ke ? frontRight.slot : cardPort(root,-47,8.7,62.4,12.5);
    if (!ke) {
      box(root,34,7.7,62.03,44,7.1,1.5,m.black,.7);
      box(root,34,7.1,62.88,13,1.9,.48,m.edge,.3);
    }
    for (let i=0;i<7;i++) box(root,-63.7,8,-38+i*3.25,.21,5,1.0,m.dark);
    aluminumUprights(root,top,ke);
    const holder=topSpool(root,key,top);

    for (const x of ke ? [-23,23] : [-12,12]) {
      if (ke) cylinder(root,x,16.9,0,1.45,111,m.steel,"z");
      else extrusion(root,x,17,0,109,"z",6.75,1);
    }
    box(root,0,20,0,75,3.3,65,m.black,.8);
    plate(root,ke ? 25.7 : 30,{springs:!ke});
    cable(root,[[25,19,-52],[30,17,-64],[44,13,-57],[56,12,-38]],1.27,m.dark);

    extrusion(root,0,y,-12,128,"x",8.3,ke ? 1 : 2);
    if (ke) {
      box(root,0,y,-7.55,104,2.1,.92,m.steel);
      for (let x=-48;x<=48;x+=9.6) screw(root,x,y,-7.07,"z",.43);
    }
    motor(root,-61,y,-16,12.15);
    box(root,61,y,-12,7,12,12,m.black,.83);
    beltDrive(root,62,y,-4.7,2.7);
    if (!ke) for (const x of [-49,49]) {
      beltDrive(root,x,y+6,-5.2,3.1);
      beltDrive(root,x,y-6,-5.2,3.1);
    }

    const x=ke ? 5 : -5, z=1;
    if (ke) {
      box(root,x,y-4,z,15,25,14,m.black,1.55);
      box(root,x,y-3,z+7.05,13.6,21,1.5,m.panel,.69);
      box(root,x,y-12.3,z+6.71,12.5,5.4,4.5,m.black,.6);
      for (let i=0;i<5;i++) box(root,x-4.4+i*2.2,y+3.3,z+8.0,.79,6.42,.39,m.dark,.12);
      fan(root,x,y-7.4,z+8.26,3.43);
      fan(root,x+8.2,y-6,z-.12,4.45,"x");
      const sideFan=group(root,x-8.2,y-6,z-.12);
      sideFan.rotation.y=PI;
      fan(sideFan,0,0,0,4.45,"x");
      box(root,x+3.9,y+10,z,4.4,2.7,5.7,m.edge,.53);
    } else {
      box(root,x,y-2,z,15,15,11,m.panel,.85);
      box(root,x-4,y-3,z+6.11,8.7,11.4,6.6,m.black,.76);
      box(root,x+4.7,y-4,z+6.25,8,10.4,5.6,m.edge,.65);
      fan(root,x-4.8,y-3,z+9.55,3.49);
      box(root,x-1.9,y-10,z+6,15,3.65,6.1,m.black,.52);
      box(root,x+7.58,y-13,z+3,4.5,10,4,m.black,.51);
      cylinder(root,x+7.58,y-19,z+4,.7,3,m.steel);
      box(root,x+4,y+7,z,4.9,3.1,7,m.metal,.37);
    }
    const nz=y-(ke?19:16.4);
    nozzle(root,x,nz,z+1);
    cable(root,[[x,y+10,-5],[x-12,y+18,-17],[-42,y+10,-33],[-52,33,-31]],ke ? 1.02 : 1.43,m.dark);
    const inlet=[x-2,y+10,z+.7];
    const route=[[holder.spool[0]+19,holder.spool[1]-6,holder.spool[2]-1],holder.sensor,[x+1,y+29,z+.1],inlet,[x,nz-3,z+1]];
    return {root,route,points:{...holder,screen:frontRight.screen,slot,inlet,nozzle:[x,nz-3,z+1]},frontAngle:ke ? .56 : -.49};
  }

  function ender5() {
    const root=new T.Group();
    const left=-60,right=60,back=-57,front=57,top=158;
    for (const y of [7,top]) {
      for (const z of [back,front]) extrusion(root,0,y,z,128,"x",8.3,2);
      for (const x of [left,right]) extrusion(root,x,y,0,108,"z",8.3,2);
    }
    for (const x of [left,right]) for (const z of [back,front]) {
      extrusion(root,x,82.5,z,143,"y",8.6,2);
      box(root,x,1.7,z,11,3.4,11,m.dark,.5);
      for (const y of [12,153]) {
        box(root,x,y,z+4.52,10,8.8,.7,m.edge,.24);
        screw(root,x-2.25,y,z+5.1,"z",.88);
        screw(root,x+2.25,y,z+5.1,"z",.88);
      }
    }

    box(root,0,14.7,36,111,13,42,m.panel,.59);
    for (const x of [-45,-37,-29,-21,-13,-5]) box(root,x,21.31,34,.8,.15,11,m.dark);
    const slot=cardPort(root,45,16.25,57.35,6.1);
    box(root,-45,16.35,57.35,8,4.1,.45,m.black,.18);
    box(root,-45,16.35,57.63,3.6,2.8,.21,m.red,.22);
    const panel=controls(root,"e5",61,16.8,66);

    motor(root,0,17,-43,13);
    cylinder(root,0,87.5,-45,1.34,124,m.steel);
    for (const x of [-22,22]) {
      cylinder(root,x,88,-45,1.79,124,m.steel);
      box(root,x,70,-45,6.45,7.7,6.49,m.panel,.8);
    }
    box(root,0,69,-28,64,2.8,36,m.frame,.5);
    box(root,0,72.5,0,99,2.04,88,m.black,.37);
    plate(root,75.2,{springs:true,width:100,depth:91});
    cable(root,[[-43,73,-43],[-55,57,-48],[-58,30,-44],[-48,17,-32]],1.15,m.dark);

    const z=-2;
    extrusion(root,0,150,z,122,"x",8.8,2);
    for (const x of [-56,56]) {
      box(root,x,154,z,11,3,15,m.edge,.38);
      for (const limb of [-5,5]) beltDrive(root,x,153,z+limb,2.7);
      motor(root,x,143,-52,11.6);
    }
    cylinder(root,0,145,-51,1.1,118,m.metal,"x");
    box(root,5,141,z+3,16,12,11,m.black,1.2);
    fan(root,5,141,z+8.7,4.49);
    box(root,12,137,z+6,5,6,5,m.frame,.54);
    nozzle(root,5,132,z+3);

    const feeder=[62,116,-56], spoolPos=[77,52,-54];
    box(root,62,108,-56,9.5,12,12,m.dark,.53);
    box(root,64.5,115,-55,12.9,4.32,13,m.red,.49);
    cylinder(root,65,118,-53,2.6,2.75,m.bronze);
    box(root,69,119,-52,6.9,2.3,3.8,m.red,.37);
    box(root,68,49,-55,17,5.5,9,m.panel,.69);
    spool(root,...spoolPos,0x7b8fed,"x",22);
    const tube=[[62,117,-54],[57,158,-52],[35,174,-44],[16,174,-23],[5,154,1]];
    cable(root,tube,1.34,m.tube);
    cable(root,[[4,152,-3],[8,164,-21],[45,160,-42],[56,145,-55]],1.1,m.dark);
    const route=[[77,72,-61],[70,91,-60],feeder,...tube.slice(1),[5,129,1]];
    return {root,route,points:{spool:spoolPos,screen:panel.screen,slot,inlet:feeder,
      nozzle:[5,129,1],tube:[35,174,-44]},frontAngle:.55};
  }

  function centauriCarbon(combo) {
    const root=new T.Group();
    const trim=material(0x777885,.46,.18), screen=material(0x263c4b,.38);
    const hood=material(0x282a34,.30,.12);
    box(root,0,10,0,111,20,106,m.panel,2);
    box(root,0,72,-51,108,114,3,m.dark,.4);
    for (const x of [-54,54]) {
      box(root,x,70,0,3.4,113,104,m.panel,.6);
      box(root,x,70,52,5.5,117,6,trim,.8);
    }
    box(root,0,124,0,111,8,107,trim,1.25);
    box(root,0,14,52,105,14,5,trim,.7);
    box(root,39,13,57,29,17,5,m.black,1).rotation.x=-.42;
    box(root,39,13.8,60,23,12,.9,screen,.6).rotation.x=-.42;
    box(root,38,14.5,60.7,11,5,.7,m.green,.38).rotation.x=-.42;
    box(root,47,60,54,4,19,3,m.edge,.8);
    plate(root,34,{width:85,depth:83});
    box(root,3,37,11,28,2,27,m.green,.3);
    for (const x of [-41,41]) cylinder(root,x,75,-25,1.12,94,m.steel);
    box(root,0,100,-8,92,6,11,m.steel,.4);
    box(root,19,97,1,17,21,15,m.panel,1.28);
    fan(root,19,99,8.9,4.05);
    nozzle(root,19,83,3);
    if (combo) {
      const top=group(root,0,148,-12);
      box(top,0,0,0,99,41,77,hood,2.8);
      box(top,0,22,-2,95,4,73,m.edge,1.1);
      box(root,57,142,-20,10,16,31,m.dark,1.1);
      for (const [index,[y,z]] of [[49,32],[91,32],[49,-16],[91,-16]].entries()) {
        const colours=[0x74dfcf,0xeb8fc4,0x5288d5,0x9a78e1];
        spool(root,64,y,z,colours[index],"x",17.5);
      }
      for (const z of [-30,-21,-12,-3]) cable(root,[[59,145,z],[39,166,z],[19,157,-7],[19,107,-5]],.6,m.tube);
    } else {
      box(root,0,131,0,104,5,99,hood,1.1);
      spool(root,64,76,2,0x74dfcf,"x",19);
      cable(root,[[61,90,2],[62,131,-21],[36,143,-30],[19,107,-4]],.85,m.tube);
    }
    return {root,points:{}};
  }

  function buyerModel(key) {
    const root=new T.Group();
    const bamboo=key==="a1-mini" || key==="h2d";
    const compact=key==="a1-mini" || key==="mini-plus";
    const orange=material(0xe87339), ivory=material(0xd4dade), mint=material(0x83dfbb), trim=bamboo ? ivory : orange;
    const printHead=(parent,x,y,z,w,body,extra=0)=>{
      box(parent,x,y,z,w,16,14,body,1.4);
      fan(parent,x,y,z+7.38,4.15);
      nozzle(parent,x-extra,y-9,z+1);
      if (extra) nozzle(parent,x+extra,y-9,z+1);
    };

    if (compact) {
      const column=bamboo ? -43 : 43;
      box(root,0,6,0,95,12,91,bamboo ? ivory : m.black,2.1);
      for(const x of [-28,28]) cylinder(root,x,13,0,1.7,76,m.steel,"z");
      plate(root,19,{width:74,depth:74});
      box(root,column,62,-34,13,106,16,bamboo ? ivory : m.frame,1.2);
      cylinder(root,column-5,64,-26,1.1,92,m.steel);
      box(root,0,75,-31,88,9,12,bamboo ? ivory : m.black,.7);
      cylinder(root,0,75,-24,1.05,80,m.steel,"x");
      box(root,-column,75,-31,8,10,12,trim,.65);
      printHead(root,-6,74,-22,17,trim);
      spool(root,-column*.93,48,-40,bamboo ? 0x70d1ab : 0xbe78e9,"z",17);
      if (bamboo) {
        cable(root,[[-column*.93,59,-39],[-column*.8,111,-25],[0,108,-19],[-6,84,-20]],.9,m.tube);
      } else {
        box(root,column,62,-24,7,13,7,orange,.65);
        cable(root,[[column,68,-22],[32,107,-17],[3,102,-18],[-6,84,-20]],1,m.tube);
      }
      box(root,-column*.7,12,45,26,16,7,trim,1).rotation.x=-.30;
      box(root,-column*.7,13,49,20,10,.9,m.glass,.6).rotation.x=-.30;
      box(root,0,21,2,30,2,29,mint,.2);
    } else {
      const wide=bamboo ? 122 : 132, tall=145, side=wide/2-5;
      box(root,0,7,0,wide,14,112,bamboo ? m.panel : orange,1.4);
      for (const x of [-side,side]) {
        for(const z of [-51,51]) box(root,x,tall/2,z,8,tall,8,bamboo ? m.panel : m.frame,1);
        box(root,x,tall-5,0,10,10,108,trim,1);
      }
      for(const z of [-51,51]) box(root,0,tall-5,z,wide,10,10,trim,1);
      box(root,0,70,-51.2,wide-12,127,3,bamboo ? m.panel : m.dark,1);
      plate(root,47,{width:100,depth:86});
      box(root,0,50,10,37,2,31,mint,.2);
      box(root,0,111,-6,wide-15,6,12,m.edge,.5);
      printHead(root,1,108,5,bamboo ? 24 : 17,bamboo ? ivory : orange,bamboo ? 4 : 0);
      if (bamboo) {
        box(root,side+3,73,0,2.8,132,104,m.glass,1);
        box(root,-side-3,73,0,2.8,132,104,m.glass,1);
        box(root,0,tall-4,0,wide-10,2,99,m.glass,.65);
        box(root,-side+6,119,57.4,3.2,13,2,m.steel,.35);
        box(root,side-20,128,57,28,13,4,m.glass,.6);
        box(root,side-20,129,59.4,21,7,.4,mint,.3);
      } else {
        for(let i=0;i<4;i++) printHead(root,-39+i*25,122,-37,15,orange);
        spool(root,side+16,81,-11,0x845cce,"x",18);
        spool(root,-side-16,76,-11,0x43b995,"x",18);
        box(root,side-18,16,58,32,15,7,orange,1).rotation.x=-.35;
        box(root,side-18,16,62,23,8,.6,m.glass,.45).rotation.x=-.35;
      }
    }
    return {root,points:{}};
  }

  function make(key) {
    if (key==="e5") return ender5();
    if (key==="ke" || key==="s1") return bedslinger(key);
    if (key==="centauri-carbon-2" || key==="centauri-carbon-2-combo") return centauriCarbon(key.endsWith("-combo"));
    return buyerModel(key);
  }

  return {make};
})();
