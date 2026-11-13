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
        {team.players ? "Confirmed demo lineup. Contact details and private player identities are not public." : "Official players not yet announced."}
      </p>
      <ol className="roster-list">
        {(team.players || roles[category.id].map((role, index) => ({ name: `Player ${String(index + 1).padStart(2, "0")}`, role }))).map((player, index) => (
          <li key={index}>
            <span className="roster-number" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <strong>{player.name}</strong>
            <span>{[player.captain ? "Captain" : "", player.jersey ? `Jersey ${player.jersey}` : "", player.role || ""].filter(Boolean).join(" · ")}</span>
          </li>
        ))}
      </ol>
    </dialog>
  );
}

export default function Lineups({ category, season, teams }) {
  const [selected, setSelected] = useState(null);
  const current = selected && teams.find(team => team.id === selected.id);
  useEffect(() => { if (selected && !current) setSelected(null); }, [selected, current]);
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
      {current && (
        <Roster
          key={current.id}
          team={current}
          category={category}
          season={season}
          onClose={(event) => {
            setSelected(team => team?.id === current.id ? null : team);
            // Native close restores focus before this queued event; preserve newer focus.
            if (document.activeElement === document.body || event.currentTarget.contains(document.activeElement)) opener.current?.focus();
          }}
        />
      )}
    </section>
  );
}
