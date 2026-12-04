/* ==========================================================================
   IRIS DELCON — DATA FILE
   Everything the site renders for models, abilities and the results grid
   lives here. No build step: just edit, save, refresh.

   HOW TO ADD A MODEL
   1. Copy any block in MODELS below and paste it at the end (before the `]`).
   2. Give it a unique `slug` (lowercase, dashes). Images are looked up by slug:
        images/models/<slug>/cover.webp      <- cover on the tunnel (always safe / SFW)
        images/models/<slug>/01.webp ...     <- safe gallery images, shown first in the popup
        images/models/<slug>/nsfw-01.webp ... <- explicit images, popup only, after the safe set
      The extension comes from IMG_EXT below ("webp", "jpg" or "png"); all model and gallery images must use it.
   3. Set `results` to how many *safe* numbered images (01, 02, …) are in the folder.
      Set `nsfw` to how many `nsfw-01` … files there are (0 or omit if none).
      Explicit files must never be used as covers or in the Results grid (images/gallery/).
   4. Leave a field as "" if unknown — the site shows "TBD" for it. Don't invent stats.
   5. `civitai`: paste the full model URL, or leave "" to show "Civitai link TBD".

   Fields:
     slug, name, source (franchise), base, trigger, epochs, steps, description, civitai, results, nsfw
     note (optional) — small extra line shown in the viewer, e.g. "V2 details TBD"

   Content: the main page (hero, tunnel covers, Results grid) is SFW only.
   Explicit images live in nsfw-*.webp and are shown only inside a model's gallery
   popup, behind an 18+ confirm (stored in localStorage as iris-delcon-18plus).
   ========================================================================== */

window.IMG_EXT = "webp";

window.MODELS = [
  { slug: "felicia", name: "Felicia", source: "Darkstalkers", base: "Anima",
    trigger: "feliciads",
    epochs: "", steps: "", description: "Darkstalkers character LoRA trained on Anima.", civitai: "https://civitai.red/models/523761/felicia-or-dark-stalkers-or-pdxl-or-illustrious-or-anima", results: 8, nsfw: 4 },
  { slug: "leslie", name: "Leslie", source: "Demon Deals", base: "Anima",
    trigger: "lesliedd",
    epochs: "", steps: "", description: "Demon Deals character LoRA trained on Anima.", civitai: "https://civitai.red/models/254333/leslie-or-demon-deals-or-ponyxl-or-sd-15-or-illustrious-or-anima-or-moss", results: 4, nsfw: 8 },
  { slug: "queen-kami", name: "Queen Kami", source: "Cherry Mouse Street", base: "Anima",
    trigger: "queenkami",
    epochs: "", steps: "", description: "Cherry Mouse Street character LoRA trained on Anima.", civitai: "https://civitai.red/models/1250364/queen-kami-or-cherry-mouse-street-or-illustrious-xl-v10", results: 11, nsfw: 3 },
  { slug: "syx", name: "Syx", source: "Manaworld", base: "Anima",
    trigger: "syxmw",
    epochs: "", steps: "", description: "Manaworld character LoRA trained on Anima.", civitai: "https://civitai.red/models/2773659/syx-or-manaworld-or-anima", results: 5, nsfw: 7 },
  { slug: "veronika-red", name: "Veronika Red", source: "Manaworld", base: "Anima",
    trigger: "veronikared",
    epochs: "", steps: "", description: "Manaworld character LoRA trained on Anima.", civitai: "https://civitai.red/models/3059537/veronika-red-or-manaworld-or-anima-or-moss", results: 4, nsfw: 7 }
];

/* Results grid (section 5). Files live in images/gallery/ (same extension as IMG_EXT).
   w/h = the image's pixel size (helps layout; any ratio works).
   `model` is optional: a slug from MODELS, shown as the caption. */
window.GALLERY = [
  { src: "images/gallery/01.webp", w: 896, h: 1152, model: "felicia" },
  { src: "images/gallery/02.webp", w: 896, h: 1152, model: "queen-kami" },
  { src: "images/gallery/03.webp", w: 896, h: 1152, model: "syx" },
  { src: "images/gallery/04.webp", w: 896, h: 1152, model: "leslie" },
  { src: "images/gallery/05.webp", w: 896, h: 1152, model: "veronika-red" },
  { src: "images/gallery/06.webp", w: 896, h: 1152, model: "felicia" },
  { src: "images/gallery/07.webp", w: 896, h: 1152, model: "queen-kami" },
  { src: "images/gallery/08.webp", w: 896, h: 1152, model: "syx" },
  { src: "images/gallery/09.webp", w: 896, h: 1152, model: "leslie" },
  { src: "images/gallery/10.webp", w: 896, h: 1152, model: "veronika-red" },
  { src: "images/gallery/11.webp", w: 896, h: 1152, model: "felicia" },
  { src: "images/gallery/12.webp", w: 896, h: 1152, model: "queen-kami" }
];

/* Power profile (section 4). stats: label + value 0-100. Edit freely. */
window.POWERS = [
  {
    id: "PWR-01", name: "LoRA training",
    desc: "Character and style LoRAs on Anima and friends. Tuned learning rates, sane step counts, checkpoints that actually generalize.",
    stats: [["Fidelity", 92], ["Flexibility", 78], ["Consistency", 90], ["Speed", 64], ["Range", 74]]
  },
  {
    id: "PWR-02", name: "Dataset captioning",
    desc: "Curating, cropping and tagging datasets, with WD tagging passes and hand cleanup so the trigger word means one thing.",
    stats: [["Curation", 88], ["Tagging", 94], ["Cleanup", 82], ["Speed", 76], ["Range", 70]]
  },
  {
    id: "PWR-03", name: "ComfyUI workflows",
    desc: "Node graphs for repeatable results: LoRA stacking, upscaling, face fixes and batch runs you can rerun next month.",
    stats: [["Graphs", 90], ["Automation", 80], ["Debugging", 86], ["Speed", 72], ["Range", 84]]
  },
  {
    id: "PWR-04", name: "AI video",
    desc: "Bringing stills to motion with Wan 2.2 and LTX. Short loops, camera moves and character consistency across frames.",
    stats: [["Motion", 76], ["Consistency", 68], ["Control", 72], ["Speed", 52], ["Range", 66]]
  }
];
