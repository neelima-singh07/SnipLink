import {
  AlertIcon,
  ChartIcon,
  CursorClickIcon,
  ExternalLinkIcon,
  LinkIcon,
  RefreshIcon,
  ZapIcon,
} from './Icons.jsx';

const RANGE_OPTIONS = [7, 14, 30];

function formatShortDate(isoDate) {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export default function AnalyticsDashboard({
  analytics,
  rangeDays,
  isLoading,
  error,
  onChangeRange,
  onRefresh,
}) {
  const summary = analytics?.summary || {
    totalLinks: 0,
    activeLinks: 0,
    totalClicks: 0,
    clicksInRange: 0,
  };
  const dailyClicks = analytics?.dailyClicks || [];
  const topLinks = analytics?.topLinks || [];

  const maxDailyCount = Math.max(1, ...dailyClicks.map((entry) => entry.count));
  const maxTopClicks = Math.max(1, ...topLinks.map((item) => item.clickCount));
  const labelStep = dailyClicks.length > 14 ? 5 : dailyClicks.length > 7 ? 2 : 1;

  return (
    <div className="analytics-shell">
      <section className="card">
        <div className="list-header analytics-toolbar">
          <div>
            <h2>Analytics Overview</h2>
            <p className="muted-text">
              Privacy-first click metrics across your links (UTC daily buckets).
            </p>
          </div>
          <div className="toolbar-actions">
            <div className="range-group" role="group" aria-label="Analytics time range">
              {RANGE_OPTIONS.map((days) => (
                <button
                  key={days}
                  type="button"
                  className={`range-btn ${rangeDays === days ? 'range-btn-active' : ''}`}
                  onClick={() => onChangeRange(days)}
                  disabled={isLoading && rangeDays === days}
                >
                  {days}d
                </button>
              ))}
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
        </div>

        {error && (
          <div className="feedback feedback-error" role="alert">
            <AlertIcon size={16} />
            <span>{error}</span>
          </div>
        )}

        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-top">
              <span className="kpi-label">Total Links</span>
              <span className="kpi-icon">
                <LinkIcon size={16} />
              </span>
            </div>
            <strong className="kpi-value">{summary.totalLinks}</strong>
          </div>

          <div className="kpi-card">
            <div className="kpi-top">
              <span className="kpi-label">Active Links</span>
              <span className="kpi-icon kpi-icon-green">
                <ZapIcon size={16} />
              </span>
            </div>
            <strong className="kpi-value">{summary.activeLinks}</strong>
          </div>

          <div className="kpi-card">
            <div className="kpi-top">
              <span className="kpi-label">Total Clicks</span>
              <span className="kpi-icon kpi-icon-blue">
                <CursorClickIcon size={16} />
              </span>
            </div>
            <strong className="kpi-value">{summary.totalClicks}</strong>
          </div>

          <div className="kpi-card kpi-card-accent">
            <div className="kpi-top">
              <span className="kpi-label">Last {rangeDays} Days</span>
              <span className="kpi-icon">
                <ChartIcon size={16} />
              </span>
            </div>
            <strong className="kpi-value">{summary.clicksInRange}</strong>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="section-heading">
          <h3>Daily Click Trends</h3>
          <span className="muted-text">Last {rangeDays} days · Hover bars for details</span>
        </div>

        {isLoading && !analytics ? (
          <div className="empty-state">
            <strong>Loading click trends...</strong>
            <span>Aggregating daily activity from MongoDB.</span>
          </div>
        ) : dailyClicks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <ChartIcon size={20} />
            </div>
            <strong>No click data yet</strong>
            <span>Share a short link to watch daily trends appear here.</span>
          </div>
        ) : (
          <div
            className="chart-area"
            role="img"
            aria-label={`Daily clicks over last ${rangeDays} days`}
          >
            <div className="chart-bars">
              {dailyClicks.map((entry, index) => {
                const heightPercent =
                  entry.count === 0
                    ? 2
                    : Math.max(8, Math.round((entry.count / maxDailyCount) * 100));
                const showLabel = index % labelStep === 0 || index === dailyClicks.length - 1;

                return (
                  <div
                    key={entry.date}
                    className="chart-col"
                    title={`${entry.date}: ${entry.count} click${entry.count === 1 ? '' : 's'}`}
                  >
                    <span className="chart-value">{entry.count > 0 ? entry.count : ''}</span>
                    <div className="chart-bar-track">
                      <div
                        className={`chart-bar-fill ${entry.count === 0 ? 'chart-bar-empty' : ''}`}
                        style={{ height: `${heightPercent}%` }}
                      />
                    </div>
                    <span className="chart-label">
                      {showLabel ? formatShortDate(entry.date) : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <section className="card">
        <div className="section-heading">
          <h3>Top Performing Links</h3>
          <span className="muted-text">Ranked by total clicks</span>
        </div>

        {isLoading && !analytics ? (
          <div className="empty-state">
            <strong>Loading top links...</strong>
          </div>
        ) : topLinks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <LinkIcon size={20} />
            </div>
            <strong>No links to rank yet</strong>
            <span>Create and share a short link to see its performance here.</span>
          </div>
        ) : (
          <div className="top-links-list">
            {topLinks.map((item, idx) => {
              const barWidth =
                item.clickCount === 0
                  ? 0
                  : Math.max(6, Math.round((item.clickCount / maxTopClicks) * 100));

              return (
                <div key={item.id} className="top-link-row">
                  <div className="top-link-meta">
                    <div className="top-link-left">
                      <span className={`rank-badge ${idx === 0 ? 'rank-badge-top' : ''}`}>
                        #{idx + 1}
                      </span>
                      <div className="top-link-urls">
                        <a
                          href={item.shortUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="short-link-chip"
                        >
                          <span>/{item.shortCode}</span>
                          <ExternalLinkIcon size={12} />
                        </a>
                        <span className="top-link-original" title={item.originalUrl}>
                          {item.originalUrl}
                        </span>
                      </div>
                    </div>
                    <span className="clicks-badge">
                      {item.clickCount} click{item.clickCount === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${barWidth}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
