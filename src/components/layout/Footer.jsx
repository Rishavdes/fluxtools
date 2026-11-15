import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import Logo from '../common/Logo';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Link to="/" className="header-logo" style={{ fontSize: '1.1rem' }}>
            <Logo size={24} />
            <span>FluxTools</span>
          </Link>
          <p style={{ lineHeight: 1.6, color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 12 }}>
            The next generation of digital utilities. Lightning-fast, completely free, and mathematically private. Everything runs locally—your files never leave your device.
          </p>
        </div>
        <div className="footer-col">
          <h4>Tools</h4>
          <Link to="/history">Workspace History</Link>
          <Link to="/category/pdf">PDF Tools</Link>
          <Link to="/category/image">Image Tools</Link>
          <Link to="/category/text">Text Tools</Link>
          <Link to="/category/developer">Developer Tools</Link>
          <Link to="/category/converters">Converters</Link>
          <Link to="/category/calculators">Calculators</Link>
        </div>
        <div className="footer-col">
          <h4>Company</h4>
          <Link to="/about">About Us</Link>
          <Link to="/blog">Blog</Link>
          <Link to="/pricing">Pricing</Link>
          <Link to="/coming-soon">Coming Soon</Link>
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms of Service</Link>
        </div>
        <div className="footer-col">
          <h4>Popular Tools</h4>
          <Link to="/tools/merge-pdf">Merge PDF</Link>
          <Link to="/tools/image-compressor">Image Compressor</Link>
          <Link to="/tools/json-formatter">JSON Formatter</Link>
          <Link to="/tools/password-generator">Password Generator</Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 FluxTools. All rights reserved.</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>Made with <Heart size={14} style={{ color: 'var(--accent-warm)' }} /> for the community</span>
      </div>
    </footer>
  );
}
