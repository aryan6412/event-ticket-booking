function hashEventCode(code) {
  let hash = 2166136261;
  const input = code || "STAGEPASS";
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function generateBarcodeBars(eventCode, count = 22) {
  let state = hashEventCode(String(eventCode || "").trim()) || 135792468;
  const bars = [];

  for (let i = 0; i < count; i += 1) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    const unsigned = state >>> 0;
    bars.push({
      width: (unsigned % 3) + 1 + (i % 5 === 0 ? 1 : 0),
      gap: ((unsigned >>> 4) % 2) + 1,
    });
  }

  return bars;
}
