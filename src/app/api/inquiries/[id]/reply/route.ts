import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { generateReply } from "@/lib/reply-generator";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth();
    const { id } = await params;
    const { templateKey } = await req.json();

    const inquiry = await prisma.inquiry.findUnique({ where: { id } });
    if (!inquiry) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const { subject, body } = await generateReply({
      senderName: inquiry.senderName,
      companyName: inquiry.companyName,
      inquiryType: inquiry.inquiryType,
      messageBody: inquiry.messageBody,
      templateKey: templateKey || "normal",
    });

    const draft = await prisma.replyDraft.create({
      data: {
        inquiryId: id,
        subject,
        body,
      },
    });

    // Update status to drafted
    await prisma.inquiry.update({
      where: { id },
      data: { status: "drafted" },
    });

    return NextResponse.json(draft);
  } catch (err) {
    if ((err as Error).message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("[Reply]", err);
    return NextResponse.json({ error: "サーバーエラー" }, { status: 500 });
  }
}
