import { useState } from 'react';
import { AlertIcon, GlobeIcon, PenIcon, SendIcon } from './Icons.jsx';

const API_HOST = (() => {
  const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
  try {
    return new URL(base).host;
  } catch {
    return 'localhost:5000';
  }
})();

function getClientValidationError(rawUrl, rawAlias) {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return 'Please paste a long URL to shorten.';
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return 'Please enter a valid URL starting with http:// or https://.';
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return 'Only HTTP and HTTPS URLs are allowed.';
  }

  const trimmedAlias = rawAlias.trim();
  if (trimmedAlias) {
    if (trimmedAlias.length < 3 || trimmedAlias.length > 32) {
      return 'Custom alias must be between 3 and 32 characters.';
    }
    if (!/^[A-Za-z0-9_-]+$/.test(trimmedAlias)) {
      return 'Alias can only use letters, numbers, hyphens, and underscores.';
    }
  }

  return null;
}

export default function UrlForm({
  onCreateUrl,
  isSubmitting,
  isAuthenticated,
  onRequireAuth,
  draftUrl,
  onDraftUrlChange,
  draftAlias,
  onDraftAliasChange,
}) {
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();

    const validationError = getClientValidationError(draftUrl, draftAlias);
    if (validationError) {
      setError(validationError);
      return;
    }

    if (!isAuthenticated) {
      setError('');
      onRequireAuth();
      return;
    }

    setError('');
    try {
      await onCreateUrl(draftUrl.trim(), draftAlias.trim());
      onDraftUrlChange('');
      onDraftAliasChange('');
    } catch (submitError) {
      setError(submitError.message || 'Could not shorten this URL.');
    }
  }

  return (
    <form className="tool-form" onSubmit={handleSubmit} noValidate>
      <div className="form-group">
        <label htmlFor="original-url" className="field-label">
          <SendIcon size={14} />
          <span>Long URL</span>
          <span className="required-star">*</span>
        </label>
        <input
          id="original-url"
          type="url"
          className="tool-input"
          placeholder="Paste long URL here"
          value={draftUrl}
          onChange={(event) => {
            onDraftUrlChange(event.target.value);
            if (error) setError('');
          }}
          disabled={isSubmitting}
          autoComplete="url"
          required
        />
      </div>

      <div className="domain-alias-grid">
        <div className="form-group">
          <label className="field-label">
            <GlobeIcon size={14} />
            <span>Domain</span>
          </label>
          <div className="domain-display" title={API_HOST}>
            <span>{API_HOST}</span>
          </div>
        </div>

        <span className="alias-slash" aria-hidden="true">
          /
        </span>

        <div className="form-group">
          <label htmlFor="custom-alias" className="field-label">
            <PenIcon size={14} />
            <span>Alias (optional)</span>
          </label>
          <input
            id="custom-alias"
            type="text"
            className="tool-input"
            placeholder="Add alias here"
            value={draftAlias}
            onChange={(event) => {
              onDraftAliasChange(event.target.value);
              if (error) setError('');
            }}
            disabled={isSubmitting}
            autoComplete="off"
          />
          <span className="field-hint">At least 3 characters (letters, numbers, - or _)</span>
        </div>
      </div>

      {error && (
        <p className="feedback feedback-error" role="alert">
          <AlertIcon size={16} />
          <span>{error}</span>
        </p>
      )}

      <button type="submit" className="btn btn-green tool-submit-btn" disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            <span className="spinner" aria-hidden="true" />
            <span>Shortening...</span>
          </>
        ) : (
          <span>Shorten Link</span>
        )}
      </button>

      <p className="tool-legal-note">
        {isAuthenticated
          ? 'Only HTTP and HTTPS links are accepted. Click tracking stores timestamps only — no IP logging.'
          : 'Log in or create a free account to save links and view daily click analytics.'}
      </p>
    </form>
  );
}
