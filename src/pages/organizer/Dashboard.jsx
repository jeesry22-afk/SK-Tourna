import { AdminPageHeading, AdminPanel, AdminTable, StatusBadge } from "../../features/admin/ManagementUI.jsx";
import AdminIcon from "../../features/admin/AdminIcon.jsx";
import { useAssignedGames } from "../../features/organizers/useAssignedGames.js";

export default function OrganizerDashboard({ user, games }) {
  const assigned = useAssignedGames(games, user.id);
  return (
    <>
      <AdminPageHeading eyebrow="ORGANIZER WORKSPACE" title="Organizer dashboard" description={`Welcome, ${user.displayName}. This is your temporary demo workspace.`} />
        <AdminPanel title="Your demo account" description="Current organizer identity">
          <dl className="admin-details"><div><dt>Display name</dt><dd>{user.displayName}</dd></div><div><dt>Username</dt><dd>{user.username}</dd></div><div><dt>Account status</dt><dd><StatusBadge tone="green">Active</StatusBadge></dd></div><div><dt>Role</dt><dd>Organizer · demo only</dd></div></dl>
        </AdminPanel>
      <AdminPanel title="Assigned games" description="Only competitions assigned to your current organizer account">
        {assigned.loading ? <p className="admin-empty-state" role="status">Loading assigned competitions…</p> : assigned.error ? <p className="admin-form-error" role="alert">{assigned.error}</p> : !assigned.data.length ?
          <div className="admin-empty-state"><AdminIcon name="trophy" size={34} /><h3>No assigned games yet</h3><p>An Admin can assign competitions from Tournament management. Only your assigned games will appear here.</p></div> :
          <AdminTable label="Assigned competitions" rows={assigned.data} rowKey={row => row.id} columns={[
            { key: "name", label: "Game", render: row => <a className="admin-record-link" href={`#/organizer/games/${encodeURIComponent(row.id)}`}>{row.name}<small>{row.gameTypeName}</small></a> },
            { key: "seasonName", label: "Season" }, { key: "status", label: "Status" },
            { key: "visibility", label: "Visibility", render: row => <StatusBadge>{row.visibility === "published" ? "Published" : "Draft"}</StatusBadge> },
            { key: "date", label: "Dates" },
          ]} />}
      </AdminPanel>
    </>
  );
}
