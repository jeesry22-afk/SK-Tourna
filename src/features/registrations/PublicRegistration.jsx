import { useCallback } from "react";
import { useRegistrationData } from "./useRegistrationData.js";
import Registration from "./Registration.jsx";

export default function PublicRegistration({ category, season, registrations, games }) {
  const load = useCallback(() => registrations.publicGame(`${category.id}-${season.id}`), [registrations, category.id, season.id]);
  const { loading, data, error, refresh } = useRegistrationData(registrations, games, load);
  if (loading) return <p role="status">Checking demo registration availability…</p>;
  if (error) return <p className="registration-error" role="alert">{error} <button className="button outline" onClick={refresh}>Retry registrations</button></p>;
  return <Registration category={category} season={season} formPage demoGame={data} onSubmit={data ? input => registrations.submit(data.id, input) : undefined} />;
}
