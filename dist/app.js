"use strict";

const byId = id => document.getElementById(id);
const findAll = (scope, selector) => Array.from(scope.querySelectorAll(selector));
const { printers, profileNotes, slicers, symptoms, quiz } = PrintLessons;

function selectButton(buttons, selected, attribute = "aria-pressed") {
  buttons.forEach(button => button.setAttribute(attribute, String(button === selected)));
}

const printerSelect = byId("slicer-printer");
const printerOptions = findAll(byId("printer-options"), "[data-printer]");

let mediaView;

function showPrinter(key) {
  mediaView?.disconnect?.();
  const printer = printers[key];
  selectButton(printerOptions, printerOptions.find(button => button.dataset.printer === key));
  printerOptions.forEach(button => {
    button.querySelector(".card-indicator").textContent = button.dataset.printer === key ? "−" : "+";
  });
  printerSelect.value = key;
  byId("printer-guide").innerHTML = `
    <div class="window-bar"><span>${printer.name.toUpperCase()}</span><span>${printer.media.toUpperCase()}</span></div>
    <div class="printer-content">
      <div>
        <h3 id="printer-guide-title">${printer.title}</h3>
        <p>${printer.intro}</p><p class="machine-spec"><strong>Build volume</strong> ${printer.volume} mm</p>
        <p>Check that the right filament is loaded before starting. <a class="text-link" href="#filament">Load or switch filament</a></p>
        <ol class="steps">${printer.steps.map(([heading, text]) => `<li><strong>${heading}</strong> ${text}</li>`).join("")}</ol>
        <p class="note"><strong>File missing?</strong> Check for a real .gcode file with a short, simple name at the top level of the drive or card. Try a lab-approved spare before asking staff about formatting.</p>
        <a class="text-link" href="#slicers">Slice for this printer</a>
        <span aria-hidden="true"> · </span>
        <a class="text-link" href="#filament">Load filament</a>
        <span aria-hidden="true"> · </span>
        <a class="text-link" href="${printer.source}">Creality documentation</a>
      </div>
      <div class="printer-hardware"><figure class="media-figure">
        <canvas id="media-diagram" aria-hidden="true"></canvas>
        <figcaption><strong>${printer.media}</strong>${printer.orientation}
          <a class="text-link show-port" href="#filament" data-show-port>Show ${key === "ke" ? "USB ports" : "card slot"} on the 3D printer</a>
          ${key !== "ke" ? `<div class="media-alert"><span class="media-alert-icon" aria-hidden="true">!</span><div><strong>If you're feeling it grind, it's probably time to stop pushing.</strong><p>If it resists, stop. Recheck the slot markings and card orientation before trying again.</p></div></div>` : ""}
        </figcaption>
      </figure><div id="printer-controls" class="screen-practice"></div></div>
    </div>`;
  mediaView = PrintArt.media(byId("media-diagram"),key);
  PrinterControls.mount(byId("printer-controls"),key);
  showProfileNote();
  workshop.showPrinter(key);
  byId("workspace-printer").textContent = printer.name;
}

let activeSlicer = "cura";
let activeStep = 0;
let slicerView;
const slicerTabs = findAll(byId("slicer-tabs"), "[role=tab]");
const slicerPanel = byId("slicer-panel");

function showProfileNote() {
  byId("preset-note").textContent = profileNotes[activeSlicer][printerSelect.value];
}

function showSlicerStep(index) {
  activeStep = index;
  const steps = findAll(slicerPanel, ".step-button");
  selectButton(steps, steps[index]);
  const [title, menu, description] = slicers[activeSlicer].steps[index];
  byId("step-title").textContent = title;
  byId("step-menu").textContent = menu;
  byId("step-description").textContent = description;
  byId("sample-download").hidden = index !== 1;
  const workspace = byId("slicer-workspace");
  workspace.dataset.step = index;
  workspace.querySelector(".workspace-prepare").classList.toggle("current",index < 4);
  workspace.querySelector(".workspace-preview").classList.toggle("current",index >= 4);
  workspace.querySelector(".workspace-layer").hidden = index < 4;
  const [slice,exportLabel] = {cura:["Slice","Save to Disk"],prusa:["Slice","Export"]}[activeSlicer] || ["Slice plate","Export G-code"];
  workspace.querySelector(".workspace-action").textContent = index >= 4 ? exportLabel : slice;
  slicerView();
  byId("slicer-next").textContent = index === steps.length - 1 ? "Start again" : "Next step";
}

