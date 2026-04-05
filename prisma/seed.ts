import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Create default user
  const hashedPassword = await bcrypt.hash("admin123", 10);
  await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      password: hashedPassword,
    },
  });
  console.log("✅ User created: admin@example.com / admin123");

  // Default settings
  const defaultSettings = [
    { key: "calendar_url", value: "https://calendly.com/your-link" },
    {
      key: "signature",
      value:
        "━━━━━━━━━━━━━━━━\n株式会社サンプル\n代表取締役 山田太郎\ninfo@example.com\nhttps://example.com",
    },
    { key: "company_name", value: "株式会社サンプル" },
  ];

  for (const s of defaultSettings) {
    await prisma.setting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }
  console.log("✅ Default settings created");

  // Default templates
  const templates = [
    {
      templateKey: "normal",
      label: "通常返信",
      subject: "お問い合わせありがとうございます｜{{company_name}}",
      body: "{{recipient_name}}\n\nこのたびはお問い合わせいただきありがとうございます。\n{{context_line}}\n\nよろしければ、以下より日程をご予約ください。\n{{calendar_url}}\n\nご不明な点がございましたら、お気軽にお申し付けください。\n\n{{signature}}",
    },
    {
      templateKey: "polite",
      label: "丁寧返信",
      subject: "お問い合わせいただきありがとうございます｜{{company_name}}",
      body: "{{recipient_name}}\n\nこのたびは弊社にお問い合わせいただき、誠にありがとうございます。\n{{context_line}}\n\nお手数ですが、以下よりご都合の良い日時をご予約いただけますと幸いです。\n{{calendar_url}}\n\nご不明な点がございましたら、何なりとお申し付けくださいませ。\n何卒よろしくお願い申し上げます。\n\n{{signature}}",
    },
    {
      templateKey: "decline",
      label: "見送り返信",
      subject: "お問い合わせいただきありがとうございます｜{{company_name}}",
      body: "{{recipient_name}}\n\nこのたびはお問い合わせいただきありがとうございます。\n{{context_line}}\n\n何卒ご了承くださいますようお願い申し上げます。\n\n{{signature}}",
    },
    {
      templateKey: "appointment",
      label: "予約返信",
      subject: "ご予約ありがとうございます｜{{company_name}}",
      body: "{{recipient_name}}\n\n{{context_line}}\n\nそれでは、当日お話しできることを楽しみにしております。\n\n{{signature}}",
    },
  ];

  for (const t of templates) {
    await prisma.replyTemplate.upsert({
      where: { templateKey: t.templateKey },
      update: {},
      create: t,
    });
  }
  console.log("✅ Default templates created");

  // Sample inquiries
  const sampleInquiries = [
    {
      senderName: "田中一郎",
      senderEmail: "tanaka@techcorp.jp",
      companyName: "テック株式会社",
      subject: "Webアプリ開発のご相談",
      inquiryType: "development",
      messageBody:
        "はじめまして、テック株式会社の田中と申します。\n\n弊社で新規Webアプリケーションの開発を検討しており、\n御社にご相談させていただきたくご連絡いたしました。\n\n予算感としては300-500万円程度で考えております。\n\nお忙しいところ恐れ入りますが、\n一度お打ち合わせのお時間をいただけますと幸いです。\n\nよろしくお願いいたします。",
      status: "new",
    },
    {
      senderName: "佐藤花子",
      senderEmail: "sato@design-lab.co.jp",
      companyName: "デザインラボ合同会社",
      subject: "お見積りのお願い",
      inquiryType: "estimate",
      messageBody:
        "お世話になっております。\nデザインラボの佐藤です。\n\nECサイトのリニューアルについてお見積りをお願いしたく、\nご連絡させていただきました。\n\n現在のサイトはShopifyを使用しておりますが、\nカスタム機能の追加を検討しております。\n\nご検討のほどよろしくお願いいたします。",
      status: "new",
    },
    {
      senderName: null,
      senderEmail: "info@sales-company.com",
      companyName: "セールス株式会社",
      subject: "弊社サービスのご案内",
      inquiryType: "sales",
      messageBody:
        "突然のご連絡失礼いたします。\n\n弊社ではクラウド型のCRMサービスを提供しており、\n御社の業務効率化にお役立ていただけるのではないかと考え、\nご連絡させていただきました。\n\nご興味がございましたら、詳細資料をお送りいたします。",
      status: "new",
    },
  ];

  for (const inq of sampleInquiries) {
    await prisma.inquiry.create({ data: inq });
  }
  console.log("✅ Sample inquiries created (3 items)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
