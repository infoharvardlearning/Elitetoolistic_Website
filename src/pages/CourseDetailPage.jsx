import React, { useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  ShieldCheck,
  CheckCircle2,
  ShoppingBag,
  Award,
  Target,
  BookOpen,
  Users,
  Check,
  ChevronRight,
  Sparkles,
  Laptop,
  Calendar,
  Briefcase,
  TrendingUp,
  FolderOpen,
  Video,
  Key,
  Globe,
  Headphones,
  ChevronDown,
  ChevronUp,
  Layers,
  ArrowRight,
  GraduationCap,
  HelpCircle
} from 'lucide-react';
import { new100CoursesDetailMap, newCatalogCategories } from '../../api/new100CoursesData.js';
import { getCourseImageUrl } from '../utils/courseImageMap.js';
import './CourseDetailPage.css';

// Who Should Enroll items matching Reference Image 3
const WHO_SHOULD_ENROLL = [
  { label: 'Mid-level Professionals', icon: Users, color: 'purple' },
  { label: 'Aspiring Leaders', icon: GraduationCap, color: 'blue' },
  { label: 'Career Transitioners', icon: TrendingUp, color: 'emerald' },
  { label: 'Fresh Graduates', icon: Award, color: 'amber' },
  { label: 'Independent Professionals', icon: Briefcase, color: 'pink' }
];

// About Highlight Cards matching Reference Image 3
const ABOUT_HIGHLIGHTS = [
  { label: 'Real-World Career Insights', icon: Briefcase, color: 'purple' },
  { label: 'Personalized Mentorship', icon: Users, color: 'blue' },
  { label: 'Strategic Career Roadmap', icon: Target, color: 'pink' },
  { label: 'Leadership Skill Development', icon: TrendingUp, color: 'emerald' }
];

