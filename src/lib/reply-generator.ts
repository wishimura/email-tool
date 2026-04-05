import { prisma } from "./prisma";

interface GenerateReplyInput {
  senderName: string | null;
  companyName: string | null;
  inquiryType: string | null;
  templateKey: string;
}

function getRecipientName(senderName: string | null, companyName: string | null): string {
  if (senderName) return `${senderName}様`;
  if (companyName) return `${companyName} ご担当者様`;
  return "ご担当者様";
}

function getContextLine(inquiryType: string | null, templateKey: string): string {
  if (templateKey === "polite") {
    switch (inquiryType) {
      case "development":
        return "ご相談内容を拝見いたしました。弊社でご支援できる可能性がございます。";
      case "estimate":
        return "お見積りのご依頼をいただきありがとうございます。概算をお伝えできるかと存じます。";
      case "sales":
        return "お送りいただいた内容を確認させていただきます。";
      case "partnership":
        return "パートナーシップのご提案をいただきありがとうございます。詳しくお話を伺えればと存じます。";
      default:
        return "お問い合わせ内容を確認させていただきます。";
    }
  }

  if (templateKey === "decline") {
    return "誠に恐れ入りますが、現在ご対応が難しい状況でございます。\nまたの機会がございましたら、何卒よろしくお願いいたします。";
  }

  if (templateKey === "appointment") {
    return "ご予約いただきありがとうございます。当日はよろしくお願いいたします。";
  }

  // normal
  switch (inquiryType) {
    case "development":
      return "ご支援できる可能性がありますので、一度お話しさせてください。";
    case "estimate":
      return "概算をお伝えできますので、一度お打ち合わせさせてください。";
    case "sales":
      return "内容を確認いたします。";
    case "partnership":
      return "パートナーシップのご提案ありがとうございます。詳しくお聞かせください。";
    default:
      return "内容を確認いたしますので、一度お話しさせてください。";
  }
}

export async function generateReply(input: GenerateReplyInput) {
  const settings = await prisma.setting.findMany();
  const settingsMap: Record<string, string> = {};
  for (const s of settings) {
    settingsMap[s.key] = s.value;
  }

  const template = await prisma.replyTemplate.findUnique({
    where: { templateKey: input.templateKey },
  });

  const calendarUrl = settingsMap["calendar_url"] || "https://calendly.com/your-link";
  const signature = settingsMap["signature"] || "";
  const myCompanyName = settingsMap["company_name"] || "";

  const recipientName = getRecipientName(input.senderName, input.companyName);
  const contextLine = getContextLine(input.inquiryType, input.templateKey);

  let subject: string;
  let body: string;

  if (template) {
    subject = template.subject
      .replace("{{company_name}}", myCompanyName)
      .replace("{{recipient_name}}", recipientName);
    body = template.body
      .replace("{{recipient_name}}", recipientName)
      .replace("{{context_line}}", contextLine)
      .replace("{{calendar_url}}", calendarUrl)
      .replace("{{signature}}", signature)
      .replace("{{company_name}}", myCompanyName);
  } else {
    subject = `お問い合わせありがとうございます｜${myCompanyName}`;
    body = `${recipientName}\n\nこのたびはお問い合わせいただきありがとうございます。\n${contextLine}\n\n以下よりご都合の良い日時をご予約ください。\n${calendarUrl}\n\n${signature}`;
  }

  return { subject, body };
}
