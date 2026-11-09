import { useEffect, useRef, useState } from "react";

const roles = {
  mlbb: ["EXP lane", "Jungle", "Mid lane", "Gold lane", "Roam", "Substitute"],
  codm: ["Player", "Player", "Player", "Player", "Player", "Substitute"],
  valorant: ["Player", "Player", "Player", "Player", "Player", "Substitute"],
  basketball: [
    "Point guard",
    "Shooting guard",
    "Small forward",
    "Power forward",
    "Center",
    "Reserve",
  ],
};

function Roster({ team, category, season, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="roster-dialog"
      aria-labelledby="roster-title"
      onClose={onClose}
    >
      <div className="roster-heading">
        <div>
          <h2 id="roster-title">{team.name}</h2>
          <p>{season.name}</p>
        </div>
        <button
          className="roster-close"
          aria-label="Close lineup"
          onClick={() => dialog.current.close()}
        >
          ×
        </button>
      </div>
      <p className="roster-notice">
        Sample lineup · Official players not yet announced.
      </p>
      <ol className="roster-list">
        {roles[category.id].map((role, index) => (
          <li key={index}>
            <span className="roster-number" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <strong>Player {String(index + 1).padStart(2, "0")}</strong>
            <span>{role}</span>
          </li>
        ))}
      </ol>
    </dialog>
  );
}

export default function Lineups({ category, season, teams }) {
  const [selected, setSelected] = useState(null);
  const opener = useRef(null);
  return (
    <section className="lineups" aria-label="Team lineups">
      <div className="section-title">
        <h2>Teams</h2>
      </div>
      <div className="lineup-grid">
        {teams.map((team) => (
          <button
            key={team.id}
            className="lineup-card"
            style={{ "--team-color": team.color }}
            aria-haspopup="dialog"
            aria-label={`View ${team.name} lineup`}
            onClick={(event) => {
              opener.current = event.currentTarget;
              setSelected(team);
            }}
          >
            <span className="lineup-emblem" aria-hidden="true">
              {team.tag}
            </span>
            <strong>{team.name}</strong>
          </button>
        ))}
      </div>
      {selected && (
        <Roster
          team={selected}
          category={category}
          season={season}
          onClose={() => {
            setSelected(null);
            opener.current?.focus();
          }}
        />
      )}
    </section>
  );
}
