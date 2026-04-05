import { prisma } from "./prisma";

export async function sendSlackNotification(params: {
  senderName: string | null;
  companyName: string | null;
  subject: string | null;
  inquiryUrl: string;
}) {
  // 環境変数を優先、なければDB設定を使う
  let webhookUrl = process.env.SLACK_WEBHOOK_URL;
  if (!webhookUrl) {
    try {
      const setting = await prisma.setting.findUnique({ where: { key: "slack_webhook_url" } });
      webhookUrl = setting?.value || "";
    } catch {
      webhookUrl = "";
    }
  }

  if (!webhookUrl) {
    console.log("[Slack] Webhook URL not configured, skipping notification");
    return;
  }

  const name = params.senderName || "名前なし";
  const company = params.companyName || "会社名なし";

  const text = [
    "📩 新しいお問い合わせ",
    `*${company}* ${name}`,
    `件名: ${params.subject || "なし"}`,
    `<${params.inquiryUrl}|詳細を確認>`,
  ].join("\n");

  try {
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
  } catch (err) {
    console.error("[Slack] Notification failed:", err);
  }
}
