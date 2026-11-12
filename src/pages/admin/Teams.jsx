import { teams } from "../../features/teams/data.js";
import { AdminPageHeading, AdminPanel, AdminTable, ReadOnlyNote, StatusBadge } from "../../features/admin/ManagementUI.jsx";

export default function Teams() {
  return (
    <>
      <AdminPageHeading title="Team management" description="Review the illustrative teams used in public matches and lineups." />
      <AdminPanel title="Public sample roster" description={`${teams.length} sample teams · official players have not been announced`}>
        <AdminTable label="Public sample roster" columns={[
          { key: "name", label: "Team", render: row => <span className="admin-team-cell"><span className="admin-team-mark" style={{ backgroundColor: row.color }}>{row.tag}</span><strong>{row.name}</strong></span> },
          { key: "tag", label: "Tag" },
          { key: "id", label: "Public identifier" },
          { key: "status", label: "Roster", render: () => <StatusBadge>Sample team</StatusBadge> },
        ]} rows={teams} rowKey={row => row.id} />
        <ReadOnlyNote>These are public fixtures, not approved registrations. No private player information or submitted team records are available.</ReadOnlyNote>
      </AdminPanel>
    </>
  );
}
