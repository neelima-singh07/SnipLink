import { useState } from 'react';
import {
  AlertIcon,
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  LinkIcon,
  RefreshIcon,
  TrashIcon,
} from './Icons.jsx';

function formatDate(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function splitUrlDisplay(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    const path = `${parsed.pathname}${parsed.search}`;
    return {
      host: parsed.hostname.replace(/^www\./, ''),
      path: path === '/' ? '' : path,
    };
  } catch {
    return { host: rawUrl, path: '' };
  }
}

function getLinkStatus(item) {
  if (!item.isActive) {
    return { label: 'Inactive', isActive: false };
  }
  if (item.expiresAt && new Date(item.expiresAt).getTime() <= Date.now()) {
    return { label: 'Expired', isActive: false };
  }
  return { label: 'Active', isActive: true };
}

export default function UrlList({ urls, isLoading, error, onRefresh, onDelete }) {
  const [copiedId, setCopiedId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState('');

  async function handleCopyRow(item) {
    try {
      await navigator.clipboard.writeText(item.shortUrl);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setCopiedId(null);
    }
  }

  async function handleDeleteRow(item) {
    const confirmed = window.confirm(`Delete short link ${item.shortUrl}?`);
    if (!confirmed) {
      return;
    }

    setDeleteError('');
    setDeletingId(item.id);
    try {
      await onDelete(item.id);
    } catch (err) {
      setDeleteError(err.message || 'Could not delete this link.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="card list-card">
      <div className="list-header">
        <div>
          <div className="list-title-row">
            <h2>Your Links</h2>
            <span className="count-pill">{urls.length}</span>
          </div>
          <p className="muted-text">Private links owned by your account.</p>
        </div>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={onRefresh}
          disabled={isLoading}
        >
          <RefreshIcon size={14} className={isLoading ? 'spin' : ''} />
          <span>{isLoading ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>

      {(error || deleteError) && (
        <div className="feedback feedback-error" role="alert" style={{ marginBottom: '1rem' }}>
          <AlertIcon size={16} />
          <span>{deleteError || error}</span>
        </div>
      )}

      {isLoading && urls.length === 0 ? (
        <div className="empty-state">
          <strong>Loading your links...</strong>
          <span>Fetching your latest URLs and click counts.</span>
        </div>
      ) : urls.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <LinkIcon size={20} />
          </div>
          <strong>No short links yet</strong>
          <span>Paste a long URL above to generate your first shareable link.</span>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="url-table">
            <thead>
              <tr>
                <th>Short Link</th>
                <th>Destination</th>
                <th>Status</th>
                <th>Created</th>
                <th className="numeric-col">Clicks</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {urls.map((item) => {
                const { host, path } = splitUrlDisplay(item.originalUrl);
                const status = getLinkStatus(item);
                const isCopied = copiedId === item.id;
                const isDeleting = deletingId === item.id;

                return (
                  <tr key={item.id}>
                    <td data-label="Short Link">
                      <a
                        href={item.shortUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="short-link-chip"
                      >
                        <span>/{item.shortCode}</span>
                        <ExternalLinkIcon size={12} />
                      </a>
                    </td>
                    <td data-label="Destination" className="original-cell">
                      <a
                        href={item.originalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="original-link"
                        title={item.originalUrl}
                      >
                        <span className="original-host">{host}</span>
                        {path && <span className="original-path">{path}</span>}
                      </a>
                    </td>
                    <td data-label="Status">
                      <span
                        className={`status-pill ${
                          status.isActive ? 'status-active' : 'status-inactive'
                        }`}
                      >
                        {status.label}
                      </span>
                    </td>
                    <td data-label="Created" className="date-cell">
                      {formatDate(item.createdAt)}
                    </td>
                    <td data-label="Clicks" className="numeric-col">
                      <span className="clicks-badge">{item.clickCount}</span>
                    </td>
                    <td data-label="Actions">
                      <div className="row-actions">
                        <button
                          type="button"
                          className={`btn btn-small ${isCopied ? 'btn-small-copied' : ''}`}
                          onClick={() => handleCopyRow(item)}
                        >
                          {isCopied ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
                          <span>{isCopied ? 'Copied' : 'Copy'}</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-small btn-danger"
                          onClick={() => handleDeleteRow(item)}
                          disabled={isDeleting}
                          aria-label={`Delete ${item.shortCode}`}
                        >
                          <TrashIcon size={13} />
                          <span>{isDeleting ? '...' : 'Delete'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
