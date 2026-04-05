"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import StatusBadge from "@/components/StatusBadge";

interface Draft {
  id: string;
  subject: string;
  body: string;
  createdAt: string;
}

interface Inquiry {
  id: string;
  receivedAt: string;
  senderName: string | null;
  senderEmail: string;
  companyName: string | null;
  subject: string | null;
  inquiryType: string | null;
  messageBody: string;
  appointmentStatus: string;
  status: string;
  note: string | null;
  drafts: Draft[];
}

const statuses = [
  { value: "new", label: "未対応" },
  { value: "reviewing", label: "確認中" },
  { value: "drafted", label: "下書き済" },
  { value: "replied", label: "返信済" },
  { value: "closed", label: "完了" },
];

const inquiryTypeLabels: Record<string, string> = {
  development: "開発相談",
  estimate: "見積依頼",
  sales: "営業",
  partnership: "パートナーシップ",
  other: "その他",
};

export default function InquiryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [inquiry, setInquiry] = useState<Inquiry | null>(null);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState("");
  const [activeDraft, setActiveDraft] = useState<Draft | null>(null);
  const [editSubject, setEditSubject] = useState("");
  const [editBody, setEditBody] = useState("");
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [gmailStatus, setGmailStatus] = useState<string | null>(null);
  const [savingNote, setSavingNote] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetchInquiry();
  }, [id]);

  const fetchInquiry = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/inquiries/${id}`);
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (res.status === 404) {
        router.push("/inquiries");
        return;
      }
      const data = await res.json();
      setInquiry(data);
      setNote(data.note || "");
      if (data.drafts.length > 0) {
        const latest = data.drafts[0];
        setActiveDraft(latest);
        setEditSubject(latest.subject);
        setEditBody(latest.body);
      }
    } catch {
      console.error("Failed to fetch inquiry");
    } finally {
      setLoading(false);
    }
  };

  const generateReply = async (templateKey: string) => {
    setGenerating(true);
    try {
      const res = await fetch(`/api/inquiries/${id}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateKey }),
      });
      const draft = await res.json();
      setActiveDraft(draft);
      setEditSubject(draft.subject);
      setEditBody(draft.body);
      // Refresh inquiry to update status
      const inqRes = await fetch(`/api/inquiries/${id}`);
      const inqData = await inqRes.json();
      setInquiry(inqData);
    } catch {
      alert("返信生成に失敗しました");
    } finally {
      setGenerating(false);
    }
  };

  const updateStatus = async (newStatus: string) => {
    try {
      const res = await fetch(`/api/inquiries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      setInquiry((prev) => (prev ? { ...prev, status: data.status } : null));
    } catch {
      alert("ステータス更新に失敗しました");
    }
  };

  const saveNote = async () => {
    setSavingNote(true);
    try {
      await fetch(`/api/inquiries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note }),
      });
    } catch {
      alert("メモ保存に失敗しました");
    } finally {
      setSavingNote(false);
    }
  };

  const copyToClipboard = async () => {
    const text = `件名: ${editSubject}\n\n${editBody}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for mobile
      const textarea = document.createElement("textarea");
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const createGmailDraft = async () => {
    if (!inquiry) return;
    setGmailStatus("作成中...");
    try {
      const res = await fetch("/api/gmail/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: inquiry.senderEmail,
          subject: editSubject,
          body: editBody,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setGmailStatus("Gmail下書き作成完了!");
      } else {
        setGmailStatus(data.error || "作成に失敗しました");
      }
    } catch {
      setGmailStatus("通信エラー");
    }
    setTimeout(() => setGmailStatus(null), 3000);
  };

  const openGmailCompose = () => {
    if (!inquiry) return;
    const gmailUrl = `https://mail.google.com/mail/?view=cm&to=${encodeURIComponent(
      inquiry.senderEmail
    )}&su=${encodeURIComponent(editSubject)}&body=${encodeURIComponent(editBody)}`;
    window.open(gmailUrl, "_blank");
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(
      d.getMinutes()
    ).padStart(2, "0")}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="text-center py-12 text-gray-500">読み込み中...</div>
      </div>
    );
  }

  if (!inquiry) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="text-center py-12 text-gray-500">見つかりません</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-8">
      <Header />
      <main className="max-w-screen-lg mx-auto px-4 py-4 space-y-4">
        {/* Back button */}
        <button
          onClick={() => router.push("/inquiries")}
          className="text-sm text-blue-600 hover:text-blue-800"
        >
          ← 一覧に戻る
        </button>

        {/* Inquiry Info Card */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <StatusBadge status={inquiry.status} />
            <span className="text-xs text-gray-400">
              {formatDate(inquiry.receivedAt)}
            </span>
          </div>

          <div>
            <h2 className="text-lg font-bold text-gray-900">
              {inquiry.senderName || "名前なし"}
              {inquiry.companyName && (
                <span className="text-base font-normal text-gray-500 ml-2">
                  ({inquiry.companyName})
                </span>
              )}
            </h2>
            <p className="text-sm text-gray-500">{inquiry.senderEmail}</p>
          </div>

          <div className="flex gap-2 flex-wrap">
            {inquiry.inquiryType && (
              <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                {inquiryTypeLabels[inquiry.inquiryType] || inquiry.inquiryType}
              </span>
            )}
            {inquiry.appointmentStatus === "booked" && (
              <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full">
                予約済
              </span>
            )}
          </div>

          {inquiry.subject && (
            <div>
              <p className="text-xs text-gray-400">件名</p>
              <p className="text-sm text-gray-900">{inquiry.subject}</p>
            </div>
          )}

          <div>
            <p className="text-xs text-gray-400">本文</p>
            <p className="text-sm text-gray-700 whitespace-pre-wrap bg-gray-50 rounded-lg p-3 mt-1">
              {inquiry.messageBody}
            </p>
          </div>
        </div>

        {/* Status Change */}
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-400 mb-2">ステータス変更</p>
          <div className="flex flex-wrap gap-2">
            {statuses.map((s) => (
              <button
                key={s.value}
                onClick={() => updateStatus(s.value)}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  inquiry.status === s.value
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200 active:bg-gray-300"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Note */}
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-400 mb-2">メモ</p>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none"
            placeholder="内部メモを記入..."
          />
          <button
            onClick={saveNote}
            disabled={savingNote}
            className="mt-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm hover:bg-gray-200 active:bg-gray-300"
          >
            {savingNote ? "保存中..." : "メモ保存"}
          </button>
        </div>

        {/* Reply Generation Buttons */}
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-400 mb-3">返信テンプレート</p>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => generateReply("normal")}
              disabled={generating}
              className="py-3 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 transition-colors"
            >
              通常返信
            </button>
            <button
              onClick={() => generateReply("polite")}
              disabled={generating}
              className="py-3 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-50 transition-colors"
            >
              丁寧返信
            </button>
            <button
              onClick={() => generateReply("decline")}
              disabled={generating}
              className="py-3 bg-gray-500 text-white rounded-xl text-sm font-medium hover:bg-gray-600 active:bg-gray-700 disabled:opacity-50 transition-colors"
            >
              見送り返信
            </button>
            <button
              onClick={() => generateReply("appointment")}
              disabled={generating}
              className="py-3 bg-purple-600 text-white rounded-xl text-sm font-medium hover:bg-purple-700 active:bg-purple-800 disabled:opacity-50 transition-colors"
            >
              予約返信
            </button>
          </div>
          {generating && (
            <p className="text-sm text-blue-600 text-center mt-3">生成中...</p>
          )}
        </div>

        {/* Draft Editor */}
        {activeDraft && (
          <div className="bg-white rounded-xl border border-blue-200 p-4 space-y-3">
            <p className="text-xs text-blue-600 font-medium">返信下書き</p>

            <div>
              <label className="text-xs text-gray-400">件名</label>
              <input
                type="text"
                value={editSubject}
                onChange={(e) => setEditSubject(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none mt-1"
              />
            </div>

            <div>
              <label className="text-xs text-gray-400">本文</label>
              <textarea
                value={editBody}
                onChange={(e) => setEditBody(e.target.value)}
                rows={12}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-y mt-1 leading-relaxed"
              />
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              <button
                onClick={copyToClipboard}
                className="w-full py-3 bg-green-600 text-white rounded-xl text-base font-medium hover:bg-green-700 active:bg-green-800 transition-colors"
              >
                {copied ? "コピーしました!" : "クリップボードにコピー"}
              </button>

              <button
                onClick={createGmailDraft}
                className="w-full py-3 bg-red-500 text-white rounded-xl text-base font-medium hover:bg-red-600 active:bg-red-700 transition-colors"
              >
                Gmail下書き作成 (API)
              </button>

              <button
                onClick={openGmailCompose}
                className="w-full py-3 bg-orange-500 text-white rounded-xl text-base font-medium hover:bg-orange-600 active:bg-orange-700 transition-colors"
              >
                Gmailで開く (ブラウザ)
              </button>

              {gmailStatus && (
                <p className="text-sm text-center text-gray-600">{gmailStatus}</p>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
