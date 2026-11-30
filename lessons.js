"use strict";

const PrintLessons = {
  printers: {
    ke: {
      name: "Ender-3 V3 KE",
      media: "USB-A flash drive",
      volume: "220 × 220 × 240",
      title: "Print from a USB drive",
      intro: "Look for the touchscreen on the right and the Ender-3 V3 KE model label. This is the quickest of the three stock printers and the first choice when it’s free. Use a USB stick for offline prints.",
      orientation: "The two USB-A ports open on the right edge of the touchscreen housing. Line up the plug with either one. If it doesn’t slide in easily, turn the plug over.",
      steps: [
        ["Save the file.", "Export the .gcode with the Ender-3 V3 KE profile. Copy it to the USB drive and eject the drive from your computer."],
        ["Open the USB file list.", "Insert the drive while the printer is idle. On the touchscreen, open Files and choose USB drive (the tab label varies by firmware)."],
        ["Check and start.", "Tap your file and confirm the name, filament, and clear plate. Tap Print and keep clear while the printer homes and heats."],
        ["Watch the first layer.", "Stay until the lines are even and sticking. Leave the drive in until the print ends. If your lab uses LAN printing, staff can show you how to select the right printer."]
      ],
      source: "https://cdn.creality.com/ow/official/8b3ce46c-754d-4a8c-b5c2-8003b9f5e374.pdf"
    },
    s1: {
      name: "Ender-3 S1",
      media: "Full-size SD card",
      volume: "220 × 220 × 270",
      title: "Print from a full-size SD card",
      intro: "Check that the model label reads Ender-3 S1. Look for the color screen with a knob and the wide card slot on the front of the base.",
      orientation: "Find the wide slot on the front-left edge of the base, beside USB-C. Insert the contact edge first, gold contacts up.",
      steps: [
        ["Save the file.", "Export the .gcode with the Ender-3 S1 profile. Save it to the top level of the lab’s SD card and eject the card from your computer."],
        ["Insert the card.", "Use the wide slot on the printer base. If your laptop only has USB, use an SD card reader at the computer."],
        ["Use the knob.", "Turn the knob to highlight Print and press it to open the list. Highlight your file, then press to select and confirm."],
        ["Stay for the start.", "Watch the first layer and keep the SD card in while the print is running. If the file is missing, check the card and extension before you retry."]
      ],
      source: "https://www.creality.com/download/creality-ender-3-s1-3d-printer"
    },
    e5: {
      name: "Ender-5 Pro",
      media: "microSD card (TF)",
      volume: "220 × 220 × 300",
      title: "Print from a microSD card",
      intro: "Look for the cube-shaped frame and the Ender-5 Pro label on the base. The stock screen uses a knob, and the bed moves up and down inside the frame.",
      orientation: "Find the narrow TF slot on the front of the electronics enclosure, just left of the knob screen’s mounting upright. Insert the contact edge first, gold contacts up.",
      steps: [
        ["Save the file.", "Export the .gcode using the Ender-5 Pro or the lab-approved profile. Use a microSD reader or SD adapter at your computer. Eject the card before removing it."],
        ["Insert the small card.", "Put the bare microSD card into the TF slot while the printer is idle. The nearby USB port is for a computer connection."],
        ["Find your file.", "Press the knob to open the menu. Turn to Print from TF or Print from SD, then press to select your file. Some firmware offers Init. TF Card or Refresh if the list is empty."],
        ["Watch the bed move.", "Keep hands clear as the bed rises for the first layer. If it scrapes or repeatedly fails in the same area after cleaning and re-slicing, ask staff to check the bed."]
      ],
      source: "https://file-cdn.creality.com/product/dc3ae655-3343-488d-8503-b6c889e451ff"
    }
  },
  profileNotes: {
    cura: {
      ke: "Add the exact Creality Ender-3 V3 KE preset. If it’s missing from your version, use the lab’s updated Cura install or switch to OrcaSlicer or Creality Print.",
      s1: "Add the exact Creality Ender-3 S1 preset. The S1 Pro and S1 Plus have different presets.",
      e5: "Cura lists a Creality Ender-5 preset. Use it for this Pro only if SAPL staff have verified it for this machine. For a named Ender-5 Pro preset, check OrcaSlicer."
    },
    orca: {
      ke: "In the Creality list, enable Ender-3 V3 KE and the installed nozzle size. The V3, SE, and KE have different presets.",
      s1: "In the Creality list, enable Ender-3 S1 and the installed nozzle size. Skip the S1 Pro, S1 Plus, and Sonic variants.",
      e5: "Look for Creality Ender-5 Pro (2019) in the Creality list. If your version doesn’t offer it, use the lab’s approved preset or ask which slicer version to use."
    },
    creality: {
      ke: "Under Add Printer, choose Ender-3 V3 KE and confirm the installed nozzle size. This walkthrough uses offline USB export.",
      s1: "Choose the exact Ender-3 S1 preset and use local G-code export to your SD card. If the preset is absent in your version, try Cura or OrcaSlicer.",
      e5: "The current Creality Print profile list omits the Ender-5 Pro. Try the named Pro preset in OrcaSlicer or use the slicer profile approved by SAPL staff."
    },
    prusa: {
      ke: "Check for Ender-3 V3 KE and the installed nozzle size. If you don’t see an exact lab-approved profile, slice the KE in Creality Print or OrcaSlicer.",
      s1: "Choose the Creality Ender-3 S1 preset only if it matches the lab printer and nozzle. Use the lab-approved slicer if that preset is missing.",
      e5: "Look for Ender-5 Pro and confirm the nozzle. Use the lab-approved OrcaSlicer profile if the exact profile is missing. An Ender-5 or Ender-5 Plus preset may use different machine settings."
    }
  },
  slicers: {
    cura: {
      name: "UltiMaker Cura",
      source: "https://support.ultimaker.com/articles/Knowledge/1667411132925",
      download: "https://ultimaker.com/software/ultimaker-cura/",
      steps: [
        ["Add the printer", "Settings › Printer › Add Printer", "Look under non-networked printers and select the exact Creality model. Confirm the nozzle size in the printer settings."],
        ["Import and place", "File › Open File(s) · Rotate · Scale", "Open an STL, OBJ, or 3MF. Put the largest suitable flat face on the bed, then check one known measurement in millimeters."],
        ["Choose a starting preset", "Prepare › Material and Print Settings", "Pick the loaded material and a standard quality preset. Use Custom or the settings search to find wall count, infill, supports, and build plate adhesion."],
        ["Slice the model", "Prepare › Slice", "Cura works out the nozzle moves and estimates time and material. Check that the model, supports, and brim fit on the plate."],
        ["Inspect the preview", "Preview › Layer slider", "Drag from the first layer upward. Look for complete first-layer outlines, floating sections without support, and fine details that have disappeared."],
        ["Export to the right media", "Save to Disk or Save to Removable Drive", "Save the .gcode with a short name such as spacer-ke.gcode. Copy it to the correct USB drive or card and eject it from the computer."]
      ]
    },
    orca: {
      name: "OrcaSlicer",
      source: "https://github.com/OrcaSlicer/OrcaSlicer/wiki",
      download: "https://github.com/OrcaSlicer/OrcaSlicer/releases/latest",
      steps: [
        ["Add the printer", "Setup Wizard or printer preset manager", "Enable the exact Creality model and the nozzle variant installed on the printer. Confirm the preset in the Printer dropdown."],
        ["Import and place", "Prepare › Add model · Rotate · Lay on Face", "Import the STL, OBJ, STEP, or 3MF. Check the scale in millimeters and lay a wide flat face on the plate. Make sure any project you open hasn’t switched your printer."],
        ["Choose a starting preset", "Prepare › Filament · Process", "Match the loaded filament and choose the standard process preset. Look under Quality for layer height, Strength for walls and infill, Support for scaffolding, and Others for brim controls."],
        ["Slice the plate", "Slice plate", "This computes the toolpaths for the active plate. Slice again after moving the model or changing a setting."],
        ["Inspect the preview", "Preview › Line Type · Layer slider", "Identify walls, infill, and supports by color. Scrub up from the first layer, check for islands, and review the time estimate."],
        ["Export to the right media", "Export G-code", "Use the local export option near the print controls. Save the .gcode from the current plate to your USB drive or SD card and eject it safely."]
      ]
    },
    creality: {
      name: "Creality Print",
      source: "https://wiki.creality.com/en/software/creality-print",
      download: "https://www.creality.com/pages/download-software",
      steps: [
        ["Add the printer", "Prepare › Printer dropdown or Add Printer", "Select the exact compatible printer and nozzle size. The options installed on lab computers can vary by Creality Print version."],
        ["Import and place", "Prepare › Import · Rotate · Lay on Face", "Open the STL, OBJ, STEP, or 3MF and put a broad face on the bed. Confirm size and keep the part inside the printable area."],
        ["Choose a starting preset", "Prepare › Filament · Process", "Choose the loaded material and a standard process. Find layer height, walls, infill, supports, and brim in the process settings. Names vary slightly between versions."],
        ["Slice the plate", "Slice plate", "Wait for the active plate to finish slicing. Review the estimated print time before committing to the job."],
        ["Inspect the preview", "Preview › Layer slider", "Check how the part touches the plate, then look through the upper layers for unsupported features, travel moves, and small details."],
        ["Export to the right media", "Export G-code or Local Export", "Use local export near the print controls. Copy the .gcode to the USB drive for the KE or the full-size SD card for the S1. Eject the media before leaving the computer."]
      ]
    },
    prusa: {
      name: "PrusaSlicer",
      source: "https://help.prusa3d.com/article/first-print-with-prusaslicer-3-0-0_1079761",
      download: "https://www.prusa3d.com/page/prusaslicer_424/",
      steps: [
        ["Add the printer", "Printer › Add printer", "Select the exact approved Ender preset and nozzle size. Older versions use the Configuration Wizard. If the profile is missing, use an approved slicer or import the lab’s PrusaSlicer profile if one is provided."],
        ["Import and place", "Prepare › Add · Place on face", "Open your STL, OBJ, STEP, or 3MF. Use Place on face to put a broad face on the plate. Check the size after import, especially with STL."],
        ["Choose a starting preset", "Prepare › Print settings · Filament · Printer", "Choose the approved print preset and the loaded material. Search for layer height, perimeters (walls), fill density, support material, or brim."],
        ["Slice the model", "Slice (Slice now in older versions)", "Slice and wait for the Preview. If you move or resize anything, slice the plate again."],
        ["Inspect the preview", "Preview › Vertical layer slider", "Drag the right slider all the way down for the first layer. Move up to look for unexpected gaps, islands, and support contact. Compare the time and material estimates before exporting."],
        ["Export to the right media", "Export › Local drive or removable media", "For these Enders, save a plain .gcode file. Use USB for the KE, full-size SD for the S1, or microSD for the 5 Pro. Eject the media before taking it downstairs."]
      ]
    }
  },
  symptoms: {
    gaps: "Round, separate lines can peel up. Start by checking for oil or debris, confirming the plate is seated, and trying a small test in a clean spot. Ask staff if gaps persist.",
    good: "Lines touch and look even, and the corners stay down. Watch until the whole first layer is finished.",
    scrape: "Thin or torn lines, ridges, or an audible scrape can signal a problem. Stop the print and ask staff to check the machine before restarting.",
    lift: "The edge curls upward and leaves a visible gap underneath. The nozzle can catch it and drag the print. Stop the job if the part is lifting, then let the plate cool before you handle it."
  },
  quiz: [
    {
      prompt:"The available printer has this model label. Which profile should you select before slicing?",
      art:"profile", alt:"Printer label reading Ender-3 S1.",
      choices:["Ender-3 V3 KE", "Ender-3 S1", "Ender-3 S1 Pro"], answer:1,
      why:"Match the exact model and the nozzle it actually has. Similar names can hide differences in size, starting moves, and speed.",
      review:["slicers","Choosing a slicer profile"]
    },
    {
      prompt:"You have a model file and the machine profile is correct. Which file goes on the printer’s card or USB drive?",
      art:"export", alt:"Three files labelled spacer.stl, spacer.3mf, and spacer.gcode.",
      choices:["The STL from the modeling app", "The editable 3MF project", "The G-code exported by the slicer"], answer:2,
      why:"The STL describes the shape and the 3MF can save your project. The exported G-code contains the moves for the chosen printer.",
      review:["file-formats","Model files and G-code"]
    },
    {
      prompt:"Which layer height would usually make the same sloping surface look smoother?",
      art:"height", alt:"Two copies of the same slope. A has thinner, shorter stair steps. B has thicker, taller steps.",
      choices:["A · 0.12 mm", "B · 0.28 mm", "Both create the same steps"], answer:0,
      why:"Thinner layers make smaller steps on the slope. The printer usually takes longer because it has more layers to put down.",
      review:["lab","Layer height"]
    },
    {
      prompt:"The walls and infill pattern are the same. What setting changed to put more orange lines inside the right-hand part?",
      art:"infill", alt:"Two cross-sections with the same two pink wall lines. The right cross-section has more closely spaced orange lines inside.",
      choices:["Wall count increased", "Layer height decreased", "Infill density increased"], answer:2,
      why:"Infill density changes how much of the inside is filled. With the same pattern, higher density generally packs lines closer and uses more plastic.",
      review:["lab","Infill and wall settings"]
    },
    {
      prompt:"You want a thicker shell around the outside and the same fill pattern in the middle. What should you change?",
      art:"walls", alt:"Two cross-sections with the same orange infill spacing. The right part has four pink wall loops; the left has two.",
      choices:["Raise the infill density", "Add more walls", "Add a wider brim"], answer:1,
      why:"Walls are printed around the perimeter of each layer. Extra wall loops thicken the shell directly.",
      review:["lab","Infill and wall settings"]
    },
    {
      prompt:"If you print this spacer upright, where does its overhanging rim need supports?",
      art:"supports", alt:"Side view of a spool-shaped spacer. A points above the top rim, B points beside the bottom rim, and C points under the wide top rim.",
      choices:["A · Above the rim", "B · Next to the base", "C · Under the top rim"], answer:2,
      why:"The top rim extends past the narrow neck, so its outer edge would start over empty space. Support goes underneath that overhang.",
      review:["supports-guide","Supports and overhangs"]
    },
    {
      prompt:"Plan A cuts through the waist and sets each wide rim on the plate. Plan B cuts down the centre and lays each flat cut face on the plate. Which plans can avoid supports?",
      art:"cut-plans", alt:"Cut A crosses the narrow waist. Cut B runs lengthwise through the centre, dividing both rims in half.",
      solution:["cut-layouts","Plan A shows two halves with their wide rims down. Plan B shows two lengthwise halves with their flat cut faces down."],
      choices:["Plan A only", "Plan B only", "Both plans"], answer:2,
      why:"In both layouts, each new layer sits on material already printed. Plan A leaves a seam around the waist. Plan B leaves a seam running lengthwise across the rims and waist.",
      review:["supports-guide","Avoiding supports by splitting"]
    },
    {
      prompt:"Which first-layer preview shows a brim touching the part to help hold its edges down?",
      art:"brim", alt:"Top views of three first layers. A has a ring with a gap around the part. B has extra lines attached to the edges. C sits on a full rectangular base.",
      choices:["A · A ring with a gap", "B · Extra lines joined to the part", "C · A full base under the part"], answer:1,
      why:"A brim joins the outside edge of the first layer and widens the footprint. A skirt sits apart. A raft creates a base under the part.",
      review:["lab","Brims and first-layer adhesion"]
    },
    {
      prompt:"You pull the Preview layer slider down to the bottom. What can you check there?",
      art:"preview", alt:"The Preview slider is near the bottom, with only a thin first layer visible on the plate.",
      choices:["Which outlines touch the build plate on layer one", "How complete the top of the model will look", "How much filament is currently left on the spool"], answer:0,
      why:"At the bottom you see the first layer. Check the size and shape of the contact areas before you print.",
      review:["lab","Scrubbing the slicer preview"]
    },
    {
      prompt:"You’re taking your job to the stock Ender-3 S1. Which pictured media fits its print-file slot?",
      art:"media", alt:"A is a USB-A drive. B is a bare microSD card. C is a full-size SD card.",
      choices:["A · USB-A flash drive", "B · Bare microSD card", "C · Full-size SD card"], answer:2,
      why:"The S1 takes full-size SD. The Ender-5 Pro takes a bare microSD card, and the Ender-3 V3 KE takes USB-A.",
      review:["printers","Printer media and slots"]
    },
    {
      prompt:"Your file was sliced for PLA, but the printer has a PETG spool loaded. What’s a good next step?",
      art:"material", alt:"The slicer’s material profile says PLA, and the label on the loaded spool says PETG.",
      choices:["Change the filename from PLA to PETG", "Load approved PLA, or re-slice with the approved PETG profile", "Use the PLA file and add a brim"], answer:1,
      why:"Material profiles set print temperatures and other behaviour. Match the G-code to the material actually going through the nozzle.",
      review:["filament","Loading and checking filament"]
    },
    {
      prompt:"This corner is lifting into the nozzle’s path. What should you do before trying again?",
      art:"lift", alt:"An edge of the pink print has curled above the build plate and left a gap underneath.",
      choices:["Wait for more layers to push the corner back down", "Add a brim to the already-running print", "Stop the print, let it cool, then check the plate and footprint"], answer:2,
      why:"A lifted corner can catch the nozzle. A clean, seated plate and a wider footprint are good first checks. Ask staff if the problem keeps happening.",
      review:["care","Troubleshooting first-layer adhesion"]
    },
    {
      prompt:"The job is done and the bed still shows this temperature. When should you remove the print?",
      art:"cool", alt:"Printer screen says Print complete and shows a 56 °C bed next to a print on a flexible plate.",
      choices:["After the printer stops and the sheet is cool", "As soon as the screen says complete", "Once the nozzle cools, even if the sheet is still hot"], answer:0,
      why:"Let the plate and print cool before lifting the flexible sheet by the edges. A gentle flex can release the part safely.",
      review:["printers","After the print finishes"]
    }
  ]
};
