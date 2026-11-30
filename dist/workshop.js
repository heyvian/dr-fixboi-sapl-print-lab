"use strict";

const PrintWorkshop = (() => {
  const spool = ["spool","Spool","Place the spool on its holder so it unwinds freely. Hold the loose end, straighten the first few centimetres, and trim the tip at an angle. Keep it from slipping under another turn."];
  const secure = ["spool","Secure the spool","Pull the loose end back through the filament path. Tuck it into the hole on the spool rim or clip it to keep it from tangling. Load the next spool, or use Cooldown when you’re finished. The nozzle takes time to cool."];
  const filament = {
    ke: {
      sensor:"Built-in runout sensor near the spool. Feed the filament through it on its way to the print head.",
      photo:"https://www.creality.com/products/creality-ender-3-v3-ke",
      load:[
        ["spool","Top-mounted holder",spool[2]],
        ["sensor","Runout sensor","Guide the tip through the small sensor near the top. At the print head, gently press the feed lever and insert the tip far enough for the extruder gears to catch."],
        ["screen","Warm up and feed","On the touchscreen, open Prepare, then Extrude/Retract. Confirm the load temperature shown is suitable for the spool. Tap Extrude. The head heats up before the motor feeds filament."],
        ["nozzle","Check the strand","Look for a steady strand in the new colour. Keep your hands clear of the hot nozzle and use the lab’s approved tool to clear loose plastic. If the motor clicks or nothing comes out, stop and tell staff."]
      ],
      unload:[
        ["screen","Heat for the loaded filament","With the printer idle, open Prepare, then Extrude/Retract. Check the temperature shown against the filament you’re taking out, then tap Retract. Wait for the printer to heat and back the filament out."],
        ["inlet","Lift the filament out","After the motor stops, gently pull the filament upward from the extruder. If it’s still held, press the feed lever. If it won’t move freely when warm, stop and tell staff."],
        secure
      ]
    },
    s1: {
      sensor:"Built-in runout sensor between the spool and the Sprite print head. Thread it before feeding the print head.",
      photo:"https://www.creality.com/products/creality-ender-3-s1-3d-printer",
      load:[
        spool,
        ["sensor","Runout sensor","Thread the cut tip through the filament detector. Guide it straight toward the inlet on the Sprite extruder, the feeder mounted directly on the moving print head."],
        ["screen","Warm the nozzle","Turn and press the screen knob to open Prepare. Use the appropriate preheat for the loaded material. Preheat PLA is the stock shortcut for regular PLA. Wait for the target before pushing the filament through."],
        ["inlet","Feed the Sprite extruder","Press the lever on the Sprite and gently push the filament in. Keep feeding until a steady strand in the new colour comes out below the nozzle, then release the lever. Keep fingers clear of hot metal."]
      ],
      unload:[
        ["screen","Warm the nozzle","With the printer idle, use Prepare and preheat for the filament that’s already inside. Wait for the nozzle to reach the load temperature."],
        ["inlet","Release the lever","Hold the Sprite lever, push the filament in a tiny amount to soften the tip, then withdraw it straight up in one steady motion. Stop if it sticks instead of yanking it."],
        secure
      ]
    },
    e5: {
      sensor:"The stock filament path has no runout sensor. It goes into the frame-mounted feeder and through a Bowden tube. If you see a fitted sensor on the SAPL unit, route the filament through it.",
      photo:"https://www.creality.com/products/ender-5-pro-3d-printer",
      load:[
        spool,
        ["screen","Preheat the nozzle","Press the knob, then turn and press to select Prepare and the preheat for the loaded material. For PLA, some screens offer Preheat PLA End to heat just the nozzle. Wait until it’s up to temperature."],
        ["inlet","Feed the side-mounted extruder","Squeeze the spring lever on the metal feeder fixed to the frame. Feed the filament until you see it moving inside the long Bowden tube. Guide it into the feeder opening if the tip catches at the entry."],
        ["tube","Follow the tube to the nozzle","Keep the lever squeezed and gently feed along the full tube until a steady strand in the new colour comes out. Release the lever. Leave the tube and its fittings in place."]
      ],
      unload:[
        ["screen","Heat the installed filament","With the printer idle, preheat the nozzle for the material that’s already inside. Wait until it reaches temperature before pulling."],
        ["inlet","Release the frame-mounted feeder","Squeeze the feeder lever. Push a little filament forward to soften the tip, then pull steadily back through the Bowden tube and out of the feeder. If it sticks, stop and tell staff. Leave the tube in place."],
        secure
      ]
    }
  };

  const settings = [
    ["temperature","Nozzle and bed temperature","Start with the material preset for the spool, then compare it to the spool’s label. The nozzle melts plastic and the bed helps the first layer stick. For example, 205 °C nozzle and 60 °C bed can suit regular PLA when the spool and profile allow it. Keep the preset’s first-layer values as a starting point.","Material › Printing Temperature / Build Plate Temperature","Filament preset › Edit › Print temperature / Bed temperature"],
    ["height","Layer height","With a 0.4 mm nozzle, 0.20 mm is a good starting point. Try 0.16 mm for smoother slopes or a coarser approved preset if the model needs to print faster. Layer height is the thickness of each printed slice.","Quality › Layer Height","Process › Quality › Layer height"],
    ["infill","Infill and walls","For many display models, about 15% infill is a reasonable starting point. More infill usually uses more time and plastic. Extra walls can do more for a thin or loaded part. Test a small sample for functional parts.","Infill › Infill Density · Walls › Wall Line Count","Process › Strength › Sparse infill density / Wall loops"],
    ["orientation","Orientation","Use a wide base, avoid unsupported islands, and keep the face you care about away from supports. Rotate and re-slice, then inspect layer one and the overhangs.","Rotate › Lay flat or Select face to align","Toolbar › Rotate or Lay on Face"],
    ["supports","Supports","Slice with supports off first. If the preview shows unsupported areas you cannot design or rotate away, turn supports on and inspect exactly where they touch.","Support › Generate Support","Process › Support › Enable support"]
  ];
  const prusaPaths = {
    temperature:"Filament settings › Filament › Nozzle / Bed temperature",
    height:"Print settings › Layers and perimeters › Layer height",
    infill:"Prepare right panel › Perimeters / Infill density",
    orientation:"Top toolbar › Place on face (F) or Rotate (R)",
    supports:"Prepare right panel › Supports › Off / Manual Only / On"
  };

  const loadDescriptions = {
    pull:{
      along:"Pull lengthwise and the force follows continuous strands. This orientation usually holds up better in tension, the kind of force that stretches a part.",
      across:"Pull across the layers and the force tries to separate the joins. Think of pulling apart a stack of cards glued together. A crack can follow one of those joins."
    },
    bend:{
      along:"Push down on this shelf-like part. The top stretches and the bottom gets squeezed. With layers running along the span, continuous strands carry the pull near the fixed end.",
      across:"Give the same part the same downward push. This time the stretched top pulls across the layer joins. A crack can start there and work down the join, snapping the part near the fixed end."
    },
    shear:{
      along:"Shear pushes neighbouring parts past each other, like sliding the top half of a deck of cards sideways. Here the push follows the joins, where printed layers can slide apart.",
      across:"The same sideways push now has to cut across several layers. The joins are turned away from the sliding plane. A real bracket can be bent and sheared at the same time."
    }
  };

  const orientationTips = {
    upright:"The upper rim sticks out over the narrow waist. Turn Supports on in Preview to see the scaffold under that rim.",
    flat:"Only the rims touch the plate. The curved waist hangs above it, so laying this part on its side still needs support.",
    inverted:"Both rims are the same size. Flipping it still leaves a wide rim above the narrow waist.",
    split:"Cut through the waist and place both wide rims on the plate. Each half narrows as it prints. Join the stems after printing and plan for the seam."
  };

  function supportResult(layout,enabled) {
    if (!enabled) return PrintArt.needsSupports(layout) ? "Supports off. Check the overhang before printing." : "Supports off.";
    return PrintArt.needsSupports(layout) ? "Supports enabled. Scaffolding is generated under the overhang." : "Supports enabled. This layout needs none.";
  }

  function mount({printers,onPrinterChange,onSlicerChange}) {
    const el = id => document.getElementById(id);
    const printerSelect = el("filament-printer"), settingsSelect = el("settings-slicer");
    const modeOptions = Array.from(el("filament-modes").querySelectorAll("button"));
    const stepOptions = el("filament-steps");
    const colourSlider=el("colour-layer");
    const colourDemo=el("colour-demo"), colourSelect=el("colour-slicer"), pausePanel=el("pause-panel");
    const colourTabs=Array.from(colourDemo.querySelectorAll("[data-colour-stage]"));
    let currentSlicer="cura", pauseStep=-1, pauseLayer=0, pauseAction="Pause";
    let key = "ke", mode = "load", stepIndex = 0, force="along", load="pull";

    function steps() {
      if (mode !== "media") return filament[key][mode];
      const printer=printers[key];
      return [["slot",key==="ke" ? "USB-A ports" : printer.media + " slot",printer.orientation]];
    }

    function mark(buttons, active) {
      for (const button of buttons) button.setAttribute("aria-pressed",String(button === active));
    }

    const drawPrinter = PrinterModels.attach(el("printer-model"),el("printer-orbit"),el("printer-reset"),() => ({
      key,part:steps()[stepIndex][0]
    }));
    const strengthOptions=el("strength-controls");
    const drawStrength=PrintArt.strength(el("strength-model"),() => ({load,across:force==="across"}));
    function showStrength() {
      el("strength-result").textContent=loadDescriptions[load][force];
      drawStrength();
    }
    strengthOptions.addEventListener("click",event => {
      const button=event.target.closest("button");
      if (!button) return;
      if (button.dataset.force) force=button.dataset.force;
      else load=button.dataset.load;
      mark(button.parentElement.children,button);
      showStrength();
    });
    const terrainOptions=el("terrain-options");
    let terrainLayout="whole";
    const drawTerrain=PrintArt.terrain(el("terrain-model"),() => terrainLayout);
    function showTerrain() {
      el("terrain-status").textContent=terrainLayout==="tiles"
        ? "Each 150 mm tile fits with 70 mm to spare across the plate. Print one tile at a time."
        : "The dashed outline marks the 220 mm bed. The 300 mm site extends past it on four sides.";
      drawTerrain();
    }
    terrainOptions.addEventListener("click",event=>{
      const button=event.target.closest("[data-terrain]");
      if (!button) return;
      terrainLayout=button.dataset.terrain;
      mark(terrainOptions.children,button);
      showTerrain();
    });
    const jointOptions=el("joint-options");
    const jointTips={
      slide:"Leave a little clearance on both sides. As a test, try a 10 mm tab in a 10.4 mm and a 10.6 mm slot. Choose the one that slides after cooling.",
      press:"Use surface friction to hold the tab. Start with a slot slightly tighter than your best sliding fit. Shorten the contact area or widen the slot if the test binds. The part should seat with steady hand pressure.",
      snap:"A flexible tab bends over a ramp and catches in a recess. Round the root of the tab and print with layer lines running along its length. Leave room for the tab to flex. Test repeated opening if you’ll disassemble it."
    };
    let jointType="slide";
    const drawJoint=PrintArt.joint(el("joint-model"),() => jointType);
    function showJoint() {
      el("joint-status").textContent=jointTips[jointType];
      drawJoint();
    }
    jointOptions.addEventListener("click",event=>{
      const button=event.target.closest("[data-joint]");
      if (!button) return;
      jointType=button.dataset.joint;
      mark(jointOptions.children,button);
      showJoint();
    });
    const drawColour = PrintArt.previewSpacer(el("colour-model"),() => ({
      prepare:colourDemo.dataset.stage==="prepare",
      progress:colourDemo.dataset.stage==="preview" ? Number(colourSlider.value)/120 : 1,
      swapAt:colourDemo.dataset.stage==="preview" && pauseLayer ? (pauseLayer-1)/120 : undefined
    }));

    function showStep(index,resetView=false) {
      stepIndex = index;
      const [,title,body] = steps()[index];
      el("model-highlight").textContent = "Highlighted · " + title;
      el("printer-model").setAttribute("aria-label",printers[key].name + " stock printer model. " + title + " highlighted.");
      el("filament-step-title").textContent = title;
      el("filament-step-body").textContent = body;
      mark(stepOptions.children,stepOptions.children[index]);
      if (resetView) drawPrinter.reset?.(); else drawPrinter();
    }

    function showMode(nextMode,forceReset=false) {
      const resetView=forceReset || nextMode==="media" || mode==="media";
      mode = nextMode;
      mark(modeOptions,modeOptions.find(button => button.dataset.filamentMode === mode));
      stepOptions.hidden = mode==="media";
      stepOptions.innerHTML = steps().map(([,title], index) => `
        <button class="step-button" type="button" data-filament-step="${index}"><span aria-hidden="true">${index+1}</span>${title}</button>`).join("");
      showStep(0,resetView);
    }

    function showPrinter(printerKey) {
      if (key !== printerKey) {
        key = printerKey;
        showMode(mode,true);
      }
      printerSelect.value = key;
      el("sensor-note").textContent = filament[key].sensor;
      el("filament-reference").href = printers[key].source;
      el("printer-photo").href = filament[key].photo;
    }

    function showSlicer(slicerKey) {
      if (currentSlicer!==slicerKey) {
        pauseStep=-1;
        pauseLayer=0;
      }
      currentSlicer=slicerKey;
      settingsSelect.value=slicerKey;
      colourSelect.value=slicerKey;
      colourDemo.dataset.slicer=slicerKey;
      const lab=el("lab-demo");
      lab.dataset.slicer=slicerKey;
      const isCura=slicerKey==="cura", isPrusa=slicerKey==="prusa";
      const sliceLabel=isCura || isPrusa ? "Slice" : "Slice plate";
      el("lab-slice").textContent=sliceLabel;
      el("colour-slice").textContent=sliceLabel;
      lab.querySelector(isPrusa ? ".lab-controls" : isCura ? ".lab-display" : ".demo-appbar").append(el("lab-slice"));
      colourDemo.querySelector(isPrusa ? ".colour-copy" : isCura ? ".colour-view" : ".demo-appbar").append(el("colour-slice"));
      el("pause-extensions").parentElement.hidden=!isCura;
      el("pause-layer-menu").hidden=isCura;
      el("colour-guide").textContent={
        cura:"Click Extensions and follow the menu to Pause at Height. Use the layer number shown on the right.",
        prusa:"Click the orange + for a colour change. Right-click it for Add pause print. Use the pause method verified for your Ender."
      }[slicerKey] || "Right-click the + on the layer slider and choose Add Pause. In this guide, you can also tap + to open the menu.";
      renderPausePanel();
      showColour();
      for (const [id,,,cura,other] of settings) {
        el("setting-"+id).textContent=isPrusa ? prusaPaths[id] : isCura ? cura : other;
      }
    }

    function showColour() {
      const layer=Number(colourSlider.value);
      const height=(layer*.2).toFixed(1);
      el("colour-readout").value=String(layer);
      colourSlider.setAttribute("aria-valuetext",`Layer ${layer}, ${height} millimeters`);
      const marker=el("colour-pause-mark");
      marker.hidden=!pauseLayer;
      marker.style.insetBlockEnd=`${(pauseLayer-2)/118*100}%`;
      marker.title=pauseLayer ? `Pause before layer ${pauseLayer}` : "";
      const selected=`Layer ${layer} selected (${height} mm).`;
      const description=pauseLayer
        ? `${pauseAction} set before layer ${pauseLayer}. Pink through layer ${pauseLayer-1}. Mint begins on layer ${pauseLayer}.`
        : "Choose where the new colour begins, then add the pause.";
      el("colour-summary").textContent=colourDemo.dataset.stage==="preview" ? selected+" "+description : "";
      drawColour();
    }

    const curaMenu=["Post Processing","Modify G-Code","Add a script"];
    const pauseButton=(action,label) => `<button type="button" data-pause-action="${action}">${label}</button>`;

    function renderPausePanel(focus=false) {
      pausePanel.hidden=pauseStep<0;
      if (pauseStep<0) {
        pausePanel.replaceChildren();
        return;
      }
      const isCura=currentSlicer==="cura";
      if (currentSlicer==="prusa") {
        pausePanel.innerHTML=`<strong>Layer ${colourSlider.value}</strong>${pauseButton("save","Add pause print")}${pauseButton("filament","Add Color Change (M600)")}`;
      } else if (!isCura) {
        pausePanel.innerHTML=`<strong>Layer ${colourSlider.value}</strong>${pauseButton("save","Add Pause")}${pauseButton("filament","Change Filament (if available)")}`;
      } else if (pauseStep<curaMenu.length) {
        const path=["Extensions",...curaMenu.slice(0,pauseStep)];
        pausePanel.innerHTML=`<p>${path.join(" › ")}</p>${pauseButton("next",curaMenu[pauseStep])}`;
      } else if (pauseStep===curaMenu.length) {
        pausePanel.innerHTML=`<strong>Post Processing Scripts</strong>${pauseButton("method","Pause at Height")}${pauseButton("method-filament","Filament Change")}`;
      } else {
        pausePanel.innerHTML=`<strong>${pauseAction==="Pause" ? "Pause at Height" : "Filament Change"}</strong><p>Layer Number · <strong>${colourSlider.value}</strong></p><p>Use the lab-tested pause method for this printer.</p>${pauseButton("save","Close and apply")}`;
      }
      if (pauseLayer) pausePanel.insertAdjacentHTML("beforeend",pauseButton("remove","Remove the existing pause"));
      if (focus) pausePanel.querySelector("button")?.focus();
    }

    function setColourStage(stage) {
      colourDemo.dataset.stage=stage;
      mark(colourTabs,colourTabs.find(button=>button.dataset.colourStage===stage));
      if (stage==="prepare") {
        pauseStep=-1;
        renderPausePanel();
      }
      showColour();
    }

    function openPauseMenu() {
      pauseStep=0;
      renderPausePanel(true);
    }

    function focusPauseTrigger() {
      el(currentSlicer==="cura" ? "pause-extensions" : "pause-layer-menu").focus();
    }

    function applyPauseAction(action) {
      if (action==="next") pauseStep++;
      if (action.startsWith("method")) {
        pauseAction=action==="method" ? "Pause" : "Filament change";
        pauseStep=curaMenu.length+1;
      }
      if (action==="remove") {
        pauseLayer=0;
        pauseStep=-1;
      } else if (action==="save" || action==="filament") {
        if (currentSlicer!=="cura") pauseAction=action==="filament" ? "Filament change" : "Pause";
        pauseLayer=Number(colourSlider.value);
        pauseStep=-1;
      }
      renderPausePanel(true);
      showColour();
      if (pauseStep<0) focusPauseTrigger();
    }
    pausePanel.addEventListener("click",event => {
      const button=event.target.closest("[data-pause-action]");
      if (button) applyPauseAction(button.dataset.pauseAction);
    });
    el("pause-extensions").addEventListener("click",openPauseMenu);
    el("pause-layer-menu").addEventListener("click",event => {
      if (currentSlicer==="prusa" && event.detail>0 && !pauseLayer) applyPauseAction("filament");
      else openPauseMenu();
    });
    el("pause-layer-menu").parentElement.addEventListener("contextmenu",event => {
      if (currentSlicer==="cura") return;
      event.preventDefault();
      openPauseMenu();
    });
    colourTabs.forEach(button=>button.addEventListener("click",()=>setColourStage(button.dataset.colourStage)));
    el("colour-slice").addEventListener("click",()=>setColourStage("preview"));
    colourSelect.addEventListener("change",()=>onSlicerChange(colourSelect.value));

    el("settings-list").innerHTML=settings.map(([id,name,body])=>`
      <div><dt><canvas data-setting-icon="${id}" aria-hidden="true"></canvas><span>${name}</span></dt><dd><span id="setting-${id}" class="setting-path"></span>${body}</dd></div>`).join("");
    for (const canvas of document.querySelectorAll("[data-setting-icon]")) {
      PrintArt.settingIcon(canvas,canvas.dataset.settingIcon);
    }
    printerSelect.addEventListener("change",() => onPrinterChange(printerSelect.value));
    el("filament-modes").addEventListener("click",event => {
      const button = event.target.closest("[data-filament-mode]");
      if (button) showMode(button.dataset.filamentMode);
    });
    stepOptions.addEventListener("click",event => {
      const button = event.target.closest("[data-filament-step]");
      if (button) showStep(Number(button.dataset.filamentStep));
    });
    settingsSelect.addEventListener("change",() => onSlicerChange(settingsSelect.value));
    colourSlider.addEventListener("input",() => { showColour(); renderPausePanel(); });
    showMode(mode);
    showStrength();
    showTerrain();
    showJoint();
    showColour();
    return {showPrinter,showSlicer,showPort:() => showMode("media",true)};
  }

  return {mount,supportResult,orientationTips};
})();
