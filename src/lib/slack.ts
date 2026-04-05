export async function sendSlackNotification(params: {
  senderName: string | null;
  companyName: string | null;
  subject: string | null;
  inquiryUrl: string;
}) {
  const webhookUrl = process.env.SLACK_WEBHOOK_URL;
  if (!webhookUrl) {
    console.log("[Slack] SLACK_WEBHOOK_URL not configured, skipping notification");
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
