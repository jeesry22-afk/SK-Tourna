import AdminIcon from "../../features/admin/AdminIcon.jsx";
import { useDemoAuth } from "../../features/admin/DemoAuth.jsx";

export default function Topbar({ title, toggleRef, menuOpen, onOpenMenu }) {
  const { logout } = useDemoAuth();
  return (
    <header className="admin-topbar">
      <div className="admin-topbar-start">
        <button ref={toggleRef} className="admin-icon-button admin-menu-toggle" aria-label="Open admin navigation" aria-expanded={menuOpen} aria-controls="admin-mobile-navigation" onClick={onOpenMenu}><AdminIcon name="menu" /></button>
        <span className="admin-topbar-breadcrumb">Workspace <span aria-hidden="true">/</span> <strong>{title}</strong></span>
      </div>
      <div className="admin-account-actions">
        <span className="admin-environment">DEMO</span>
        <div className="admin-account"><span className="admin-avatar">A</span><span><strong>Admin</strong><small>Demo account</small></span></div>
        <button className="admin-icon-button" aria-label="Log out" title="Log out" onClick={logout}><AdminIcon name="logout" /></button>
      </div>
    </header>
  );
}
