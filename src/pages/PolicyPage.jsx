import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { 
  ShieldCheck, 
  FileText, 
  Sparkles, 
  BookOpen, 
  ArrowRight, 
  ExternalLink,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { CONFIG, DATA, POLICY_ORDER, POLICY_PATHS, POLICY_VOLUMES, POLICY_KEY_MAP } from '../data/policyData';
import './PolicyPage.css';

export default function PolicyPage({ initialTab = 'terms-conditions' }) {
  const location = useLocation();
  const navigate = useNavigate();

  // Determine active key from current path or prop
  const pathClean = location.pathname.toLowerCase().replace(/\.html$/, '').replace(/^\//, '');

  let activeKey = 'home';
  if (pathClean === 'policies' || pathClean === 'policy' || initialTab === 'home') {
    activeKey = 'home';
  } else if (POLICY_KEY_MAP[pathClean]) {
    activeKey = POLICY_KEY_MAP[pathClean];
  } else if (POLICY_KEY_MAP[initialTab]) {
    activeKey = POLICY_KEY_MAP[initialTab];
  } else {
    activeKey = 'terms';
  }

  const policy = DATA[activeKey];
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeSection, setActiveSection] = useState('s1');

  // Update document title and reset scroll on page change
  useEffect(() => {
    if (activeKey === 'home') {
      document.title = `Policy Center | ${CONFIG.name}`;
    } else if (policy) {
      document.title = `${policy.label} | ${CONFIG.short}`;
    }
    window.scrollTo(0, 0);
    setActiveSection('s1');
  }, [activeKey, policy]);

  // Handle scroll progress and active TOC highlight
  useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (totalHeight > 0) {
        const progress = Math.min(100, Math.max(0, (window.scrollY / totalHeight) * 100));
        setScrollProgress(progress);
      }

      if (policy && policy.sections) {
        for (let i = policy.sections.length; i >= 1; i--) {
          const el = document.getElementById(`s${i}`);
          if (el) {
            const rect = el.getBoundingClientRect();
            if (rect.top <= 200) {
              setActiveSection(`s${i}`);
              break;
            }
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [policy]);

  // Smooth scroll to section with offset for sticky headers
  const scrollToSection = (e, sectionId) => {
    e.preventDefault();
    const el = document.getElementById(sectionId);
    if (el) {
      const headerOffset = 160;
      const elementPosition = el.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
      setActiveSection(sectionId);
    }
  };

  const handleMobileNavChange = (e) => {
    const targetPath = e.target.value;
    if (targetPath) {
      navigate(targetPath);
    }
  };

  return (
    <div className="policy-module-wrapper">
      {/* Scroll Reading Progress Bar */}
      <div
        className="policy-reading-bar"
        style={{ width: `${scrollProgress}%` }}
        aria-hidden="true"
      />

      {/* Sticky Secondary Policy Header - Styled to match Elite Toolistic UI */}
      <nav className="policy-subnav-bar">
        <div className="policy-subnav-container">
          {/* Brand Link */}
          <Link to="/policies" className="policy-subnav-brand" title="Policy Overview">
            <span className="brand-badge-icon">
              <ShieldCheck size={18} />
            </span>
            <span className="brand-badge-text">POLICY HUB</span>
          </Link>

          {/* Desktop Policy Tabs */}
          <div className="policy-subnav-tabs" aria-label="Policy sections">
            {POLICY_ORDER.map((id) => {
              const item = DATA[id];
              const isCurrent = id === activeKey;
              return (
                <Link
                  key={id}
                  to={POLICY_PATHS[id]}
                  className={`policy-pill-tab ${isCurrent ? 'active' : ''}`}
                  aria-current={isCurrent ? 'page' : undefined}
                >
                  <span className="pill-vol-tag">{POLICY_VOLUMES[id]}</span>
                  <span className="pill-label-text">{item.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Mobile Policy Selector Dropdown */}
          <div className="policy-mobile-select-wrap">
            <select
              className="policy-mobile-select"
              value={activeKey === 'home' ? '/policies' : POLICY_PATHS[activeKey]}
              onChange={handleMobileNavChange}
              aria-label="Choose a policy"
            >
              <option value="/policies">Policy Overview Hub</option>
              {POLICY_ORDER.map((id) => (
                <option key={id} value={POLICY_PATHS[id]}>
                  {POLICY_VOLUMES[id]} · {DATA[id].label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <div className="container policy-container">
        {activeKey === 'home' ? (
          /* ===================================================
             Policy Center Overview (Home)
             =================================================== */
          <div className="policy-overview-layout">
            <header className="policy-hero-header text-center">
              <div className="section-tag">
                <ShieldCheck size={15} />
                <span>LEGAL &amp; COMPLIANCE FRAMEWORK</span>
              </div>
              <h1 className="section-title">{CONFIG.homeTitle}</h1>
              <p className="section-subtitle">{CONFIG.homeIntro}</p>
            </header>

            <div className="policy-cards-grid">
              {POLICY_ORDER.map((id) => {
                const item = DATA[id];
                return (
                  <Link key={id} className="policy-feature-card glass-card" to={POLICY_PATHS[id]}>
                    <div className="card-top-row">
                      <span className="card-vol-badge">{item.number}</span>
                      <span className="card-type-tag">{item.type}</span>
                    </div>
                    <h2 className="card-title">{item.label}</h2>
                    <p className="card-desc">{item.description}</p>
                    <div className="card-action-link">
                      <span>View Policy</span>
                      <ArrowRight size={16} />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        ) : policy ? (
          /* ===================================================
             Single Policy View (Volume I - IV)
             =================================================== */
          <div className="policy-document-layout">
            {/* Policy Hero Banner */}
            <header className="policy-doc-hero text-center">
              <div className="section-tag">
                <FileText size={15} />
                <span>{policy.number} · {policy.type}</span>
              </div>
              <h1 className="section-title">{policy.title}</h1>
              <p className="section-subtitle">{policy.description}</p>

              {/* The Short Version Callout */}
              <div className="policy-short-summary glass-card">
                <div className="summary-badge">
                  <Sparkles size={16} />
                  <span>THE SHORT VERSION</span>
                </div>
                <p className="summary-text">{policy.summary}</p>
              </div>
            </header>

            {/* Document Two-Column Content Grid */}
            <div className="policy-grid-content">
              {/* Sticky Table of Contents Sidebar */}
              <aside className="policy-toc-sidebar">
                <div className="toc-card glass-card">
                  <h3 className="toc-heading">
                    <BookOpen size={16} />
                    <span>Inside This Document</span>
                  </h3>
                  <nav className="toc-nav-list" aria-label="Table of contents">
                    {policy.sections.map((item, index) => {
                      const secId = `s${index + 1}`;
                      const isActive = activeSection === secId;
                      return (
                        <a
                          key={secId}
                          href={`#${secId}`}
                          className={`toc-nav-item ${isActive ? 'active' : ''}`}
                          onClick={(e) => scrollToSection(e, secId)}
                        >
                          <span className="toc-index">{String(index + 1).padStart(2, '0')}</span>
                          <span className="toc-title">{item.title}</span>
                        </a>
                      );
                    })}
                  </nav>
                </div>
              </aside>

              {/* Main Content Clauses Article */}
              <article className="policy-clauses-article glass-card">
                {policy.sections.map((item, index) => {
                  const secId = `s${index + 1}`;
                  return (
                    <section className="policy-clause-section" id={secId} key={secId}>
                      <div className="clause-header">
                        <span className="clause-index-badge">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <h2 className="clause-title">{item.title}</h2>
                      </div>
                      <div
                        className="clause-content-body"
                        dangerouslySetInnerHTML={{ __html: item.html }}
                      />
                    </section>
                  );
                })}
              </article>
            </div>
          </div>
        ) : null}
      </div>

      {/* Sub-Footer Brand Banner */}
      <footer className="policy-bottom-note">
        <div className="container">
          <p>© 2026 {CONFIG.short} · Independent Vocational Learning Policy Framework</p>
        </div>
      </footer>
    </div>
  );
}
