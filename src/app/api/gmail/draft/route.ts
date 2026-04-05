import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { createGmailDraft } from "@/lib/gmail";

export async function POST(req: NextRequest) {
  try {
    await requireAuth();
    const { to, subject, body } = await req.json();

    if (!to || !subject || !body) {
      return NextResponse.json({ error: "to, subject, body are required" }, { status: 400 });
    }

    const result = await createGmailDraft({ to, subject, body });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    if ((err as Error).message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("[Gmail Draft]", err);
    return NextResponse.json({ error: "サーバーエラー" }, { status: 500 });
  }
}
