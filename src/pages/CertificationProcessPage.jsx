import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Award, 
  CheckCircle2, 
  Receipt, 
  FileCheck, 
  Video, 
  BookOpen, 
  PlaySquare, 
  Key, 
  GraduationCap, 
  AlertTriangle, 
  Download, 
  ExternalLink, 
  Maximize2,
  ArrowRight, 
  ShieldCheck, 
  Scale, 
  Sparkles,
  Layers,
  Cpu,
  FileQuestion
} from 'lucide-react';
import './CertificationProcessPage.css';

export default function CertificationProcessPage() {
  const [activeSampleTab, setActiveSampleTab] = useState('enrollment');

  const pathwaySteps = [
    {
      stepNum: 1,
      title: "Immediate Admission Confirmation After Payment",
      tag: "Onboarding",
      icon: <Receipt size={22} />,
      desc: "The moment your payment gateway transaction clears, our automated backend systems instantly generate and dispatch your digital welcome dossier, permanent workspace access routes, and unique user profile credentials. This marks the formal commencement of the service delivery contract.",
      notice: null
    },
    {
      stepNum: 2,
      title: "Mandatory Document KYC Verification",
      tag: "Compliance",
      icon: <FileCheck size={22} />,
      desc: "To guarantee absolute data integrity and ensure your final credentials match your verified corporate legal identity, candidates must upload a valid government-issued photo ID or official employee credential card to our encrypted verification portal within the designated window.",
      notice: null
    },
    {
      stepNum: 3,
      title: "Secure Biometric Video KYC Authentication",
      tag: "Anti-Proxy Shield",
      icon: <Video size={22} />,
      desc: "To eliminate proxy examination risks and protect candidate credentials against unauthorized takeover, you will record a brief, self-directed biometric identity verification video via our integrated web interface. Refusing or bypassing this safety protocol results in immediate profile revocation and asset forfeiture.",
      notice: "Mandatory Safety Clause: Failure to provide authentic biometric video verification will freeze onboarding progress until fully resolved."
    },
    {
      stepNum: 4,
      title: "System Generation & Delivery of Corporate GST Invoice",
      tag: "Accounting",
      icon: <Receipt size={22} />,
      desc: "Fiscal compliance and corporate accountability are completely automated. Within 24 hours of successful candidate verification, our accounting systems generate a legally compliant Corporate GST Invoice itemizing exact tax identifiers, delivered directly to your billing workspace.",
      notice: null
    },
    {
      stepNum: 5,
      title: "PDF Study Material Dissemination (Strict One-Time Release)",
      tag: "Proprietary IP",
      icon: <BookOpen size={22} />,
      desc: "Your comprehensive independent curriculum text workbooks and reference materials are unlocked within your dashboard. Files are shared on a strict one-time distribution basis only. Candidates bear the sole technical responsibility to download and back up these files immediately upon release.",
      notice: "Digital Asset Notice: Secondary dispatches or link regenerations are strictly prohibited due to digital intellectual property restrictions."
    },
    {
      stepNum: 6,
      title: "Issuance of Formal Training Enrollment Certificate",
      tag: "Milestone: Step 06",
      icon: <Award size={22} />,
      desc: "Before final evaluation starts, our registry issues a formal, verifiable ELITE TOOLISTIC Training Enrollment Certificate directly to your dashboard. This serves as active corporate proof of your enrolled status in our independent skill boot camp.",
      notice: null
    },
    {
      stepNum: 7,
      title: "Video Lecture Access Provisioning (Strict One-Time Release)",
      tag: "Video Workflows",
      icon: <PlaySquare size={22} />,
      desc: "Unlock streaming workspace access to our curated master collection of pre-recorded visual walkthroughs detailing execution-level core methodologies. Streaming access is provisioned on a strict one-time basis; profile splitting or multi-device sharing triggers automated account bans.",
      notice: "Operational Security Notice: Concurrent multi-location IP streaming or screen-ripping triggers instant profile termination without refund."
    },
    {
      stepNum: 8,
      title: "Distribution of Final Examination Login Credentials",
      tag: "Assessment Window",
      icon: <Key size={22} />,
      desc: "Once your chosen curriculum preparation timeframe (10, 20, or 30 days) has elapsed, your workspace will generate encrypted, single-use Final Examination Login Credentials, granting an isolated secure window to complete your timed evaluation independently.",
      notice: null
    },
    {
      stepNum: 9,
      title: "Final Exam Result Processing & Final Certificate (PC) Delivery",
      tag: "Milestone: Step 09",
      icon: <GraduationCap size={22} />,
      desc: "Upon submission, our automated grading engine computes performance metrics instantly. Your comprehensive result breakdown is presented on the dashboard, and a tamper-evident Final Certificate (PC) is issued to close the service loop and facilitate immediate corporate deployment.",
      notice: null
    }
  ];

  return (
    <div className="cert-process-page">
      {/* Hero Section */}
      <section className="cert-hero">
        <div className="container">
          <div className="cert-hero-badges">
            <span className="cert-badge-pill status-live">
              <span className="status-dot"></span>
              Policy Alignment: Fully Updated &amp; Binding
            </span>
            <span className="cert-badge-pill">
              <Cpu size={14} />
              Asynchronous Educational Infrastructure
            </span>
          </div>

          <h1 className="cert-hero-title">
            Asynchronous Vocational Certification &amp; <br />
            <span className="gradient-text">Progressive Delivery Lifecycle</span>
          </h1>

          <p className="cert-hero-desc">
            At <strong>ELITE TOOLISTIC</strong>, our certification pathway is engineered as a streamlined, self-directed, and independent corporate skill development roadmap structured strictly for real-world execution.
          </p>

          <div className="cert-meta-grid">
            <div className="cert-meta-card">
              <Layers size={22} className="cert-meta-icon" />
              <div>
                <div className="cert-meta-label">Ecosystem Pathway</div>
                <div className="cert-meta-val">https://elitetoolistic.com/certificates</div>
              </div>
            </div>

            <div className="cert-meta-card">
              <Scale size={22} className="cert-meta-icon" />
              <div>
                <div className="cert-meta-label">Contractual Status</div>
                <div className="cert-meta-val">Audited 9-Step Delivery Framework</div>
              </div>
            </div>

            <div className="cert-meta-card">
              <ShieldCheck size={22} className="cert-meta-icon" />
              <div>
                <div className="cert-meta-label">Operating Entity</div>
                <div className="cert-meta-val">ELITETOOLISTIC</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Structural Overview Section */}
      <section className="cert-overview-section">
        <div className="container">
          <div className="cert-overview-box">
            <div className="overview-header">
              <Sparkles size={24} className="icon-cyan" />
              <h2>Our Asynchronous Vocational Certification Process</h2>
            </div>
            <p className="cert-overview-p">
              Because <strong>ELITE TOOLISTIC</strong> operates exclusively as an asynchronous educational infrastructure platform, there are no live classrooms, interactive mentors, or statutory university affiliations. We provide non-degree, non-diploma skill boot camps engineered specifically for corporate execution and industry readiness.
            </p>
            <p className="cert-overview-p">
              Every learner's progress is systematically tracked, timestamped, and audited across nine binding operational milestones. This guarantees objective assessment, authentic milestone verification, and verifiable credential issuance without bureaucratic delays.
            </p>
          </div>
        </div>
      </section>

      {/* 9-Step Guided Professional Pathway */}
      <section className="cert-steps-section">
        <div className="container">
          <div className="section-head">
            <span className="section-tag">Audited Digital Lifecycle</span>
            <h2>The 9-Step Guided Professional Pathway</h2>
            <p>
              Follow our structured operational lifecycle to complete your self-directed training and unlock your globally verifiable credentials independently:
            </p>
          </div>

          <div className="steps-v-timeline">
            {pathwaySteps.map((step) => (
              <div className="step-v-card" key={step.stepNum}>
                <div className="step-v-left">
                  <div className="step-num-pill">{step.stepNum}</div>
                  <span className="step-tag-mini">STEP 0{step.stepNum}</span>
                </div>

                <div className="step-v-main">
                  <div className="step-title-wrap">
                    <span className="step-icon-glow">{step.icon}</span>
                    <h3>{step.title}</h3>
                  </div>
                  <p className="step-v-desc">{step.desc}</p>
                  {step.notice && (
                    <div className="step-alert-badge">
                      <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
                      <span>{step.notice}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Credential Verification & Official Samples */}
      <section className="cert-showcase-section">
        <div className="container">
          <div className="section-head">
            <span className="section-tag">Credential Verification</span>
            <h2>Official Certificate Samples</h2>
            <p>
              Preview our authentic, tamper-evident digital certificate formats issued directly to candidates upon milestone completion:
            </p>
          </div>

          {/* Switcher Tabs */}
          <div className="sample-switcher-tabs">
            <button
              className={`sample-tab-btn ${activeSampleTab === 'enrollment' ? 'active' : ''}`}
              onClick={() => setActiveSampleTab('enrollment')}
            >
              <FileCheck size={18} />
              <span>Step 06: 1-Enrollement PC</span>
            </button>
            <button
              className={`sample-tab-btn ${activeSampleTab === 'final' ? 'active' : ''}`}
              onClick={() => setActiveSampleTab('final')}
            >
              <Award size={18} />
              <span>Step 09: Final Certificate (PC)</span>
            </button>
          </div>

          {/* Certificate Display Grid */}
          <div className="certificate-display-grid is-landscape">
            {/* Visual Display Container: Real Image for both Enrollment PC and Final Certificate (Landscape A4) */}
            <div className="cert-image-container cert-image-landscape">
              {activeSampleTab === 'enrollment' ? (
                <img
                  src="/images/elite_enrollment.png"
                  alt="ELITE TOOLISTIC Certificate of Enrollment (1-Enrollement PC)"
                  className="cert-real-img cert-landscape-img"
                />
              ) : (
                <img
                  src="/images/final_certificate.png"
                  alt="ELITE TOOLISTIC Final Certificate (PC)"
                  className="cert-real-img cert-landscape-img"
                />
              )}
            </div>

            {/* Information & Action Details Panel */}
            <div className="cert-info-panel">
              {activeSampleTab === 'enrollment' ? (
                <>
                  <div className="cert-milestone-tag">
                    <Award size={16} />
                    <span>MILESTONE: STEP 06 — Active Enrolment</span>
                  </div>
                  <h3 className="cert-panel-title">1-Enrollement PC</h3>
                  <p className="cert-panel-desc">
                    Official Certificate of Enrollment automatically rendered and issued into the candidate workspace upon student onboarding and biometric Video KYC clearance.
                  </p>
                </>
              ) : (
                <>
                  <div className="cert-milestone-tag">
                    <GraduationCap size={16} />
                    <span>MILESTONE: STEP 09 — Completion Credential</span>
                  </div>
                  <h3 className="cert-panel-title">2- ELITE TOOLISTIC Final Certificate (PC)</h3>
                  <p className="cert-panel-desc">
                    Official Final Certificate (PC) of Completion and Appreciation delivered following evaluation submission, verification of criteria, and final grading.
                  </p>
                </>
              )}

              <div className="cert-specs-list">
                <div className="cert-spec-item">
                  <span className="spec-key">Issuing Authority:</span>
                  <span className="spec-val">ELITETOOLISTIC</span>
                </div>
                <div className="cert-spec-item">
                  <span className="spec-key">Sample Recipient:</span>
                  <span className="spec-val">{activeSampleTab === 'enrollment' ? 'Mahendra Singh' : 'SHIVAJI KHEDKAR'}</span>
                </div>
                <div className="cert-spec-item">
                  <span className="spec-key">{activeSampleTab === 'enrollment' ? 'Enrollment Number:' : 'Certificate Number:'}</span>
                  <span className="spec-val">{activeSampleTab === 'enrollment' ? 'DHONI07CSK' : '133JLE6945'}</span>
                </div>
                <div className="cert-spec-item">
                  <span className="spec-key">Program Track:</span>
                  <span className="spec-val">
                    {activeSampleTab === 'enrollment'
                      ? 'GAME PLANNING AND STRATEGY EXECUTION CERTIFICATION'
                      : 'Mindset Mastery Training'}
                  </span>
                </div>
                <div className="cert-spec-item">
                  <span className="spec-key">Format:</span>
                  <span className="spec-val">Landscape A4</span>
                </div>
                <div className="cert-spec-item">
                  <span className="spec-key">{activeSampleTab === 'enrollment' ? 'Status / Date:' : 'Status / Issue Date:'}</span>
                  <span className="spec-val">
                    {activeSampleTab === 'enrollment'
                      ? 'Enrolled (19 Mar 2026)'
                      : 'Certified (15-01-2026)'}
                  </span>
                </div>
              </div>

              <div className="cert-action-btns">
                <a
                  href={activeSampleTab === 'enrollment' ? "/images/elite_enrollment.png" : "/images/final_certificate.png"}
                  download={activeSampleTab === 'enrollment' ? "Elite_Toolistic_Enrollment_Certificate.png" : "Elite_Toolistic_Final_Certificate.png"}
                  className="btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                >
                  <Download size={18} />
                  <span>Download Certificate Image</span>
                </a>

                <a
                  href={activeSampleTab === 'enrollment' ? "/images/elite_enrollment.png" : "/images/final_certificate.png"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary-cert"
                >
                  <Maximize2 size={18} />
                  <span>View Full-Size Image</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Policy Enforcement & Important Binding Notices */}
      <section className="cert-policy-section">
        <div className="container">
          <div className="section-head">
            <span className="section-tag">Policy Enforcement</span>
            <h2>Important Binding Notices</h2>
            <p>
              Review the non-negotiable operational guidelines governing assessment integrity and commercial transactions at ELITE TOOLISTIC:
            </p>
          </div>

          <div className="policy-dual-grid">
            {/* Assessment Criteria Card */}
            <div className="policy-dual-card assessment-card">
              <span className="policy-card-tag">Assessment Criteria</span>
              <h3>Core Evaluation Method</h3>
              <p>
                All evaluations are managed completely online via the <strong>ELITE TOOLISTIC Evaluation Platform</strong>. The exam window is structured between <strong>90 to 120 minutes</strong> and consists of objective, multiple-choice, and scenario-based questions designed around the provided study text workbooks.
              </p>

              <div className="policy-feature-points">
                <div className="feature-point-item">
                  <CheckCircle2 size={16} />
                  <span>Timed, isolated browser window with automated metric scoring.</span>
                </div>
                <div className="feature-point-item">
                  <CheckCircle2 size={16} />
                  <span>Instant computation of result breakdown upon test submission.</span>
                </div>
                <div className="feature-point-item">
                  <CheckCircle2 size={16} />
                  <span>Immediate issuance of authentic Final Certificate (PC).</span>
                </div>
              </div>
            </div>

            {/* Commercial Policy Card */}
            <div className="policy-dual-card refund-card">
              <span className="policy-card-tag">Commercial Policy</span>
              <h3>Strict No-Refund Architecture</h3>
              <p>
                Because the platform distributes proprietary digital assets that can be viewed, saved, or downloaded instantly upon release, <strong>all transactions are final, non-cancellable, and non-refundable</strong>.
              </p>

              <div className="policy-feature-points">
                <div className="feature-point-item">
                  <AlertTriangle size={16} />
                  <span>By proceeding past payment and unlocking Step 5, you explicitly waive any right to an operational "cooling-off period".</span>
                </div>
                <div className="feature-point-item">
                  <AlertTriangle size={16} />
                  <span>The platform disclaims all refund requests based on technical device incompatibility, user data loss, or a lack of live human instruction.</span>
                </div>
                <div className="feature-point-item">
                  <AlertTriangle size={16} />
                  <span>Unauthorized chargeback attempts will be aggressively contested using server logs and biometric KYC records.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="cert-cta-section">
        <div className="container">
          <div className="cert-cta-card">
            <h2>Ready to Begin Your Vocational Certification?</h2>
            <p>
              Explore our comprehensive catalog of 100+ executive vocational skill boot camps and start your audited 9-step pathway today.
            </p>
            <div className="cert-cta-actions">
              <Link to="/courses" className="btn-primary">
                <span>Browse All Courses</span>
                <ArrowRight size={18} />
              </Link>
              <Link to="/terms-conditions" className="btn-secondary-cert" style={{ color: '#ffffff', borderColor: 'rgba(255,255,255,0.3)', background: 'rgba(255,255,255,0.08)' }}>
                <span>View Full Terms &amp; Policies</span>
                <ExternalLink size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
