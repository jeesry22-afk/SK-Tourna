import { useEffect, useState } from "react";
import { categories } from "../../features/tournaments/data.js";
import { highlights } from "../../features/highlights/highlights.js";
import { news } from "../../features/news/data.js";
import { seasonStatus } from "../../features/season/season-status.js";
import { adminSeasons } from "../../features/admin/data.js";
import AdminIcon from "../../features/admin/AdminIcon.jsx";
import { AdminPageHeading, AdminPanel, AdminTable, StatusBadge } from "../../features/admin/ManagementUI.jsx";
import { tournamentGames } from "../../app/gameServices.js";
import { registrations } from "../../app/registrationServices.js";
import { managedTeams } from "../../app/teamServices.js";
import { matchScheduling, matchResults } from "../../app/matchServices.js";
import { organizerAccounts } from "../../app/organizerServices.js";

export default function Dashboard() {
  const [state, setState] = useState({ data: null, loading: true, error: "" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let revision = 0;
    const refresh = async () => {
      const current = ++revision;
      try {
        const [games, queue, teamData, schedules] = await Promise.all([
          tournamentGames.list(), registrations.queue({ role: "admin" }),
          managedTeams.list({ role: "admin" }), matchScheduling.list({ role: "admin" }),
        ]);
        const data = { competitions: games.length, pending: queue.totals.Pending,
          teams: teamData.teams.length,
          unconfirmed: teamData.teams.filter(team => team.effectiveStatus === "Draft").length,
          upcoming: schedules.matches.filter(match => match.scheduleStatus === "Scheduled" && match.startsAt >= new Date().toISOString()).length,
          review: schedules.matches.filter(match => match.effectiveStatus === "Needs review").length,
          drafts: schedules.matches.filter(match => match.result?.draft).length };
        if (current === revision) setState({ data, loading: false, error: "" });
      } catch (error) {
        if (current === revision) setState({ data: null, loading: false, error: error.message });
      }
    };
    refresh();
    const stops = [tournamentGames, registrations, managedTeams, matchScheduling, matchResults, organizerAccounts].map(service => service.subscribe(refresh));
    const visible = () => { if (document.visibilityState === "visible") refresh(); };
    window.addEventListener("storage", refresh); window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", visible);
    return () => { revision++; stops.forEach(stop => stop()); window.removeEventListener("storage", refresh); window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", visible); };
  }, [attempt]);
  const count = key => state.data ? state.data[key] : "—";
  const latestSeasons = adminSeasons.filter(season => season.year === adminSeasons[0]?.year);
  const metrics = [
    { label: "Competitions", value: count("competitions"), detail: "Saved competitions, including demo seeds", icon: "trophy", path: "tournaments", tone: "blue" },
    { label: "Pending registrations", value: count("pending"), detail: "Applications waiting for review", icon: "clipboard", path: "registrations?status=Pending", tone: "gold" },
    { label: "Managed teams", value: count("teams"), detail: "Teams created from approved applications", icon: "teams", path: "teams", tone: "red" },
    { label: "Upcoming matches", value: count("upcoming"), detail: "Saved future schedules", icon: "calendar", path: "matches?upcoming=true", tone: "green" },
  ];
  return (
    <>
      <AdminPageHeading eyebrow="WORKSPACE OVERVIEW" title="Dashboard" description="Welcome back, Admin. Here’s a look at your tournament workspace.">
        <a className="admin-button admin-button-secondary" href="#/">View public website <AdminIcon name="external" size={16} /></a>
      </AdminPageHeading>
      {state.loading && <p role="status">Loading saved workspace totals…</p>}
      {state.error && <p className="admin-form-error" role="alert">{state.error} <button className="admin-button admin-button-secondary" onClick={() => setAttempt(value => value + 1)}>Retry workspace totals</button></p>}
      <div className="admin-metrics admin-dashboard-metrics" aria-label="Saved workspace totals">
        {metrics.map(metric => <a key={metric.path} className={`admin-metric admin-metric-${metric.tone}`} href={`#/admin/${metric.path}`}>
          <div className="admin-metric-top"><span>{metric.label}</span><span className="admin-metric-icon"><AdminIcon name={metric.icon} size={21} /></span></div>
          <strong>{metric.value}</strong><p>{metric.detail}</p><span className="admin-metric-link">View {metric.label.toLowerCase()} <AdminIcon name="arrow" size={15} /></span>
        </a>)}
      </div>
      <AdminPanel title="Needs attention" description="Saved work in this browser. Open an item to continue.">
        {state.data ? <div className="admin-attention-links">
          <a href="#/admin/teams?status=Draft"><strong>{state.data.unconfirmed}</strong> {state.data.unconfirmed === 1 ? "lineup needs confirmation" : "lineups need confirmation"}<AdminIcon name="arrow" size={16} /></a>
          <a href="#/admin/matches?status=Needs%20review"><strong>{state.data.review}</strong> {state.data.review === 1 ? "schedule needs review" : "schedules need review"}<AdminIcon name="arrow" size={16} /></a>
          <a href="#/admin/matches?rstatus=Draft"><strong>{state.data.drafts}</strong> {state.data.drafts === 1 ? "result draft awaiting finalization" : "result drafts awaiting finalization"}<AdminIcon name="arrow" size={16} /></a>
        </div> : <p className="admin-empty-state">{state.loading ? "Checking pending work…" : "Workspace totals unavailable. Retry to see pending work."}</p>}
      </AdminPanel>
      <div className="admin-dashboard-grid">
        <AdminPanel title="Latest sample seasons" description="Competition states from the public website" action={<a className="admin-text-link" href="#/admin/seasons">All seasons <AdminIcon name="arrow" size={16} /></a>}>
          <AdminTable label="Latest sample seasons" columns={[
            { key: "name", label: "Competition", render: row => <a className="admin-record-link" href={`#/tournaments/${row.category}/${row.id}`}>{row.name}<small>{row.categoryName}</small></a> },
            { key: "format", label: "Format" },
            { key: "status", label: "Status", render: row => <StatusBadge tone={row.status === "Registration open" ? "green" : "blue"}>{seasonStatus(row.status).label}</StatusBadge> },
          ]} rows={latestSeasons} rowKey={row => `${row.category}-${row.id}`} />
          <p className="admin-panel-footnote">{adminSeasons.length} sample seasons across {categories.length} tournament categories.</p>
        </AdminPanel>
        <AdminPanel title="Workspace status" description="What’s available in this preview">
          <ul className="admin-system-list">
            <li><span className="admin-system-icon"><AdminIcon name="eye" /></span><div><strong>Public content</strong><p>Browse existing tournament fixtures.</p></div><StatusBadge tone="green">Ready</StatusBadge></li>
            <li><span className="admin-system-icon"><AdminIcon name="clipboard" /></span><div><strong>Registration queue</strong><p>Demo submissions are saved in this browser only.</p></div><StatusBadge tone="blue">Local</StatusBadge></li>
            <li><span className="admin-system-icon"><AdminIcon name="shield" /></span><div><strong>Admin access</strong><p>Development login simulation.</p></div><StatusBadge tone="gold">Demo</StatusBadge></li>
          </ul>
          <a className="admin-workspace-settings" href="#/admin/settings">Workspace information <AdminIcon name="arrow" size={16} /></a>
        </AdminPanel>
      </div>
      <AdminPanel title="Your workspace, organized" description="Jump to the content you want to review.">
        <div className="admin-shortcuts">
          {[{ path: "tournaments", title: "Competitions", text: `${categories.length} tournament categories`, icon: "trophy" }, { path: "highlights", title: "Highlights", text: `${highlights.length} supplied video`, icon: "play" }, { path: "news", title: "Community news", text: `${news.length} sample articles`, icon: "news" }].map(item => <a href={`#/admin/${item.path}`} key={item.path}><span className="admin-shortcut-icon"><AdminIcon name={item.icon} size={23} /></span><span><strong>{item.title}</strong><small>{item.text}</small></span><AdminIcon name="arrow" size={18} /></a>)}
        </div>
      </AdminPanel>
    </>
  );
}
