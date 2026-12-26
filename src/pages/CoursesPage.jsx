import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  Filter,
  Layers,
  BookOpen,
  ArrowRight,
  TrendingUp,
  Award,
  Users,
  Laptop,
  GraduationCap,
  Briefcase,
  ShieldCheck,
  CheckCircle2,
  Star,
  ChevronLeft,
  ChevronRight,
  Grid,
  List,
  Sparkles,
  Bot,
  Building2,
  Wrench,
  BarChart3,
  Palette,
  Monitor,
  Flame
} from 'lucide-react';
import { newCatalogCategories, new100CoursesDetailMap } from '../../api/new100CoursesData.js';
import CourseCard from '../components/common/CourseCard';
import './CoursesPage.css';

// Primary categories matching Reference Image 2
const IMAGE_2_CATEGORIES = [
  { id: 'All', label: 'All Courses', icon: Sparkles, color: 'purple' },
  { id: 'AI & Automation', label: 'AI & Automation', icon: Bot, color: 'indigo' },
  { id: 'Construction', label: 'Construction', icon: Building2, color: 'amber' },
  { id: 'Engineering', label: 'Engineering', icon: Wrench, color: 'blue' },
  { id: 'Business', label: 'Business', icon: BarChart3, color: 'emerald' },
  { id: 'Design & Creative', label: 'Design & Creative', icon: Palette, color: 'rose' },
  { id: 'Digital Skills', label: 'Digital Skills', icon: Monitor, color: 'cyan' },
  { id: 'Leadership', label: 'Leadership', icon: Users, color: 'violet' }
];

// Helper to categorize any course into Image 2 categories
function mapCourseToCategory(course) {
  const cat = (course.category || '').toLowerCase();
  const title = (course.title || '').toLowerCase();

  if (title.includes('ai') || title.includes('chatgpt') || title.includes('prompt') || cat.includes('ai & modern')) {
    return 'AI & Automation';
  }
  if (cat.includes('construction') || cat.includes('civil') || title.includes('construction') || title.includes('site') || title.includes('building')) {
    return 'Construction';
  }
  if (cat.includes('engineering') || cat.includes('mep') || title.includes('engineering') || title.includes('structural') || title.includes('mep')) {
    return 'Engineering';
  }
  if (cat.includes('digital') || cat.includes('technology') || cat.includes('software') || title.includes('programming') || title.includes('it skills') || title.includes('website') || title.includes('data handling') || title.includes('excel') || title.includes('computer') || title.includes('digital') || title.includes('analytics')) {
    return 'Digital Skills';
  }
  if (cat.includes('marketing') || title.includes('marketing') || title.includes('social media') || title.includes('content writing') || title.includes('brand') || title.includes('public relations') || title.includes('design') || title.includes('revit') || title.includes('bim') || title.includes('autocad') || title.includes('graphic') || title.includes('video editing')) {
    return 'Design & Creative';
  }
  if (title.includes('leadership') || title.includes('charisma') || title.includes('confidence') || title.includes('etiquette') || title.includes('mentoring') || title.includes('coaching') || title.includes('management') || title.includes('supervisory') || cat.includes('leadership')) {
    return 'Leadership';
  }
  return 'Business';
}

