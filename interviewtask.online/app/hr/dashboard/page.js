import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import HrDashboardClient from "@/components/HrDashboardClient";
import { getSessionFromCookieStore } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function HrDashboardPage() {
  const cookieStore = cookies();
  let session = null;

  try {
    session = getSessionFromCookieStore(cookieStore);
  } catch {
    session = null;
  }

  if (!session) {
    redirect("/hr/login");
  }

  if (session.role === "intern") {
    redirect("/interview");
  }

  if (session.role !== "hr") {
    redirect("/hr/login");
  }

  return <HrDashboardClient />;
}
