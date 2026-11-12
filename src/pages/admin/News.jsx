import { news } from "../../features/news/data.js";
import { AdminPageHeading, AdminPanel, AdminTable, ReadOnlyNote, StatusBadge } from "../../features/admin/ManagementUI.jsx";

export default function News() {
  return (
    <>
      <AdminPageHeading eyebrow="CONTENT LIBRARY" title="News management" description="Review the stories currently available on the public website." />
      <AdminPanel title="Community news" description={`${news.length} existing sample articles`}>
        <AdminTable label="Community news" columns={[
          { key: "title", label: "Article", render: row => <a className="admin-record-link" href={`#/news/${row.id}`}>{row.title}<small>{row.category}</small></a> },
          { key: "date", label: "Sample date" },
          { key: "status", label: "Source", render: () => <StatusBadge>Sample article</StatusBadge> },
          { key: "public", label: "Public page", render: row => <a className="admin-text-link" href={`#/news/${row.id}`}>Read article</a> },
        ]} rows={news} rowKey={row => row.id} />
        <ReadOnlyNote>Article creation, drafts, edits, and publishing are not connected. These views do not modify the public news feed.</ReadOnlyNote>
      </AdminPanel>
    </>
  );
}