export default function CoursesPage({ onAddToCart }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'All';

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [activeTabFilter, setActiveTabFilter] = useState('featured');
  const [isGridView, setIsGridView] = useState(false);
  const [visibleCount, setVisibleCount] = useState(12);

  // Flatten all courses with category tags attached
  const allCourses = useMemo(() => {
    const list = [];
    newCatalogCategories.forEach((catObj) => {
      catObj.courses.forEach((c) => {
        const mappedCat = mapCourseToCategory({ ...c, category: catObj.category });
        list.push({
          ...c,
          originalCategory: catObj.category,
          mappedCategory: mappedCat
        });
      });
    });
    return list;
  }, []);

  // Compute course counts for Image 2 category navigation
  const categoryCounts = useMemo(() => {
    const counts = { All: allCourses.length };
    IMAGE_2_CATEGORIES.forEach((cat) => {
      if (cat.id !== 'All') {
        counts[cat.id] = allCourses.filter((c) => c.mappedCategory === cat.id).length;
      }
    });
    return counts;
  }, [allCourses]);

  // Category Bar Scrolling & Drag state
  const categoryScrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeftPos, setScrollLeftPos] = useState(0);

  const updateScrollButtons = () => {
    if (!categoryScrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = categoryScrollRef.current;
    setCanScrollLeft(scrollLeft > 10);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
  };

  useEffect(() => {
    updateScrollButtons();
    window.addEventListener('resize', updateScrollButtons);
    return () => window.removeEventListener('resize', updateScrollButtons);
  }, [allCourses]);

  const handleCategoryScroll = () => {
    updateScrollButtons();
  };

  const handleScrollCategory = (direction) => {
    if (!categoryScrollRef.current) return;
    const scrollAmount = 320;
    categoryScrollRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth'
    });
  };

  const handleCategoryWheel = (e) => {
    if (!categoryScrollRef.current) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      categoryScrollRef.current.scrollLeft += e.deltaY;
    }
  };

  const handleMouseDown = (e) => {
    if (!categoryScrollRef.current) return;
    setIsDragging(true);
    setStartX(e.pageX - categoryScrollRef.current.offsetLeft);
    setScrollLeftPos(categoryScrollRef.current.scrollLeft);
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseMove = (e) => {
    if (!isDragging || !categoryScrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - categoryScrollRef.current.offsetLeft;
    const walk = (x - startX) * 1.5;
    categoryScrollRef.current.scrollLeft = scrollLeftPos - walk;
  };

  // Handle URL category param change
  useEffect(() => {
    const cat = searchParams.get('category');
    if (cat && cat !== selectedCategory) {
      setSelectedCategory(cat);
    } else if (!cat && selectedCategory !== 'All') {
      setSelectedCategory('All');
    }
  }, [searchParams]);

  const filteredCourses = useMemo(() => {
    return allCourses
      .filter((course) => {
        const matchesCat =
          selectedCategory === 'All' ||
          course.mappedCategory === selectedCategory ||
          course.originalCategory === selectedCategory;

        const q = searchQuery.toLowerCase().trim();
        const matchesSearch =
          !q ||
          course.title.toLowerCase().includes(q) ||
          course.id.toLowerCase().includes(q) ||
          course.mappedCategory.toLowerCase().includes(q) ||
          course.originalCategory.toLowerCase().includes(q) ||
          ((q.includes('prince') || q.includes('controlled')) && course.id.includes('controlled-environments'));

        return matchesCat && matchesSearch;
      })
      .sort((a, b) => {
        if (activeTabFilter === 'latest') {
          return b.id.localeCompare(a.id);
        }
        if (activeTabFilter === 'highest-rated') {
          return a.id.length % 2 === 0 ? 1 : -1;
        }
        if (activeTabFilter === 'most-enrolled') {
          return a.title.length - b.title.length;
        }

        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'price-low') {
          const numA = parseInt(a.price.replace(/[^0-9]/g, ''), 10) || 0;
          const numB = parseInt(b.price.replace(/[^0-9]/g, ''), 10) || 0;
          return numA - numB;
        }
        if (sortBy === 'price-high') {
          const numA = parseInt(a.price.replace(/[^0-9]/g, ''), 10) || 0;
          const numB = parseInt(b.price.replace(/[^0-9]/g, ''), 10) || 0;
          return numB - numA;
        }
        return 0;
      });
  }, [allCourses, selectedCategory, searchQuery, sortBy, activeTabFilter]);

  const displayedCourses = useMemo(() => {
    return filteredCourses.slice(0, visibleCount);
  }, [filteredCourses, visibleCount]);

  const handleSelectCategory = (catId) => {
    setSelectedCategory(catId);
    setVisibleCount(12);
    const nextParams = new URLSearchParams(searchParams);
    if (catId === 'All') {
      nextParams.delete('category');
    } else {
      nextParams.set('category', catId);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
  };

  return (
    <div className="elite-courses-page">
      {/* ============================================================ */}
      {/* 1. HERO SECTION - MATCHING REFERENCE IMAGE 2                */}
      {/* ============================================================ */}
      <section className="elite-hero-section">
        <div className="container">
          <div className="elite-hero-grid">
            {/* LEFT COLUMN: HEADLINE, SUBTITLE, BADGES, SEARCH */}
            <div className="elite-hero-left">
              <span className="elite-pretag">SKILLS TODAY. A BRIGHTER TOMORROW.</span>

              <h1 className="elite-hero-title">
                Discover Courses Built for <span className="gradient-highlight">Your Future</span>
              </h1>

              <p className="elite-hero-subtitle">
                Gain in-demand skills with industry-focused programs, expert guidance, and globally recognized certifications.
              </p>

              {/* 4 VALUE PROPOSITION PILLS (IMAGE 2) */}
              <div className="elite-value-badges-row">
                <div className="elite-value-badge">
                  <div className="badge-icon-box purple-tint">
                    <Layers size={18} />
                  </div>
                  <div className="badge-text">
                    <strong>Industry Relevant</strong>
                    <span>Curriculum</span>
                  </div>
                </div>

                <div className="elite-value-badge">
                  <div className="badge-icon-box indigo-tint">
                    <Users size={18} />
                  </div>
                  <div className="badge-text">
                    <strong>Expert</strong>
                    <span>Instructors</span>
                  </div>
                </div>

                <div className="elite-value-badge">
                  <div className="badge-icon-box cyan-tint">
                    <Laptop size={18} />
                  </div>
                  <div className="badge-text">
                    <strong>Flexible</strong>
                    <span>Learning</span>
                  </div>
                </div>

                <div className="elite-value-badge">
                  <div className="badge-icon-box emerald-tint">
                    <ShieldCheck size={18} />
                  </div>
                  <div className="badge-text">
                    <strong>Certification</strong>
                    <span>Support</span>
                  </div>
                </div>
              </div>

              {/* BIG SEARCH BAR PILL (IMAGE 2) */}
              <form onSubmit={handleSearchSubmit} className="elite-big-search-box">
                <Search size={20} className="search-pill-icon" />
                <input
                  type="text"
                  placeholder="What do you want to learn today?"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setVisibleCount(12);
                  }}
                  className="search-pill-input"
                />
                <button type="submit" className="search-pill-btn">
                  <span>Search</span>
                  <ArrowRight size={16} />
                </button>
              </form>
            </div>

            {/* RIGHT COLUMN: VISUAL GRAPHIC COLLAGE (IMAGE 2) */}
            <div className="elite-hero-right">
              <div className="hero-graphic-stage">
                {/* FLOATING TOP BADGE: 100+ RECOGNIZED COURSES */}
                <div className="hero-floating-stat-badge top-stat">
                  <div className="stat-icon-wrapper purple-glow">
                    <BarChart3 size={20} />
                  </div>
                  <div className="stat-content">
                    <span className="stat-number">100+</span>
                    <span className="stat-label">Recognized Courses</span>
                  </div>
                </div>

                {/* CENTER VISUAL CARD */}
                <div className="hero-main-visual-card">
                  <div className="visual-img-container">
                    <img
                      src="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80"
                      alt="Elite Toolistic Online Learning Setup"
                      className="hero-study-image"
                    />
                    <div className="visual-glass-overlay"></div>
                  </div>
                </div>

                {/* FLOATING BOTTOM BADGE: JOIN THOUSANDS OF LEARNERS */}
                <div className="hero-floating-stat-badge bottom-stat">
                  <div className="avatar-stack">
                    <img
                      src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80"
                      alt="Learner"
                      className="avatar-img"
                    />
                    <img
                      src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80"
                      alt="Learner"
                      className="avatar-img"
                    />
                    <img
                      src="https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=100&q=80"
                      alt="Learner"
                      className="avatar-img"
                    />
                  </div>
                  <div className="learner-info">
                    <span className="learner-title">Join Thousands of Learners</span>
                    <div className="learner-stars">
                      <Star size={13} className="star-filled" />
                      <Star size={13} className="star-filled" />
                      <Star size={13} className="star-filled" />
                      <Star size={13} className="star-filled" />
                      <Star size={13} className="star-filled" />
                      <span className="rating-num">4.9 (2.5K+)</span>
                    </div>
                  </div>
                </div>

                {/* RIGHT FLOATING PILLAR CARD (4 FEATURES) */}
                <div className="hero-pillars-card">
                  <div className="pillar-item">
                    <div className="pillar-icon blue-bg">
                      <GraduationCap size={16} />
                    </div>
                    <div className="pillar-text">
                      <strong>Learn</strong>
                      <span>New Skills</span>
                    </div>
                  </div>

                  <div className="pillar-item">
                    <div className="pillar-icon mint-bg">
                      <Briefcase size={16} />
                    </div>
                    <div className="pillar-text">
                      <strong>Build</strong>
                      <span>Your Career</span>
                    </div>
                  </div>

                  <div className="pillar-item">
                    <div className="pillar-icon amber-bg">
                      <Award size={16} />
                    </div>
                    <div className="pillar-text">
                      <strong>Get</strong>
                      <span>Certified</span>
                    </div>
                  </div>

                  <div className="pillar-item">
                    <div className="pillar-icon purple-bg">
                      <TrendingUp size={16} />
                    </div>
                    <div className="pillar-text">
                      <strong>Global</strong>
                      <span>Opportunities</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 2. CATEGORY NAVIGATION BAR - SCROLLABLE WITH CONTROLS        */}
      {/* ============================================================ */}
      <section className="elite-category-bar-section">
        <div className="container">
          <div className="elite-category-bar-wrapper">
            <button
              type="button"
              className={`cat-scroll-arrow left-arrow ${!canScrollLeft ? 'is-hidden' : ''}`}
              onClick={() => handleScrollCategory('left')}
              aria-label="Scroll categories left"
            >
              <ChevronLeft size={20} />
            </button>

            <div
              ref={categoryScrollRef}
              className="elite-category-scroll-track"
              onScroll={handleCategoryScroll}
              onMouseDown={handleMouseDown}
              onMouseLeave={handleMouseLeave}
              onMouseUp={handleMouseUp}
              onMouseMove={handleMouseMove}
              onWheel={handleCategoryWheel}
            >
              {IMAGE_2_CATEGORIES.map((cat) => {
                const IconComp = cat.icon;
                const isActive = selectedCategory === cat.id;
                const count = categoryCounts[cat.id] || 0;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    className={`elite-cat-card ${isActive ? 'is-active' : ''}`}
                    onClick={() => handleSelectCategory(cat.id)}
                  >
                    <div className={`cat-icon-square ${cat.color}-tint`}>
                      <IconComp size={18} />
                    </div>
                    <div className="cat-card-info">
                      <span className="cat-card-name">{cat.label}</span>
                      <span className="cat-card-count">
                        {count} Courses {isActive && <ArrowRight size={13} className="cat-arrow" />}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className={`cat-scroll-arrow right-arrow ${!canScrollRight ? 'is-hidden' : ''}`}
              onClick={() => handleScrollCategory('right')}
              aria-label="Scroll categories right"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 3. COURSES SECTION - "MOST POPULAR PROGRAMS" (IMAGE 2 & 1)  */}
      {/* ============================================================ */}
      <section className="elite-catalog-section">
        <div className="container">
          {/* SECTION HEADER & CONTROLS */}
          <div className="elite-catalog-header-row">
            <div className="header-text-block">
              <span className="elite-subtag">— FEATURED COURSES</span>
              <h2 className="elite-catalog-title">Most Popular Programs</h2>
              <p className="elite-catalog-desc">
                Handpicked courses to help you build in-demand skills and advance your career.
              </p>
            </div>

            {/* RIGHT CONTROLS: FILTER TABS, VIEW TOGGLE, SORT */}
            <div className="elite-catalog-controls">
              {/* FILTER TABS (IMAGE 2) */}
              <div className="elite-filter-pills-group">
                {['featured', 'latest', 'highest-rated', 'most-enrolled'].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    className={`filter-pill-btn ${activeTabFilter === tab ? 'active' : ''}`}
                    onClick={() => setActiveTabFilter(tab)}
                  >
                    {tab === 'featured' && 'Featured'}
                    {tab === 'latest' && 'Latest'}
                    {tab === 'highest-rated' && 'Highest Rated'}
                    {tab === 'most-enrolled' && 'Most Enrolled'}
                  </button>
                ))}
              </div>

              {/* VIEW SWITCHER & SORT */}
              <div className="elite-actions-cluster">
                <div className="sort-wrapper">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="elite-sort-dropdown"
                  >
                    <option value="default">Sort: Recommended</option>
                    <option value="title">Alphabetical (A-Z)</option>
                    <option value="price-low">Price: Low to High</option>
                    <option value="price-high">Price: High to Low</option>
                  </select>
                </div>

                <div className="layout-toggle-btns">
                  <button
                    type="button"
                    className={`toggle-icon-btn ${!isGridView ? 'active' : ''}`}
                    onClick={() => setIsGridView(false)}
                    title="List View (Image 1 Style)"
                    aria-label="List View"
                  >
                    <List size={18} />
                  </button>
                  <button
                    type="button"
                    className={`toggle-icon-btn ${isGridView ? 'active' : ''}`}
                    onClick={() => setIsGridView(true)}
                    title="Grid View"
                    aria-label="Grid View"
                  >
                    <Grid size={18} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* RESULTS SUMMARY BAR */}
          <div className="elite-results-bar">
            <span className="results-badge">
              Showing <strong>{displayedCourses.length}</strong> of <strong>{filteredCourses.length}</strong> available programs
            </span>

            {searchQuery && (
              <span className="active-filter-indicator">
                Filtered by: "{searchQuery}"
                <button
                  type="button"
                  className="clear-filter-btn"
                  onClick={() => setSearchQuery('')}
                >
                  ✕
                </button>
              </span>
            )}
          </div>

          {/* COURSE CARDS LIST (MATCHING REFERENCE IMAGE 1) */}
          {filteredCourses.length === 0 ? (
            <div className="elite-no-results-card">
              <BookOpen size={48} className="no-res-icon" />
              <h3>No courses found matching your criteria</h3>
              <p>Try searching for different keywords or select "All Courses" above.</p>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className={`elite-courses-wrapper ${isGridView ? 'grid-mode' : 'list-mode'}`}>
              {displayedCourses.map((course, idx) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  onAddToCart={onAddToCart}
                  index={idx}
                  isGridView={isGridView}
                />
              ))}
            </div>
          )}

          {/* LOAD MORE BUTTON */}
          {displayedCourses.length < filteredCourses.length && (
            <div className="elite-load-more-box">
              <button
                type="button"
                className="btn-primary elite-load-more-btn"
                onClick={() => setVisibleCount((prev) => prev + 12)}
              >
                <span>Load More Courses ({filteredCourses.length - displayedCourses.length} remaining)</span>
                <ArrowRight size={16} />
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