function showSlicer(key, focus = false) {
  slicerView?.disconnect?.();
  activeStep = 0;
  const selected = slicerTabs.find(tab => tab.dataset.slicer === key);
  activeSlicer = key;
  const slicer = slicers[key];
  const cura = key === "cura";
  const prusa = key === "prusa";
  selectButton(slicerTabs, selected, "aria-selected");
  slicerTabs.forEach(tab => { tab.tabIndex = tab === selected ? 0 : -1; });
  slicerPanel.setAttribute("aria-labelledby", selected.id);
  slicerPanel.innerHTML = `
    <div class="step-selector" role="group" aria-label="Walkthrough steps">
      ${slicer.steps.map(([title], index) => `<button type="button" class="step-button" data-step="${index}" aria-pressed="false" aria-controls="step-detail"><span aria-hidden="true">${index+1}</span>${title}</button>`).join("")}
    </div>
    <div id="step-detail" class="step-detail">
      <div id="slicer-workspace" class="slicer-workspace layout-${key}" aria-hidden="true">
        <div class="workspace-top"><span class="workspace-open">＋ ${cura ? "Open file" : prusa ? "Add" : "Add model"}</span><div class="workspace-tabs"><span class="workspace-prepare">Prepare</span><span class="workspace-preview">Preview</span>${prusa ? "" : `<span>${cura ? "Monitor" : "Device"}</span>`}</div>${cura || prusa ? "" : '<span class="workspace-action"></span>'}</div>
        <div class="workspace-profiles">
          <div class="workspace-printer"><small>Printer</small><strong id="workspace-printer">${printers[printerSelect.value].name}</strong></div>
          <div><small>${cura ? "Material" : "Filament"}</small><strong>PLA</strong></div>
          <div class="workspace-process"><small>${cura || prusa ? "Print settings" : "Process"}</small><strong>0.20 mm Standard</strong><span>${prusa ? "Perimeters · Infill · Supports" : `Quality · ${cura ? "Infill" : "Strength"} · Support`}</span></div>
        </div>
        <div class="workspace-plate"><span class="workspace-tools">Rotate · Scale</span><canvas id="step-visual" class="step-visual"></canvas><span class="workspace-layer" hidden>Layers <i aria-hidden="true"></i></span></div>
        ${cura || prusa ? '<div class="workspace-footer"><span class="workspace-action"></span></div>' : ""}
      </div>
      <div class="step-detail-body">
        <h3 id="step-title"></h3>
        <p id="step-menu" class="step-menu"></p>
        <p id="step-description"></p>
        <p id="sample-download" hidden><a class="text-link" href="practice-arch.stl" download>Download the practice arch STL</a> <span aria-hidden="true">·</span> <a class="text-link" href="#file-formats">Compare file formats</a></p>
        <button type="button" id="slicer-next" class="button lime">Next step</button>
        <div class="slicer-links"><a class="text-link" href="${slicer.download}">Download ${slicer.name}</a><a class="text-link" href="${slicer.source}">Slicer documentation</a></div>
      </div>
    </div>`;
  slicerView = PrintArt.previewArch(byId("step-visual"), () => ({flat:activeStep === 1,progress:activeStep === 4 ? .62 : 1}));
  showSlicerStep(0);
  showProfileNote();
  workshop.showSlicer(key);
  if (focus) selected.focus();
}

printerOptions.forEach(button => button.addEventListener("click", () => showPrinter(button.dataset.printer)));
printerSelect.addEventListener("change", () => showPrinter(printerSelect.value));
slicerTabs.forEach(tab => tab.addEventListener("click", () => showSlicer(tab.dataset.slicer)));
byId("slicer-tabs").addEventListener("keydown", event => {
  const index = slicerTabs.indexOf(event.target);
  if (index < 0) return;
  const moves = { ArrowLeft:(index+slicerTabs.length-1)%slicerTabs.length, ArrowRight:(index+1)%slicerTabs.length, Home:0, End:slicerTabs.length-1 };
  if (!(event.key in moves)) return;
  event.preventDefault();
  showSlicer(slicerTabs[moves[event.key]].dataset.slicer,true);
});
slicerPanel.addEventListener("click", event => {
  if (event.target.id === "slicer-next") {
    showSlicerStep((activeStep+1)%slicers[activeSlicer].steps.length);
    return;
  }
  const button = event.target.closest("button[data-step]");
  if (button) showSlicerStep(Number(button.dataset.step));
});

const workshop = PrintWorkshop.mount({printers,onPrinterChange:showPrinter,onLayoutChange:applySupportLayout,onSlicerChange:showSlicer});
byId("printer-guide").addEventListener("click",event => {
  if (event.target.closest("[data-show-port]")) workshop.showPort();
});
showSlicer("cura");
showPrinter("ke");

findAll(document, "[data-printer-art]").forEach(canvas => PrinterModels.thumbnail(canvas,canvas.dataset.printerArt));
findAll(document, "[data-buyer-model]").forEach(canvas => {
  PrinterModels.attach(canvas,canvas.nextElementSibling,null,() => ({key:canvas.dataset.buyerModel}));
});
findAll(document, "[data-feed-art]").forEach(canvas => PrintArt.feedDiagram(canvas,canvas.dataset.feedArt));
PrintArt.interactiveArch(byId("hero-model"), byId("hero-orbit"), () => ({
  hero:true, flat:false, brim:false, supports:false, progress:1, count:120, view:"model"
}));

