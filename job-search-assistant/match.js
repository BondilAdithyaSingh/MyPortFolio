export function lines(value) {
  return value.split(/\r?\n/).map((line) => line.trim().replace(/^[-•]\s+/, "")).filter(Boolean);
}

function normalize(value) {
  return value.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
}

function phrasePattern(value) {
  const escaped = normalize(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^\\p{L}\\p{N}+#_])${escaped}(?:$|[^\\p{L}\\p{N}+#_])`, "u");
}

export function compareEvidence(evidence, requirements) {
  const unique = [...new Map(requirements.map((requirement) => [normalize(requirement), requirement])).values()];
  const patterns = unique.map(phrasePattern);
  const found = new Set();
  const ranked = evidence.map((line, index) => {
    const normalized = normalize(line);
    const hits = patterns.reduce((count, pattern, requirementIndex) => {
      if (!pattern.test(normalized)) return count;
      found.add(requirementIndex);
      return count + 1;
    }, 0);
    return { line, index, hits };
  });
  ranked.sort((a, b) => b.hits - a.hits || a.index - b.index);
  return {
    matched: unique.filter((_, index) => found.has(index)),
    missing: unique.filter((_, index) => !found.has(index)),
    bullets: ranked.map(({ line }) => line),
  };
}
