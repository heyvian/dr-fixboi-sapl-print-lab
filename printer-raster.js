"use strict";

const PrinterRaster = (() => {
  const materials=new WeakMap();
  let surface, ctx, imageData, depth;

  function paintFor(material) {
    if (materials.has(material)) return materials.get(material);
    let paint;
    const screen=material.map?.image;
    if (screen) {
      const {width,height}=screen;
      const data=screen.getContext("2d").getImageData(0,0,width,height).data;
      paint={texture:{data,width,height}};
    } else {
      const shade=new Uint8Array(96*3);
      const color=material.color;
      for (let i=0;i<96;i++) {
        const brightness=i/43;
        for (const [n,value] of [color.r,color.g,color.b].entries()) {
          const linear=value*brightness;
          const srgb=linear<.00313 ? linear*12.92 : 1.055*linear**(1/2.4)-.055;
          shade[i*3+n]=Math.min(255,Math.round(srgb*255));
        }
      }
      paint={shade};
    }
    materials.set(material,paint);
    return paint;
  }

  function collect(root) {
    const parts=[];
    root.updateMatrixWorld(true);
    root.traverse(mesh=>{
      if (!mesh.isMesh) return;
      const {position,normal,uv}=mesh.geometry.attributes;
      const at=mesh.matrixWorld.elements;
      const world=new Float32Array(position.count*3);
      const lighting=new Float32Array(position.count);
      for(let i=0;i<position.count;i++){
        const j=i*3;
        const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
        world[j]=at[0]*x+at[4]*y+at[8]*z+at[12];
        world[j+1]=at[1]*x+at[5]*y+at[9]*z+at[13];
        world[j+2]=at[2]*x+at[6]*y+at[10]*z+at[14];
        const u=normal.getX(i),v=normal.getY(i),w=normal.getZ(i);
        const nx=at[0]*u+at[4]*v+at[8]*w;
        const ny=at[1]*u+at[5]*v+at[9]*w;
        const nz=at[2]*u+at[6]*v+at[10]*w;
        const key=Math.max(0,-.46*nx+.70*ny+.55*nz);
        const rim=Math.max(0,.40*nx+.49*ny-.77*nz);
        lighting[i]=Math.min(95,43*(.51+.99*key+.47*rim+.12*Math.max(0,ny)));
      }
      parts.push({world,projected:new Float32Array(world.length),lighting,uv:uv?.array,indices:mesh.geometry.index?.array,paint:paintFor(mesh.material)});
    });
    return parts;
  }

  function fit(width,height) {
    if (!surface) {
      surface=document.createElement("canvas");
      ctx=surface.getContext("2d");
    }
    if (!imageData || imageData.width!==width || imageData.height!==height) {
      surface.width=width;
      surface.height=height;
      imageData=ctx.createImageData(width,height);
      depth=new Float32Array(width*height);
    }
    imageData.data.fill(0);
    depth.fill(Infinity);
  }

  function drawPart(part,m,width,height) {
    const {world,projected,indices,lighting,uv,paint}=part;
    const {data}=imageData, halfW=width*.5, halfH=height*.5;
    for(let i=0;i<world.length;i+=3) {
      const x=world[i],y=world[i+1],z=world[i+2];
      projected[i]=(m[0]*x+m[4]*y+m[8]*z+m[12]+1)*halfW;
      projected[i+1]=(1-m[1]*x-m[5]*y-m[9]*z-m[13])*halfH;
      projected[i+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
    }
    const triangles=indices?.length || projected.length/3;
    for(let i=0;i<triangles;i+=3) {
      const a=indices ? indices[i] : i;
      const b=indices ? indices[i+1] : i+1;
      const c=indices ? indices[i+2] : i+2;
      const j=a*3,k=b*3,l=c*3;
      const ax=projected[j],ay=projected[j+1],az=projected[j+2];
      const bx=projected[k],by=projected[k+1],bz=projected[k+2];
      const cx=projected[l],cy=projected[l+1],cz=projected[l+2];
      const area=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
      if(area>=-.0005) continue;
      const left=Math.max(0,Math.floor(Math.min(ax,bx,cx)));
      const right=Math.min(width-1,Math.ceil(Math.max(ax,bx,cx)));
      const top=Math.max(0,Math.floor(Math.min(ay,by,cy)));
      const bottom=Math.min(height-1,Math.ceil(Math.max(ay,by,cy)));
      const wAx=(by-cy)/area,wAy=(cx-bx)/area,wBx=(cy-ay)/area,wBy=(ax-cx)/area;
      const lightA=lighting[a],lightB=lighting[b],lightC=lighting[c];
      const {texture,shade}=paint;

      for(let y=top;y<=bottom;y++){
        let wa=wAx*(left+.5-cx)+wAy*(y+.5-cy);
        let wb=wBx*(left+.5-cx)+wBy*(y+.5-cy);
        let px=y*width+left;
        for(let x=left;x<=right;x++,px++,wa+=wAx,wb+=wBx){
          const wc=1-wa-wb;
          if(wa<-.00015 || wb<-.00015 || wc<-.00015) continue;
          const z=wa*az+wb*bz+wc*cz;
          if(z>=depth[px]) continue;
          depth[px]=z;
          let colors, offset;
          if(texture){
            const u=wa*uv[a*2]+wb*uv[b*2]+wc*uv[c*2];
            const v=wa*uv[a*2+1]+wb*uv[b*2+1]+wc*uv[c*2+1];
            const tx=Math.min(texture.width-1,Math.max(0,Math.floor(u*texture.width)));
            const ty=Math.min(texture.height-1,Math.max(0,Math.floor((1-v)*texture.height)));
            colors=texture.data;
            offset=(ty*texture.width+tx)*4;
          }else{
            colors=shade;
            offset=(Math.min(95,Math.max(0,Math.round(wa*lightA+wb*lightB+wc*lightC))))*3;
          }
          const dst=px*4;
          data[dst]=colors[offset];
          data[dst+1]=colors[offset+1];
          data[dst+2]=colors[offset+2];
          data[dst+3]=255;
        }
      }
    }
  }

  function draw(target,w,h,view) {
    const ratio=Math.min(Math.max(window.devicePixelRatio || 1,1.18),1.42,750/w,680/h);
    const width=Math.max(1,Math.round(w*ratio)),height=Math.max(1,Math.round(h*ratio));
    fit(width,height);
    if (!view.raster) view.raster={model:collect(view.root),filament:collect(view.filament)};
    const camera=view.camera;
    const matrix=camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).elements;
    for (const part of view.raster.model) drawPart(part,matrix,width,height);
    if(view.filament.visible) for(const part of view.raster.filament) drawPart(part,matrix,width,height);
    ctx.putImageData(imageData,0,0);
    target.drawImage(surface,0,0,w,h);
  }

  return {draw};
})();
