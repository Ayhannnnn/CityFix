import { useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import IssueImage from './IssueImage';
import { useI18n } from '../hooks/useI18n';

// Before/after comparison slider. The "after" photo is the base layer and the
// "before" layer is clipped from the right. A transparent range input on top
// makes the whole area draggable and keyboard-accessible.
export default function BeforeAfter({ issue }) {
  const { t } = useI18n();
  const [position, setPosition] = useState(50);
  const before = issue.image_url;
  const after = issue.resolved_image_url;

  // No original photo: show the result alone, labelled "After".
  if (!before) {
    return (
      <div className="ba ba-single">
        <IssueImage issue={issue} src={after} />
        <span className="ba-label ba-label-after">{t('details.after')}</span>
      </div>
    );
  }

  return (
    <div className="ba" style={{ '--pos': `${position}%` }}>
      <IssueImage issue={issue} src={after} />
      <div className="ba-before" aria-hidden="true">
        <IssueImage issue={issue} src={before} />
      </div>
      <div className="ba-divider" aria-hidden="true">
        <span className="ba-handle"><MoveHorizontal size={18} /></span>
      </div>
      <span className="ba-label ba-label-before">{t('details.before')}</span>
      <span className="ba-label ba-label-after">{t('details.after')}</span>
      <input
        type="range"
        min="0"
        max="100"
        value={position}
        onChange={(e) => setPosition(Number(e.target.value))}
        className="ba-range"
        aria-label={t('details.compareLabel')}
      />
    </div>
  );
}
