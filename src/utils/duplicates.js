// Simple, explainable duplicate detection done in the browser.
// Compares category (must match), title words and address words, and the
// distance between pins when coordinates are available.

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'on', 'in', 'at', 'of', 'and', 'or', 'to', 'near', 'is', 'are',
  'street', 'st', 'avenue', 'ave', 'baku', 'road', 'with', 'for', 'by',
]);

export function tokenize(text = '') {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));
}

export function jaccard(a, b) {
  const setA = new Set(a);
  const setB = new Set(b);
  if (!setA.size || !setB.size) return 0;
  let shared = 0;
  setA.forEach((word) => { if (setB.has(word)) shared += 1; });
  return shared / (setA.size + setB.size - shared);
}

export function distanceMeters(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function findSimilarIssues(draft, candidates, excludeId) {
  const titleTokens = tokenize(draft.title);
  const addressTokens = tokenize(draft.address);
  const hasCoords = draft.latitude != null && draft.longitude != null;

  return candidates
    .filter((issue) => issue.id !== excludeId && issue.category === draft.category)
    .map((issue) => {
      const titleScore = jaccard(titleTokens, tokenize(issue.title));
      const addressScore = jaccard(addressTokens, tokenize(issue.address));
      const distance = hasCoords
        ? distanceMeters(draft.latitude, draft.longitude, issue.latitude, issue.longitude)
        : null;
      const nearby = distance != null && distance <= 300;

      const score = titleScore * 0.5 + addressScore * 0.3 + (nearby ? 0.3 : 0);
      // Reasons are translation keys (+ values), rendered by <DuplicateWarning>.
      const reasons = [{ key: 'form.reasonCategory' }];
      if (titleScore >= 0.25) reasons.push({ key: 'form.reasonTitle' });
      if (addressScore >= 0.3) reasons.push({ key: 'form.reasonAddress' });
      if (nearby) reasons.push({ key: 'form.reasonDistance', vars: { meters: Math.round(distance) } });

      return { issue, score, reasons };
    })
    .filter((match) => match.score >= 0.25 && match.reasons.length > 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}
