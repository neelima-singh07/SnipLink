import { useState } from 'react';
import { CheckIcon, CopyIcon, ExternalLinkIcon } from './Icons.jsx';

export default function ShortUrlResult({ urlItem }) {
  const [copyStatus, setCopyStatus] = useState('idle');

  if (!urlItem) {
    return null;
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(urlItem.shortUrl);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('failed');
    }

    window.setTimeout(() => {
      setCopyStatus('idle');
    }, 2000);
  }

  return (
    <section className="result-card" aria-live="polite">
      <div className="result-header">
        <span className="status-badge">
          <CheckIcon size={14} />
          <span>Short link ready</span>
        </span>
        {copyStatus === 'copied' && <span className="copy-hint">Copied to clipboard</span>}
        {copyStatus === 'failed' && (
          <span className="copy-hint copy-hint-error">Copy failed — please copy manually</span>
        )}
      </div>
      <div className="result-row">
        <a
          href={urlItem.shortUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="short-link-large"
        >
          {urlItem.shortUrl}
        </a>
        <div className="result-actions">
          <button type="button" className="btn btn-success-outline" onClick={handleCopy}>
            {copyStatus === 'copied' ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
            <span>{copyStatus === 'copied' ? 'Copied!' : 'Copy link'}</span>
          </button>
          <a
            href={urlItem.shortUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost"
            aria-label="Open short link in new tab"
          >
            <ExternalLinkIcon size={14} />
            <span>Open</span>
          </a>
        </div>
      </div>
      <p className="result-original" title={urlItem.originalUrl}>
        Destination: {urlItem.originalUrl}
      </p>
    </section>
  );
}
