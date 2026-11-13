import test from "node:test";
import assert from "node:assert/strict";
import { createDemoStore } from "../src/services/demoStore.js";
import { createOrganizerAccounts } from "../src/features/organizers/accounts.js";
import { createTournamentGames } from "../src/features/tournaments/games.js";
import { createRegistrations } from "../src/features/registrations/registrations.js";
import { createTeams } from "../src/features/teams/teams.js";
import { createMatchScheduling } from "../src/features/matches/scheduling.js";
import { createMatchResults } from "../src/features/matches/results.js";
import { createBrackets } from "../src/features/brackets/brackets.js";

const admin={role:"admin"}, code=value=>error=>error.code===value;
async function fixture(count=4) {
  let saved=null, blocked=false;
  const adapter={async load(){return structuredClone(saved)},async save(data){if(blocked)throw Error("Demo quota");saved=structuredClone(data)}};
  const store=createDemoStore(adapter), accounts=createOrganizerAccounts(store), games=createTournamentGames(store), registrations=createRegistrations(store), teams=createTeams(store), matches=createMatchScheduling(store),results=createMatchResults(store),brackets=createBrackets(store,{scheduling:matches});
  const a=await accounts.create({displayName:"Alpha",username:"alpha",password:"demo-only"}),b=await accounts.create({displayName:"Beta",username:"beta",password:"demo-only"});
  await games.update("mlbb-2026",{format:"Single elimination",visibility:"published",primaryOrganizerId:a.id,minPlayers:1,maxPlayers:1,capacity:32});const roster=[];
  for(let i=0;i<count;i++){
    const source=await registrations.submit("mlbb-2026",{teamName:`Demo ${String(i+1).padStart(2,"0")}`,email:"demo@gmail.com",logo:{name:"demo.png",type:"image/png",size:100},players:[{name:`Player ${i}`,gameId:`player-${i}`,zone:"1234",birthDate:"",jersey:""}]});await registrations.review(admin,source.id,"Approved");let team=await teams.fromRegistration(admin,source.id);team=await teams.update(admin,team.id,{captainId:team.players[0].id},{expected:team});roster.push(await teams.confirm(admin,team.id,{expected:team}));
  }
  const get=()=>brackets.get(admin,"mlbb-2026"), preview=(ids=roster.map(row=>row.id),method="manual")=>brackets.preview(admin,"mlbb-2026",{seedIds:ids,method});
  const generate=async()=>brackets.generate(admin,"mlbb-2026",await preview(),{confirmed:true});
  let day=1;
  const schedule=async nodeId=>{const current=await get(),date=String(day++).padStart(2,"0");return brackets.schedule(admin,"mlbb-2026",nodeId,{startsAt:`2099-12-${date}T02:00:00.000Z`,endsAt:`2099-12-${date}T03:00:00.000Z`,venue:"Demo bracket lobby",series:"Best of 3"},{expected:current});};
  const final=async(match,away=false,options={})=>{const current=(await results.list(admin)).matches.find(row=>row.id===match.id),draft=await results.saveDraft(admin,match.id,{games:away?[[0,1],[0,1]]:[[1,0],[1,0]],correctionReason:current.finalResult?"Correct demo transcription":""},{expected:current,confirmedCorrection:Boolean(current.finalResult)});return results.finalize(admin,match.id,{expected:draft,confirmed:true,...options});};
  return{store,adapter,accounts,games,teams,matches,results,brackets,roster,a,b,actor:{role:"organizer",id:a.id},other:{role:"organizer",id:b.id},get,preview,generate,schedule,final,block:()=>{blocked=true}};
}

for(const count of [2,4,6,8,16])test(`${count} teams generate complete deterministic rounds with correct first-round byes`,async()=>{
  const f=await fixture(count),p=await f.preview(),again=await f.preview();assert.deepEqual(p,again);
  const size=2**Math.ceil(Math.log2(count));assert.equal(p.rounds.length,Math.log2(size));assert.equal(p.rounds[0].nodes.length,size/2);
  assert.equal(p.rounds[0].nodes.filter(row=>row.state==="Bye").length,size-count);
  assert.deepEqual(p.rounds[0].nodes.filter(row=>row.state==="Bye").map(row=>row.winnerTeamId).sort(),f.roster.slice(0,size-count).map(row=>row.id).sort());
  const before=await f.store.initialize(),saved=await f.brackets.generate(admin,"mlbb-2026",p,{confirmed:true});assert(saved.bracket.id);assert.equal(saved.bracket.rounds.flatMap(r=>r.nodes).length,size-1);
  const after=await f.store.initialize();assert.deepEqual(after.collections.matches,before.collections.matches);assert.equal(saved.bracket.champion,null);
  const resumed=createBrackets(createDemoStore(f.adapter),{scheduling:f.matches});assert.deepEqual((await resumed.get(admin,"mlbb-2026")).bracket,saved.bracket);
});

