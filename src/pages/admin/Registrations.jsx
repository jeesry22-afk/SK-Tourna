import AdminIcon from "../../features/admin/AdminIcon.jsx";
import { AdminPageHeading, AdminPanel, ReadOnlyNote } from "../../features/admin/ManagementUI.jsx";

export default function Registrations() {
  return (
    <>
      <AdminPageHeading title="Registrations" description="A dedicated place for the future organizer review queue." />
      <AdminPanel title="Registration review" description="Submission data not connected">
        <div className="admin-empty-state">
          <span className="admin-empty-icon"><AdminIcon name="clipboard" size={30} /></span>
          <h2>No submission data connected</h2>
          <p>The public registration form is a local preview. It does not collect or save applications, so there is no organizer queue to display.</p>
          <a className="admin-button admin-button-secondary" href="#/tournaments/mlbb/2026">View registration preview <AdminIcon name="arrow" size={16} /></a>
        </div>
        <ReadOnlyNote>Review, approval, rejection, slot reservations, and qualification emails require a backend and real organizer authorization.</ReadOnlyNote>
      </AdminPanel>
    </>
  );
}
