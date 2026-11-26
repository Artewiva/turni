import { getWorkspace } from "@/lib/workspace";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await getWorkspace());
  } catch (error) {
    console.error("Workspace load failed", error);
    return Response.json({ error: "Impossibile caricare il parco. Riprova tra qualche istante." }, { status: 500 });
  }
}