test("preview validates eligible unique teams and ordering; generation requires confirmation and refuses stale/duplicate previews",async()=>{
  const f=await fixture(),before=await f.store.initialize();
  for(const seedIds of [[],[f.roster[0].id],[f.roster[0].id,f.roster[0].id],["missing",f.roster[0].id],["mlbb-2026:raiders",f.roster[0].id]])await assert.rejects(()=>f.brackets.preview(admin,"mlbb-2026",{method:"manual",seedIds}),code("INVALID_SEEDS"));
  await assert.rejects(()=>f.brackets.preview(admin,"mlbb-2026",{method:"random",seedIds:f.roster.map(r=>r.id)}),code("INVALID_SEEDS"));
  const reversed=f.roster.map(r=>r.id).reverse();assert.deepEqual((await f.preview(reversed,"name")).seedIds,f.roster.map(r=>r.id));assert.deepEqual((await f.preview(reversed)).seedIds,reversed);
  const p=await f.preview();await assert.rejects(()=>f.brackets.generate(admin,"mlbb-2026",p),code("CONFIRMATION_REQUIRED"));assert.deepEqual(await f.store.initialize(),before);
  await f.games.update("mlbb-2026",{name:"Edited competition"});await assert.rejects(()=>f.brackets.generate(admin,"mlbb-2026",p,{confirmed:true}),code("BRACKET_CHANGED"));
  const generated=await f.generate();await assert.rejects(()=>f.brackets.generate(admin,"mlbb-2026",p,{confirmed:true}),code("BRACKET_EXISTS"));
  await assert.rejects(()=>f.games.update("mlbb-2026",{format:"Round robin"}),code("BRACKET_FORMAT_LOCKED"));assert.equal((await f.get()).bracket.id,generated.bracket.id);
});

test("drafts never advance; linked finalized winners produce a champion without inventing bye scores",async()=>{
  const f=await fixture(6);await f.generate();let view=await f.get();
  for(const node of view.bracket.rounds[0].nodes.filter(row=>row.state==="Ready")){const match=await f.schedule(node.id);const draft=await f.results.saveDraft(admin,match.id,{games:[[1,0]]},{expected:match});assert.equal((await f.get()).bracket.rounds[0].nodes.find(row=>row.id===node.id).winnerTeamId,null);await f.final(draft);}
  view=await f.get();assert(view.bracket.rounds[1].nodes.every(node=>node.state==="Ready"));
  for(const node of view.bracket.rounds[1].nodes)await f.final(await f.schedule(node.id));
  await f.final(await f.schedule("r3m1"));view=await f.get();assert.equal(view.bracket.champion.id,f.roster[0].id);
  assert.equal((await f.store.read("matches")).filter(row=>row.bracketLink).length,5);assert.equal(view.bracket.rounds[0].nodes.filter(row=>row.state==="Bye").every(row=>row.matchId===null&&row.homeScore===null),true);
});

test("unresolved/bye nodes cannot schedule; existing schedules link without duplicate matches and duplicate links are refused",async()=>{
  const f=await fixture();await f.generate();await assert.rejects(()=>f.schedule("r2m1"),code("UNRESOLVED_PARTICIPANTS"));
  const node=(await f.get()).bracket.rounds[0].nodes[0];const existing=await f.matches.create(admin,{tournamentGameId:"mlbb-2026",homeTeamId:node.awayTeamId,awayTeamId:node.homeTeamId,startsAt:"2099-11-20T02:00:00.000Z",endsAt:"2099-11-20T03:00:00.000Z",venue:"Existing lobby",series:"Best of 3"});
  await assert.rejects(()=>f.schedule(node.id),code("EXISTING_MATCH"));const before=await f.store.read("matches");
  await f.brackets.link(admin,"mlbb-2026",node.id,existing.id,{expected:await f.get()});assert.equal((await f.store.read("matches")).length,before.length);
  assert.equal((await f.get()).bracket.rounds[0].nodes[0].matchId,existing.id);await assert.rejects(()=>f.schedule(node.id),code("BRACKET_MATCH_EXISTS"));
  await f.final(existing);assert.equal((await f.get()).bracket.rounds[0].nodes[0].winnerTeamId,node.awayTeamId);
});

