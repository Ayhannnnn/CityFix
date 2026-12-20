import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import IssueForm from '../components/IssueForm';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { createIssue } from '../services/issueService';
import { uploadIssueImage, deleteIssueImage } from '../services/storageService';
import { getErrorMessage } from '../utils/errors';
import { useI18n } from '../hooks/useI18n';

export default function ReportIssue() {
  const { user } = useAuth();
  const toast = useToast();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit({ values, imageFile }) {
    setSubmitting(true);
    let imageUrl = null;
    try {
      // 1. Upload the photo to Supabase Storage
      if (imageFile) imageUrl = await uploadIssueImage(imageFile, user.id);
      // 2. Insert the report (status defaults to "pending" in the database)
      const created = await createIssue({ ...values, imageUrl, userId: user.id });
      toast.success(t('report.submitted', { code: created.report_code }));
      navigate(`/issues/${created.id}`);
    } catch (error) {
      // Do not leave an orphaned image if the insert failed.
      if (imageUrl) await deleteIssueImage(imageUrl);
      toast.error(getErrorMessage(error, 'errors.submitFailed'));
      setSubmitting(false);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>{t('report.title')}</h1>
          <p className="muted">{t('report.subtitle')}</p>
        </div>
      </div>
      <IssueForm onSubmit={handleSubmit} submitting={submitting} submitLabel={t('report.submit')} />
    </div>
  );
}
