# 問い合わせ初期対応ミニアプリ

問い合わせフォームから来たメールへの初回返信を効率化するツール。

## 機能

- 問い合わせ一覧・詳細表示
- ワンタップで返信下書き生成（通常/丁寧/見送り/予約）
- 日程調整URL自動挿入
- 本文編集可能
- クリップボードコピー / Gmail下書き作成
- ステータス管理（未対応→確認中→下書き済→返信済→完了）
- Webhook受信 + Slack通知
- スマホ最適UI

## 技術スタック

- Next.js 16 (App Router)
- Prisma + Neon (PostgreSQL)
- Tailwind CSS v4
- TypeScript

## セットアップ

### 1. 依存パッケージインストール

```bash
npm install
```

### 2. 環境変数設定

```bash
cp .env.example .env
# .env を編集
```

### 3. データベースセットアップ (Neon PostgreSQL)

```bash
# マイグレーション実行
npx prisma migrate deploy

# 初期データ投入
npm run seed
```

デフォルトユーザー:
- メール: `admin@example.com`
- パスワード: `admin123`

### 4. 開発サーバー起動

```bash
npm run dev
```

http://localhost:3000 でアクセス

## 環境変数

| 変数 | 説明 | 必須 |
|------|------|------|
| `DATABASE_URL` | Neon PostgreSQL接続文字列 | ○ |
| `JWT_SECRET` | JWT署名用シークレット | ○ |
| `SLACK_WEBHOOK_URL` | Slack Incoming Webhook URL | |
| `GMAIL_CLIENT_ID` | Gmail OAuth Client ID | |
| `GMAIL_CLIENT_SECRET` | Gmail OAuth Client Secret | |
| `GMAIL_REFRESH_TOKEN` | Gmail OAuth Refresh Token | |
| `WEBHOOK_SECRET` | Webhook認証用シークレット | |
| `NEXT_PUBLIC_APP_URL` | アプリのベースURL | |

## Webhook API

問い合わせを外部から登録するためのエンドポイント:

```
POST /api/webhook
Content-Type: application/json
X-Webhook-Secret: your-webhook-secret

{
  "sender_name": "田中太郎",
  "sender_email": "tanaka@example.com",
  "company_name": "株式会社サンプル",
  "subject": "開発のご相談",
  "inquiry_type": "development",
  "message_body": "お問い合わせ本文..."
}
```

`inquiry_type` の値: `development`, `estimate`, `sales`, `partnership`, `other`

## Gmail下書き連携

Gmail API を使用するには、Google Cloud Console で OAuth 2.0 クライアントを設定し、Refresh Token を取得して環境変数に設定してください。

Gmail API が未設定でも「Gmailで開く（ブラウザ）」ボタンで Gmail の作成画面を開けます。

## デプロイ (Vercel + Neon)

1. Vercel にリポジトリを接続
2. 環境変数を設定（`DATABASE_URL`, `JWT_SECRET` 等）
3. デプロイ後にマイグレーションとシードを実行:

```bash
# ローカルから Neon に対して実行
npx prisma migrate deploy
npm run seed
```

ビルドコマンド: `prisma generate && next build`（package.json で設定済み）

## DBスキーマ

- `users` - ログインユーザー
- `inquiries` - 問い合わせ
- `reply_drafts` - 返信下書き
- `settings` - アプリ設定（日程URL、署名、会社名）
- `reply_templates` - 返信テンプレート
