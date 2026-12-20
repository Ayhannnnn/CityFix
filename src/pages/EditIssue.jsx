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

export default function EditIssue() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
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
      toast.success('Report updated.');
      navigate(`/issues/${id}`);
    } catch (err) {
      if (newImageUrl) await deleteIssueImage(newImageUrl);
      toast.error(getErrorMessage(err, 'Could not update the report.'));
      setSubmitting(false);
    }
  }

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!issue) {
    return <EmptyState title="Report not found" message="It may have been deleted."
      action={<Link to="/my-reports" className="btn btn-primary">My reports</Link>} />;
  }
  if (issue.user_id !== user.id || issue.status !== 'pending') {
    return (
      <EmptyState icon={Lock} title="This report cannot be edited"
        message="Only the author can edit a report, and only while it is still pending review."
        action={<Link to={`/issues/${id}`} className="btn btn-primary">View report</Link>} />
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <Link to={`/issues/${id}`} className="back-link"><ArrowLeft size={16} /> Back to report</Link>
          <h1>Edit report <span className="issue-code">{issue.report_code}</span></h1>
          <p className="muted">You can edit this report while it is pending.</p>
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
        submitLabel="Save changes"
      />
    </div>
  );
}
