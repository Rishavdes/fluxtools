import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Megaphone, AlertTriangle, AlertCircle, Info, X, ExternalLink, ShieldAlert } from 'lucide-react';

const getBridgeBaseUrl = () => {
  return import.meta.env.VITE_API_BASE_URL
    ? `${import.meta.env.VITE_API_BASE_URL}/api`
    : (import.meta.env.PROD ? '/api' : `http://${window.location.hostname === 'localhost' ? '127.0.0.1' : window.location.hostname}:8000/api`);
};

export default function GlobalAnnouncementBanner() {
  const [announcements, setAnnouncements] = useState([]);
  const [dismissedIds, setDismissedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('fluxtools_dismissed_announcements') || '[]');
    } catch (e) {
      return [];
    }
  });
  const location = useLocation();
  const navigate = useNavigate();

  const fetchAnnouncements = async () => {
    try {
      const username = localStorage.getItem('cpb_username') || '';
      const pagePath = location.pathname;
      const qs = new URLSearchParams();
      if (pagePath) qs.append('page', pagePath);
      if (username) qs.append('username', username);

      const res = await fetch(`${getBridgeBaseUrl()}/announcements/active?${qs.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setAnnouncements(data || []);
      }
    } catch (err) {
      console.error('Failed to fetch active announcements:', err);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
    // Poll every 60 seconds to catch new broadcasts
    const timer = setInterval(fetchAnnouncements, 60000);
    return () => clearInterval(timer);
  }, [location.pathname]);

  const handleDismiss = (id) => {
    const updated = [...dismissedIds, id];
    setDismissedIds(updated);
    try {
      localStorage.setItem('fluxtools_dismissed_announcements', JSON.stringify(updated));
    } catch (e) {}
  };

  // Filter out dismissed announcements
  const visibleAnnouncements = announcements.filter(a => !dismissedIds.includes(a.id));

  if (visibleAnnouncements.length === 0) return null;

  return (
    <div style={{
      width: '100%',
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      padding: '8px 16px',
      boxSizing: 'border-box',
      zIndex: 1000,
      position: 'relative'
    }}>
      {visibleAnnouncements.map((a) => {
        const isMaintenance = a.type === 'maintenance';
        const isCritical = a.type === 'critical';
        const isWarning = a.type === 'warning';
        
        let bgGradient = 'linear-gradient(135deg, rgba(30, 58, 138, 0.88) 0%, rgba(37, 99, 235, 0.88) 100%)';
        let borderColor = 'rgba(96, 165, 250, 0.5)';
        let badgeColor = '#60a5fa';
        let badgeBg = 'rgba(96, 165, 250, 0.15)';
        let IconComponent = Info;

        if (isMaintenance || isCritical) {
          bgGradient = 'linear-gradient(135deg, rgba(127, 29, 29, 0.92) 0%, rgba(220, 38, 38, 0.92) 100%)';
          borderColor = 'rgba(248, 113, 113, 0.6)';
          badgeColor = '#f87171';
          badgeBg = 'rgba(248, 113, 113, 0.2)';
          IconComponent = isMaintenance ? ShieldAlert : AlertCircle;
        } else if (isWarning) {
          bgGradient = 'linear-gradient(135deg, rgba(120, 53, 15, 0.92) 0%, rgba(217, 119, 6, 0.92) 100%)';
          borderColor = 'rgba(251, 191, 36, 0.6)';
          badgeColor = '#fbbf24';
          badgeBg = 'rgba(251, 191, 36, 0.2)';
          IconComponent = AlertTriangle;
        }

        return (
          <div
            key={a.id}
            className="fade-in"
            style={{
              width: '100%',
              maxWidth: '1400px',
              margin: '0 auto',
              background: bgGradient,
              backdropFilter: 'blur(12px)',
              border: `1px solid ${borderColor}`,
              borderRadius: '14px',
              padding: '14px 20px',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
              flexWrap: 'wrap',
              color: '#ffffff'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: '1 1 300px' }}>
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: badgeBg,
                border: `1px solid ${borderColor}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <IconComponent size={22} color={badgeColor} />
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '3px' }}>
                  <span style={{
                    padding: '2px 8px',
                    borderRadius: '6px',
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    background: badgeBg,
                    color: badgeColor,
                    border: `1px solid ${borderColor}`,
                    letterSpacing: '0.05em'
                  }}>
                    {a.type}
                  </span>
                  {a.title && (
                    <strong style={{ fontSize: '1.02rem', fontWeight: 800, color: '#fff' }}>
                      {a.title}
                    </strong>
                  )}
                </div>

                <div style={{ fontSize: '0.94rem', lineHeight: 1.4, color: 'rgba(255, 255, 255, 0.95)', fontWeight: 500 }}>
                  {a.message}
                </div>

                {a.description && (
                  <div style={{ fontSize: '0.85rem', color: 'rgba(255, 255, 255, 0.75)', marginTop: '4px' }}>
                    {a.description}
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
              {a.cta_text && a.cta_url && (
                <button
                  onClick={() => {
                    if (a.cta_url.startsWith('http://') || a.cta_url.startsWith('https://')) {
                      window.open(a.cta_url, '_blank', 'noopener,noreferrer');
                    } else {
                      navigate(a.cta_url);
                    }
                  }}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    background: '#ffffff',
                    color: isCritical || isMaintenance ? '#dc2626' : isWarning ? '#d97706' : '#2563eb',
                    border: 'none',
                    fontWeight: 800,
                    fontSize: '0.86rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                    transition: 'transform 0.2s, background 0.2s'
                  }}
                  onMouseOver={(e) => { e.currentTarget.style.transform = 'scale(1.04)'; }}
                  onMouseOut={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
                >
                  {a.cta_text}
                  <ExternalLink size={14} />
                </button>
              )}

              {a.is_dismissible && (
                <button
                  onClick={() => handleDismiss(a.id)}
                  title="Dismiss announcement"
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    background: 'rgba(255, 255, 255, 0.15)',
                    border: '1px solid rgba(255, 255, 255, 0.25)',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'background 0.2s'
                  }}
                  onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)'; }}
                  onMouseOut={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)'; }}
                >
                  <X size={18} />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
