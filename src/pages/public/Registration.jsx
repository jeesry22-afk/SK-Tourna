import PublicRegistration from "../../features/registrations/PublicRegistration.jsx";
import { registrations } from "../../app/registrationServices.js";
import { tournamentGames } from "../../app/gameServices.js";

export default function RegistrationPage({ category, season }) {
  return <PublicRegistration category={category} season={season} registrations={registrations} games={tournamentGames} />;
}
