"use strict";

const PrinterControls = (() => {
  const ready = "Watch the first layer. Make sure the lines stay on the plate.";
  const preheated = "On the real machine, wait for the nozzle to reach its target. The filament guide shows where to feed.";
  const done = {
    printing:["Printing…",ready,[]],
    heated:["Preheating…",preheated,[]],
    fed:["Extrude complete","Look for a steady strand in the new colour and keep clear of the hot nozzle.",[]],
    retracted:["Retract complete","Remove the loosened filament and secure the spool end.",[]]
  };

  const screens = {
    ke:{
      print:{
        home:["Home","Tap Files at the touchscreen.",[["Files","files"]]],
        files:["Files","The practice G-code is on the USB drive.",[]],
        usb:["Files","Tap the file name to open its details.",[]],
        history:["Files","Already printed files appear here. Open USB drive for a new file.",[]],
        details:["File details","spacer-ke.gcode · Confirm the file and check the plate is clear.",[["Print","printing"],["Back","usb"]]]
      },
      heat:{
        home:["Home","Open Prepare from the touchscreen.",[["Prepare","prepare"]]],
        prepare:["Prepare","Find Extrude/Retract in the tabs.",[["Extrude/Retract","extrude"]]],
        extrude:["Extrude/Retract","On the real machine, confirm the load temperature for the spool before you feed or retract.",[["Extrude","fed"],["Retract","retracted"]]]
      }
    },
    s1:{
      print:{
        home:["Ready","Turn the knob to Print, then press it.",[["Print","files"],["Prepare","heat"],["Control","staff"],["Level","staff"]]],
        files:["Print","Turn to the G-code file and press the knob.",[["Back","home"],["spacer-s1.gcode","confirm"]]],
        confirm:["Print this file?","spacer-s1.gcode · If your firmware shows a prompt, use the knob to confirm.",[["Confirm","printing"],["Cancel","files"]]],
        heat:["Prepare","Choose Preheat practice above to rehearse loading.",[["Back","home"]]]
      },
      heat:{
        home:["Ready","Turn to Prepare using the knob, then press.",[["Print","files"],["Prepare","prepare"],["Control","staff"],["Level","staff"]]],
        prepare:["Prepare","For the PLA example, select Preheat PLA. Use the preheat appropriate to your spool on the real printer.",[["Back","home"],["Preheat PLA","heated"]]],
        files:["Print","Choose Print practice above to rehearse starting a file.",[["Back","home"]]]
      }
    },
    e5:{
      print:{
        home:["Info screen","Press the knob to open the main menu.",[["Open main menu","menu"]]],
        menu:["Main","Turn to Print from TF and press the knob.",[["Info screen","home"],["Prepare","heat"],["Control","staff"],["Print from TF","files"]]],
        files:["Print from TF","Turn to the file and press to select it. Some firmware says Print from SD.",[["Main","menu"],["Refresh","files"],["spacer-e5.gcode","printing"]]],
        heat:["Prepare","Choose Preheat practice above to rehearse loading.",[["Back","menu"]]]
      },
      heat:{
        home:["Info screen","Press the knob to open the main menu.",[["Open main menu","menu"]]],
        menu:["Main","Turn to Prepare and press.",[["Info screen","home"],["Prepare","prepare"],["Control","staff"],["Print from TF","files"]]],
        prepare:["Prepare","Turn to the preheat option. This practice example uses PLA.",[["Main","menu"],["Preheat PLA","preheat"]]],
        preheat:["Preheat PLA","Choose Preheat PLA End if your firmware offers it. That warms the nozzle without warming the bed.",[["Prepare","prepare"],["Preheat PLA End","heated"],["Preheat PLA","heated"]]],
        files:["Print from TF","Choose Print practice above to rehearse starting a file.",[["Main","menu"]]]
      }
    }
  };

  function mount(container,key) {
    const touch = key === "ke";
    let task = "print", page = "home", selected = 0;
    container.innerHTML = `
      <div class="screen-practice-head"><h3>Practice the ${touch ? "touchscreen" : "screen and knob"}</h3><button type="button" class="text-button" data-panel="reset">Reset</button></div>
      <div class="tab-row screen-tasks" role="group" aria-label="Screen practice task">
        <button type="button" data-task="print" aria-pressed="true">Print a file</button>
        <button type="button" data-task="heat" aria-pressed="false">${touch ? "Extrude / retract" : "Preheat"}</button>
      </div>
      <div class="screen-housing screen-${key}">
        <div class="screen-display"><div class="screen-status"></div><div class="screen-entries"></div></div>
        ${touch ? "" : `<div class="screen-knob" role="group" aria-label="Press and turn the knob">
          <button type="button" data-panel="previous">Turn up</button><button type="button" class="knob-press" data-panel="press">Press</button><button type="button" data-panel="next">Turn down</button>
        </div>`}
      </div>
      <p class="screen-instruction" aria-live="polite"></p>
      <p class="screen-footnote">Practice screen. Menu labels may vary with firmware.</p>`;
    const status = container.querySelector(".screen-status"), entries = container.querySelector(".screen-entries");
    const guidance = container.querySelector(".screen-instruction");
    const current = () => screens[key][task][page] || done[page];
    const taskButtons = container.querySelectorAll("[data-task]");

    function render() {
      const [title,hint,options] = current();
      status.textContent = title;
      const readings = page === "home" || page === "extrude" || page === "printing"
        ? '<div class="screen-readings" aria-hidden="true"><span>Nozzle · — °C</span><span>Bed · — °C</span></div>' : "";
      if (touch && ["files","usb","history"].includes(page)) {
        const tabs = [["Local","files"],["USB drive","usb"],["History","history"]];
        const tabBar = tabs.map(([label,target]) => `<button type="button" data-screen-target="${target}" aria-current="${page === target}">${label}</button>`).join("");
        const job = page === "usb" ? '<button type="button" data-screen-target="details">◇ &nbsp; spacer-ke.gcode</button>' : "";
        entries.innerHTML = `<div class="screen-tabs" role="group" aria-label="File location">${tabBar}</div>${job}`;
      } else if (touch) {
        entries.innerHTML = readings + options.map(([name,target]) => `<button type="button" data-screen-target="${target}">${name}</button>`).join("");
      } else {
        entries.innerHTML = readings + (options.length ? `<ul${page === "home" ? ' class="screen-items-home"' : ""}>${options.map(([name],index) => `<li${index === selected ? ' aria-current="true"' : ""}>${name}</li>`).join("")}</ul>` : "");
        for (const control of container.querySelectorAll('[data-panel="press"],[data-panel="previous"],[data-panel="next"]')) {
          control.disabled = !options.length;
        }
      }
      if (page === "printing") entries.insertAdjacentHTML("beforeend", '<progress class="screen-progress" aria-label="Practice print progress" value="15" max="100"></progress>');
      guidance.textContent = hint;
    }

    function go(target,focusTouch) {
      if (target === "staff") {
        guidance.textContent = "Leave calibration and machine controls to staff. Turn the knob to a student option.";
        return;
      }
      page = target;
      selected = 0;
      render();
      if (focusTouch) (entries.querySelector("button") || container.querySelector('[data-panel="reset"]')).focus();
    }

    container.addEventListener("click",event => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.task) {
        task = button.dataset.task;
        for (const option of taskButtons) option.setAttribute("aria-pressed",String(option === button));
        go("home",false);
      } else if (button.dataset.screenTarget) {
        go(button.dataset.screenTarget,true);
      } else if (button.dataset.panel === "reset") {
        go("home",false);
      } else if (!touch) {
        const options = current()[2];
        if (!options.length) return;
        if (button.dataset.panel === "press") {
          go(options[selected][1],false);
        } else {
          const offset = button.dataset.panel === "next" ? 1 : -1;
          selected = (selected+offset+options.length)%options.length;
          render();
          guidance.textContent = "Highlighted · " + options[selected][0];
        }
      }
    });
    render();
  }

  return {mount};
})();
