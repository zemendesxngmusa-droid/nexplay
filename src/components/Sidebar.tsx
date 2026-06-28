import { LayoutDashboard, Gamepad2, Link, Settings } from 'lucide-react';
import { useNavigationStore, type Page } from '../store/useNavigationStore';
import { playHover } from '../services/sound';

const links: { page: Page; label: string; icon: typeof LayoutDashboard }[] = [
  { page: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { page: 'ps2', label: 'PS2', icon: Gamepad2 },
  { page: 'xbox360', label: 'Xbox 360', icon: Gamepad2 },
  { page: 'downloads', label: 'Downloads', icon: Link },
];

export default function Sidebar() {
  const currentPage = useNavigationStore((s) => s.currentPage);
  const navigate = useNavigationStore((s) => s.navigate);

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">N</div>
        <span className="sidebar-logo-text">NexPlay</span>
      </div>

      {links.map((link) => {
        const Icon = link.icon;
        const isActive = currentPage === link.page;
        const isXbox = link.page === 'xbox360';

        return (
          <button
            key={link.page}
            className={`sidebar-link${isActive ? ' active' : ''}`}
            onClick={() => navigate(link.page)}
            onMouseEnter={playHover}
            style={isXbox && isActive ? { color: 'var(--xbox-color)', borderColor: 'rgba(16,124,16,0.3)', background: 'rgba(16,124,16,0.08)' } : undefined}
          >
            <Icon
              style={
                isXbox
                  ? { color: isActive ? 'var(--xbox-color)' : undefined }
                  : link.page === 'ps2' && isActive
                  ? { color: 'var(--ps2-color)' }
                  : undefined
              }
            />
            {link.label}
          </button>
        );
      })}

      <div className="sidebar-spacer" />

      <div className="sidebar-divider" />

      <button
        className={`sidebar-link${currentPage === 'settings' ? ' active' : ''}`}
        onClick={() => navigate('settings')}
        onMouseEnter={playHover}
      >
        <Settings />
        Settings
      </button>
    </aside>
  );
}
