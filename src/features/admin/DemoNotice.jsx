import AdminIcon from "./AdminIcon.jsx";

export default function DemoNotice({ compact = false, children }) {
  return (
    <div className={`admin-demo-notice${compact ? " admin-demo-notice-compact" : ""}`}>
      <AdminIcon name="shield" size={18} />
      <p><strong>Development demo.</strong> {children || "Management data is saved in this browser only; no shared server or email delivery. Client-side login is not production security."}</p>
    </div>
  );
}