test("corrections update unscheduled downstream nodes but require review if later schedules or results conflict",async()=>{
  const f=await fixture();await f.generate();const left=await f.schedule("r1m1"),right=await f.schedule("r1m2");await f.final(left);await f.final(right);
  const oldHome=(await f.get()).bracket.rounds[1].nodes[0].homeTeamId;await f.final(left,true);assert.notEqual((await f.get()).bracket.rounds[1].nodes[0].homeTeamId,oldHome);
  const final=await f.schedule("r2m1");await f.final(final);const before=await f.store.read("matches",final.id);
  let conflict;try{await f.final(left,false)}catch(error){conflict=error}assert.equal(conflict.code,"BRACKET_CONFLICT_REVIEW_REQUIRED");assert(conflict.reviewToken);assert.equal((await f.get()).bracket.champion.id,before.result.history[0].winnerTeamId);
  const current=(await f.results.list(admin)).matches.find(row=>row.id===left.id);
  await assert.rejects(()=>f.results.finalize(admin,left.id,{expected:current,confirmed:true,reviewedBracketConflicts:"wrong"}),code("BRACKET_CONFLICT_REVIEW_REQUIRED"));
  await f.results.finalize(admin,left.id,{expected:current,confirmed:true,reviewedBracketConflicts:conflict.reviewToken});
  const view=await f.get();assert.equal(view.bracket.champion,null);assert.equal(view.bracket.conflicts.length,1);assert.deepEqual(await f.store.read("matches",final.id),before);
  await assert.rejects(()=>f.final(final),code("BRACKET_CONFLICT"));
  await assert.rejects(()=>f.brackets.detach(admin,"mlbb-2026","r2m1",{expected:view,reason:"Resolve corrected winner"}),code("CONFIRMATION_REQUIRED"));
  await f.brackets.detach(admin,"mlbb-2026","r2m1",{expected:view,reason:"Resolve corrected winner",confirmed:true});
  const archived=await f.store.read("matches",final.id);assert.deepEqual(archived.result,before.result);assert(archived.bracketLink.detachedAt);assert.equal((await f.results.publicCompetition("mlbb-2026")).matches.some(row=>row.id===final.id),false);
  await f.final(await f.schedule("r2m1"));assert.equal((await f.get()).bracket.champion.id,oldHome);
});

test("regeneration requires explicit confirmation, archives definitions and never erases linked schedules/results",async()=>{
  const f=await fixture();await f.generate();const original=(await f.get()).bracket;
  await assert.rejects(async()=>f.brackets.generate(admin,"mlbb-2026",await f.preview(),{confirmed:true}),code("BRACKET_EXISTS"));
  const regenerated=await f.brackets.generate(admin,"mlbb-2026",await f.preview(),{confirmed:true,regenerate:true});assert.notEqual(regenerated.bracket.id,original.id);assert.equal((await f.store.read("tournamentGames","mlbb-2026")).bracketHistory[0].id,original.id);
  await f.schedule("r1m1");const before=await f.store.initialize();await assert.rejects(async()=>f.brackets.generate(admin,"mlbb-2026",await f.preview(),{confirmed:true,regenerate:true}),code("BRACKET_IN_USE"));assert.deepEqual(await f.store.initialize(),before);
});

test("scope follows active organizer ownership, stale node actions reject, and hidden brackets have no public projection",async()=>{
  const f=await fixture();await f.generate();await assert.rejects(()=>f.brackets.get(f.other,"mlbb-2026"),code("ACCESS_DENIED"));
  assert.equal((await f.brackets.publicBracket("mlbb-2026")).bracket,null);await f.brackets.setPublished(f.actor,"mlbb-2026",true,{expected:await f.get(),confirmed:true});
  const pub=await f.brackets.publicBracket("mlbb-2026");assert(pub.bracket);const text=JSON.stringify(pub);for(const privateValue of ["demo@gmail.com","1234","player-0","createdBy","draft","history"])assert(!text.includes(privateValue));
  const stale=await f.get();await f.games.update("mlbb-2026",{primaryOrganizerId:f.b.id},{confirmedReassignment:true,expectedOrganizerId:f.a.id});
  await assert.rejects(()=>f.brackets.setPublished(f.actor,"mlbb-2026",false,{expected:stale,confirmed:true}),code("ACCESS_DENIED"));
  await assert.rejects(()=>f.brackets.setPublished(f.other,"mlbb-2026",false,{expected:stale,confirmed:true}),code("BRACKET_CHANGED"));
  await f.brackets.setPublished(f.other,"mlbb-2026",false,{expected:await f.get(),confirmed:true});assert.equal((await f.brackets.publicBracket("mlbb-2026")).bracket,null);
  await f.games.update("mlbb-2026",{visibility:"draft"});assert.equal((await f.brackets.publicBracket("mlbb-2026")).game,null);
});

