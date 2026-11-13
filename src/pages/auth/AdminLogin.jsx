import { useDemoAuth } from "../../features/admin/DemoAuth.jsx";
import DemoLogin from "../../features/auth/DemoLogin.jsx";

export default function AdminLogin({ mainRef }) {
  const { login } = useDemoAuth();
  return <DemoLogin mainRef={mainRef} login={login} help={<p>Username <code>admin</code> · Password <code>admin123</code></p>} />;
}
