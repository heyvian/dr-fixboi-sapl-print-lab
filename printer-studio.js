"use strict";

const PrinterStudio = (() => {
  const T=THREE;
  const {path,label}=PrintArt;
  const cache=new Map();
  let renderer;
  let width=0;
  let height=0;

  function getRenderer() {
    if (renderer !== undefined) return renderer;
    renderer=null;
    if (!window.WebGL2RenderingContext) return null;
    const canvas=document.createElement("canvas");
    const context=canvas.getContext("webgl2",{alpha:true,antialias:true,preserveDrawingBuffer:true});
    if (!context) return null;
    try {
      renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
      renderer.setClearColor(0x000000,0);
      renderer.shadowMap.enabled=true;
      renderer.shadowMap.type=T.PCFShadowMap;
      renderer.shadowMap.autoUpdate=false;
    } catch {
      renderer=null;
    }
    return renderer;
  }

  function lighting(scene) {
    scene.add(new T.HemisphereLight(0xe9e7ff,0x82809a,2.0));
    const key=new T.DirectionalLight(0xfff6ed,3.55);
    key.position.set(-146,272,183);
    key.target.position.set(0,60,0);
    key.castShadow=true;
    key.shadow.mapSize.set(1024,1024);
    Object.assign(key.shadow.camera,{left:-153,right:153,top:153,bottom:-153,near:20,far:673});
    key.shadow.normalBias=.48;
    key.shadow.bias=-.00012;
    scene.add(key,key.target);
    const rim=new T.DirectionalLight(0xd3dfff,2.45);
    rim.position.set(89,170,-163);
    scene.add(rim);
    const fill=new T.DirectionalLight(0xffffff,.55);
    fill.position.set(130,40,130);
    scene.add(fill);
  }

  function setup(key) {
    if (cache.has(key)) return cache.get(key);
    const model=PrinterGeometry.make(key);
    const scene=new T.Scene();
    scene.add(model.root);
    lighting(scene);
    const base=new T.Mesh(new T.PlaneGeometry(440,440),new T.ShadowMaterial({opacity:.30}));
    base.rotation.x=-Math.PI/2;
    base.position.y=-.12;
    base.receiveShadow=true;
    scene.add(base);

    const filament=new T.Group();
    if (model.route) {
      const routeCurve=new T.CatmullRomCurve3(model.route.map(point=>new T.Vector3(...point)));
      filament.add(new T.Mesh(new T.TubeGeometry(routeCurve,49,.49,6,false),new T.MeshBasicMaterial({color:0xd6f77e})));
    }
    filament.visible=false;
    scene.add(filament);

    const bounds=new T.Box3().setFromObject(model.root);
    const center=bounds.getCenter(new T.Vector3());
    const size=bounds.getSize(new T.Vector3());
    const camera=new T.OrthographicCamera(-100,100,100,-100,1,1200);
    const ready={...model,scene,filament,bounds,camera,center,size};
    cache.set(key,ready);
    return ready;
  }

  function stage(ctx,w,h) {
    const gradient=ctx.createRadialGradient(w*.44,h*.33,6,w*.49,h*.48,Math.max(w,h)*.67);
    gradient.addColorStop(0,"#f8f6fc");
    gradient.addColorStop(.6,"#e8e1f1");
    gradient.addColorStop(1,"#d5c9e5");
    ctx.fillStyle=gradient;
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle="#65557a2a";
    for (let x=9;x<w;x+=16) for(let y=10;y<h;y+=16) ctx.fillRect(x,y,1,1);
  }

  function aim(view,w,h,angle,pitch,detail,thumbnail) {
    const {camera,size,center,points}=view;
    const target=detail ? new T.Vector3(...points.slot) : center.clone();
    if (detail) target.y+=15;
    const away=new T.Vector3(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch));
    const scale=detail ? Math.max(106,126*h/w) : Math.max(size.y+Math.hypot(size.x,size.z)*.25,Math.hypot(size.x,size.z)*h/w)*(thumbnail ? .99 : 1.12);
    const half=scale/2;
    const wide=half*w/h;
    Object.assign(camera,{left:-wide,right:wide,top:half,bottom:-half});
    camera.position.copy(target).addScaledVector(away,550);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  function marker(ctx,w,h,point,camera,key,isPort) {
    const projected=new T.Vector3(...point).project(camera);
    const x=(projected.x+1)*w/2,y=(1-projected.y)*h/2;
    if (x<12 || x>w-12 || y<14 || y>h-14) return;
    ctx.beginPath();
    ctx.arc(x,y,isPort?11:8,0,2*Math.PI);
    ctx.fillStyle="#301c44b9";
    ctx.fill();
    ctx.strokeStyle="#edfcab";
    ctx.lineWidth=2.8;
    ctx.stroke();
    if (isPort) {
      const left=x>w*.54;
      const endX=left ? Math.max(12,x-90) : Math.min(w-66,x+42);
      const startX=x+(left ? -11 : 11);
      const endY=Math.max(20,y-26);
      path(ctx,[[startX,y],[endX+(left?45:0),endY],[endX+(left?32:10),endY]],null,"#38254e",1.9,false);
      ctx.fillStyle="#38254e";
      ctx.fillRect(endX,endY-9,53,19);
      label(ctx,key==="ke" ? "USB-A" : key==="s1" ? "SD SLOT" : "TF SLOT",endX+5,endY+4,"#f1f9d3",9);
    }
    ctx.beginPath();
    ctx.arc(x,y,2.2,0,2*Math.PI);
    ctx.fillStyle="#edfcab";
    ctx.fill();
  }

  function ground(ctx,w,h,view) {
    const p=new T.Vector3(0,0,0).project(view.camera);
    const x=(p.x+1)*w/2,y=(1-p.y)*h/2;
    const radius=Math.min(w*.31,h*.4);
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(1,.31);
    const gradient=ctx.createRadialGradient(0,0,4,0,0,radius);
    gradient.addColorStop(0,"#31203b55");
    gradient.addColorStop(.70,"#43365328");
    gradient.addColorStop(1,"#43365300");
    ctx.fillStyle=gradient;
    ctx.fillRect(-radius,-radius,2*radius,2*radius);
    ctx.restore();
  }

  function draw(ctx,w,h,key,part,angle,pitch,thumbnail=false) {
    const view=setup(key);
    const slot=part==="slot";
    if (!thumbnail) stage(ctx,w,h);
    aim(view,w,h,angle,pitch,slot,thumbnail);
    view.filament.visible=!thumbnail && !slot;
    const gl=getRenderer();
    if (gl) {
      const ratio=Math.min(window.devicePixelRatio || 1,1.65);
      const newWidth=Math.max(1,Math.round(w*ratio));
      const newHeight=Math.max(1,Math.round(h*ratio));
      if (width!==newWidth || height!==newHeight) {
        width=newWidth;
        height=newHeight;
        gl.setSize(width,height,false);
      }
      gl.shadowMap.needsUpdate=!view.shadowReady;
      gl.render(view.scene,view.camera);
      view.shadowReady=true;
      ctx.drawImage(gl.domElement,0,0,w,h);
    } else {
      ground(ctx,w,h,view);
      PrinterRaster.draw(ctx,w,h,view);
    }
    if (!thumbnail && view.points[part]) marker(ctx,w,h,view.points[part],view.camera,key,slot);
    return gl ? "webgl" : "canvas";
  }

  function angle(key,part) {
    if (key==="ke") return part==="slot" ? .91 : .60;
    if (key==="s1") return -.42;
    if (key==="a1-mini") return -.52;
    return .50;
  }

  return {draw,angle};
})();
