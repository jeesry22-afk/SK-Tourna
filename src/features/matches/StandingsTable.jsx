export default function StandingsTable({ data }) {
  if (!data) return <p>Choose one competition to view derived standings.</p>;
  if (!data.supported) return <p className="section-note">{data.policy}</p>;
  return <section aria-label="Demo standings">
    <h3>Competition standings</h3><p className="section-note">{data.policy} Temporary demo rules; official season rules are not configured.</p>
    {!data.rows.length ? <p>No eligible confirmed teams yet.</p> : <div className="table-scroll" role="region" aria-label="Demo standings, scroll horizontally" tabIndex={0}>
      <table aria-label="Demo competition standings"><thead><tr>{["Rank", "Team", "Played", "Won", "Lost", ...(data.basketball ? [] : ["Points"]), data.basketball ? "Points for" : "Games won", data.basketball ? "Points against" : "Games lost", "Win rate"].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
        <tbody>{data.rows.map(row => <tr key={row.id}><td>{row.rank}</td><th scope="row">{row.name}</th><td>{row.played}</td><td>{row.wins}</td><td>{row.losses}</td>{!data.basketball && <td>{row.points}</td>}<td>{row.scoreFor}</td><td>{row.scoreAgainst}</td><td>{row.winRate}%</td></tr>)}</tbody>
      </table>
    </div>}
    <p className="section-note">Only current eligible finalized demo results count. Drafts, cancellations and matches needing lineup review do not count.</p>
  </section>;
}
