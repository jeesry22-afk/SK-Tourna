import { AdminPageHeading, AdminPanel, StatusBadge } from "../../features/admin/ManagementUI.jsx";
import AdminIcon from "../../features/admin/AdminIcon.jsx";

export default function OrganizerDashboard({ user }) {
  return (
    <>
      <AdminPageHeading eyebrow="ORGANIZER WORKSPACE" title="Organizer dashboard" description={`Welcome, ${user.displayName}. This is your temporary demo workspace.`} />
      <div className="admin-settings-grid">
        <AdminPanel title="Your demo account" description="Current organizer identity">
          <dl className="admin-details"><div><dt>Display name</dt><dd>{user.displayName}</dd></div><div><dt>Username</dt><dd>{user.username}</dd></div><div><dt>Account status</dt><dd><StatusBadge tone="green">Active</StatusBadge></dd></div><div><dt>Role</dt><dd>Organizer · demo only</dd></div></dl>
        </AdminPanel>
        <AdminPanel title="Assigned games" description="Game assignment is planned for D1c">
          <div className="admin-empty-state"><AdminIcon name="trophy" size={34} /><h3>No assigned games yet</h3><p>Your assigned tournament games will appear here when game assignment is available. There are no game-management actions in this demo step.</p></div>
        </AdminPanel>
      </div>
    </>
  );
}
