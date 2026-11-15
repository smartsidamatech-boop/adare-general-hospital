import React, { useCallback, useEffect, useState } from 'react';
import { api, auth, get, patch } from '../lib/api.js';

const emptyForm = { title: '', description: '', category: 'research' };
const categories = [
  ['research', 'Research'],
  ['guideline', 'Clinical guideline'],
  ['report', 'Report'],
  ['policy', 'Policy'],
  ['other', 'Other'],
];

export default function ResearchDocumentsView({ toast }) {
  const [documents, setDocuments] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [notes, setNotes] = useState({});
  const [busy, setBusy] = useState(false);
  const canReview = ['hospital_admin', 'super_admin'].includes(auth.user?.role);

  const load = useCallback(() => get('/admin/research-documents')
    .then(data => setDocuments(data.documents || []))
    .catch(error => toast(error.message)), [toast]);

  useEffect(() => { load(); }, [load]);

  const upload = async (event) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const file = formElement.elements.document.files?.[0];
    if (!file) { toast('Choose a PDF document to upload.'); return; }
    const body = new FormData();
    Object.entries(form).forEach(([key, value]) => body.append(key, value));
    body.append('document', file);
    setBusy(true);
    try {
      await api('/admin/research-documents', { method: 'POST', body });
      toast('Document uploaded for administrator approval.');
      setForm(emptyForm);
      formElement.reset();
      await load();
    } catch (error) {
      toast(error.message);
    } finally {
      setBusy(false);
    }
  };

  const review = async (document, status) => {
    const review_note = notes[document.id] || '';
    if (status === 'REJECTED' && !review_note.trim()) {
      toast('Enter a reason before rejecting this document.');
      return;
    }
    try {
      await patch(`/admin/research-documents/${document.id}/review`, { status, review_note });
      toast(status === 'APPROVED' ? 'Document approved and published.' : 'Document rejected.');
      await load();
    } catch (error) {
      toast(error.message);
    }
  };

  const download = async (document) => {
    try {
      const response = await fetch(`/api/admin/research-documents/${document.id}/download`, {
        headers: auth.token ? { Authorization: `Bearer ${auth.token}` } : {},
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || `Download failed (${response.status}).`);
      }
      const url = URL.createObjectURL(await response.blob());
      const link = window.document.createElement('a');
      link.href = url;
      link.download = document.original_name;
      window.document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (error) {
      toast(error.message);
    }
  };

  return <>
    <form className="panel" onSubmit={upload}>
      <h3>Upload research or hospital document</h3>
      <p className="muted" style={{ marginBottom: 14 }}>
        Upload a PDF with its title and category. Files remain private until a hospital administrator approves them.
      </p>
      <div className="form-grid">
        <div className="field"><label htmlFor="rd-title">Document title</label>
          <input id="rd-title" required minLength="3" maxLength="240" value={form.title}
            onChange={event => setForm({ ...form, title: event.target.value })} /></div>
        <div className="field"><label htmlFor="rd-category">Category</label>
          <select id="rd-category" value={form.category}
            onChange={event => setForm({ ...form, category: event.target.value })}>
            {categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select></div>
        <div className="field"><label htmlFor="rd-file">PDF document</label>
          <input id="rd-file" name="document" required type="file" accept=".pdf,application/pdf" /></div>
      </div>
      <div className="field"><label htmlFor="rd-description">Description</label>
        <textarea id="rd-description" rows="3" maxLength="5000" value={form.description}
          onChange={event => setForm({ ...form, description: event.target.value })} /></div>
      <button className="btn btn-primary" disabled={busy}>{busy ? 'Uploading…' : 'Upload for approval'}</button>
    </form>

    <div className="panel">
      <h3>Research and document submissions</h3>
      <div className="table-wrap"><table>
        <thead><tr><th>Document</th><th>Category</th><th>Status</th><th>Uploaded</th><th>File</th><th>Review</th></tr></thead>
        <tbody>
          {documents.map(document => <tr key={document.id}>
            <td><strong>{document.title}</strong>
              {document.description && <><br /><span className="muted">{document.description}</span></>}
              <br /><span className="muted">{document.uploader_name || 'Former staff member'}</span>
              {document.review_note && <><br /><span className="muted">Review note: {document.review_note}</span></>}
            </td>
            <td>{categories.find(([value]) => value === document.category)?.[1] || document.category}</td>
            <td><span className={`status-pill st-${document.status}`}>{document.status.toLowerCase()}</span></td>
            <td>{new Date(document.created_at).toLocaleDateString()}</td>
            <td><button className="btn btn-outline btn-sm" onClick={() => download(document)}>{document.original_name}</button></td>
            <td>{canReview && document.status === 'PENDING' ? <div style={{ minWidth: 180 }}>
              <input aria-label={`Review note for ${document.title}`} placeholder="Note (required to reject)"
                value={notes[document.id] || ''}
                onChange={event => setNotes({ ...notes, [document.id]: event.target.value })} />
              <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                <button className="btn btn-primary btn-sm" onClick={() => review(document, 'APPROVED')}>Approve</button>
                <button className="btn btn-outline btn-sm" onClick={() => review(document, 'REJECTED')}>Reject</button>
              </div>
            </div> : document.reviewer_name || 'Awaiting administrator'}</td>
          </tr>)}
          {!documents.length && <tr><td colSpan="6" className="muted">No research documents have been uploaded.</td></tr>}
        </tbody>
      </table></div>
    </div>
  </>;
}
