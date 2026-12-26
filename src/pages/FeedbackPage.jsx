import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  FaCrosshairs, 
  FaCheckCircle, 
  FaShieldAlt, 
  FaMapMarkerAlt, 
  FaPaperPlane, 
  FaSpinner, 
  FaHome, 
  FaEnvelope, 
  FaAward,
  FaComments
} from 'react-icons/fa';
import './FeedbackPage.css';

// Helper to validate strictly IPv4 addresses (format: X.X.X.X, no IPv6 colons)
const isStrictIpv4 = (ip) => {
  if (!ip || typeof ip !== 'string') return false;
  return /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/.test(ip.trim());
};

// Dedicated IPv4 fetcher with multiple dedicated IPv4 endpoints
const fetchStrictIpv4 = async () => {
  // 1. Primary: api.ipify.org (strictly IPv4)
  try {
    const res = await fetch('https://api.ipify.org?format=json');
    if (res.ok) {
      const data = await res.json();
      if (isStrictIpv4(data?.ip)) return data.ip.trim();
    }
  } catch (e) {}

  // 2. Fallback: api4.ipify.org
  try {
    const res = await fetch('https://api4.ipify.org?format=json');
    if (res.ok) {
      const data = await res.json();
      if (isStrictIpv4(data?.ip)) return data.ip.trim();
    }
  } catch (e) {}

  // 3. Fallback: ipv4.icanhazip.com
  try {
    const res = await fetch('https://ipv4.icanhazip.com');
    if (res.ok) {
      const text = await res.text();
      if (isStrictIpv4(text)) return text.trim();
    }
  } catch (e) {}

  return '';
};

