import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();

  if (!session) {
    return NextResponse.json(
      { user: null },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }

  return NextResponse.json(
    {
      user: {
        id: session.id,
        fullName: session.fullName,
        email: session.email,
        role: session.role,
      },
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
