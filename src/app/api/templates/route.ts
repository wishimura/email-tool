import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  try {
    await requireAuth();
    const templates = await prisma.replyTemplate.findMany();
    return NextResponse.json(templates);
  } catch (err) {
    if ((err as Error).message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "サーバーエラー" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    await requireAuth();
    const body = await req.json();

    const template = await prisma.replyTemplate.upsert({
      where: { templateKey: body.templateKey },
      update: {
        label: body.label,
        subject: body.subject,
        body: body.body,
      },
      create: {
        templateKey: body.templateKey,
        label: body.label,
        subject: body.subject,
        body: body.body,
      },
    });

    return NextResponse.json(template);
  } catch (err) {
    if ((err as Error).message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "サーバーエラー" }, { status: 500 });
  }
}
