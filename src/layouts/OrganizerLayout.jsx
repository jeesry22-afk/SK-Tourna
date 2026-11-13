import logo from "../assets/sk-logo.png";
import DemoNotice from "../features/admin/DemoNotice.jsx";

export default function OrganizerLayout({ mainRef, logout, children }) {
  return (
    <div className="admin-shell organizer-shell">
      <a className="admin-skip" href="#organizer-main" onClick={event => { event.preventDefault(); mainRef.current?.focus(); }}>Skip to organizer content</a>
      <div className="admin-workspace">
        <header className="admin-topbar organizer-topbar">
          <a className="organizer-brand" href="#/organizer"><img src={logo} width="40" height="40" alt="SK Barangay Manga seal" /><span><strong>SK TOURNA</strong><small>ORGANIZER DEMO</small></span></a>
          <nav aria-label="Organizer navigation"><a href="#/organizer">Dashboard</a><a href="#/">Public website</a><button className="admin-button admin-button-secondary" onClick={logout}>Log out</button></nav>
        </header>
        <main id="organizer-main" className="admin-main" ref={mainRef} tabIndex={-1}>
          <DemoNotice compact>Temporary browser-local account. Frontend guards are not secure authorization. Use test data only.</DemoNotice>
          {children}
        </main>
      </div>
    </div>
  );
}
