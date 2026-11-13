import { teamById } from "./data.js";

export default function Team({ id, compact = false }) {
  const team = teamById(id);
  return (
    <span className={`team ${compact ? "compact" : ""}`}>
      <span className="team-avatar" style={{ "--team-color": team.color }}>
        {team.tag}
      </span>
      <strong>{team.name}</strong>
    </span>
  );
}