export default function CourseDetailPage({ onAddToCart }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const imageUrl = getCourseImageUrl(id);

  const [activeTab, setActiveTab] = useState('overview');
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  // Find course detail from detail map or fallback search in categories
  let courseDetail = new100CoursesDetailMap[id];
  let courseCategoryName = 'Business & Management';

  // Find matching category name from catalog
  for (const cat of newCatalogCategories) {
    const found = cat.courses.find((c) => c.id === id);
    if (found) {
      courseCategoryName = cat.category;
      if (!courseDetail) {
        courseDetail = {
          id: found.id,
          title: found.title,
          subtitle: `Accelerated vocational masterclass in ${found.title} designed for high-impact practical execution.`,
          price: found.price || found.maxPrice || '₹20,000/-',
          maxPrice: found.maxPrice || '₹35,000/-',
          duration: found.duration || '20 Days (Self-Paced)',
          terms: 'Study materials and pre-recorded video lectures accessible online after registration and fee payment.',
          learningAreas: [
            `Mastering professional business etiquette and core execution standards in ${found.title}`,
            'Advanced problem-solving, operational workflows, and strategic decision-making in teams',
            'Process optimization frameworks, quality assurance benchmarks, and error mitigation',
            'Independent vocational competency development aligned with modern corporate requirements',
            'Strategic implementation roadmaps, auditing checklists, and execution blueprints',
            'Building leadership presence, stakeholder communication, and workflow automation'
          ],
          paragraphs: [
            `${found.title} is an elite vocational masterclass designed to connect ambitious professionals with practical frameworks, technical blueprints, and operational leadership. This program helps you gain strategic clarity, navigate real-world challenges, build in-demand skills, and accelerate career growth through structured learning.`,
            'Through comprehensive video modules and actionable study guides, participants master practical techniques to eliminate operational bottlenecks, verify quality standards, and execute workflows with high precision.'
          ],
          objectives: [
            `Master the technical and strategic principles of ${found.title}`,
            'Apply standardized industry blueprints to eliminate operational bottlenecks',
            'Develop independent self-directed capabilities to execute workflows with high precision',
            'Implement risk management strategies and continuous quality control auditing'
          ],
          keyTopics: [
            'Technical Foundations',
            'Strategic Mentorship',
            'Operational Blueprints',
            'Workflow Optimization',
            'Quality Control',
            'Leadership Coaching',
            'Executive Positioning',
            'Career Acceleration'
          ],
          targetAudience: [
            'Mid-career professionals aspiring to transition into senior management or executive roles',
            'Technical specialists seeking to develop strategic business acumen and corporate visibility',
            'Experienced managers aiming to elevate their executive presence and team leadership',
            'Self-directed professionals navigating career pivots or seeking verifiable credentials'
          ],
          prerequisites: [
            'None (100% Independent Self-Paced Vocational Skill Course)',
            'Basic digital literacy and computer/device with internet access'
          ],
          careerBenefits: [
            `Accelerate career trajectory and gain in-demand vocational expertise in ${found.title}`,
            'Acquire proven operational blueprints that deliver immediate business results',
            'Receive verified Certificate of Completion validating specialized practical training'
          ]
        };
      }
      break;
    }
  }

  // 6 What You Will Learn items matching Image 3 2-column cards
  const learnCards = useMemo(() => {
    const list = [...(courseDetail?.learningAreas || []), ...(courseDetail?.objectives || [])];
    const defaultFallbacks = [
      'Mastering professional business etiquette and corporate standards',
      'Advanced problem-solving and strategic decision-making in teams',
      'Improving customer service and client relationship management',
      'Sales frameworks, negotiating and closing techniques',
      'Developing long-term career adaptability',
      'Building leadership presence and communication skills'
    ];

    const result = [];
    for (let i = 0; i < 6; i++) {
      result.push(list[i] || defaultFallbacks[i]);
    }
    return result;
  }, [courseDetail]);

  // Fallback if course completely not found
  if (!courseDetail) {
    return (
      <div className="course-detail-page container" style={{ paddingTop: '8rem', textAlign: 'center' }}>
        <h2>Course Not Found</h2>
        <p style={{ margin: '1rem 0' }}>The requested course ID could not be located in our catalog.</p>
        <Link to="/courses" className="btn-primary">Back to Catalog</Link>
      </div>
    );
  }

  // Format genuine original pricing
  const rawPriceStr = courseDetail.price ? courseDetail.price.replace('INR ', '₹').trim() : '₹20,000/-';
  const formattedPrice = rawPriceStr.endsWith('/-') ? rawPriceStr : `${rawPriceStr}/-`;

  const handleEnroll = () => {
    onAddToCart({
      id: id,
      title: courseDetail.title,
      price: courseDetail.price,
      duration: courseDetail.duration
    });
  };

  const scrollToSection = (sectionId, tabKey) => {
    setActiveTab(tabKey);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // FAQs data
  const faqs = [
    {
      q: 'How long do I have access to the course and materials?',
      a: 'You receive 100% lifetime access to all learning materials, pre-recorded video lectures, downloadable guides, and any future curriculum updates.'
    },
    {
      q: 'Is the Certificate of Completion verified and recognized?',
      a: 'Yes. Upon finishing the self-paced modules and final knowledge review, you will receive a verifiable digital Certificate of Completion with credential ID.'
    },
    {
      q: 'How does the self-paced mentorship & learning structure work?',
      a: 'The program is completely self-paced. You can access all modules, checklists, and video tutorials at any hour that suits your work schedule.'
    },
    {
      q: 'Are there any prerequisites or specialized software required?',
      a: 'No prior prerequisites are required. All necessary frameworks, software tools, and templates are explained step-by-step from beginner fundamentals.'
    }
  ];

  const renderPricingActionCard = () => (
    <div className="pricing-action-card">
      {imageUrl && (
        <div className="detail-preview-image-wrapper">
          <img
            src={imageUrl}
            alt={courseDetail.title}
            className="detail-preview-img"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = "/Course images/1_generative-ai-prompt-engineering-for-enterprise-workflows.png";
            }}
          />
          <div className="preview-overlay-badge">
            <Sparkles size={12} />
            <span>Verified Curriculum</span>
          </div>
        </div>
      )}

      <div className="price-label-row">
        <span className="price-caption">Program Fee</span>
        <span className="current-price">{formattedPrice}</span>
      </div>

      <div className="pricing-actions-col">
        <button
          type="button"
          className="btn-primary enroll-cta-btn"
          onClick={handleEnroll}
        >
          <span>ENROLL NOW</span>
          <ArrowRight size={16} />
        </button>

        <button
          type="button"
          className="btn-secondary add-cart-cta-btn"
          onClick={handleEnroll}
        >
          <ShoppingBag size={16} />
          <span>ADD TO CART</span>
        </button>
      </div>

      {/* INTEGRATED PROGRAM INCLUSIONS */}
      <div className="card-inclusions-wrapper">
        <div className="inclusions-grid">
          <div className="pillar-tile">
            <div className="pillar-icon-box cyan-bg">
              <Laptop size={16} />
            </div>
            <div className="pillar-label">
              <strong>100% Online</strong>
              <span>&amp; Self-Paced Access</span>
            </div>
          </div>

          <div className="pillar-tile">
            <div className="pillar-icon-box emerald-bg">
              <Calendar size={16} />
            </div>
            <div className="pillar-label">
              <strong>Flexible Mentorship</strong>
              <span>(Self-Paced)</span>
            </div>
          </div>

          <div className="pillar-tile">
            <div className="pillar-icon-box amber-bg">
              <Award size={16} />
            </div>
            <div className="pillar-label">
              <strong>Verified Certificate</strong>
              <span>Included</span>
            </div>
          </div>

          <div className="pillar-tile">
            <div className="pillar-icon-box purple-bg">
              <Key size={16} />
            </div>
            <div className="pillar-label">
              <strong>Lifetime Access</strong>
              <span>to Materials</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="elite-detail-page">
      <div className="container">
        {/* ============================================================ */}
        {/* 1. BREADCRUMBS                                               */}
        {/* ============================================================ */}
        <nav className="elite-breadcrumbs" aria-label="Breadcrumb">
          <Link to="/" className="crumb-link">Home</Link>
          <ChevronRight size={14} className="crumb-separator" />
          <Link to="/courses" className="crumb-link">Courses</Link>
          <ChevronRight size={14} className="crumb-separator" />
          <Link to={`/courses?category=${encodeURIComponent(courseCategoryName)}`} className="crumb-link">
            {courseCategoryName}
          </Link>
          <ChevronRight size={14} className="crumb-separator" />
          <span className="crumb-current">{courseDetail.title}</span>
        </nav>

        {/* ============================================================ */}
        {/* 2. UNIFIED 2-COLUMN DETAIL LAYOUT                            */}
        {/* ============================================================ */}
        <div className="elite-detail-main-layout">
          {/* LEFT COLUMN: HERO HEADER + TABS + MAIN CONTENT */}
          <div className="detail-left-column">
            {/* HERO HEADER */}
            <div className="detail-hero-left-box">
              <span className="category-tag-badge">
                {courseCategoryName.toUpperCase()}
              </span>

              <h1 className="detail-hero-title">
                {courseDetail.title.split(' ').slice(0, -1).join(' ')}{' '}
                <span className="gradient-highlight">
                  {courseDetail.title.split(' ').slice(-1).join(' ')}
                </span>
              </h1>

              <p className="detail-hero-subtitle">
                {courseDetail.subtitle || '1-on-1 strategic mentorship sessions with senior executive mentors for career trajectory planning, portfolio auditing, and leadership coaching.'}
              </p>

              {/* 4 VALUE FEATURE CARDS IN A ROW */}
              <div className="hero-feature-pills-row">
                <div className="hero-val-box">
                  <div className="val-icon purple-bg">
                    <Users size={16} />
                  </div>
                  <span>1-on-1 Mentorship Sessions</span>
                </div>

                <div className="hero-val-box">
                  <div className="val-icon blue-bg">
                    <ShieldCheck size={16} />
                  </div>
                  <span>Industry Expert Mentorship</span>
                </div>

                <div className="hero-val-box">
                  <div className="val-icon emerald-bg">
                    <Calendar size={16} />
                  </div>
                  <span>Flexible Scheduling</span>
                </div>

                <div className="hero-val-box">
                  <div className="val-icon amber-bg">
                    <Award size={16} />
                  </div>
                  <span>Certificate Included</span>
                </div>
              </div>
            </div>

            {/* MOBILE ONLY PRICING CARD (POSITIONED UNDER HERO HEADER ON MOBILE) */}
            <div className="pricing-card-mobile-wrap">
              {renderPricingActionCard()}
            </div>

            {/* HORIZONTAL TAB NAVIGATION BAR (DIRECTLY BELOW 4 PILLS - NO EMPTY SPACE) */}
            <div className="elite-tabs-bar">
              <button
                type="button"
                className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
                onClick={() => scrollToSection('sec-overview', 'overview')}
              >
                <BookOpen size={16} />
                <span>Overview</span>
              </button>

              <button
                type="button"
                className={`tab-btn ${activeTab === 'what-learn' ? 'active' : ''}`}
                onClick={() => scrollToSection('sec-what-learn', 'what-learn')}
              >
                <GraduationCap size={16} />
                <span>What You'll Learn</span>
              </button>

              <button
                type="button"
                className={`tab-btn ${activeTab === 'curriculum' ? 'active' : ''}`}
                onClick={() => scrollToSection('sec-curriculum', 'curriculum')}
              >
                <FolderOpen size={16} />
                <span>Curriculum</span>
              </button>

              <button
                type="button"
                className={`tab-btn ${activeTab === 'key-topics' ? 'active' : ''}`}
                onClick={() => scrollToSection('sec-topics', 'key-topics')}
              >
                <Target size={16} />
                <span>Key Topics</span>
              </button>

              <button
                type="button"
                className={`tab-btn ${activeTab === 'faqs' ? 'active' : ''}`}
                onClick={() => scrollToSection('sec-faqs', 'faqs')}
              >
                <HelpCircle size={16} />
                <span>FAQs</span>
              </button>
            </div>

            {/* ABOUT THIS COURSE SECTION */}
            <section id="sec-overview" className="content-card about-card">
              <h2 className="content-card-title">About This Course</h2>

              <div className="about-text-content">
                {courseDetail.paragraphs && courseDetail.paragraphs.length > 0 ? (
                  courseDetail.paragraphs.map((p, idx) => (
                    <p key={idx} className="about-para">{p}</p>
                  ))
                ) : (
                  <p className="about-para">
                    {courseDetail.title} is an elite vocational masterclass designed to connect ambitious professionals with seasoned corporate executives, technical directors, and industry leaders. This program helps you gain strategic clarity, navigate career transitions, build leadership skills, and accelerate professional growth through personalized mentorship and practical guidance.
                  </p>
                )}
              </div>

              {/* 4 ABOUT HIGHLIGHT MINI-CARDS (IMAGE 3) */}
              <div className="about-highlights-grid">
                {ABOUT_HIGHLIGHTS.map((item, idx) => {
                  const IconComp = item.icon;
                  return (
                    <div key={idx} className="highlight-mini-card">
                      <div className={`mini-icon-box ${item.color}-tint`}>
                        <IconComp size={16} />
                      </div>
                      <span className="mini-card-label">{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* WHAT YOU WILL LEARN (6 CARDS IN 2-COLUMN GRID - IMAGE 3) */}
            <section id="sec-what-learn" className="content-card learn-card">
              <h2 className="content-card-title">What You Will Learn</h2>

              <div className="learn-cards-grid">
                {learnCards.map((point, idx) => {
                  // Varied icons matching Image 3
                  const icons = [Users, Target, Users, TrendingUp, Briefcase, Users];
                  const IconComp = icons[idx % icons.length];
                  const tints = ['purple', 'pink', 'cyan', 'emerald', 'amber', 'indigo'];

                  return (
                    <div key={idx} className="learn-point-card">
                      <div className={`learn-point-icon ${tints[idx % tints.length]}-tint`}>
                        <IconComp size={18} />
                      </div>
                      <p className="learn-point-text">{point}</p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* WHO SHOULD ENROLL (5 HORIZONTAL CARDS - IMAGE 3) */}
            <section className="content-card who-enroll-card">
              <h2 className="content-card-title">Who Should Enroll</h2>

              <div className="who-enroll-grid">
                {WHO_SHOULD_ENROLL.map((item, idx) => {
                  const IconComp = item.icon;
                  return (
                    <div key={idx} className="who-card-item">
                      <div className={`who-icon-box ${item.color}-tint`}>
                        <IconComp size={18} />
                      </div>
                      <span className="who-card-title">{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* CURRICULUM ACCORDION SECTION */}
            <section id="sec-curriculum" className="content-card curriculum-card">
              <h2 className="content-card-title">Course Curriculum</h2>
              <div className="curriculum-list">
                {(courseDetail.dayWiseCurriculum && courseDetail.dayWiseCurriculum.length > 0) ? (
                  courseDetail.dayWiseCurriculum.slice(0, 6).map((item, idx) => (
                    <div key={idx} className="curriculum-module-box">
                      <div className="module-header">
                        <span className="module-tag">Module {idx + 1}</span>
                        <span className="module-title">{item.split(':')[0]}</span>
                      </div>
                      <p className="module-desc">{item.split(':').slice(1).join(':') || item}</p>
                    </div>
                  ))
                ) : (
                  [
                    { title: 'Foundational Frameworks & Diagnostic Review', desc: 'Pre-recorded video lectures and study guides covering baseline principles, diagnostic checklists, and tool configurations.' },
                    { title: 'Core Operational Methodologies & Workflows', desc: 'In-depth walk-throughs of execution blueprints, scheduling frameworks, and step-by-step implementation practices.' },
                    { title: 'Risk Mitigation, Quality Control & Auditing', desc: 'Standard operating procedures for quality assurance, compliance audits, and proactive risk management.' },
                    { title: 'Capstone Project & Performance Certification', desc: 'Hands-on practical simulation, synthesis checklists, and final verification for verifiable program credentials.' }
                  ].map((m, idx) => (
                    <div key={idx} className="curriculum-module-box">
                      <div className="module-header">
                        <span className="module-tag">Module {idx + 1}</span>
                        <span className="module-title">{m.title}</span>
                      </div>
                      <p className="module-desc">{m.desc}</p>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* FREQUENTLY ASKED QUESTIONS (FAQS) */}
            <section id="sec-faqs" className="content-card faqs-card">
              <h2 className="content-card-title">Frequently Asked Questions</h2>
              <div className="faqs-accordion-list">
                {faqs.map((faq, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <div key={idx} className={`faq-item ${isOpen ? 'is-open' : ''}`}>
                      <button
                        type="button"
                        className="faq-question-btn"
                        onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                      >
                        <span>{faq.q}</span>
                        {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </button>
                      {isOpen && (
                        <div className="faq-answer-box">
                          <p>{faq.a}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN (SIDEBAR) */}
          <aside className="detail-right-sidebar">
            {/* DESKTOP PRICING & ACTION CARD (TOP RIGHT) */}
            <div className="pricing-card-desktop-wrap">
              {renderPricingActionCard()}
            </div>

            {/* PROGRAM DETAILS CARD (IMAGE 3) */}
            <div id="sec-program-details" className="sidebar-card program-details-card">
              <div className="sidebar-title-row">
                <Clock size={18} className="icon-purple" />
                <h3>Program Details</h3>
              </div>

              <div className="details-list">
                <div className="detail-row-item">
                  <span className="detail-field">
                    <Clock size={15} className="row-icon" /> Duration
                  </span>
                  <span className="detail-val">{courseDetail.duration || '20 Days (Self-Paced)'}</span>
                </div>

                <div className="detail-row-item">
                  <span className="detail-field">
                    <Target size={15} className="row-icon" /> Level
                  </span>
                  <span className="detail-val">{courseDetail.level || 'Beginner to Advanced'}</span>
                </div>

                <div className="detail-row-item">
                  <span className="detail-field">
                    <FolderOpen size={15} className="row-icon" /> Total Modules
                  </span>
                  <span className="detail-val">{courseDetail.dayWiseCurriculum?.length || 12} Modules</span>
                </div>

                <div className="detail-row-item">
                  <span className="detail-field">
                    <Video size={15} className="row-icon" /> Delivery Method
                  </span>
                  <span className="detail-val">Pre-recorded Videos</span>
                </div>

                <div className="detail-row-item">
                  <span className="detail-field">
                    <Key size={15} className="row-icon" /> Access
                  </span>
                  <span className="detail-val">{courseDetail.access || '100% Online Access'}</span>
                </div>

                <div className="detail-row-item">
                  <span className="detail-field">
                    <Award size={15} className="row-icon" /> Certificate
                  </span>
                  <span className="detail-val">{courseDetail.certificate || 'Verified Certificate'}</span>
                </div>

                <div className="detail-row-item">
                  <span className="detail-field">
                    <Globe size={15} className="row-icon" /> Language
                  </span>
                  <span className="detail-val">English</span>
                </div>

                <div className="detail-row-item">
                  <span className="detail-field">
                    <Headphones size={15} className="row-icon" /> Support
                  </span>
                  <span className="detail-val">Dedicated Support</span>
                </div>
              </div>
            </div>

            {/* KEY TOPICS COVERED CARD (IMAGE 3) */}
            <div id="sec-topics" className="sidebar-card key-topics-card">
              <div className="sidebar-title-row">
                <BookOpen size={18} className="icon-purple" />
                <h3>Key Topics Covered</h3>
              </div>

              <div className="topics-cloud">
                {courseDetail.keyTopics && courseDetail.keyTopics.length > 0 ? (
                  courseDetail.keyTopics.map((topic, idx) => (
                    <span key={idx} className="topic-cloud-pill">
                      {topic}
                    </span>
                  ))
                ) : (
                  [
                    'Strategic Mentorship',
                    'Career Trajectory Mapping',
                    'Executive Positioning',
                    'Portfolio Auditing',
                    'Leadership Coaching',
                    'Salary Negotiation',
                    'Boardroom Communication',
                    'Corporate Navigation'
                  ].map((topic, idx) => (
                    <span key={idx} className="topic-cloud-pill">
                      {topic}
                    </span>
                  ))
                )}
              </div>
            </div>

            {/* TARGET AUDIENCE CARD (IMAGE 3) */}
            <div className="sidebar-card target-audience-card">
              <div className="sidebar-title-row">
                <Users size={18} className="icon-purple" />
                <h3>Target Audience</h3>
              </div>

              <ul className="target-audience-checklist">
                {courseDetail.targetAudience && courseDetail.targetAudience.length > 0 ? (
                  courseDetail.targetAudience.map((aud, idx) => (
                    <li key={idx} className="target-item">
                      <CheckCircle2 size={16} className="check-purple" />
                      <span>{aud}</span>
                    </li>
                  ))
                ) : (
                  [
                    'Mid-career professionals aspiring to transition into senior management or executive leadership roles',
                    'Technical specialists seeking to develop strategic business acumen and corporate visibility',
                    'Experienced managers aiming to elevate their executive presence and salary negotiation positioning',
                    'Professionals navigating major career transitions or industry pivots'
                  ].map((aud, idx) => (
                    <li key={idx} className="target-item">
                      <CheckCircle2 size={16} className="check-purple" />
                      <span>{aud}</span>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
