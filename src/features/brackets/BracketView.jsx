export default function BracketView({bracket,onSelect}){
  if(!bracket)return <p>No demo bracket has been generated.</p>;
  return <>
    <p className="demo-champion"><strong>{bracket.champion?`Champion: ${bracket.champion.name}`:"Champion pending"}</strong></p>
    <div className="demo-bracket-scroll" role="region" aria-label="Single-elimination rounds, scroll horizontally" tabIndex={0}>
      <div className="demo-bracket-rounds">{bracket.rounds.map(round=><section className="demo-bracket-round" key={round.number} aria-label={round.label}><h3>{round.label}</h3>
        {round.nodes.map(node=><article className={`demo-bracket-node ${node.state==="Conflict"?"has-conflict":""}`} key={node.id}>
          <p className="demo-bracket-meta"><strong>{node.id}</strong><span>{node.state}</span></p>
          <p className="demo-bracket-team"><span>{node.homeName}</span><strong>{node.homeScore??"—"}</strong></p><p className="demo-bracket-team"><span>{node.awayName}</span><strong>{node.awayScore??"—"}</strong></p>
          {node.winnerName&&<p>Winner: {node.winnerName}</p>}{node.issue&&<p className="admin-form-error">{node.issue}</p>}
          {onSelect&&<button className="admin-button admin-button-secondary" onClick={()=>onSelect(node)}>Manage {node.id}</button>}
        </article>)}
      </section>)}</div>
    </div>
  </>;
}
