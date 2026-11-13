import {useCallback,useEffect} from "react";
import {useRegistrationData} from "../registrations/useRegistrationData.js";
import BracketView from "./BracketView.jsx";

export default function PublicBracket({service,games,schedules,results,teams,registrations,gameId,fallback=null,standalone=false}){
  const load=useCallback(()=>service.publicBracket(gameId),[service,gameId]);const{loading,data,error,refresh}=useRegistrationData(service,games,load);
  useEffect(()=>{const stops=[schedules,results,teams,registrations].map(source=>source.subscribe(refresh));return()=>stops.forEach(stop=>stop());},[schedules,results,teams,registrations,refresh]);
  if(loading)return <p>Checking demo bracket…</p>;
  if(error)return <p className="registration-error" role="alert">{error} <button className="button outline" onClick={refresh}>Retry bracket</button></p>;
  if(!data.game)return standalone?<><h1>Competition unavailable</h1><p>No published demo bracket yet.</p></>:fallback;
  if(!data.bracket)return standalone?<><h1>{data.game.name} bracket</h1><p>No published demo bracket yet.</p></>:fallback;
  return <section aria-label="Published demo bracket">{standalone&&<h1>{data.game.name} bracket</h1>}<h2>Single-Elimination bracket</h2><p className="registration-preview">Temporary browser-local demo. Only byes and finalized eligible match results advance teams. No Double Elimination generation.</p><BracketView bracket={data.bracket}/></section>;
}
