import Dashboard from "@/components/dashboard";
import { getWorkspace } from "@/lib/workspace";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getWorkspace();
  return <Dashboard initialData={data} />;
}
