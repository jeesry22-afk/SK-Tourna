import { useState } from "react";
import { categories } from "../../features/tournaments/data.js";
import { adminSeasons } from "../../features/admin/data.js";
import { seasonStatus } from "../../features/season/season-status.js";
import { AdminPageHeading, AdminPanel, AdminTable, ReadOnlyNote, StatusBadge } from "../../features/admin/ManagementUI.jsx";

export default function Seasons() {
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const statuses = [...new Set(adminSeasons.map(season => season.status))];
  const rows = adminSeasons.filter(season => (!category || season.category === category) && (!status || season.status === status));
  return (
    <>
      <AdminPageHeading title="Season management" description="Explore season formats, schedules, and public competition states." />
      <AdminPanel title="Season archive" description={`${adminSeasons.length} seasons from existing sample data`}>
        <div className="admin-toolbar"><label>Tournament<select value={category} onChange={event => setCategory(event.target.value)}><option value="">All tournaments</option>{categories.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label><label>Season status<select value={status} onChange={event => setStatus(event.target.value)}><option value="">All statuses</option>{statuses.map(item => <option key={item} value={item}>{seasonStatus(item).label}</option>)}</select></label><span className="admin-result-count" role="status">{rows.length} seasons</span></div>
        <AdminTable label="Season archive" columns={[
          { key: "name", label: "Season", render: row => <a className="admin-record-link" href={`#/tournaments/${row.category}/${row.id}`}>{row.name}<small>{row.categoryName}</small></a> },
          { key: "date", label: "Sample schedule" },
          { key: "format", label: "Format" },
          { key: "status", label: "Status", render: row => <StatusBadge tone={row.status === "Registration open" ? "green" : row.status === "Completed" ? "neutral" : "blue"}>{seasonStatus(row.status).label}</StatusBadge> },
        ]} rows={rows} rowKey={row => `${row.category}-${row.id}`} />
        <ReadOnlyNote />
      </AdminPanel>
    </>
  );
}