const controlIds = ["height", "infill", "walls", "lab-example", "orient", "supports", "brim", "layer-scrub"];
const fields = Object.fromEntries(controlIds.map(id => [id, byId(id)]));
let hasOpenedLabPreview=false;
const labDemo = byId("lab-demo");
const labStageButtons = findAll(labDemo,"[data-lab-stage]");

function setLabStage(stage) {
  labDemo.dataset.stage=stage;
  if(stage==="preview" && !hasOpenedLabPreview){
    scrub.value=Math.ceil(lastCount*.65);
    hasOpenedLabPreview=true;
  }
  selectButton(labStageButtons,labStageButtons.find(button => button.dataset.labStage === stage));
  showLab();
}

function getLabSettings() {
  const layout = fields.orient.value, example=fields["lab-example"].value;
  const heightMM = Number(fields.height.value) / 100;
  const count = Math.ceil(PrintArt.sampleHeight(example,layout) / heightMM);
  const preview = labDemo.dataset.stage === "preview";
  return {
    example,layout,heightMM,count,prepare:!preview,toolpaths:preview,
    progress:preview ? Number(fields["layer-scrub"].value)/count : 1,
    brim:preview && fields.brim.checked,supports:preview && fields.supports.checked,
    infill:Number(fields.infill.value), walls:Number(fields.walls.value)
  };
}

const redrawLab = PrintArt.interactiveArch(byId("lab-model"), byId("lab-orbit"), getLabSettings);

function showLab() {
  const settings = getLabSettings();
  byId("height-value").textContent = settings.heightMM.toFixed(2) + " mm";
  byId("infill-value").textContent = settings.infill + "%";
  const layer = fields["layer-scrub"].value;
  byId("layer-readout").textContent = layer + " / " + settings.count;
  fields["layer-scrub"].setAttribute("aria-valuetext", "Layer " + layer + " of " + settings.count);
  fields.height.setAttribute("aria-valuetext", settings.heightMM.toFixed(2) + " millimeters");
  fields.infill.setAttribute("aria-valuetext", settings.infill + " percent");
  const {layout,example,toolpaths,walls,infill,count}=settings;
  const notes=example==="spacer"
    ? {upright:"Spacer on a wide rim.",flat:"Spacer on its side.",inverted:"Spacer upside down.",split:"Two spacer halves with their wide rims down."}
    : {upright:"Arch on two feet.",flat:"Arch on its broad face.",inverted:"Arch upside down with the crown on the plate."};
  const skin=PrintArt.isSkinLayer(Number(layer),count);
  const sliceNote=toolpaths ? (skin ? "Solid skin covers the infill at this layer." : `${walls} ${walls===1 ? "wall" : "walls"}, ${infill}% infill.`) : "";
  byId("lab-support-result").textContent=PrintWorkshop.supportResult(layout,fields.supports.checked,example);
  byId("lab-summary").textContent=[notes[layout],sliceNote,fields.brim.checked ? "Brim enabled." : ""].filter(Boolean).join(" ");
  redrawLab();
}

function updateLabLayoutOptions() {
  const spacer=fields["lab-example"].value==="spacer";
  fields.orient.querySelector('[value="flat"]').textContent=spacer ? "On its side" : "On its back";
  fields.orient.querySelector('[value="split"]').disabled=!spacer;
  if(!spacer && fields.orient.value==="split") fields.orient.value="upright";
}

function applySupportLayout(layout,enabled,example) {
  fields["lab-example"].value=example;
  updateLabLayoutOptions();
  fields.orient.value=layout;
  fields.supports.checked=enabled;
  fields.orient.dispatchEvent(new Event("input"));
  setLabStage("preview");
}

const scrub = fields["layer-scrub"];
let lastCount = Number(scrub.max);
Object.values(fields).forEach(field => field.addEventListener("input", () => {
  if(field===fields["lab-example"]) updateLabLayoutOptions();
  const {count,toolpaths}=getLabSettings();
  if (count !== lastCount) {
    const portion = Number(scrub.value) / lastCount;
    scrub.max = count;
    scrub.value = Math.max(1, Math.round(portion * count));
    lastCount = count;
  }
  if(toolpaths && (field===fields.infill || field===fields.walls) && PrintArt.isSkinLayer(Number(scrub.value),count)) {
    scrub.value=Math.ceil(count*.65);
  }
  showLab();
}));
labStageButtons.forEach(button => button.addEventListener("click",() => setLabStage(button.dataset.labStage)));
byId("lab-slice").addEventListener("click",() => setLabStage("preview"));
byId("lab-reset").addEventListener("click", () => {
  fields.height.value = 20;
  fields.infill.value = 15;
  fields.walls.value = 2;
  fields["lab-example"].value="arch";
  fields.orient.value = "upright";
  updateLabLayoutOptions();
  fields.supports.checked = false;
  fields.brim.checked = false;
  lastCount = 120;
  scrub.max = lastCount;
  scrub.value = lastCount;
  hasOpenedLabPreview=false;
  setLabStage("prepare");
});
showLab();

