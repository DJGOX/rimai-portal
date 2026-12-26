import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { fileUrlAction } from "@/lib/server/actions";
import { Forbidden } from "@/lib/server/auth";

/** Opens a client's file, only for that client or the admin. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const url = await fileUrlAction((await params).id);
    return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "private, no-store" } });
  } catch (e) {
    if (e instanceof Forbidden || e instanceof ZodError) return NextResponse.json({ error: "forbidden" }, { status: 403 });
    throw e;
  }
}
