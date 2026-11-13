import DemoLogin from "../../features/auth/DemoLogin.jsx";

export default function OrganizerLogin({ mainRef, login }) {
  return <DemoLogin mainRef={mainRef} login={login} prefix="organizer" title="Organizer sign in" access="ORGANIZER DEMO ACCESS" description="Use a temporary organizer account from this browser's demo store." help={<p>Create an invented test account in <a href="#/admin/organizers">Admin → Organizers</a>. Never reuse a real password.</p>} />;
}
