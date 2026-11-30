"use strict";

const PrintWorkshop = (() => {
  const spool = ["spool","Spool","Hang the spool so it unwinds freely. Hold the loose end, straighten the first few centimetres, and trim the tip at an angle. Keep it from slipping under another turn."];
  const secure = ["spool","Secure the spool","Pull the loose end back through the filament path. Tuck it into the hole on the spool rim or clip it to keep it from tangling. Load the next spool, or use Cooldown when you’re finished. The nozzle takes time to cool."];
  const filament = {
    ke: {
      sensor:"Built-in runout sensor near the spool. Feed the filament through it on its way to the print head.",
      photo:"https://www.creality.com/products/creality-ender-3-v3-ke",
      load:[
        spool,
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
    ["Nozzle and bed temperature","Start with the material preset for the spool, then compare it to the spool’s label. The nozzle melts plastic and the bed helps the first layer stick. For example, 205 °C nozzle and 60 °C bed can suit regular PLA when the spool and profile allow it. Keep the preset’s first-layer values as a starting point.","Material › Printing Temperature / Build Plate Temperature","Filament preset › Edit › Print temperature / Bed temperature"],
    ["Layer height","With a 0.4 mm nozzle, 0.20 mm is a good starting point. Try 0.16 mm for smoother slopes or a coarser approved preset if the model needs to print faster. Layer height is the thickness of each printed slice.","Quality › Layer Height","Process › Quality › Layer height"],
    ["Infill and walls","For many display models, about 15% infill is a reasonable starting point. More infill usually uses more time and plastic. Extra walls can do more for a thin or loaded part. Test a small sample for functional parts.","Infill › Infill Density · Walls › Wall Line Count","Process › Strength › Sparse infill density / Wall loops"],
    ["Orientation","Use a wide base, avoid unsupported islands, and keep the face you care about away from supports. Rotate and re-slice, then inspect layer one and the overhangs.","Rotate › Lay flat or Select face to align","Toolbar › Rotate or Lay on Face"],
    ["Supports","Slice with supports off first. If the preview shows unsupported areas you cannot design or rotate away, turn supports on and inspect exactly where they touch.","Support › Generate Support","Process › Support › Enable support"]
  ];

  const strategies = {
    upright: ["Look under the arch","The feet sit on the plate, but the roof turns nearly horizontal. The last few rows have very little plastic below them. A shorter opening might bridge if both ends anchor it. Test that span first.","Upright · check the roof of the opening"],
    flat: ["Rotate onto a broad face","The arch gets a larger first layer. Its opening now runs straight up through the print, so there’s no roof to build over an empty gap. Use Preview to confirm the footprint.","On its back · no scaffold in this orientation"],
    scaffold: ["Support the roof when it has to stay upright","The blue material is temporary. Keep it under the arch roof and leave enough access to remove it after cooling. Preview contact points before exporting.","Upright · with removable scaffolding"]
  };

  function mount({printers,onPrinterChange}) {
    const el = id => document.getElementById(id);
    const printerSelect = el("filament-printer"), settingsSelect = el("settings-slicer");
    const modeOptions = Array.from(el("filament-modes").querySelectorAll("button"));
    const stepOptions = el("filament-steps"), strategyOptions = el("support-options");
    const colourSlider = el("colour-layer");
    let key = "ke", mode = "load", stepIndex = 0, strategy = "flat";

    function mark(buttons, active) {
      for (const button of buttons) button.setAttribute("aria-pressed",String(button === active));
    }

    const drawPrinter = PrinterModels.attach(el("printer-model"),el("printer-orbit"),el("printer-reset"),() => ({
      key,part:filament[key][mode][stepIndex][0]
    }));
    const drawStrategy = PrintArt.previewArch(el("support-model"),() => ({
      flat:strategy === "flat",supports:strategy === "scaffold"
    }));
    const drawColour = PrintArt.previewArch(el("colour-model"),() => ({
      swapAt:(Number(colourSlider.value)-1)/120
    }));

    function showStep(index) {
      stepIndex = index;
      const [,title,body] = filament[key][mode][index];
      el("model-highlight").textContent = "Highlighted · " + title;
      el("printer-model").setAttribute("aria-label",printers[key].name + " stock printer model. " + title + " highlighted.");
      el("filament-step-title").textContent = title;
      el("filament-step-body").textContent = body;
      mark(stepOptions.children,stepOptions.children[index]);
      drawPrinter();
    }

    function showMode(nextMode) {
      mode = nextMode;
      mark(modeOptions,modeOptions.find(button => button.dataset.filamentMode === mode));
      stepOptions.innerHTML = filament[key][mode].map(([,title], index) => `
        <button class="step-button" type="button" data-filament-step="${index}"><span aria-hidden="true">${index+1}</span>${title}</button>`).join("");
      showStep(0);
    }

    function showPrinter(printerKey) {
      if (key !== printerKey) {
        key = printerKey;
        showMode(mode);
      }
      printerSelect.value = key;
      el("sensor-note").textContent = filament[key].sensor;
      el("filament-reference").href = printers[key].source;
      el("printer-photo").href = filament[key].photo;
    }

    function showSlicer(slicerKey) {
      settingsSelect.value = slicerKey;
      const rendered = settings.map(([name,body,cura,other]) => `<div><dt>${name}</dt><dd><span class="setting-path">${slicerKey === "cura" ? cura : other}</span>${body}</dd></div>`);
      el("settings-list").innerHTML = rendered.join("");
    }

    function showStrategy() {
      const [title,body,caption] = strategies[strategy];
      el("support-step-title").textContent = title;
      el("support-step-body").textContent = body;
      el("support-caption").textContent = caption;
      el("support-model").setAttribute("aria-label",caption);
      drawStrategy();
    }

    function showColour() {
      const layer = Number(colourSlider.value);
      const height = (layer * .2).toFixed(1);
      el("colour-readout").value = String(layer);
      el("colour-summary").textContent = `Pink through layer ${layer-1}. Mint begins on layer ${layer} (${height} mm in this 0.20 mm layer demo).`;
      colourSlider.setAttribute("aria-valuetext",`Layer ${layer}, ${height} millimeters`);
      drawColour();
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
    settingsSelect.addEventListener("change",() => showSlicer(settingsSelect.value));
    strategyOptions.addEventListener("click",event => {
      const button = event.target.closest("[data-strategy]");
      if (!button) return;
      strategy = button.dataset.strategy;
      mark(strategyOptions.children,button);
      showStrategy();
    });
    colourSlider.addEventListener("input",showColour);
    showMode(mode);
    showStrategy();
    showColour();
    return {showPrinter,showSlicer};
  }

  return {mount};
})();
