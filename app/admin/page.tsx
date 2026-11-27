import { cookies } from "next/headers";
import { ADMIN_COOKIE, isValidAdminSession } from "../lib/admin-auth";
import { AdminLogin, Dashboard } from "../components";

export const dynamic = "force-dynamic";

export default async function Page() {
  const jar = await cookies();
  if (!isValidAdminSession(jar.get(ADMIN_COOKIE)?.value)) return <AdminLogin />;
  return <Dashboard />;
}
