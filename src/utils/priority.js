import { getCategory, getPriority } from './constants';

// Transparent priority score (0-100):
//   selected priority  -> up to 55 points
//   category severity  -> up to 20 points
//   community votes    -> 3 points per vote, max 25 points
export function calculatePriorityScore({ priority, category, vote_count = 0 }) {
  const priorityPoints = getPriority(priority).points;
  const categoryPoints = getCategory(category).weight;
  const votes = Number(vote_count) || 0;
  const votePoints = Math.min(votes * 3, 25);
  const total = Math.min(priorityPoints + categoryPoints + votePoints, 100);

  let level = 'low';
  if (total >= 70) level = 'high';
  else if (total >= 45) level = 'medium';

  // Labels are translation keys + values, rendered by <PriorityScore>.
  return {
    total,
    level,
    breakdown: [
      { key: 'score.selected', vars: { valueKey: `priority.${getPriority(priority).value}` }, points: priorityPoints, max: 55 },
      { key: 'score.category', vars: { valueKey: `category.${getCategory(category).value}` }, points: categoryPoints, max: 20 },
      { key: 'score.votes', vars: { count: votes }, points: votePoints, max: 25 },
    ],
  };
}
