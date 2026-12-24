import { useState } from 'react';
import { getCategory } from '../utils/constants';
import { useI18n } from '../hooks/useI18n';

// Shows the uploaded photo, or a category illustration when there is none.
export default function IssueImage({ issue, src, className = '' }) {
  const { t } = useI18n();
  const [failed, setFailed] = useState(false);
  const category = getCategory(issue.category);
  const Icon = category.icon;
  const url = src ?? issue.image_url;

  if (url && !failed) {
    return (
      <img
        src={url}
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
      <span>{failed ? t('common.imageUnavailable') : t('common.noPhoto')}</span>
    </div>
  );
}
