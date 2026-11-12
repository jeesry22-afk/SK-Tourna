import React from "react";
import Team from "../teams/Team.jsx";
import { dateText } from "./date.js";

export default function MatchCard({ match }) {
  return (
    <article className="match-card">
      <div className="match-meta">
        <span>
          {match.round} <span className="meta-dot">·</span>{" "}
          {dateText(match.date)} <span className="meta-dot">·</span>{" "}
          {match.time}
        </span>
        <span
          className={`match-state ${match.status === "Upcoming" ? "upcoming" : ""}`}
        >
          {match.status}
        </span>
      </div>
      <div className="match-teams">
        <Team id={match.home} />
        <div className="match-score">
          <strong>
            {match.score
              ? match.score.map((score, i) => (
                  <React.Fragment key={i}>
                    {i === 1 && " : "}
                    <span
                      className={
                        score < match.score[1 - i]
                          ? "score-loser"
                          : score > match.score[1 - i]
                            ? "score-winner"
                            : ""
                      }
                    >
                      {score}
                    </span>
                  </React.Fragment>
                ))
              : "VS"}
          </strong>
          <small>{match.series}</small>
        </div>
        <Team id={match.away} />
      </div>
    </article>
  );
}
