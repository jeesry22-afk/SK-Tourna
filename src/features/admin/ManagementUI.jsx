import AdminIcon from "./AdminIcon.jsx";

export function AdminPageHeading({ eyebrow = "COMPETITION", title, description, children }) {
  return (
    <div className="admin-page-heading">
      <div><span className="admin-eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>
      {children}
    </div>
  );
}

export function AdminPanel({ title, description, children, action }) {
  return (
    <section className="admin-panel" aria-label={title}>
      <div className="admin-panel-heading"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{action}</div>
      {children}
    </section>
  );
}

export function ReadOnlyNote({ children }) {
  return <p className="admin-readonly-note"><AdminIcon name="shield" size={17} /><span>{children || "Read-only sample data. Editing and publishing will be available when a backend is connected."}</span></p>;
}

export function StatusBadge({ children, tone = "neutral" }) {
  return <span className={`admin-badge admin-badge-${tone}`}>{children}</span>;
}

export function AdminTable({ label, columns, rows, rowKey, empty = "No records match your filters." }) {
  return (
    <div className="admin-table-scroll" role="region" aria-label={`${label}, scroll horizontally`} tabIndex={0}>
      <table className="admin-table" aria-label={label}>
        <thead><tr>{columns.map(column => <th key={column.key} scope="col">{column.label}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={rowKey(row)}>{columns.map((column, index) => index === 0 ? <th scope="row" key={column.key}>{column.render ? column.render(row) : row[column.key]}</th> : <td key={column.key}>{column.render ? column.render(row) : row[column.key]}</td>)}</tr>)}</tbody>
      </table>
      {!rows.length && <p className="admin-table-empty" role="status">{empty}</p>}
    </div>
  );
}
