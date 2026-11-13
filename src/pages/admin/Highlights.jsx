import { highlights } from "../../features/highlights/highlights.js";
import { AdminPageHeading, AdminPanel, ReadOnlyNote, StatusBadge } from "../../features/admin/ManagementUI.jsx";

export default function Highlights() {
  return (
    <>
      <AdminPageHeading eyebrow="CONTENT LIBRARY" title="Highlights management" description="Preview the supplied clips used in the public highlights collection." />
      <AdminPanel title="Video collection" description={`${highlights.length} supplied video${highlights.length === 1 ? "" : "s"} · read-only`}>
        <div className="admin-highlight-grid">
          {highlights.map(clip => <article className="admin-highlight-card" key={clip.id}>
            <video src={clip.src} controls muted playsInline preload="metadata" aria-label={`${clip.title} preview`} />
            <div><StatusBadge tone="blue">Public collection</StatusBadge><h2>{clip.title}</h2><p>{clip.id}</p><a className="admin-text-link" href={clip.src} download>Download supplied clip</a></div>
          </article>)}
          {!highlights.length && <p className="admin-table-empty">No supplied clips are listed.</p>}
        </div>
        <ReadOnlyNote>Uploading, replacing, and removing videos will require a media service. Public video files and their URLs are unchanged.</ReadOnlyNote>
      </AdminPanel>
    </>
  );
}
