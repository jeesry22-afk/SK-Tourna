import {useCallback,useEffect,useState} from "react";
import {AdminPanel} from "../admin/ManagementUI.jsx";
import {useRegistrationData} from "../registrations/useRegistrationData.js";
import MatchForm from "../matches/MatchForm.jsx";
import BracketView from "./BracketView.jsx";
import {sameBracketPair} from "./engine.js";
import {scheduleTime} from "../matches/time.js";

export default function BracketManagement({service,schedules,results,games,teams,registrations,actor,gameId=""}){
  const[competition,setCompetition]=useState(""),[method,setMethod]=useState("manual"),[seedIds,setSeedIds]=useState(null),[preview,setPreview]=useState(null),[selected,setSelected]=useState(null),[schedule,setSchedule]=useState(null),[existing,setExisting]=useState(""),[reason,setReason]=useState(""),[message,setMessage]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false);
  const id=gameId||competition;
  const load=useCallback(async()=>{const caller={role:actor.role,...(actor.id?{id:actor.id}:{})},catalog=await service.catalog(caller);return{catalog,...(id&&catalog.some(row=>row.id===id)?await service.get(caller,id):{}),scheduleCatalog:id&&catalog.some(row=>row.id===id)?await schedules.list(caller,{gameId:id}):null}},[service,schedules,actor.role,actor.id,id]);
  const{loading,data,error:loadError,refresh}=useRegistrationData(service,games,load);
  useEffect(()=>{const stops=[schedules,results,teams,registrations].map(source=>source.subscribe(refresh));return()=>stops.forEach(stop=>stop());},[schedules,results,teams,registrations,refresh]);
  const run=async operation=>{setBusy(true);setError("");try{await operation();}catch(error){setError(error.message);}finally{setBusy(false);}};
  const seeds=seedIds??data?.teams?.map(row=>row.id)??[],node=data?.bracket?.rounds.flatMap(round=>round.nodes).find(node=>node.id===selected?.id);
  const candidates=node?.homeTeamId&&node?.awayTeamId?data.matches.filter(row=>sameBracketPair(row,node.homeTeamId,node.awayTeamId)):[];
  const move=(index,offset)=>{const next=[...seeds];[next[index],next[index+offset]]=[next[index+offset],next[index]];setSeedIds(next);setPreview(null);};
  return <AdminPanel title="Single-Elimination bracket" description="Temporary browser-local bracket. Byes and finalized results determine progression; frontend permissions are not production security.">
    {message&&<p className="organizer-success">{message}</p>}{(error||loadError)&&<p className="admin-form-error" role="alert">{error||loadError} <button className="admin-button admin-button-secondary" onClick={refresh}>Reload bracket</button></p>}
    {loading?<p>Loading bracket…</p>:!loadError&&data&&<>
      {!gameId&&<label className="admin-toolbar">Competition<select aria-label="Bracket competition" value={competition} disabled={busy} onChange={event=>{setCompetition(event.target.value);setSeedIds(null);setPreview(null);setSelected(null);setSchedule(null);setError("");setMessage("");}}><option value="">Choose Single elimination competition</option>{data.catalog.map(game=><option value={game.id} key={game.id}>{game.name}</option>)}</select></label>}
      {!data.game?<p>Choose an assigned Single elimination competition. Other formats retain their existing views.</p>:<>
        <fieldset className="bracket-seeding" disabled={busy}>
          <label>Seeding method<select aria-label="Seeding method" value={method} onChange={event=>{setMethod(event.target.value);setPreview(null);}}><option value="manual">Manual seed order</option><option value="name">Team name (deterministic)</option></select></label>
          <p>Select eligible confirmed teams. Manual order lists seed 1 first; higher seeds receive available first-round byes.</p>
          {!data.teams.length?<p>No eligible confirmed teams yet.</p>:<ul className="bracket-seed-list">{[...seeds.map(id=>data.teams.find(row=>row.id===id)).filter(Boolean),...data.teams.filter(row=>!seeds.includes(row.id))].map(team=>{const index=seeds.indexOf(team.id);return <li key={team.id}><label><input type="checkbox" checked={index>=0} onChange={event=>{setSeedIds(event.target.checked?[...seeds,team.id]:seeds.filter(id=>id!==team.id));setPreview(null);}}/>{index>=0?`${index+1}. `:""}{team.name}</label>{method==="manual"&&index>=0&&<span><button type="button" className="admin-button admin-button-secondary" aria-label={`Move ${team.name} up`} disabled={index===0} onClick={()=>move(index,-1)}>↑</button><button type="button" className="admin-button admin-button-secondary" aria-label={`Move ${team.name} down`} disabled={index===seeds.length-1} onClick={()=>move(index,1)}>↓</button></span>}</li>})}</ul>}
          <button className="admin-button admin-button-secondary" onClick={()=>run(async()=>{setPreview(await service.preview(actor,id,{seedIds:seeds,method}));setMessage("");})}>Preview seeding</button>
        </fieldset>
        {preview&&<section aria-label="Bracket seeding preview"><h3>Seeding preview</h3><BracketView bracket={{rounds:preview.rounds,champion:null}}/><button className="admin-button admin-button-primary" disabled={busy} onClick={()=>{if(window.confirm(data.bracket?"Regenerate this bracket with the reviewed seeds? Existing definition will be archived. Active linked matches prevent regeneration.":"Generate this bracket from the reviewed seeds? No scores or schedules will be invented."))run(async()=>{await service.generate(actor,id,preview,{confirmed:true,regenerate:Boolean(data.bracket)});setPreview(null);setSelected(null);setSchedule(null);setMessage("Bracket generated in this browser.");});}}>{data.bracket?"Regenerate bracket":"Generate bracket"}</button></section>}
        {data.bracket&&<>
          <p>Saved bracket · {data.bracket.seedIds.length} teams · {data.bracket.visibility}</p>
          <button className="admin-button admin-button-secondary" disabled={busy} onClick={()=>{const published=data.bracket.visibility!=="published";if(window.confirm(published?"Publish this demo bracket in this browser's public views?":"Hide this bracket from public demo views?"))run(async()=>{await service.setPublished(actor,id,published,{expected:data,confirmed:true});setMessage(published?"Bracket published in this browser.":"Bracket hidden in this browser.");});}}>{data.bracket.visibility==="published"?"Hide bracket":"Publish bracket"}</button>
          <BracketView bracket={data.bracket} onSelect={node=>{setSelected({id:node.id,revision:data.revision});setSchedule(null);setExisting("");setReason("");setError("");}}/>
          {node&&<section className="bracket-node-details" aria-label="Bracket node details"><h3>{node.id}: {node.homeName} vs {node.awayName}</h3><p>{node.state} · Round {node.round}</p>{node.issue&&<p>{node.issue}</p>}
            {node.matchId?<><p>Linked match: {node.matchId}. Use the existing schedule and results panels above to manage this match.</p><label>Detachment reason<textarea aria-label="Detachment reason" maxLength={500} value={reason} onChange={event=>setReason(event.target.value)}/></label><button className="admin-button admin-button-secondary" disabled={busy} onClick={()=>{if(window.confirm("Detach and archive this linked match? All original schedules and results remain read-only; this bracket node is freed for a corrected match. Review the impact on later rounds."))run(async()=>{await service.detach(actor,id,node.id,{expected:data,confirmed:true,reason});setSchedule(null);setMessage("Linked match archived; schedule and results preserved.");});}}>Detach linked match</button></>:node.state==="Ready"?<>
              {!!candidates.length&&<><label>Existing match<select aria-label="Existing match" value={existing} onChange={event=>setExisting(event.target.value)}><option value="">Choose existing schedule</option>{candidates.map(row=><option value={row.id} key={row.id}>{row.venue} · {scheduleTime(row.startsAt)}{row.hasResult?" · Final result":""}</option>)}</select></label><button className="admin-button admin-button-secondary" disabled={!existing||busy} onClick={()=>{if(window.confirm("Link this existing schedule/results to the bracket node without creating a duplicate match?"))run(async()=>{await service.link(actor,id,node.id,existing,{expected:data});setMessage("Existing match linked without duplication.");});}}>Link existing match</button></>}
              <button className="admin-button admin-button-primary" disabled={busy||!!candidates.length} onClick={()=>setSchedule({nodeId:node.id,expected:data,node})}>Schedule bracket match</button>
            </>:<p>Unresolved participants, byes and review conflicts cannot receive a new schedule.</p>}
          </section>}
          {schedule&&<MatchForm lockedPair key={`${schedule.nodeId}:${schedule.expected.revision}`} match={{tournamentGameId:id,homeTeamId:schedule.node.homeTeamId,awayTeamId:schedule.node.awayTeamId,homeName:schedule.node.homeName,awayName:schedule.node.awayName}} gameId={id} catalog={data.scheduleCatalog} onCancel={()=>setSchedule(null)} onSave={async fields=>{await service.schedule(actor,id,schedule.nodeId,fields,{expected:schedule.expected});setSchedule(null);setMessage("Bracket match scheduled in this browser.");}}/>}
        </>}
      </>}
    </>}
  </AdminPanel>;
}
