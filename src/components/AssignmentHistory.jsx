import { ArrowRight, Building2 } from 'lucide-react';
import { useI18n } from '../hooks/useI18n';
import { formatDateTime } from '../utils/format';

// Department assignment history of a report (public, for transparency).
export default function AssignmentHistory({ items }) {
  const { t } = useI18n();
  if (!items?.length) return null;
  return (
    <ol className="assignment-history">
      {items.map((item) => (
        <li key={item.id}>
          <Building2 size={14} />
          <div>
            <div className="assignment-line">
              {item.previous && (
                <><span className="muted">{item.previous.name}</span> <ArrowRight size={12} /> </>
              )}
              <strong>{item.department?.name || t('departments.unassignedLabel')}</strong>
            </div>
            {item.note && <p className="small">{item.note}</p>}
            <span className="muted small">{formatDateTime(item.created_at)}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}
