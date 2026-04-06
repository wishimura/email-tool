import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendSlackNotification } from "@/lib/slack";

export async function POST(req: NextRequest) {
  try {
    // Optional: verify webhook secret
    const secret = req.headers.get("x-webhook-secret");
    if (process.env.WEBHOOK_SECRET && secret !== process.env.WEBHOOK_SECRET) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();

    const senderEmail = body.sender_email || body.senderEmail || "";
    const messageBody = body.message_body || body.messageBody || body.message || "";

    // 重複防止: 同じメール+本文の問い合わせが5分以内にあればスキップ
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const existing = await prisma.inquiry.findFirst({
      where: {
        senderEmail,
        messageBody,
        receivedAt: { gte: fiveMinutesAgo },
      },
    });

    if (existing) {
      return NextResponse.json({ success: true, id: existing.id, deduplicated: true }, { status: 200 });
    }

    const inquiry = await prisma.inquiry.create({
      data: {
        senderName: body.sender_name || body.senderName || null,
        senderEmail,
        companyName: body.company_name || body.companyName || null,
        subject: body.subject || null,
        inquiryType: body.inquiry_type || body.inquiryType || null,
        messageBody,
        appointmentStatus: body.appointment_status || "none",
      },
    });

    // Send Slack notification
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://email-tool-x41l.vercel.app";
    await sendSlackNotification({
      senderName: inquiry.senderName,
      companyName: inquiry.companyName,
      subject: inquiry.subject,
      inquiryUrl: `${appUrl}/inquiries/${inquiry.id}`,
    });

    return NextResponse.json({ success: true, id: inquiry.id }, { status: 201 });
  } catch (err) {
    console.error("[Webhook]", err);
    return NextResponse.json({ error: "サーバーエラー" }, { status: 500 });
  }
}
