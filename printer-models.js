"use strict";

const PrinterModels = (() => {
  const {orbitView,canvasView}=PrintArt;

  function render(canvas,ctx,w,h,key,part,yaw,elevation,thumbnail) {
    canvas.dataset.renderer=PrinterStudio.draw(ctx,w,h,key,part,yaw,elevation,thumbnail);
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
