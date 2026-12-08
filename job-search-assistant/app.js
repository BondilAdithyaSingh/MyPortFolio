import { compareEvidence, lines } from "./match.js";

const presets = [
  { title: "Junior Backend Developer", requirements: ["TypeScript", "PostgreSQL", "REST APIs", "Docker", "Kubernetes"] },
  { title: "Junior QA Automation Engineer", requirements: ["Playwright", "TypeScript", "End-to-end tests", "CI/CD"] },
  { title: "Junior Full-Stack Developer", requirements: ["React", "TypeScript", "REST APIs", "PostgreSQL", "Accessibility"] },
];
const sampleEvidence = [
  "Built a React inventory dashboard with TypeScript and reusable form components.",
  "Implemented REST APIs backed by PostgreSQL and packaged development services with Docker.",
  "Wrote Playwright end-to-end tests for sign-in and inventory workflows.",
];
const get = (id) => document.getElementById(id);
const form = get("application");
const review = get("review");
const preset = get("preset");
let draft;
let docxLoad;

function list(id, items, empty) {
  get(id).replaceChildren(...(items.length ? items : [empty]).map((text) => {
    const item = document.createElement("li");
    item.textContent = text;
    return item;
  }));
}

function usePreset() {
  const selected = presets[preset.value];
  get("role").value = selected?.title ?? "";
  get("requirements").value = selected?.requirements.join("\n") ?? "";
}

function loadSample() {
  get("candidate").value = "Alex Morgan";
  get("evidence").value = sampleEvidence.join("\n");
  preset.value = "0";
  usePreset();
}

function invalidateReview() {
  review.hidden = true;
  draft = undefined;
  get("status").textContent = "";
}

preset.replaceChildren(...presets.map(({ title }, index) => new Option(title, index)), new Option("Custom role", "custom"));
preset.addEventListener("change", usePreset);
get("sample").addEventListener("click", () => {
  loadSample();
  invalidateReview();
  get("candidate").focus();
});
form.addEventListener("input", (event) => {
  event.target.setCustomValidity("");
  invalidateReview();
});
form.addEventListener("change", invalidateReview);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = get("candidate").value.trim();
  const role = get("role").value.trim();
  const evidence = lines(get("evidence").value);
  const requirements = lines(get("requirements").value);
  for (const [id, value] of [["candidate", name], ["role", role], ["evidence", evidence.length], ["requirements", requirements.length]]) {
    if (!value) {
      get(id).setCustomValidity("Enter at least one line of text.");
      get(id).reportValidity();
      return;
    }
  }
  const result = compareEvidence(evidence, requirements);
  draft = { name, role, bullets: result.bullets };
  get("result-role").textContent = role;
  get("score").textContent = `${result.matched.length} of ${result.matched.length + result.missing.length} phrases found`;
  get("draft-name").textContent = name;
  list("matched", result.matched, "No phrases were found.");
  list("missing", result.missing, "All supplied phrases were found.");
  list("draft-bullets", result.bullets);
  review.hidden = false;
  get("review-heading").focus();
});

function loadDocx() {
  if (!docxLoad) {
    docxLoad = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = new URL("./vendor/docx-9.6.1.js", import.meta.url);
      script.onload = () => window.docx ? resolve(window.docx) : reject(new Error("The Word library did not load."));
      script.onerror = () => {
        script.remove();
        reject(new Error("The Word library could not load. Try again."));
      };
      document.head.append(script);
    }).catch((error) => {
      docxLoad = undefined;
      throw error;
    });
  }
  return docxLoad;
}

get("download").addEventListener("click", async () => {
  const selected = draft;
  if (!selected) return;
  const button = get("download");
  const status = get("status");
  button.disabled = true;
  status.textContent = "Preparing your Word draft…";
  try {
    const { Document, HeadingLevel, Packer, Paragraph } = await loadDocx();
    const documentFile = new Document({
      styles: { default: { document: { run: { font: "Arial", size: 22 } } } },
      sections: [{ children: [
        new Paragraph({ text: selected.name, heading: HeadingLevel.TITLE }),
        new Paragraph({ text: "Experience and Skills", heading: HeadingLevel.HEADING_1 }),
        ...selected.bullets.map((text) => new Paragraph({ text, bullet: { level: 0 } })),
      ] }],
    });
    const blob = await Packer.toBlob(documentFile);
    if (selected !== draft) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const slug = selected.role.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    link.href = url;
    link.download = `${slug || "resume"}-draft.docx`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    status.textContent = "Word draft ready.";
  } catch (error) {
    if (selected === draft) status.textContent = error.message || "Could not export. Please try again.";
  } finally {
    button.disabled = false;
  }
});

loadSample();
