import logo from "../../assets/sk-logo.png";
import AdminIcon from "../../features/admin/AdminIcon.jsx";
import { adminNavigation } from "../../features/admin/navigation.js";

export default function Sidebar({ path, onNavigate }) {
  return (
    <aside className="admin-sidebar">
      <a className="admin-brand" href="#/admin" onClick={onNavigate} aria-label="SK Tourna admin dashboard">
        <img src={logo} alt="SK Barangay Manga seal" width="45" height="45" />
        <span><strong>SK TOURNA</strong><small>ADMIN CONTROL PANEL</small></span>
      </a>
      <nav aria-label="Admin navigation">
        {adminNavigation.map((item, index) => (
          <div key={item.path}>
            {item.section !== adminNavigation[index - 1]?.section && <p className="admin-nav-group">{item.section}</p>}
            <a href={`#${item.path}`} onClick={onNavigate} aria-current={path === item.path ? "page" : undefined}>
              <AdminIcon name={item.icon} /><span>{item.label}</span>
              {path === item.path && <span className="admin-active-dot" aria-hidden="true" />}
            </a>
          </div>
        ))}
      </nav>
      <div className="admin-sidebar-bottom">
        <a href="#/" onClick={onNavigate}><AdminIcon name="external" /> View public website</a>
        <div className="admin-workspace-note"><span className="admin-status-dot" /><span>Browser-local demo<small>No shared server connected</small></span></div>
      </div>
    </aside>
  );
}
