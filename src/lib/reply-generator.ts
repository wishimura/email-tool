import { prisma } from "./prisma";
import Anthropic from "@anthropic-ai/sdk";

interface GenerateReplyInput {
  senderName: string | null;
  companyName: string | null;
  inquiryType: string | null;
  messageBody: string;
  templateKey: string;
}

function getRecipientName(senderName: string | null): string {
  if (senderName) return `${senderName}様`;
  return "ご担当者様";
}

async function generateAIContextLines(messageBody: string, senderName: string | null, companyName: string | null): Promise<{ summary: string; comment: string }> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return {
      summary: "ご相談",
      comment: "弊社でご支援できる可能性がございます。",
    };
  }

  try {
    const client = new Anthropic({ apiKey });
    const senderInfo = [senderName, companyName].filter(Boolean).join("（") + (companyName ? "）" : "");

    const response = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 300,
      messages: [
        {
          role: "user",
          content: `あなたはアプリ開発会社「合同会社Citrus App」の営業担当です。
以下のお問い合わせ内容を読んで、2つの文章を生成してください。

【送信者】${senderInfo || "不明"}
【お問い合わせ内容】
${messageBody}

以下のJSON形式で返してください。他の文章は不要です。
{
  "summary": "相手の要望を簡潔に要約した短いフレーズ（例: ゲーム感覚で楽しめる学習アプリ、ECサイトのリニューアル、社内管理ツールの開発）",
  "comment": "相手の要望に対して、弊社として前向きなコメント。コストを抑えつつ要望に合わせた提案ができることを伝える。具体的に相手の案件に触れて、実現可能性やアプローチを1〜2文で。丁寧すぎず、フランクすぎず、自然なビジネストーンで。"
}`,
        },
      ],
    });

    const text = response.content[0].type === "text" ? response.content[0].text : "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        summary: parsed.summary || "ご相談",
        comment: parsed.comment || "弊社でご支援できる可能性がございます。",
      };
    }
  } catch (err) {
    console.error("[AI] Context line generation failed:", err);
  }

  return {
    summary: "ご相談",
    comment: "弊社でご支援できる可能性がございます。",
  };
}

function getDeclineBody(): string {
  return "誠に恐れ入りますが、現在ご対応が難しい状況でございます。\nまたの機会がございましたら、何卒よろしくお願いいたします。";
}

function getAppointmentBody(): string {
  return "ご予約いただきありがとうございます。当日はよろしくお願いいたします。";
}

export async function generateReply(input: GenerateReplyInput) {
  const settings = await prisma.setting.findMany();
  const settingsMap: Record<string, string> = {};
  for (const s of settings) {
    settingsMap[s.key] = s.value;
  }

  const calendarUrl = settingsMap["calendar_url"] || "https://app.aitemasu.me/ev/ub7jozkt9350";
  const signature = settingsMap["signature"] || "";
  const myCompanyName = settingsMap["company_name"] || "";

  const recipientName = getRecipientName(input.senderName);

  const subject = `お問い合わせありがとうございます｜${myCompanyName}`;

  // 見送り・予約は固定文
  if (input.templateKey === "decline") {
    const body = `${recipientName}\n\nこの度はお問い合わせいただきありがとうございます。\n${myCompanyName}の石村と申します。\n\n${getDeclineBody()}\n\n${signature}`;
    return { subject, body };
  }

  if (input.templateKey === "appointment") {
    const body = `${recipientName}\n\nこの度はお問い合わせいただきありがとうございます。\n${myCompanyName}の石村と申します。\n\n${getAppointmentBody()}\n\n${signature}`;
    return { subject, body };
  }

  // 通常・丁寧返信はAIで生成
  const ai = await generateAIContextLines(input.messageBody, input.senderName, input.companyName);

  const body = `${recipientName}

この度はお問い合わせいただきありがとうございます。
${myCompanyName}の石村と申します。

${ai.summary}のご相談ということですね？

弊社はコストを抑えつつお客様の要望に合わせたご提案を得意としております。

${ai.comment}

ただ、ご要望が細かく複雑になるにつれて開発期間・金額感も増してしまいますので、まずは一度ヒアリングの場を頂ければと存じます。

詳細な要件や運用フローをお伺いした上で、最適な形をご提案できればと思いますので、一度お打ち合わせのお時間をいただけますでしょうか。

${calendarUrl}

↑こちらの空いてる時間でご登録頂ければと思いますが、ご都合いかがでしょうか？

不明点などありましたら何でもご質問ください。

よろしくお願いいたします。

${signature}`;

  return { subject, body };
}