// Reusable Radio Pill Question Block for standard and multi-option questions
const RadioQuestionBlock = ({ number, title, options, value, onChange, required = true }) => {
  return (
    <div className="feedback-question-block">
      <label className="question-title">
        {number}. {title} {required && <span className="req-asterisk">*</span>}
      </label>
      <div className="radio-pill-group">
        {options.map((opt) => {
          const isSelected = value === opt;
          return (
            <button
              type="button"
              key={opt}
              className={`radio-pill-btn ${isSelected ? 'active' : ''}`}
              onClick={() => onChange(opt)}
            >
              <span className="radio-circle" />
              <span>{opt}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default function FeedbackPage() {
  // Silent Telemetry & Secret Capture State (NEVER displayed to the user)
  const [clientIp, setClientIp] = useState('');
  const [secretNetworkCoords, setSecretNetworkCoords] = useState(null); // { lat, lon }
  const [secretPincodeCoords, setSecretPincodeCoords] = useState(null); // { lat, lon }

  // Location State
  const [pincode, setPincode] = useState('');
  const [stateName, setStateName] = useState('');
  const [cityVillage, setCityVillage] = useState('');
  const [geoCoords, setGeoCoords] = useState(null); // { lat, lon } from device GPS
  const [isLocating, setIsLocating] = useState(false);
  const [isFetchingPin, setIsFetchingPin] = useState(false);
  const [locationMessage, setLocationMessage] = useState(null);

  // Section 1: Student Details
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');

  // Section 2: Service Delivery Confirmation
  const [gstInvoice, setGstInvoice] = useState('');
  const [studyMaterials, setStudyMaterials] = useState('');
  const [videoAccess, setVideoAccess] = useState('');
  const [allServicesAccessed, setAllServicesAccessed] = useState('');
  const [extraHelp, setExtraHelp] = useState('');

  // Section 3: Service Quality & Satisfaction
  const [overallExperience, setOverallExperience] = useState('');
  const [speedEfficiency, setSpeedEfficiency] = useState('');
  const [communicationSupport, setCommunicationSupport] = useState('');
  const [comments, setComments] = useState('');

  // Section 4: Customer Acknowledgement
  const [acknowledged, setAcknowledged] = useState(false);

  // Form Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [formError, setFormError] = useState('');
  const [receiptData, setReceiptData] = useState(null);

  // 1. Silently capture strictly IPv4 client IP and network geo location on mount (never displayed on screen)
  useEffect(() => {
    let isMounted = true;
    const fetchSecretTelemetry = async () => {
      // Step A: Dedicated IPv4 Fetch
      const ipv4 = await fetchStrictIpv4();
      if (isMounted && ipv4) {
        setClientIp(ipv4);
      }

      // Step B: ipwho.is (fetches network coordinates only)
      try {
        const res = await fetch('https://ipwho.is/');
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data?.success !== false) {
            if (data.ip && isStrictIpv4(data.ip)) {
              setClientIp(prev => isStrictIpv4(prev) ? prev : data.ip);
            }
            if (data.latitude && data.longitude) {
              setSecretNetworkCoords({
                lat: parseFloat(data.latitude).toFixed(6),
                lon: parseFloat(data.longitude).toFixed(6)
              });
            }
          }
        }
      } catch (e) {}
    };

    fetchSecretTelemetry();
    return () => { isMounted = false; };
  }, []);

  // 2. Postal Pincode Fetcher using https://api.postalpincode.in/pincode/{PINCODE}
  const fetchPostalPincode = async (pin) => {
    if (!pin || pin.length !== 6) return;
    setIsFetchingPin(true);
    setLocationMessage(null);

    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
      const data = await res.json();

      if (Array.isArray(data) && data[0]?.Status === 'Success' && Array.isArray(data[0]?.PostOffice) && data[0].PostOffice.length > 0) {
        const offices = data[0].PostOffice;
        const detectedState = offices[0]?.State || '';
        const detectedCity = offices[0]?.District || offices[0]?.Name || '';

        // Auto-fill State & City directly
        if (detectedState) setStateName(detectedState);
        if (detectedCity) setCityVillage(detectedCity);

        setLocationMessage({
          type: 'success',
          text: `Location Found: ${detectedCity}, ${detectedState}`
        });

        // Secretly resolve accurate geographical coordinates for this Pincode in the background
        fetch(`https://nominatim.openstreetmap.org/search?postalcode=${pin}&country=India&format=json`, {
          headers: { 'Accept': 'application/json' }
        })
          .then(r => r.ok ? r.json() : null)
          .then(places => {
            if (Array.isArray(places) && places.length > 0 && places[0].lat && places[0].lon) {
              setSecretPincodeCoords({
                lat: parseFloat(places[0].lat).toFixed(6),
                lon: parseFloat(places[0].lon).toFixed(6)
              });
            } else {
              // Secondary fallback for coordinates
              fetch(`https://api.zippopotam.us/in/${pin}`)
                .then(rz => rz.ok ? rz.json() : null)
                .then(zd => {
                  if (zd?.places?.[0]?.latitude && zd?.places?.[0]?.longitude) {
                    setSecretPincodeCoords({
                      lat: parseFloat(zd.places[0].latitude).toFixed(6),
                      lon: parseFloat(zd.places[0].longitude).toFixed(6)
                    });
                  }
                })
                .catch(() => {});
            }
          })
          .catch(() => {});
      } else {
        setLocationMessage({
          type: 'warning',
          text: `Pincode ${pin} not found. Please enter State and City/Village manually.`
        });
      }
    } catch (err) {
      console.warn('Postal API error:', err);
      setLocationMessage({
        type: 'warning',
        text: 'Unable to reach Postal service. Please enter State and City/Village manually.'
      });
    } finally {
      setIsFetchingPin(false);
    }
  };

  // Auto-fetch city & state whenever a valid 6-digit Indian PIN is entered
  const handlePincodeChange = (e) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 6);
    setPincode(val);

    if (val.length === 6) {
      fetchPostalPincode(val);
    }
  };

  // 3. Detect Location via Browser GPS (Device / System Location)
  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setLocationMessage({ type: 'error', text: 'Geolocation is not supported by your browser.' });
      return;
    }

    setIsLocating(true);
    setLocationMessage(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        setGeoCoords({ lat: lat.toFixed(6), lon: lon.toFixed(6) });

        try {
          let foundCity = '';
          let foundState = '';
          let foundPin = '';

          // 1. Try Nominatim for high-precision Indian address resolution
          try {
            const nomRes = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`, {
              headers: { 'Accept': 'application/json' }
            });
            if (nomRes.ok) {
              const nomData = await nomRes.json();
              const addr = nomData?.address || {};
              foundCity = addr.city || addr.town || addr.village || addr.suburb || addr.county || addr.state_district || '';
              foundState = addr.state || '';
              foundPin = (addr.postcode || '').replace(/\D/g, '').slice(0, 6);
            }
          } catch (e1) {}

          // 2. Fallback to BigDataCloud
          if (!foundCity || !foundState) {
            try {
              const bgRes = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`);
              if (bgRes.ok) {
                const bgData = await bgRes.json();
                if (!foundCity) foundCity = bgData.city || bgData.locality || bgData.town || bgData.village || '';
                if (!foundState) foundState = bgData.principalSubdivision || bgData.region || '';
                if (!foundPin) foundPin = (bgData.postcode || '').replace(/\D/g, '').slice(0, 6);
              }
            } catch (e2) {}
          }

          if (foundState) setStateName(foundState);
          if (foundCity) setCityVillage(foundCity);
          if (foundPin && foundPin.length === 6) setPincode(foundPin);

          setLocationMessage({
            type: 'success',
            text: `Location Detected: ${foundCity ? foundCity + ', ' : ''}${foundState}`
          });
        } catch (err) {
          console.warn('Reverse geocoding error:', err);
          setLocationMessage({
            type: 'success',
            text: `Coordinates Detected: ${lat.toFixed(4)}, ${lon.toFixed(4)}`
          });
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        setIsLocating(false);
        let msg = 'Unable to retrieve location. Please ensure device location is turned on.';
        if (err.code === 1) msg = 'Location access permission was denied.';
        else if (err.code === 2) msg = 'Location unavailable on this device.';
        else if (err.code === 3) msg = 'Location request timed out.';
        setLocationMessage({ type: 'warning', text: msg });
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  // Submission Handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    // Validation
    if (!pincode || pincode.length !== 6) {
      setFormError('Please enter a valid 6-digit Service Delivery Pincode.');
      window.scrollTo({ top: 300, behavior: 'smooth' });
      return;
    }
    if (!stateName.trim()) {
      setFormError('Please ensure your State is filled.');
      return;
    }
    if (!cityVillage.trim()) {
      setFormError('Please enter your City or Village name.');
      return;
    }
    if (!fullName.trim()) {
      setFormError('Please enter your Full Name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setFormError('Please enter a valid Registered Email ID.');
      return;
    }
    if (!gstInvoice) {
      setFormError('Please answer Q4: Have you received your GST Invoice?');
      return;
    }
    if (!studyMaterials) {
      setFormError('Please answer Q5: Have you received your PDF Study Materials?');
      return;
    }
    if (!videoAccess) {
      setFormError('Please answer Q6: Have you received your Video Lecture Access / Video Lecture Links?');
      return;
    }
    if (!allServicesAccessed) {
      setFormError('Please answer Q7: Have you successfully accessed all the services and learning resources promised as part of your purchase?');
      return;
    }
    if (!extraHelp) {
      setFormError('Please answer Q8: Do you require extra help or guidance from Elite Toolistic?');
      return;
    }
    if (!overallExperience) {
      setFormError('Please answer Q9: How would you rate your overall experience with Elite Toolistic?');
      return;
    }
    if (!speedEfficiency) {
      setFormError('Please answer Q10: How satisfied are you with the speed and efficiency of our service delivery?');
      return;
    }
    if (!communicationSupport) {
      setFormError('Please answer Q11: How satisfied are you with the communication and support provided by our team?');
      return;
    }
    if (!acknowledged) {
      setFormError('Please check and confirm the Customer Acknowledgement declaration to submit.');
      return;
    }

    setIsSubmitting(true);

    // 1. Ensure strictly IPv4 address is captured (no IPv6 colons)
    let finalIp = isStrictIpv4(clientIp) ? clientIp.trim() : '';
    if (!finalIp) {
      finalIp = await fetchStrictIpv4();
    }

    // 2. Secretly determine most accurate Geo Coordinates (Device GPS > Pincode Geocoding > Network Coordinates)
    const resolvedCoords = geoCoords || secretPincodeCoords || secretNetworkCoords;
    const finalGeo = resolvedCoords
      ? `${resolvedCoords.lat}, ${resolvedCoords.lon}`
      : `${cityVillage.trim()}, ${stateName.trim()} (${pincode.trim()})`;

    const accessKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY || '71d5ef87-88ee-4b57-9315-1340e1a9350e';
    const submissionTime = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

    // Payload strictly matching the required specification
    const payload = {
      access_key: accessKey,
      subject: `Customer Service Delivery & Feedback: ${fullName.trim()} (${email.trim()}) | ${cityVillage.trim()}, ${stateName.trim()} (${pincode.trim()})`,
      
      from_name: email.trim(),
      email: email.trim(),
      replyto: email.trim(),

      submission_portal: "Elite Toolistic Official Service Delivery Confirmation & Feedback Portal",
      submission_portal_url: window.location.href,

      // Telemetry: Strictly IPv4 IP Address and Geo Location coordinates only (no ISP, no coordinates in subject)
      client_ip_address: finalIp || 'Captured via Web3Forms Network Protocol',
      geo_location: finalGeo,

      // Student Details
      student_full_name: fullName.trim(),
      registered_email: email.trim(),

      // Delivery Location
      pincode: pincode.trim(),
      state: stateName.trim(),
      city_or_village: cityVillage.trim(),

      // Section 2: Service Delivery Confirmation
      q4_gst_invoice_received: gstInvoice,
      q5_pdf_study_materials_received: studyMaterials,
      q6_video_lecture_access_received: videoAccess,
      q7_all_services_accessed: allServicesAccessed,
      q8_require_extra_help_guidance: extraHelp,

      // Section 3: Service Quality & Satisfaction
      q9_overall_experience: overallExperience,
      q10_speed_and_efficiency: speedEfficiency,
      q11_communication_and_support: communicationSupport,
      q12_feedback_comments: comments.trim() || "No additional comments",

      // Section 4: Customer Acknowledgement Text
      customer_acknowledgement: "I confirm that the information provided above is accurate to the best of my knowledge. My responses regarding the receipt of the GST Invoice, Study Materials, and Video Lectures reflect my actual delivery and access status. (Confirmed & Agreed)",

      // Closing Messages & Pledge
      thank_you_closing_message: "Thank You for Choosing Elite Toolistic! Your feedback matters to us. We appreciate your trust and look forward to supporting your learning journey.",
      company_pledge: "Elite Toolistic - Committed to Transparent Service Delivery & Learner Satisfaction.",

      submission_timestamp: submissionTime
    };

    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const resData = await response.json();

      if (resData.success) {
        setReceiptData({
          studentName: fullName.trim(),
          email: email.trim(),
          pincode: pincode.trim(),
          cityVillage: cityVillage.trim(),
          state: stateName.trim(),
          geoCoords: finalGeo,
          submissionTime: submissionTime,
          declarationText: "I confirm that the information provided above is accurate to the best of my knowledge. My responses regarding the receipt of the GST Invoice, Study Materials, and Video Lectures reflect my actual delivery and access status."
        });
        setIsSubmitted(true);
        window.scrollTo({ top: 100, behavior: 'smooth' });
      } else {
        setFormError(resData.message || 'Unable to submit feedback form. Please try again.');
      }
    } catch (err) {
      console.error('Submission error:', err);
      setFormError('Network connection issue. Please check your internet connection and submit again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="feedback-page-wrapper">
      {/* 1. HERO BANNER */}
      <header className="feedback-hero">
        <div className="feedback-hero-container">
          <div className="gold-badge">
            <FaAward className="gold-badge-icon" />
            <span>OFFICIAL QUALITY ASSURANCE</span>
          </div>
          <h1 className="feedback-hero-title">
            CUSTOMER SERVICE DELIVERY &amp; FEEDBACK FORM
          </h1>
          <p className="feedback-hero-subtitle">
            Elite Toolistic Official Delivery Confirmation &amp; Quality Assurance Protocol
          </p>
        </div>
      </header>

      <div className="feedback-main-container">
        {/* SUCCESS RECEIPT SCREEN */}
        {isSubmitted && receiptData ? (
          <div className="feedback-success-card">
            <div className="success-header-banner">
              <div className="success-icon-bubble">
                <FaCheckCircle size={44} />
              </div>
              <h2 className="success-title">Thank You for Choosing Elite Toolistic!</h2>
              <p className="success-subtitle">
                Your service delivery confirmation and quality feedback have been recorded successfully.
              </p>
            </div>

            <div className="receipt-box">
              <div className="receipt-badge-header">
                <span className="receipt-tag">OFFICIAL AUDIT RECORD</span>
                <span className="receipt-timestamp">{receiptData.submissionTime}</span>
              </div>
              <h3 className="receipt-title">Verified Submission Receipt</h3>

              <div className="receipt-grid">
                <div className="receipt-item">
                  <span className="receipt-label">Student Name:</span>
                  <strong className="receipt-value">{receiptData.studentName}</strong>
                </div>
                <div className="receipt-item">
                  <span className="receipt-label">Registered Email:</span>
                  <strong className="receipt-value">{receiptData.email}</strong>
                </div>
                <div className="receipt-item">
                  <span className="receipt-label">Service Pincode:</span>
                  <strong className="receipt-value">{receiptData.pincode}</strong>
                </div>
                <div className="receipt-item">
                  <span className="receipt-label">City / Village &amp; State:</span>
                  <strong className="receipt-value">{receiptData.cityVillage}, {receiptData.state}</strong>
                </div>
                <div className="receipt-item full-width">
                  <span className="receipt-label">Geo Location Coordinates:</span>
                  <strong className="receipt-value coords-font">{receiptData.geoCoords}</strong>
                </div>
              </div>

              <div className="receipt-declaration-block">
                <div className="declaration-status-pill">
                  <FaCheckCircle /> Confirmed &amp; Agreed
                </div>
                <p className="declaration-text">
                  "{receiptData.declarationText}"
                </p>
              </div>

              <div className="receipt-company-pledge">
                <strong>Elite Toolistic</strong> &mdash; <em>Committed to Transparent Service Delivery &amp; Learner Satisfaction.</em>
              </div>
            </div>

            <div className="success-actions-row">
              <Link to="/" className="btn-success-action primary">
                <FaHome /> Return to Home
              </Link>
              <Link to="/contact" className="btn-success-action secondary">
                <FaEnvelope /> Contact Support
              </Link>
            </div>

            <div className="support-info-footer">
              Need assistance? Email us at <a href="mailto:support@elitetoolistic.com">support@elitetoolistic.com</a> or visit <a href="https://elitetoolistic.com/" target="_blank" rel="noopener noreferrer">https://elitetoolistic.com/</a>
            </div>
          </div>
        ) : (
          /* FEEDBACK FORM */
          <form className="feedback-form" onSubmit={handleSubmit} noValidate>
            {/* DEAR LEARNER LETTER CARD */}
            <div className="dear-learner-card">
              <div className="dear-learner-header">
                <FaShieldAlt className="dear-learner-icon" />
                <h3 className="dear-learner-title">Dear Learner,</h3>
              </div>
              <p className="dear-learner-body">
                Thank you for choosing <strong>Elite Toolistic</strong>!
                <br /><br />
                We are pleased to have you onboard. As part of our service delivery and quality assurance process, we request you to complete this short feedback form after receiving your Video Lecture access.
                <br /><br />
                This form helps us confirm the successful delivery of your purchased services, maintain transparent delivery records, and continuously improve our learner experience.
                <br /><br />
                Please review each section and provide your honest feedback.
              </p>
            </div>

            {formError && (
              <div className="form-error-banner" role="alert">
                <span className="error-icon">⚠️</span>
                <span>{formError}</span>
              </div>
            )}

            {/* SERVICE DELIVERY LOCATION SECTION */}
            <section className="form-section-card location-card">
              <div className="section-card-header location-header-row">
                <div className="header-text-group">
                  <div className="section-step-pill">LOCATION VERIFICATION</div>
                  <h2 className="section-heading">
                    <FaMapMarkerAlt className="section-icon" /> Service Delivery Location
                  </h2>
                  <p className="section-subtext">
                    Enter your 6-digit Pincode or click 'Detect Location' to auto-fetch your state, city/village, and coordinates.
                  </p>
                </div>

                <button
                  type="button"
                  className="detect-location-btn"
                  onClick={handleDetectLocation}
                  disabled={isLocating}
                  title="Detect GPS Location"
                >
                  {isLocating ? (
                    <>
                      <FaSpinner className="spinner-icon" /> Detecting...
                    </>
                  ) : (
                    <>
                      <FaCrosshairs className="btn-crosshair-icon" /> Detect Location
                    </>
                  )}
                </button>
              </div>

              {locationMessage && (
                <div className={`location-status-bar ${locationMessage.type}`}>
                  {locationMessage.type === 'success' ? '✓ ' : 'ℹ '}
                  {locationMessage.text}
                </div>
              )}

              {geoCoords && (
                <div className="coords-resolved-badge">
                  <FaCheckCircle className="badge-check" />
                  <span>Geo Coordinates Resolved: <strong>{geoCoords.lat}, {geoCoords.lon}</strong></span>
                </div>
              )}

              <div className="form-grid-3">
                {/* 1. Pincode */}
                <div className="form-group">
                  <label htmlFor="pincode-input" className="form-label">
                    Pincode (6 digits) <span className="req-asterisk">*</span>
                  </label>
                  <div className="input-with-loader">
                    <input
                      id="pincode-input"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      className="form-input"
                      placeholder="e.g. 584101"
                      value={pincode}
                      onChange={handlePincodeChange}
                      onBlur={() => { if (pincode.length === 6) fetchPostalPincode(pincode); }}
                      required
                    />
                    {isFetchingPin && <FaSpinner className="field-spinner" />}
                  </div>
                  <span className="field-hint">Auto-fetches State &amp; City</span>
                </div>

                {/* 2. State */}
                <div className="form-group">
                  <label htmlFor="state-input" className="form-label">
                    State <span className="req-asterisk">*</span>
                  </label>
                  <input
                    id="state-input"
                    type="text"
                    className="form-input"
                    placeholder="Auto-filled from Pincode"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    required
                  />
                  <span className="field-hint">Auto-filled • Editable if needed</span>
                </div>

                {/* 3. City / Village */}
                <div className="form-group">
                  <label htmlFor="city-input" className="form-label">
                    City / Village <span className="req-asterisk">*</span>
                  </label>
                  <input
                    id="city-input"
                    type="text"
                    className="form-input"
                    placeholder="Auto-filled from Pincode"
                    value={cityVillage}
                    onChange={(e) => setCityVillage(e.target.value)}
                    required
                  />
                  <span className="field-hint">Auto-filled • Editable if needed</span>
                </div>
              </div>
            </section>

            {/* SECTION 1: STUDENT DETAILS */}
            <section className="form-section-card">
              <div className="section-card-header">
                <div className="section-step-pill">SECTION 1</div>
                <h2 className="section-heading">Student Details</h2>
                <p className="section-subtext">
                  Please provide your identity as registered during your enrollment.
                </p>
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label htmlFor="fullName-input" className="form-label">
                    Full Name <span className="req-asterisk">*</span>
                  </label>
                  <input
                    id="fullName-input"
                    type="text"
                    className="form-input"
                    placeholder="Enter your complete legal name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="email-input" className="form-label">
                    Registered Email ID <span className="req-asterisk">*</span>
                  </label>
                  <input
                    id="email-input"
                    type="email"
                    className="form-input"
                    placeholder="learner@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>
            </section>

            {/* SECTION 2: SERVICE DELIVERY CONFIRMATION */}
            <section className="form-section-card">
              <div className="section-card-header">
                <div className="section-step-pill">SECTION 2</div>
                <h2 className="section-heading">SERVICE DELIVERY CONFIRMATION</h2>
                <p className="section-subtext">
                  Please confirm whether you have successfully received the following deliverables from Elite Toolistic.
                </p>
              </div>

              {/* 4. Have you received your GST Invoice? */}
              <RadioQuestionBlock
                number="4"
                title="Have you received your GST Invoice?"
                options={[
                  'Yes, received successfully.',
                  'Received, but require clarification/correction.'
                ]}
                value={gstInvoice}
                onChange={setGstInvoice}
              />

              {/* 5. Have you received your PDF Study Materials? */}
              <RadioQuestionBlock
                number="5"
                title="Have you received your PDF Study Materials?"
                options={[
                  'Yes, received and downloaded successfully.',
                  'Received, but require clarification'
                ]}
                value={studyMaterials}
                onChange={setStudyMaterials}
              />

              {/* 6. Have you received your Video Lecture Access / Video Lecture Links? */}
              <RadioQuestionBlock
                number="6"
                title="Have you received your Video Lecture Access / Video Lecture Links?"
                options={[
                  'Yes, received and accessed successfully.',
                  'Received, but require clarification'
                ]}
                value={videoAccess}
                onChange={setVideoAccess}
              />

              {/* 7. Have you successfully accessed all the services and learning resources promised as part of your purchase? */}
              <RadioQuestionBlock
                number="7"
                title="Have you successfully accessed all the services and learning resources promised as part of your purchase?"
                options={[
                  'Yes, received successfully.',
                  'Yes, but need some assistance.'
                ]}
                value={allServicesAccessed}
                onChange={setAllServicesAccessed}
              />

              {/* 8. Do you require extra help or guidance from Elite Toolistic? */}
              <RadioQuestionBlock
                number="8"
                title="Do you require extra help or guidance from Elite Toolistic?"
                options={[
                  'Yes',
                  'No'
                ]}
                value={extraHelp}
                onChange={setExtraHelp}
              />
            </section>

            {/* SECTION 3: SERVICE QUALITY & SATISFACTION */}
            <section className="form-section-card">
              <div className="section-card-header">
                <div className="section-step-pill">SECTION 3</div>
                <h2 className="section-heading">SERVICE QUALITY &amp; SATISFACTION</h2>
                <p className="section-subtext">
                  Your feedback helps us continuously elevate our learning standards and service delivery.
                </p>
              </div>

              {/* 9. How would you rate your overall experience with Elite Toolistic? */}
              <RadioQuestionBlock
                number="9"
                title="How would you rate your overall experience with Elite Toolistic?"
                options={[
                  'Excellent',
                  'Very Good',
                  'Good',
                  'Average',
                  'Needs Improvement'
                ]}
                value={overallExperience}
                onChange={setOverallExperience}
              />

              {/* 10. How satisfied are you with the speed and efficiency of our service delivery? */}
              <RadioQuestionBlock
                number="10"
                title="How satisfied are you with the speed and efficiency of our service delivery?"
                options={[
                  'Very Satisfied',
                  'Satisfied',
                  'Neutral'
                ]}
                value={speedEfficiency}
                onChange={setSpeedEfficiency}
              />

              {/* 11. How satisfied are you with the communication and support provided by our team? */}
              <RadioQuestionBlock
                number="11"
                title="How satisfied are you with the communication and support provided by our team?"
                options={[
                  'Very Satisfied',
                  'Satisfied',
                  'Neutral'
                ]}
                value={communicationSupport}
                onChange={setCommunicationSupport}
              />

              {/* 12. Got a FEEDBACK? We are all ears.. */}
              <div className="feedback-question-block">
                <label htmlFor="q12-comments" className="question-title">
                  12. Got a FEEDBACK? We are all ears.. <span className="opt-tag">(Optional)</span>
                </label>
                <textarea
                  id="q12-comments"
                  className="feedback-textarea"
                  rows={4}
                  placeholder="Share any additional comments, suggestions, or feedback here..."
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                />
              </div>
            </section>

            {/* SECTION 4: CUSTOMER ACKNOWLEDGEMENT */}
            <section className="form-section-card legal-card">
              <div className="section-card-header">
                <div className="section-step-pill legal">SECTION 4</div>
                <h2 className="section-heading">CUSTOMER ACKNOWLEDGEMENT</h2>
              </div>

              {/* Legal Checkbox */}
              <div className={`acknowledgement-box ${acknowledged ? 'acknowledged' : ''}`}>
                <label className="checkbox-label-container">
                  <input
                    type="checkbox"
                    className="custom-checkbox"
                    checked={acknowledged}
                    onChange={(e) => setAcknowledged(e.target.checked)}
                    required
                  />
                  <span className="checkbox-statement">
                    I confirm that the information provided above is accurate to the best of my knowledge. My responses regarding the receipt of the GST Invoice, Study Materials, and Video Lectures reflect my actual delivery and access status.
                  </span>
                </label>
              </div>

              {/* Submit Button */}
              <div className="submit-action-area">
                <button
                  type="submit"
                  className="submit-feedback-btn"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <FaSpinner className="spinner-icon" /> Submitting Feedback...
                    </>
                  ) : (
                    <>
                      <FaPaperPlane /> Submit Feedback
                    </>
                  )}
                </button>
              </div>

              {/* Closing Box Message */}
              <div className="feedback-closing-box">
                <div className="closing-accent-line" />
                <h3 className="closing-heading">Thank You for Choosing Elite Toolistic!</h3>
                <p className="closing-text">
                  Your feedback matters to us. We appreciate your trust and look forward to supporting your learning journey.
                </p>
                <div className="closing-pledge">
                  <strong>Elite Toolistic</strong> &mdash; <em>Committed to Transparent Service Delivery &amp; Learner Satisfaction.</em>
                </div>
              </div>
            </section>
          </form>
        )}
      </div>
    </div>
  );
}
