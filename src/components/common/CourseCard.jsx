import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, ArrowRight, Calendar, Sparkles, Layers, Check } from 'lucide-react';
import { getCourseImageUrl } from '../../utils/courseImageMap.js';
import { new100CoursesDetailMap } from '../../../api/new100CoursesData.js';
import './CourseCard.css';

// Tag resolution helper to ensure crisp, relevant skills badges matching Image 1
function getCourseTags(course, detail) {
  if (detail?.keyTopics && detail.keyTopics.length >= 3) {
    return detail.keyTopics.slice(0, 3);
  }

  const titleLower = (course.title || '').toLowerCase();
  if (titleLower.includes('generative ai') || titleLower.includes('chatgpt')) {
    return ['ChatGPT', 'Midjourney', 'Automation'];
  }
  if (titleLower.includes('project management') || titleLower.includes('pmp') || titleLower.includes('controlled environments')) {
    return ['PRINCE2', 'Stage Gates', 'Governance'];
  }
  if (titleLower.includes('revit') || titleLower.includes('bim')) {
    return ['Trello', 'Agile', 'LOD 300'];
  }
  if (titleLower.includes('excel')) {
    return ['Advanced Formulas', 'Dashboards', 'Macros'];
  }
  if (titleLower.includes('marketing') || titleLower.includes('copywriting')) {
    return ['SEO', 'Content AI', 'Copywriting'];
  }
  if (titleLower.includes('construction') || titleLower.includes('surveying')) {
    return ['Estimation', 'Site Ops', 'Safety'];
  }
  if (titleLower.includes('contract') || titleLower.includes('legal')) {
    return ['Compliance', 'Procurement', 'Risk Audit'];
  }

  if (course.category) {
    return [course.category.split(' ')[0], 'Industry Practice', 'Practical'];
  }
  return ['Professional', 'Workflow', 'Certified'];
}

// Badge assignment helper matching Image 1 (Trending, Most Popular, Most popular)
function getBadgeInfo(course, index = 0) {
  const titleLower = (course.title || '').toLowerCase();
  if (titleLower.includes('generative ai') || titleLower.includes('prompt') || index % 3 === 0) {
    return { label: '🔥 Trending', type: 'badge-trending' };
  }
  if (titleLower.includes('construction') || titleLower.includes('management') || index % 3 === 1) {
    return { label: '🔥 Most Popular', type: 'badge-popular' };
  }
  return { label: '🌐 Most popular', type: 'badge-cyan' };
}

// Meta duration / projects helper
function getCourseProjectsMeta(course, detail) {
  const duration = course.duration || detail?.duration || '';
  if (duration.includes('Days')) {
    const daysNum = duration.replace(/[^0-9]/g, '') || '20';
    return `${daysNum} Projects`;
  }
  if (duration.includes('hours') || duration.includes('Hours')) {
    return '5 Projects';
  }
  return '5 Projects';
}

export default function CourseCard({ course, onAddToCart, index = 0, isGridView = false }) {
  const { id, title, price, duration, category } = course;
  const imageUrl = getCourseImageUrl(id);
  const detail = new100CoursesDetailMap[id];

  const [isWishlisted, setIsWishlisted] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('elite_wishlist') || '[]');
      setIsWishlisted(saved.includes(id));
    } catch (e) {}
  }, [id]);

  const toggleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const saved = JSON.parse(localStorage.getItem('elite_wishlist') || '[]');
      let updated;
      if (saved.includes(id)) {
        updated = saved.filter((item) => item !== id);
        setIsWishlisted(false);
      } else {
        updated = [...saved, id];
        setIsWishlisted(true);
      }
      localStorage.setItem('elite_wishlist', JSON.stringify(updated));
    } catch (e) {}
  };

  const badge = getBadgeInfo(course, index);
  const tags = getCourseTags(course, detail);
  const projectsMeta = getCourseProjectsMeta(course, detail);

  // Short clean description matching Image 1
  const cleanSubtitle = detail?.subtitle
    ? detail.subtitle.replace(/^Accelerated, practical \d+ (Days|hours) (vocational )?masterclass in /, 'Learn practical skills, workflow frameworks, and tools for ')
    : `Learn how to master practical workflows, industry tools, and automate key tasks.`;

  return (
    <div className={`elite-course-card ${isGridView ? 'is-grid-layout' : 'is-horizontal-layout'}`}>
      {/* LEFT IMAGE THUMBNAIL */}
      <Link to={`/course/${id}`} className="elite-card-thumb-link">
        <div className="elite-card-thumb-wrapper">
          <img
            src={imageUrl}
            alt={title}
            className="elite-card-img"
            loading="lazy"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = "/Course images/1_generative-ai-prompt-engineering-for-enterprise-workflows.png";
            }}
          />
        </div>
      </Link>

      {/* RIGHT CONTENT COLUMN */}
      <div className="elite-card-content">
        {/* ROW 1: BADGE & WISHLIST */}
        <div className="elite-card-header-row">
          <span className={`elite-badge-pill ${badge.type}`}>
            {badge.label}
          </span>

          <button
            type="button"
            className={`elite-wishlist-btn ${isWishlisted ? 'active' : ''}`}
            onClick={toggleWishlist}
            title={isWishlisted ? 'Saved to Wishlist' : 'Add to Wishlist'}
            aria-label="Wishlist toggle"
          >
            <Bookmark
              size={15}
              className={`bookmark-icon ${isWishlisted ? 'fill-current' : ''}`}
            />
            <span>{isWishlisted ? 'Wishlisted' : 'Add to Wishlist'}</span>
          </button>
        </div>

        {/* ROW 2: COURSE TITLE */}
        <h3 className="elite-card-title">
          <Link to={`/course/${id}`} className="elite-card-title-link">
            {title}
          </Link>
        </h3>

        {/* ROW 3: SUBTITLE / DESCRIPTION */}
        <p className="elite-card-description">
          {cleanSubtitle}
        </p>

        {/* ROW 4: SKILL PILLS (CHATGPT, MIDJOURNEY, AUTOMATION, ETC.) */}
        <div className="elite-card-tags-row">
          {tags.map((tag, idx) => (
            <span key={idx} className="elite-tag-pill">
              {tag}
            </span>
          ))}
        </div>

        {/* ROW 5: FOOTER (PRICE, META & ENROLL ACTION) */}
        <div className="elite-card-footer-row">
          <div className="elite-card-pricing-meta">
            <span className="elite-card-price">{price}</span>
            <span className="elite-card-meta-divider"></span>
            <span className="elite-card-meta-projects">
              <Calendar size={13} className="meta-icon" />
              {projectsMeta}
            </span>
          </div>

          <div className="elite-card-actions">
            <button
              type="button"
              className="elite-enroll-btn"
              onClick={() => onAddToCart(course)}
            >
              <span>{index % 3 === 2 ? 'View Now' : 'Enroll Now'}</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
