import { NavLink } from 'react-router-dom';
import { Home, Wrench, CreditCard, History, Rocket } from 'lucide-react';

export default function MobileNav() {
  return (
    <nav className="mobile-nav">
      <div className="mobile-nav-inner">
        <NavLink to="/" className={({ isActive }) => isActive ? 'active' : ''} end>
          <Home size={20} /><span>Home</span>
        </NavLink>
        <NavLink to="/tools" className={({ isActive }) => isActive ? 'active' : ''}>
          <Wrench size={20} /><span>Tools</span>
        </NavLink>
        <NavLink to="/coming-soon" className={({ isActive }) => isActive ? 'active' : ''}>
          <Rocket size={20} style={{ color: 'var(--accent)' }} /><span style={{ color: 'var(--accent)' }}>Future</span>
        </NavLink>
        <NavLink to="/pricing" className={({ isActive }) => isActive ? 'active' : ''}>
          <CreditCard size={20} /><span>Pricing</span>
        </NavLink>
        <NavLink to="/history" className={({ isActive }) => isActive ? 'active' : ''}>
          <History size={20} /><span>History</span>
        </NavLink>
      </div>
    </nav>
  );
}
