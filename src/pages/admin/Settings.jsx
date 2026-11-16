import { useDemoAuth } from "../../features/admin/DemoAuth.jsx";
import DemoNotice from "../../features/admin/DemoNotice.jsx";
import { AdminPageHeading, AdminPanel } from "../../features/admin/ManagementUI.jsx";

export default function Settings() {
  const { logout } = useDemoAuth();
  return (
    <>
      <AdminPageHeading eyebrow="WORKSPACE" title="Admin settings" description="Session information and the current boundaries of this development preview." />
      <div className="admin-settings-grid">
        <AdminPanel title="Demo account" description="Current browser-tab session">
          <dl className="admin-details"><div><dt>Username</dt><dd>admin</dd></div><div><dt>Session</dt><dd>sessionStorage · this browser tab</dd></div><div><dt>Authentication</dt><dd>Client-side simulation only</dd></div><div><dt>Access boundary</dt><dd>Local demo management; no server privileges</dd></div></dl>
          <div className="admin-panel-actions"><button className="admin-button admin-button-secondary" onClick={logout}>End demo session</button></div>
        </AdminPanel>
        <AdminPanel title="Application connections" description="No external services configured">
          <dl className="admin-details"><div><dt>Backend / database</dt><dd>No shared server connected</dd></div><div><dt>Registration storage</dt><dd>localStorage · this browser only</dd></div><div><dt>Email delivery</dt><dd>Not connected</dd></div><div><dt>News / highlight editing</dt><dd>Read-only supplied content</dd></div></dl>
          <p className="admin-panel-footnote">Organizer accounts, competitions, registrations, teams and matches persist locally. Other devices do not receive these records. This page has no editable settings.</p>
        </AdminPanel>
      </div>
      <DemoNotice />
    </>
  );
}
