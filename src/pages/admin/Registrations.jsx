import { AdminPageHeading } from "../../features/admin/ManagementUI.jsx";
import RegistrationManagement from "../../features/registrations/RegistrationManagement.jsx";
import { registrations } from "../../app/registrationServices.js";
import { tournamentGames } from "../../app/gameServices.js";

export default function Registrations() {
  return (
    <>
      <AdminPageHeading title="Registrations" description="Review local demo submissions across all competitions." />
      <RegistrationManagement service={registrations} games={tournamentGames} actor={{ role: "admin" }} />
    </>
  );
}
