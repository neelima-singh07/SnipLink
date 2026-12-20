import { useCallback, useEffect, useState } from 'react';
import AuthForm from './components/AuthForm.jsx';
import UrlForm from './components/UrlForm.jsx';
import ShortUrlResult from './components/ShortUrlResult.jsx';
import UrlList from './components/UrlList.jsx';
import AnalyticsDashboard from './components/AnalyticsDashboard.jsx';
import {
  ChartIcon,
  CloseIcon,
  LinkIcon,
  LogoutIcon,
  ShieldIcon,
  ZapIcon,
} from './components/Icons.jsx';
import {
  createShortUrl,
  deleteShortUrl,
  fetchAnalytics,
  fetchCurrentUser,
  fetchUrls,
  loginUser,
  registerUser,
} from './services/urlApi.js';
import './App.css';

const TOKEN_STORAGE_KEY = 'url_shortener_token';

function readStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function App() {
  const [token, setToken] = useState(() => readStoredToken());
  const [user, setUser] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(() => Boolean(readStoredToken()));

  const [activeView, setActiveView] = useState('home'); // 'home' | 'analytics'
  const [toolTab, setToolTab] = useState('shorten'); // 'shorten' | 'analytics'
  const [authModalMode, setAuthModalMode] = useState(null); // null | 'login' | 'register'

  const [draftUrl, setDraftUrl] = useState('');
  const [draftAlias, setDraftAlias] = useState('');

  const [urls, setUrls] = useState([]);
  const [latestUrl, setLatestUrl] = useState(null);
  const [isLoadingList, setIsLoadingList] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [listError, setListError] = useState('');

  const [analytics, setAnalytics] = useState(null);
  const [rangeDays, setRangeDays] = useState(7);
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState(false);
  const [analyticsError, setAnalyticsError] = useState('');

  const handleLogout = useCallback(() => {
    try {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // Ignore storage errors when clearing session.
    }
    setToken('');
    setUser(null);
    setActiveView('home');
    setToolTab('shorten');
    setUrls([]);
    setLatestUrl(null);
    setListError('');
    setAnalytics(null);
    setAnalyticsError('');
  }, []);

  // Restore session from stored JWT on initial load.
  useEffect(() => {
    if (!token) {
      setIsCheckingAuth(false);
      return undefined;
    }

    let isCancelled = false;

    async function verifySession() {
      setIsCheckingAuth(true);
      try {
        const profile = await fetchCurrentUser(token);
        if (!isCancelled) {
          setUser(profile);
        }
      } catch (error) {
        if (!isCancelled && error.status === 401) {
          handleLogout();
        }
      } finally {
        if (!isCancelled) {
          setIsCheckingAuth(false);
        }
      }
    }

    verifySession();
    return () => {
      isCancelled = true;
    };
  }, [token, handleLogout]);

  // Close auth modal on Escape key.
  useEffect(() => {
    if (!authModalMode) return undefined;
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        setAuthModalMode(null);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authModalMode]);

  const loadUrls = useCallback(async () => {
    if (!token || !user) {
      return;
    }

    setIsLoadingList(true);
    setListError('');
    try {
      const data = await fetchUrls(token);
      setUrls(data);
    } catch (error) {
      if (error.status === 401) {
        handleLogout();
        return;
      }
      setListError(error.message || 'Could not load your links. Is the backend running?');
    } finally {
      setIsLoadingList(false);
    }
  }, [token, user, handleLogout]);

  const loadAnalytics = useCallback(
    async (days = rangeDays) => {
      if (!token || !user) {
        return;
      }

      setIsLoadingAnalytics(true);
      setAnalyticsError('');
      try {
        const data = await fetchAnalytics(token, days);
        setAnalytics(data);
      } catch (error) {
        if (error.status === 401) {
          handleLogout();
          return;
        }
        setAnalyticsError(error.message || 'Could not load analytics.');
      } finally {
        setIsLoadingAnalytics(false);
      }
    },
    [token, user, rangeDays, handleLogout]
  );

  useEffect(() => {
    loadUrls();
  }, [loadUrls]);

  useEffect(() => {
    if (token && user && (activeView === 'analytics' || toolTab === 'analytics')) {
      loadAnalytics(rangeDays);
    }
  }, [token, user, activeView, toolTab, rangeDays, loadAnalytics]);

  useEffect(() => {
    if (!token || !user) {
      return undefined;
    }

    function handleWindowFocus() {
      loadUrls();
      if (activeView === 'analytics' || toolTab === 'analytics') {
        loadAnalytics(rangeDays);
      }
    }

    window.addEventListener('focus', handleWindowFocus);
    return () => window.removeEventListener('focus', handleWindowFocus);
  }, [token, user, activeView, toolTab, rangeDays, loadUrls, loadAnalytics]);

  async function handleAuthenticate(mode, credentials) {
    const data =
      mode === 'register'
        ? await registerUser(credentials)
        : await loginUser(credentials);

    try {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    } catch {
      // Token still lives in React state for the current tab.
    }
    setToken(data.token);
    setUser(data.user);
    setAuthModalMode(null);
    setLatestUrl(null);
    setListError('');
    setAnalytics(null);
    setAnalyticsError('');
  }

  async function handleCreateUrl(originalUrl, customAlias) {
    setIsSubmitting(true);
    try {
      const created = await createShortUrl(originalUrl, token, customAlias);
      setLatestUrl(created);
      setUrls((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
    } catch (error) {
      if (error.status === 401) {
        handleLogout();
        setAuthModalMode('login');
      }
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDeleteUrl(id) {
    try {
      await deleteShortUrl(id, token);
      setUrls((prev) => prev.filter((item) => item.id !== id));
      setLatestUrl((prev) => (prev?.id === id ? null : prev));
    } catch (error) {
      if (error.status === 401) {
        handleLogout();
      }
      throw error;
    }
  }

  function openAnalyticsView() {
    if (!user) {
      setAuthModalMode('login');
      return;
    }
    setActiveView('analytics');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function scrollToFeatures() {
    setActiveView('home');
    window.setTimeout(() => {
      document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  }

  const totalClicksQuick = urls.reduce((sum, item) => sum + (item.clickCount || 0), 0);

  return (
    <div className="app-shell">
      <nav className="navbar">
        <div className="navbar-inner">
          <div className="navbar-left">
            <a
              href="#top"
              className="brand"
              onClick={(e) => {
                e.preventDefault();
                setActiveView('home');
                setToolTab('shorten');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              SNIPLINK
            </a>

            <div className="nav-links">
              <button
                type="button"
                className={`nav-link ${activeView === 'home' ? 'nav-link-active' : ''}`}
                onClick={() => setActiveView('home')}
              >
                {user ? 'Shorten' : 'Home'}
              </button>
              <button
                type="button"
                className={`nav-link ${activeView === 'analytics' ? 'nav-link-active' : ''}`}
                onClick={openAnalyticsView}
              >
                Analytics
              </button>
              <button type="button" className="nav-link" onClick={scrollToFeatures}>
                Features
              </button>
            </div>
          </div>

          <div className="nav-actions">
            {user ? (
              <>
                <div className="user-pill" title={user.email}>
                  <span className="user-avatar">{getInitials(user.name)}</span>
                  <span className="account-name">{user.name}</span>
                </div>
                <button type="button" className="btn btn-outline-light" onClick={handleLogout}>
                  <LogoutIcon size={14} />
                  <span>Log out</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="nav-login-btn"
                  onClick={() => setAuthModalMode('login')}
                >
                  Log In
                </button>
                <button
                  type="button"
                  className="btn btn-teal"
                  onClick={() => setAuthModalMode('register')}
                >
                  Sign Up
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      <main className="page-shell">
        {isCheckingAuth ? (
          <div className="card" style={{ maxWidth: 460, margin: '3rem auto' }}>
            <div className="empty-state">
              <strong>Checking your session...</strong>
              <span>Just a moment.</span>
            </div>
          </div>
        ) : activeView === 'analytics' && user ? (
          <>
            <div className="analytics-page-header">
              <div>
                <h1>Analytics Dashboard</h1>
                <p>Daily click trends and top performing links across your account.</p>
              </div>
              <button
                type="button"
                className="btn btn-white"
                onClick={() => setActiveView('home')}
              >
                ← Back to Links
              </button>
            </div>

            <AnalyticsDashboard
              analytics={analytics}
              rangeDays={rangeDays}
              isLoading={isLoadingAnalytics}
              error={analyticsError}
              onChangeRange={setRangeDays}
              onRefresh={() => loadAnalytics(rangeDays)}
            />
          </>
        ) : (
          <>
            <section className="hero-grid">
              <div className="hero-copy">
                <h1>
                  URL Shortener,
                  <br />
                  Branded Short Links
                  <br />
                  &amp; Analytics
                </h1>
                <p>
                  Simplify long links into clean, memorable URLs built for sharing, tracking,
                  and speed — with optional custom aliases out of the box.
                </p>
                <p>
                  Track total clicks, daily trends, and top-performing destinations privately
                  with zero IP address logging or invasive fingerprinting.
                </p>

                <div className="hero-cta-row">
                  {user ? (
                    <>
                      <button
                        type="button"
                        className="btn btn-white"
                        onClick={openAnalyticsView}
                      >
                        View Analytics
                      </button>
                      <button
                        type="button"
                        className="btn btn-teal"
                        onClick={() => {
                          document
                            .getElementById('recent-links')
                            ?.scrollIntoView({ behavior: 'smooth' });
                        }}
                      >
                        Manage My Links
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn btn-white"
                        onClick={scrollToFeatures}
                      >
                        Explore Features
                      </button>
                      <button
                        type="button"
                        className="btn btn-teal"
                        onClick={() => setAuthModalMode('register')}
                      >
                        Create Free Account
                      </button>
                    </>
                  )}
                </div>

                {user && (
                  <div id="recent-links">
                    <h2 className="hero-recent-heading">Your Recent Links:</h2>
                    <p className="hero-recent-sub">
                      {urls.length} saved link{urls.length === 1 ? '' : 's'} · {totalClicksQuick}{' '}
                      total click{totalClicksQuick === 1 ? '' : 's'}
                    </p>
                  </div>
                )}
              </div>

              <div className="tool-card">
                <div className="tool-tabs" role="tablist" aria-label="Link tools">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={toolTab === 'shorten'}
                    className={`tool-tab ${toolTab === 'shorten' ? 'tool-tab-active' : ''}`}
                    onClick={() => setToolTab('shorten')}
                  >
                    <LinkIcon size={16} />
                    <span>Shorten a Link</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={toolTab === 'analytics'}
                    className={`tool-tab ${toolTab === 'analytics' ? 'tool-tab-active' : ''}`}
                    onClick={() => setToolTab('analytics')}
                  >
                    <ChartIcon size={16} />
                    <span>Track Analytics</span>
                  </button>
                </div>

                <div className="tool-body">
                  {toolTab === 'shorten' ? (
                    <>
                      <UrlForm
                        onCreateUrl={handleCreateUrl}
                        isSubmitting={isSubmitting}
                        isAuthenticated={Boolean(user)}
                        onRequireAuth={() => setAuthModalMode('login')}
                        draftUrl={draftUrl}
                        onDraftUrlChange={setDraftUrl}
                        draftAlias={draftAlias}
                        onDraftAliasChange={setDraftAlias}
                      />
                      <ShortUrlResult urlItem={latestUrl} />
                    </>
                  ) : (
                    <div className="tool-analytics-teaser">
                      <span className="teaser-icon">
                        <ChartIcon size={24} />
                      </span>
                      <h3>{user ? 'Your Live Click Snapshot' : 'Real-Time Link Analytics'}</h3>
                      <p>
                        {user
                          ? 'Open the full Analytics Dashboard to inspect daily click trends and top links.'
                          : 'Create a free account to monitor daily click trends, top destinations, and link performance.'}
                      </p>

                      {user && (
                        <div className="teaser-stats">
                          <div className="teaser-stat">
                            <strong>{analytics?.summary?.totalLinks ?? urls.length}</strong>
                            <span>Links</span>
                          </div>
                          <div className="teaser-stat">
                            <strong>{analytics?.summary?.totalClicks ?? totalClicksQuick}</strong>
                            <span>Total Clicks</span>
                          </div>
                          <div className="teaser-stat">
                            <strong>{analytics?.summary?.clicksInRange ?? '—'}</strong>
                            <span>Last {rangeDays}d</span>
                          </div>
                        </div>
                      )}

                      <button
                        type="button"
                        className="btn btn-teal tool-submit-btn"
                        onClick={() => {
                          if (user) {
                            openAnalyticsView();
                          } else {
                            setAuthModalMode('register');
                          }
                        }}
                      >
                        {user ? 'Open Full Analytics Dashboard' : 'Create Free Account'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {user && (
              <section className="workspace-section">
                <UrlList
                  urls={urls}
                  isLoading={isLoadingList}
                  error={listError}
                  onRefresh={loadUrls}
                  onDelete={handleDeleteUrl}
                />
              </section>
            )}

            <section id="features" className="features-section">
              <div className="features-header">
                <h2>Everything you need for smarter short links</h2>
                <p>Clean architecture, fast redirects, and honest privacy-first analytics.</p>
              </div>
              <div className="features-grid">
                <div className="feature-card">
                  <span className="feature-card-icon">
                    <ZapIcon size={20} />
                  </span>
                  <h3>Instant Shortening &amp; Aliases</h3>
                  <p>
                    Generate cryptographically random short codes or pick your own custom alias,
                    protected by a unique MongoDB index.
                  </p>
                </div>
                <div className="feature-card">
                  <span className="feature-card-icon">
                    <ChartIcon size={20} />
                  </span>
                  <h3>Daily Click Analytics</h3>
                  <p>
                    Track 7, 14, and 30-day click trends and rank your top performing URLs inside
                    a clean, responsive dashboard.
                  </p>
                </div>
                <div className="feature-card">
                  <span className="feature-card-icon">
                    <ShieldIcon size={20} />
                  </span>
                  <h3>Private &amp; Secure by Default</h3>
                  <p>
                    JWT-protected link ownership, strict HTTP/HTTPS validation, atomic click
                    counting, and zero IP address storage.
                  </p>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <footer className="footer">
        SNIPLINK · Full-Stack URL Shortener &amp; Analytics · Privacy-first click tracking
      </footer>

      {authModalMode && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Account authentication"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setAuthModalMode(null);
            }
          }}
        >
          <div className="modal-panel">
            <button
              type="button"
              className="modal-close"
              onClick={() => setAuthModalMode(null)}
              aria-label="Close modal"
            >
              <CloseIcon size={16} />
            </button>
            <AuthForm initialMode={authModalMode} onAuthenticate={handleAuthenticate} />
          </div>
        </div>
      )}
    </div>
  );
}
