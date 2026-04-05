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

export default function InquiriesPage() {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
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
        {newCount > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-4">
            <p className="text-red-800 text-sm font-medium">
              未対応: {newCount}件
            </p>
          </div>
        )}

        {/* Search and Filter */}
        <div className="flex flex-col gap-3 mb-4">
          <input
            type="text"
            placeholder="検索（名前・メール・会社名・件名）"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-xl text-base focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white"
          />
          <div className="flex gap-2 overflow-x-auto pb-1">
            {[
              { value: "all", label: "すべて" },
              { value: "new", label: "未対応" },
              { value: "reviewing", label: "確認中" },
              { value: "drafted", label: "下書き済" },
              { value: "replied", label: "返信済" },
              { value: "closed", label: "完了" },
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
              <button
                key={inquiry.id}
                onClick={() => router.push(`/inquiries/${inquiry.id}`)}
                className="w-full bg-white rounded-xl border border-gray-200 p-4 text-left hover:border-blue-300 active:bg-blue-50 transition-colors"
              >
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
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
