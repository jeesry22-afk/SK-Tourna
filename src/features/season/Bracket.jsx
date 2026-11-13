import { useEffect, useRef, useState } from "react";
import { Trophy } from "../../components/icons.jsx";
import Team from "../teams/Team.jsx";
import { dateText } from "./date.js";

function BracketMatch({ match, highlight = false }) {
  return (
    <div className={`bracket-match ${highlight ? "final-match" : ""}`}>
      <div className="bracket-match-label">
        {match.round}
        <small>{dateText(match.date)}</small>
      </div>
      {[match.home, match.away].map((id, i) => (
        <div
          key={id}
          className={`bracket-team ${match.score && match.score[i] > match.score[1 - i] ? "winner" : ""}`}
        >
          <Team id={id} compact />
          <strong
            className={
              match.score && match.score[i] < match.score[1 - i]
                ? "score-loser"
                : ""
            }
          >
            {match.score ? match.score[i] : "–"}
          </strong>
        </div>
      ))}
      <span className="bracket-series">
        {match.series} · {match.status}
      </span>
    </div>
  );
}
export default function Bracket({ season, matches }) {
  const single = season.format === "Single elimination";
  const canvasRef = useRef(null);
  const [finalPath, setFinalPath] = useState("");
  useEffect(() => {
    if (single) return;
    const canvas = canvasRef.current;
    const update = () => {
      const origin = canvas.getBoundingClientRect();
      const lower = canvas
        .querySelector(".lower-entry:last-child")
        .getBoundingClientRect();
      const final = canvas
        .querySelector(".grand-final .bracket-match")
        .getBoundingClientRect();
      const x = final.left - origin.left;
      const y = final.top + final.height / 2 - origin.top;
      setFinalPath(
        `M ${lower.right - origin.left} ${lower.top + lower.height / 2 - origin.top} H ${x - 32} V ${y} H ${x}`,
      );
    };
    const observer = new ResizeObserver(update);
    observer.observe(canvas);
    update();
    return () => observer.disconnect();
  }, [single, season.id]);
  const get = (id) => matches.find((m) => m.id === id);
  return (
    <>
      <div className="section-title">
        <div>
          <h2>Bracket</h2>
        </div>
      </div>
      <div
        className="bracket-scroll"
        tabIndex="0"
        role="region"
        aria-label="Tournament bracket, scroll horizontally"
      >
        <div
          ref={canvasRef}
          className={`bracket-canvas ${single ? "single-bracket" : ""}`}
        >
          {!single && (
            <svg className="final-connector" aria-hidden="true">
              <path d={finalPath} />
            </svg>
          )}
          <section className="upper-bracket">
            <h3>{single ? "Semifinals" : "Upper bracket"}</h3>
            <div className="bracket-flow">
              <div className="bracket-column">
                <BracketMatch match={get("u1")} />
                <BracketMatch match={get("u2")} />
              </div>
              {!single && (
                <div className="bracket-column converged">
                  <BracketMatch match={get("uf")} />
                </div>
              )}
              <div className="bracket-column grand-final">
                <span className="final-trophy">
                  <Trophy />
                </span>
                <h3>Grand final</h3>
                <BracketMatch match={get("gf")} highlight />
              </div>
            </div>
          </section>
          {!single && (
            <section className="lower-bracket">
              <h3>Lower bracket</h3>
              <div className="lower-flow">
                <div className="lower-entry">
                  <BracketMatch match={get("l1")} />
                </div>
                <div className="lower-entry">
                  <BracketMatch match={get("lf")} />
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
      <p className="section-note">
        Grand-final reset and tie-break rules follow the organizer's published season rules.
      </p>
    </>
  );
}
