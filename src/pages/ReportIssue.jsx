import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import IssueForm from '../components/IssueForm';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { createIssue } from '../services/issueService';
import { uploadIssueImage, deleteIssueImage } from '../services/storageService';
import { getErrorMessage } from '../utils/errors';

export default function ReportIssue() {
  const { user } = useAuth();
  const toast = useToast();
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
      toast.success(`Report ${created.report_code} submitted. Thank you!`);
      navigate(`/issues/${created.id}`);
    } catch (error) {
      // Do not leave an orphaned image if the insert failed.
      if (imageUrl) await deleteIssueImage(imageUrl);
      toast.error(getErrorMessage(error, 'Could not submit your report.'));
      setSubmitting(false);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Report an issue</h1>
          <p className="muted">Tell us what is wrong and where. Clear details help city teams fix it faster.</p>
        </div>
      </div>
      <IssueForm onSubmit={handleSubmit} submitting={submitting} submitLabel="Submit report" />
    </div>
  );
}
