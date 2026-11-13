import AdminIcon from "./AdminIcon.jsx";

export default function DemoNotice({ compact = false, children }) {
  return (
    <div className={`admin-demo-notice${compact ? " admin-demo-notice-compact" : ""}`}>
      <AdminIcon name="shield" size={18} />
      <p><strong>Development demo.</strong> {children || (compact ? "Sample content · read-only workspace" : "Client-side login is not production security. Only public sample content is shown; changes are not saved.")}</p>
    </div>
  );
}