test("eligibility loss blocks progression and failed writes preserve saved definitions and unrelated fixtures",async()=>{
  const f=await fixture();await f.generate();const match=await f.schedule("r1m1");await f.final(match);const before=await f.store.read("matches",match.id);
  await f.teams.update(admin,f.roster[0].id,{name:"Draft team"},{expected:f.roster[0]});const node=(await f.get()).bracket.rounds[0].nodes[0];assert.equal(node.state,"Needs review");assert.equal(node.winnerTeamId,null);assert.deepEqual(await f.store.read("matches",match.id),before);
  const snapshot=await f.store.initialize(),current=await f.get();let notifications=0;f.brackets.subscribe(()=>notifications++);f.block();await assert.rejects(()=>f.brackets.setPublished(admin,"mlbb-2026",false,{expected:current,confirmed:true}),/Demo quota/);assert.deepEqual(await f.store.initialize(),snapshot);assert.equal(notifications,0);
  assert.equal(snapshot.collections.matches.filter(row=>!row.scheduleStatus).length,60);
});

test("queued duplicate generation and scheduling each publish only one record",async()=>{
  const f=await fixture(),preview=await f.preview();const generated=await Promise.allSettled([f.brackets.generate(admin,"mlbb-2026",preview,{confirmed:true}),f.brackets.generate(admin,"mlbb-2026",preview,{confirmed:true})]);assert.equal(generated.filter(row=>row.status==="fulfilled").length,1);assert.equal(generated.find(row=>row.status==="rejected").reason.code,"BRACKET_EXISTS");
  const expected=await f.get(),input={startsAt:"2099-12-20T02:00:00.000Z",endsAt:"2099-12-20T03:00:00.000Z",venue:"Queued semifinal",series:"Best of 3"};
  const scheduled=await Promise.allSettled([f.brackets.schedule(admin,"mlbb-2026","r1m1",input,{expected}),f.brackets.schedule(admin,"mlbb-2026","r1m1",input,{expected})]);assert.equal(scheduled.filter(row=>row.status==="fulfilled").length,1);assert.equal((await f.store.read("matches")).filter(row=>row.bracketLink).length,1);
});

test("linked schedules and final scores remain hidden until explicit bracket publication",async()=>{
  const f=await fixture(2);await f.generate();const match=await f.schedule("r1m1");await f.final(match);
  assert.equal((await f.results.publicCompetition("mlbb-2026")).matches.length,0);assert.equal((await f.matches.publicSchedule("mlbb-2026")).matches.length,0);
  await f.brackets.setPublished(admin,"mlbb-2026",true,{expected:await f.get(),confirmed:true});assert.equal((await f.results.publicCompetition("mlbb-2026")).matches[0].result.homeScore,2);
  await f.brackets.setPublished(admin,"mlbb-2026",false,{expected:await f.get(),confirmed:true});assert.equal((await f.results.publicCompetition("mlbb-2026")).matches.length,0);
});

test("malformed saved definitions and wrong bracket references fail safely without reseeding or exposing results",async()=>{
  const f=await fixture(2);await f.generate();const match=await f.schedule("r1m1");await f.final(match);await f.brackets.setPublished(admin,"mlbb-2026",true,{expected:await f.get(),confirmed:true});
  const current=await f.store.read("matches",match.id);await f.store.update("matches",match.id,{bracketLink:{...current.bracketLink,bracketId:"unknown-bracket"}});const before=await f.store.initialize();
  assert.equal((await f.results.publicCompetition("mlbb-2026")).matches.length,0);await assert.rejects(()=>f.final(match),code("BRACKET_CHANGED"));assert.deepEqual(await f.store.initialize(),before);
  const game=await f.store.read("tournamentGames","mlbb-2026");await f.store.update("tournamentGames",game.id,{bracket:{...game.bracket,seedIds:[f.roster[0].id,f.roster[0].id]}});const corrupt=await f.store.initialize();await assert.rejects(()=>f.get(),code("INVALID_BRACKET"));assert.deepEqual(await f.store.initialize(),corrupt);
});

test("unknown, individual and Double Elimination competitions cannot generate a single-elimination bracket",async()=>{
  const f=await fixture();await f.games.update("mlbb-2026",{format:"Double elimination"});await assert.rejects(()=>f.preview(),code("UNSUPPORTED_BRACKET"));await f.games.update("mlbb-2026",{format:"Single elimination"});await f.store.update("tournamentGames","mlbb-2026",{participantType:"individual"});await assert.rejects(()=>f.preview(),code("UNSUPPORTED_COMPETITION"));
});
