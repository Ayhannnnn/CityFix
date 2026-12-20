import { getCategory, getPriority } from './constants';

// Transparent priority score (0-100):
//   selected priority  -> up to 55 points
//   category severity  -> up to 20 points
//   community votes    -> 3 points per vote, max 25 points
export function calculatePriorityScore({ priority, category, vote_count = 0 }) {
  const priorityPoints = getPriority(priority).points;
  const categoryPoints = getCategory(category).weight;
  const votePoints = Math.min((Number(vote_count) || 0) * 3, 25);
  const total = Math.min(priorityPoints + categoryPoints + votePoints, 100);

  let level = 'low';
  if (total >= 70) level = 'high';
  else if (total >= 45) level = 'medium';

  return {
    total,
    level,
    breakdown: [
      { label: `Selected priority (${getPriority(priority).label})`, points: priorityPoints, max: 55 },
      { label: `Category (${getCategory(category).label})`, points: categoryPoints, max: 20 },
      { label: `Community votes (${vote_count || 0})`, points: votePoints, max: 25 },
    ],
  };
}
