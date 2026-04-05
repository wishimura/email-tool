"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";

interface Template {
  id: string;
  templateKey: string;
  label: string;
  subject: string;
  body: string;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState({
    calendar_url: "",
    signature: "",
    company_name: "",
    slack_webhook_url: "",
  });
  const [templates, setTemplates] = useState<Template[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetchSettings();
    fetchTemplates();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/settings");
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const data = await res.json();
      setSettings((prev) => ({ ...prev, ...data }));
    } catch {
      console.error("Failed to fetch settings");
    }
  };

  const fetchTemplates = async () => {
    try {
      const res = await fetch("/api/templates");
      if (res.ok) {
        const data = await res.json();
        setTemplates(data);
      }
    } catch {
      console.error("Failed to fetch templates");
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      alert("保存に失敗しました");
    } finally {
      setSaving(false);
    }
  };

  const saveTemplate = async () => {
    if (!editingTemplate) return;
    try {
      await fetch("/api/templates", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingTemplate),
      });
      setEditingTemplate(null);
      fetchTemplates();
    } catch {
      alert("テンプレート保存に失敗しました");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-8">
      <Header />
      <main className="max-w-screen-lg mx-auto px-4 py-4 space-y-4">
        <h1 className="text-lg font-bold text-gray-900">設定</h1>

        {/* Basic Settings */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-4">
          <h2 className="text-sm font-semibold text-gray-700">基本設定</h2>

          <div>
            <label className="block text-xs text-gray-500 mb-1">会社名</label>
            <input
              type="text"
              value={settings.company_name}
              onChange={(e) =>
                setSettings((p) => ({ ...p, company_name: e.target.value }))
              }
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              placeholder="株式会社〇〇"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-500 mb-1">
              日程調整URL
            </label>
            <input
              type="url"
              value={settings.calendar_url}
              onChange={(e) =>
                setSettings((p) => ({ ...p, calendar_url: e.target.value }))
              }
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              placeholder="https://calendly.com/your-link"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-500 mb-1">署名</label>
            <textarea
              value={settings.signature}
              onChange={(e) =>
                setSettings((p) => ({ ...p, signature: e.target.value }))
              }
              rows={5}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-y"
              placeholder={"━━━━━━━━━━━━━━━━\n株式会社〇〇\n代表取締役 山田太郎\nmail@example.com\nhttps://example.com"}
            />
          </div>
        </div>

        {/* Slack Settings */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-4">
          <h2 className="text-sm font-semibold text-gray-700">Slack連携</h2>
          <div>
            <label className="block text-xs text-gray-500 mb-1">
              Webhook URL
            </label>
            <input
              type="url"
              value={settings.slack_webhook_url}
              onChange={(e) =>
                setSettings((p) => ({
                  ...p,
                  slack_webhook_url: e.target.value,
                }))
              }
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              placeholder="https://hooks.slack.com/services/xxx/yyy/zzz"
            />
            <p className="text-xs text-gray-400 mt-1">
              ※ 環境変数 SLACK_WEBHOOK_URL の方が優先されます
            </p>
          </div>
        </div>

        {/* Save Button */}
        <button
          onClick={saveSettings}
          disabled={saving}
          className="w-full py-3 bg-blue-600 text-white rounded-xl text-base font-medium hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 transition-colors"
        >
          {saved ? "保存しました!" : saving ? "保存中..." : "設定を保存"}
        </button>

        {/* Templates */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-4">
          <h2 className="text-sm font-semibold text-gray-700">
            返信テンプレート
          </h2>

          {templates.length === 0 ? (
            <p className="text-sm text-gray-500">
              テンプレートはシードデータで初期化されます
            </p>
          ) : (
            <div className="space-y-2">
              {templates.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setEditingTemplate({ ...t })}
                  className="w-full text-left bg-gray-50 rounded-lg p-3 hover:bg-gray-100 active:bg-gray-200 transition-colors"
                >
                  <p className="text-sm font-medium text-gray-900">{t.label}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    キー: {t.templateKey}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Template Editor Modal */}
        {editingTemplate && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center">
            <div className="bg-white w-full max-w-lg rounded-t-2xl sm:rounded-2xl p-4 space-y-3 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">
                  {editingTemplate.label}
                </h3>
                <button
                  onClick={() => setEditingTemplate(null)}
                  className="text-gray-400 hover:text-gray-600 text-xl"
                >
                  ×
                </button>
              </div>

              <div>
                <label className="block text-xs text-gray-500 mb-1">件名</label>
                <input
                  type="text"
                  value={editingTemplate.subject}
                  onChange={(e) =>
                    setEditingTemplate((p) =>
                      p ? { ...p, subject: e.target.value } : null
                    )
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-500 mb-1">本文</label>
                <textarea
                  value={editingTemplate.body}
                  onChange={(e) =>
                    setEditingTemplate((p) =>
                      p ? { ...p, body: e.target.value } : null
                    )
                  }
                  rows={10}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-y"
                />
              </div>

              <p className="text-xs text-gray-400">
                変数: {"{{recipient_name}}"}, {"{{context_line}}"},{" "}
                {"{{calendar_url}}"}, {"{{signature}}"}, {"{{company_name}}"}
              </p>

              <button
                onClick={saveTemplate}
                className="w-full py-3 bg-blue-600 text-white rounded-xl text-base font-medium hover:bg-blue-700 active:bg-blue-800 transition-colors"
              >
                テンプレート保存
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
