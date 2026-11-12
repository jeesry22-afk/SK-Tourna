import { teams } from "../teams/data.js";
import Team from "../teams/Team.jsx";
import { standings } from "./data.js";

export default function Standings({ matches }) {
  return (
    <>
      <div className="bracket-intro">
        <div>
          <h2>Standings</h2>
          <p>Round-robin standings</p>
        </div>
      </div>
      <div
        className="table-scroll"
        tabIndex="0"
        role="region"
        aria-label="Standings table, scroll horizontally"
      >
        <table aria-label="Round-robin standings">
          <thead>
            <tr>
              <th scope="col">Rank</th>
              <th scope="col">Team</th>
              <th scope="col">Played</th>
              <th scope="col">Won</th>
              <th scope="col">Lost</th>
              <th scope="col">Points</th>
            </tr>
          </thead>
          <tbody>
            {standings(teams, matches).map((team, i) => (
              <tr key={team.id}>
                <td>
                  <span className={`rank ${i === 0 ? "first" : ""}`}>
                    {i + 1}
                  </span>
                </td>
                <th scope="row">
                  <Team id={team.id} compact />
                </th>
                <td>{team.played}</td>
                <td>{team.wins}</td>
                <td>{team.losses}</td>
                <td>
                  <strong>{team.points}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="section-note">
        Prototype ranking: 3 points per win, 1 per draw, then wins and team
        name. Actual season tie-break rules are not configured.
      </p>
    </>
  );
}
