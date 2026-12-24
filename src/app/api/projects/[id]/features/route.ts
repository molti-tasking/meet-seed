import { NextResponse } from "next/server";
import { projectAccess } from "@/lib/access";
import { projectFeatures } from "@/lib/features";

// What the product does today, for every member of the project.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await projectAccess((await params).id, "client");
  if (access.denied) return access.denied;
  return NextResponse.json(await projectFeatures(access.project));
}
