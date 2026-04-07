"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import StatusBadge from "@/components/StatusBadge";

interface Inquiry {
  id: string;
  receivedAt: string;
  senderName: string | null;
  senderEmail: string;
  companyName: string | null;
  subject: string | null;
  inquiryType: string | null;
  status: string;
  appointmentStatus: string;
}

const inquiryTypeLabels: Record<string, string> = {
  development: "開発相談",
  estimate: "見積依頼",
  sales: "営業",
  partnership: "パートナーシップ",
  other: "その他",
};

const statuses = [
  { value: "new", label: "未対応" },
  { value: "reviewing", label: "確認中" },
  { value: "drafted", label: "下書き済" },
  { value: "replied", label: "返信済" },
  { value: "closed", label: "完了" },
];

export default function InquiriesPage() {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkAction, setBulkAction] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetchInquiries();
  }, [statusFilter, search]);

  const fetchInquiries = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (search) params.set("search", search);

      const res = await fetch(`/api/inquiries?${params}`);
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const data = await res.json();
      setInquiries(data);
    } catch {
      console.error("Failed to fetch inquiries");
    } finally {
      setLoading(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selectedIds.size === inquiries.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(inquiries.map((i) => i.id)));
    }
  };

  const exitSelectMode = () => {
    setSelectMode(false);
    setSelectedIds(new Set());
    setBulkAction(false);
  };

  const bulkUpdateStatus = async (newStatus: string) => {
    if (selectedIds.size === 0) return;
    try {
      await fetch("/api/inquiries/bulk", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: Array.from(selectedIds), status: newStatus }),
      });
      exitSelectMode();
      fetchInquiries();
    } catch {
      alert("一括更新に失敗しました");
    }
  };

  const bulkDelete = async () => {
    if (selectedIds.size === 0) return;
    if (!confirm(`${selectedIds.size}件を削除しますか？この操作は元に戻せません。`)) return;
    try {
      await fetch("/api/inquiries/bulk", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: Array.from(selectedIds) }),
      });
      exitSelectMode();
      fetchInquiries();
    } catch {
      alert("一括削除に失敗しました");
    }
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
  };

  const newCount = inquiries.filter((i) => i.status === "new").length;

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="max-w-screen-lg mx-auto px-4 py-4">
        {/* Stats */}
        {newCount > 0 && !selectMode && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-4">
            <p className="text-red-800 text-sm font-medium">
              未対応: {newCount}件
            </p>
          </div>
        )}

        {/* Select Mode Bar */}
        {selectMode ? (
          <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 mb-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-blue-800 text-sm font-medium">
                {selectedIds.size}件選択中
              </p>
              <button
                onClick={exitSelectMode}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                キャンセル
              </button>
            </div>
            <div className="flex gap-2">
              <button
                onClick={selectAll}
                className="px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-sm text-gray-700"
              >
                {selectedIds.size === inquiries.length ? "全解除" : "全選択"}
              </button>
              <button
                onClick={() => setBulkAction(!bulkAction)}
                disabled={selectedIds.size === 0}
                className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm disabled:opacity-50"
              >
                ステータス変更
              </button>
              <button
                onClick={bulkDelete}
                disabled={selectedIds.size === 0}
                className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-sm disabled:opacity-50"
              >
                削除
              </button>
            </div>
            {bulkAction && selectedIds.size > 0 && (
              <div className="flex flex-wrap gap-2">
                {statuses.map((s) => (
                  <button
                    key={s.value}
                    onClick={() => bulkUpdateStatus(s.value)}
                    className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-100 active:bg-gray-200"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Search and Filter */
          <div className="flex flex-col gap-3 mb-4">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="検索（名前・メール・会社名・件名）"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="flex-1 px-4 py-3 border border-gray-300 rounded-xl text-base focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white"
              />
              <button
                onClick={() => setSelectMode(true)}
                className="px-4 py-3 bg-white border border-gray-300 rounded-xl text-sm text-gray-600 whitespace-nowrap hover:bg-gray-50 active:bg-gray-100"
              >
                選択
              </button>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {[
                { value: "all", label: "すべて" },
                ...statuses,
              ].map((s) => (
                <button
                  key={s.value}
                  onClick={() => setStatusFilter(s.value)}
                  className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors ${
                    statusFilter === s.value
                      ? "bg-blue-600 text-white"
                      : "bg-white text-gray-600 border border-gray-300"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* List */}
        {loading ? (
          <div className="text-center py-12 text-gray-500">読み込み中...</div>
        ) : inquiries.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            問い合わせはありません
          </div>
        ) : (
          <div className="space-y-3">
            {inquiries.map((inquiry) => (
              <div
                key={inquiry.id}
                onClick={() =>
                  selectMode
                    ? toggleSelect(inquiry.id)
                    : router.push(`/inquiries/${inquiry.id}`)
                }
                className={`w-full bg-white rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                  selectMode && selectedIds.has(inquiry.id)
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-200 hover:border-blue-300 active:bg-blue-50"
                }`}
              >
                <div className="flex items-start gap-3">
                  {selectMode && (
                    <div className="pt-1">
                      <div
                        className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                          selectedIds.has(inquiry.id)
                            ? "bg-blue-600 border-blue-600"
                            : "border-gray-300"
                        }`}
                      >
                        {selectedIds.has(inquiry.id) && (
                          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <StatusBadge status={inquiry.status} />
                        {inquiry.appointmentStatus === "booked" && (
                          <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                            予約済
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-gray-400 whitespace-nowrap">
                        {formatDate(inquiry.receivedAt)}
                      </span>
                    </div>
                    <div className="mb-1">
                      <span className="font-medium text-gray-900">
                        {inquiry.senderName || "名前なし"}
                      </span>
                      {inquiry.companyName && (
                        <span className="text-sm text-gray-500 ml-2">
                          {inquiry.companyName}
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-gray-600 truncate">
                      {inquiry.subject || inquiry.senderEmail}
                    </div>
                    {inquiry.inquiryType && (
                      <div className="mt-1">
                        <span className="text-xs text-gray-400">
                          {inquiryTypeLabels[inquiry.inquiryType] || inquiry.inquiryType}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
