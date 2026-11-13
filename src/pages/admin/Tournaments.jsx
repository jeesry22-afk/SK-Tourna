import { useState } from "react";
import { categories } from "../../features/tournaments/data.js";
import { seasonsFor } from "../../features/season/data.js";
import { AdminPageHeading, AdminPanel, AdminTable, ReadOnlyNote } from "../../features/admin/ManagementUI.jsx";
import GameManagement from "../../features/tournaments/GameManagement.jsx";
import { tournamentGames } from "../../app/gameServices.js";
import { organizerAccounts } from "../../app/organizerServices.js";

export default function Tournaments() {
  const [search, setSearch] = useState("");
  const rows = categories.filter(category => `${category.name} ${category.full} ${category.type}`.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <>
      <AdminPageHeading title="Tournament management" description="Review public categories and manage browser-local season competitions." />
      <AdminPanel title="Tournament categories" description={`${categories.length} sample categories · read-only`}>
        <div className="admin-toolbar"><label className="admin-search">Search tournaments<input type="search" placeholder="Name or sport type…" value={search} onChange={event => setSearch(event.target.value)} /></label><span className="admin-result-count" role="status">{rows.length} of {categories.length} categories</span></div>
        <AdminTable label="Tournament categories" columns={[
          { key: "name", label: "Tournament", render: row => <span className="admin-record-title">{row.name}<small>{row.full}</small></span> },
          { key: "type", label: "Type" },
          { key: "seasons", label: "Sample seasons", render: row => seasonsFor(row).length },
          { key: "public", label: "Public page", render: row => <a className="admin-text-link" href={`#/tournaments/${row.id}`}>View seasons</a> },
        ]} rows={rows} rowKey={row => row.id} />
        <ReadOnlyNote>Public categories remain read-only. Manage temporary season competitions in the section below.</ReadOnlyNote>
      </AdminPanel>
      <GameManagement games={tournamentGames} accounts={organizerAccounts} />
    </>
  );
}
