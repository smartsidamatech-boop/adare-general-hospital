import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { get } from '../lib/api.js';

const categoryLabels = {
  research: 'Research',
  guideline: 'Clinical guideline',
  report: 'Report',
  policy: 'Policy',
  other: 'Other',
};

export default function Research() {
  const [documents, setDocuments] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Research & Documents — Adare General Hospital';
    get('/research-documents')
      .then(data => setDocuments(data.documents || []))
      .catch(reason => {
        setError(reason.message);
        setDocuments([]);
      });
  }, []);

  return (
    <div className="wrap" style={{ padding: '34px 20px 60px' }}>
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link> / Research &amp; Documents</nav>
      <div className="sec-head" style={{ marginTop: 10 }}>
        <div><span className="label">Knowledge and clinical resources</span><h2>Research &amp; Documents</h2></div>
      </div>
      <p className="muted" style={{ maxWidth: 760, marginBottom: 24 }}>
        Browse hospital research, reports, and clinical resources. Documents are made available here only after hospital review.
      </p>
      {error && <div className="alert error" role="alert">Documents could not be loaded: {error}</div>}
      <div className="card-grid">
        {documents === null && [...Array(3)].map((_, index) =>
          <div key={index} className="skeleton" style={{ height: 190 }} />)}
        {documents?.map(item => (
          <article className="card" key={item.id} style={{ padding: 22 }}>
            <span className="tag">{categoryLabels[item.category] || item.category}</span>
            <h3 style={{ marginTop: 12 }}>{item.title}</h3>
            {item.description && <p className="muted" style={{ fontSize: 14 }}>{item.description}</p>}
            <p className="meta" style={{ marginTop: 12 }}>
              Published {item.reviewed_at ? new Date(item.reviewed_at).toLocaleDateString() : ''}
              {' · '}{(item.file_size / (1024 * 1024)).toFixed(1)} MB
            </p>
            <a className="btn btn-outline btn-sm" href={item.download_url} style={{ marginTop: 14 }}>
              Download PDF
            </a>
          </article>
        ))}
        {documents?.length === 0 && !error &&
          <p className="muted">There are no approved research documents to display yet.</p>}
      </div>
    </div>
  );
}
