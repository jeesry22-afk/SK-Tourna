import { categories } from "../../features/tournaments/data.js";
import { teams } from "../../features/teams/data.js";
import { highlights } from "../../features/highlights/highlights.js";
import { news } from "../../features/news/data.js";
import { seasonStatus } from "../../features/season/season-status.js";
import { adminSeasons } from "../../features/admin/data.js";
import AdminIcon from "../../features/admin/AdminIcon.jsx";
import { AdminPageHeading, AdminPanel, AdminTable, StatusBadge } from "../../features/admin/ManagementUI.jsx";

export default function Dashboard() {
  const latestSeasons = adminSeasons.filter(season => season.year === adminSeasons[0]?.year);
  const metrics = [
    { label: "Tournaments", value: categories.length, detail: "Sample competition categories", icon: "trophy", path: "tournaments", tone: "blue" },
    { label: "Registrations", value: "—", detail: "Submission data not connected", icon: "clipboard", path: "registrations", tone: "gold" },
    { label: "Teams", value: teams.length, detail: "Teams in the public sample roster", icon: "teams", path: "teams", tone: "red" },
    { label: "Highlights", value: highlights.length, detail: "Video in the public collection", icon: "play", path: "highlights", tone: "green" },
  ];
  return (
    <>
      <AdminPageHeading eyebrow="WORKSPACE OVERVIEW" title="Dashboard" description="Welcome back, Admin. Here’s a look at your tournament workspace.">
        <a className="admin-button admin-button-secondary" href="#/">View public website <AdminIcon name="external" size={16} /></a>
      </AdminPageHeading>
      <div className="admin-metrics">
        {metrics.map(metric => <a key={metric.path} className={`admin-metric admin-metric-${metric.tone}`} href={`#/admin/${metric.path}`}>
          <div className="admin-metric-top"><span>{metric.label}</span><span className="admin-metric-icon"><AdminIcon name={metric.icon} size={21} /></span></div>
          <strong>{metric.value}</strong><p>{metric.detail}</p><span className="admin-metric-link">View {metric.label.toLowerCase()} <AdminIcon name="arrow" size={15} /></span>
        </a>)}
      </div>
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
            <li><span className="admin-system-icon"><AdminIcon name="clipboard" /></span><div><strong>Registration queue</strong><p>No submissions are collected.</p></div><StatusBadge>Not connected</StatusBadge></li>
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
