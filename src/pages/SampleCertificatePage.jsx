import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Award, Download, ExternalLink, Maximize2 } from 'lucide-react';
import './DocViewer.css';

export default function SampleCertificatePage() {
  return (
    <div className="doc-viewer-page">
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '10px' }}>
          <Link to="/" className="back-link" style={{ margin: 0 }}>
            <ArrowLeft size={16} /> Back to Home
          </Link>

          <Link to="/certification-process" className="btn-secondary" style={{ padding: '8px 16px', fontSize: '0.88rem' }}>
            <span>View 9-Step Certification Process</span>
            <ExternalLink size={14} />
          </Link>
        </div>

        <div className="doc-header">
          <span className="section-tag">
            <Award size={14} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />
            Verifiable Credentials
          </span>
          <h1 className="section-title">Official Sample Final Certificate (PC)</h1>
          <p className="section-subtitle">
            Authentic, tamper-evident landscape A4 certificate issued to candidates by ELITE TOOLISTIC upon successful milestone completion and independent evaluation.
          </p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginBottom: '2rem', flexWrap: 'wrap' }}>
          <a
            href="/images/final_certificate.png"
            download="Elite_Toolistic_Final_Certificate.png"
            className="btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
          >
            <Download size={18} />
            <span>Download Certificate Image</span>
          </a>

          <a
            href="/images/final_certificate.png"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
          >
            <Maximize2 size={18} />
            <span>Open Full-Size Image</span>
          </a>
        </div>

        <div className="doc-preview-card glass-card" style={{ padding: '1.5rem', display: 'flex', justifyContent: 'center', alignItems: 'center', background: '#ffffff' }}>
          <img
            src="/images/final_certificate.png"
            alt="ELITE TOOLISTIC Final Certificate (PC)"
            style={{ maxWidth: '100%', height: 'auto', maxHeight: '820px', borderRadius: '12px', boxShadow: '0 12px 35px rgba(15, 23, 42, 0.1)' }}
          />
        </div>
      </div>
    </div>
  );
}
