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
    { prompt: "You just downloaded an STL. What goes on the printer’s drive or card?", choices: ["The same STL", "G-code sliced for that exact printer", "A screenshot of the model"], answer: 1, why: "The slicer turns the shape into machine moves. Slice again if you change printers." },
    { prompt: "What do thinner layers usually change?", choices: ["The part needs no supports", "The part gets wider", "Slopes can look smoother and printing takes more passes"], answer: 2, why: "Thinner layers leave smaller steps on slopes, but the nozzle has to make more passes." },
    { prompt: "Which media fits the stock Ender-3 S1?", choices: ["Full-size SD card", "USB-A flash drive", "Bare microSD card"], answer: 0, why: "The S1 has a full-size SD slot. The KE uses a USB drive and the Ender-5 Pro uses microSD (TF)." },
    { prompt: "What does a brim add?", choices: ["More fill in the middle of the part", "Extra lines around the base to help it stick", "A set of pillars underneath every overhang"], answer: 1, why: "A brim widens the first-layer footprint and can help keep corners down." },
    { prompt: "A corner starts lifting during the first layer. What can you try at the next attempt?", choices: ["Turn the bed knobs while it’s moving", "Pull the part off while it’s printing", "Clean and reseat the plate, or put a broader face down and re-slice"], answer: 2, why: "You can improve the footprint and remove oil without changing machine calibration." },
    { prompt: "What should you check before taking a finished print off?", choices: ["The printer has stopped moving and the plate has cooled", "The nozzle is still at printing temperature", "The media is still being read"], answer: 0, why: "When the flexible sheet is cool, lift it by the edges and gently flex it to pop the print off." },
    { prompt: "Where does filament go first on the KE and S1?", choices: ["Into the nozzle from underneath", "Through the runout sensor, then into the print head", "Around the side of the sensor"], answer: 1, why: "Thread the sensor first so it can detect when the filament runs out." },
    { prompt: "This spool-shaped part has two wide rims and a narrow middle. Where would the slicer add supports if you printed it upright?", image: "spacer-quiz.png", alt: "A pink spool-shaped part standing on its bottom rim, with a second wide rim at the top.", choices: ["Under the rim at the top", "On top of the upper rim", "Between the bottom rim and the build plate"], answer: 0, why: "The top rim extends beyond the narrow middle and starts over empty space. Supports give it something to print on." },
    { prompt: "What can you check by moving the Preview layer slider all the way down?", choices: ["How long the last layer takes", "How much filament is left on the spool", "Which parts of the model touch the build plate on layer one"], answer: 2, why: "The bottom of the slider shows the first layer. Check the contact area and look for gaps before exporting." }
  ]
};
