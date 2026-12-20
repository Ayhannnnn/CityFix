import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Lock, ArrowLeft } from 'lucide-react';
import IssueForm from '../components/IssueForm';
import { PageLoader } from '../components/Loader';
import { EmptyState, ErrorState } from '../components/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { getIssueById, updateIssue } from '../services/issueService';
import { uploadIssueImage, deleteIssueImage } from '../services/storageService';
import { getErrorMessage } from '../utils/errors';
import { useI18n } from '../hooks/useI18n';

export default function EditIssue() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setIssue(await getIssueById(id));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSubmit({ values, imageFile, existingImage }) {
    setSubmitting(true);
    let newImageUrl = null;
    try {
      if (imageFile) newImageUrl = await uploadIssueImage(imageFile, user.id);
      const finalImage = newImageUrl || existingImage || null;
      await updateIssue(id, { ...values, imageUrl: finalImage });
      // Clean up the old photo if it was replaced or removed.
      if (issue.image_url && issue.image_url !== finalImage) await deleteIssueImage(issue.image_url);
      toast.success('edit.updated');
      navigate(`/issues/${id}`);
    } catch (err) {
      if (newImageUrl) await deleteIssueImage(newImageUrl);
      toast.error(getErrorMessage(err, 'errors.updateFailed'));
      setSubmitting(false);
    }
  }

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!issue) {
    return <EmptyState title={t('edit.notFound')} message={t('edit.notFoundText')}
      action={<Link to="/my-reports" className="btn btn-primary">{t('nav.myReports')}</Link>} />;
  }
  if (issue.user_id !== user.id || issue.status !== 'pending') {
    return (
      <EmptyState icon={Lock} title={t('edit.locked')}
        message={t('edit.lockedText')}
        action={<Link to={`/issues/${id}`} className="btn btn-primary">{t('edit.viewReport')}</Link>} />
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <Link to={`/issues/${id}`} className="back-link"><ArrowLeft size={16} /> {t('edit.back')}</Link>
          <h1>{t('edit.title')} <span className="issue-code">{issue.report_code}</span></h1>
          <p className="muted">{t('edit.subtitle')}</p>
        </div>
      </div>
      <IssueForm
        initialValues={{
          title: issue.title,
          category: issue.category,
          description: issue.description,
          address: issue.address,
          latitude: String(issue.latitude),
          longitude: String(issue.longitude),
          priority: issue.priority,
        }}
        initialImageUrl={issue.image_url}
        excludeId={issue.id}
        voteCount={issue.vote_count}
        onSubmit={handleSubmit}
        submitting={submitting}
        submitLabel={t('common.save')}
      />
    </div>
  );
}