const symptomButtons = findAll(byId("layer-examples"), "[data-symptom]");
symptomButtons.forEach(button => {
  PrintArt.sampleLayer(button.querySelector("canvas"), button.dataset.symptom);
  button.addEventListener("click", () => {
    selectButton(symptomButtons, button);
    byId("layer-advice").textContent = symptoms[button.dataset.symptom];
  });
});
byId("layer-advice").textContent = symptoms.good;

let questionIndex = -1;
let selection = -1;
let score = 0;
let checked = false;
const quizContent = byId("quiz-content");

function showQuiz(focus = false) {
  const question = quiz[questionIndex];
  if (questionIndex < 0) {
    quizContent.innerHTML = '<p>Review file types, printer media, layer height, and what to do when a print lifts.</p><button class="button lime" type="button" data-action="start">Start quiz</button>';
  } else if (!question) {
    const result = score === quiz.length ? "You’ve got the basics. Check the machine guide when you’re at the printer." : "Revisit any topic that felt tricky, then try the quiz again.";
    quizContent.innerHTML = `<h3 tabindex="-1">You got ${score} of ${quiz.length} right</h3><p>${result}</p><button class="button lime" type="button" data-action="start">Try again</button>`;
  } else {
    quizContent.innerHTML = `
      <p class="quiz-progress">QUESTION ${questionIndex + 1} OF ${quiz.length}</p>
      <h3 tabindex="-1">${question.prompt}</h3>
      <div class="answers" role="group" aria-label="Choose an answer">
        ${question.choices.map((answer, index) => `<button class="answer" type="button" data-choice="${index}" aria-pressed="false">${answer}</button>`).join("")}
      </div>
      <p class="note" id="quiz-feedback" role="status" hidden></p>
      <button class="button lime" type="button" data-action="check" disabled>Check answer</button>`;
  }
  if (focus) quizContent.querySelector("h3")?.focus();
}

quizContent.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  const question = quiz[questionIndex];
  const choices = findAll(quizContent, "[data-choice]");
  if (button.dataset.choice !== undefined && !checked) {
    selection = Number(button.dataset.choice);
    selectButton(choices, button);
    quizContent.querySelector("[data-action=check]").disabled = false;
    return;
  }

  if (button.dataset.action === "check" && selection >= 0 && !checked) {
    checked = true;
    const correct = selection === question.answer;
    if (correct) score++;
    choices.forEach(choice => { choice.disabled = true; });
    choices[question.answer].classList.add("correct");
    if (!correct) choices[selection].classList.add("incorrect");
    const feedback = byId("quiz-feedback");
    feedback.hidden = false;
    feedback.textContent = (correct ? "Correct. " : "The answer is “" + question.choices[question.answer] + ".” ") + question.why;
    button.dataset.action = "next";
    button.textContent = questionIndex === quiz.length - 1 ? "See results" : "Next question";
  } else if (button.dataset.action === "start" || button.dataset.action === "next") {
    if (button.dataset.action === "start") {
      score = 0;
      questionIndex = -1;
    }
    questionIndex++;
    selection = -1;
    checked = false;
    showQuiz(true);
  }
});
const sidebarToggle=byId("sidebar-toggle");
function setSidebar(open) {
  document.body.classList.toggle("sidebar-open",open);
  sidebarToggle.setAttribute("aria-expanded",String(open));
  sidebarToggle.setAttribute("aria-label",open ? "Close guide navigation" : "Open guide navigation");
}
sidebarToggle.addEventListener("click",() => setSidebar(sidebarToggle.getAttribute("aria-expanded")!=="true"));
byId("guide-sidebar").addEventListener("click",event => {
  if(event.target.closest("a")) setSidebar(false);
});
document.addEventListener("keydown",event=>{
  if(event.key==="Escape" && sidebarToggle.getAttribute("aria-expanded")==="true" && !byId("quiz").open) {
    setSidebar(false);
    sidebarToggle.focus();
  }
});

const quizDialog = byId("quiz");
byId("quiz-open").addEventListener("click",() => quizDialog.showModal());
byId("quiz-close").addEventListener("click",() => quizDialog.close());
function openQuizFromLink() {
  if (location.hash === "#quiz" && !quizDialog.open) quizDialog.showModal();
}
window.addEventListener("hashchange",openQuizFromLink);
showQuiz();
openQuizFromLink();
