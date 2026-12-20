import { useState } from 'react';
import { getCategory } from '../utils/constants';

// Shows the uploaded photo, or a category illustration when there is none.
export default function IssueImage({ issue, className = '' }) {
  const [failed, setFailed] = useState(false);
  const category = getCategory(issue.category);
  const Icon = category.icon;

  if (issue.image_url && !failed) {
    return (
      <img
        src={issue.image_url}
        alt={issue.title}
        className={`issue-image ${className}`}
        loading="lazy"
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <div className={`issue-image issue-image-placeholder cat-${category.value} ${className}`}>
      <Icon size={36} strokeWidth={1.5} />
      <span>{failed ? 'Image unavailable' : 'No photo'}</span>
    </div>
  );
}
