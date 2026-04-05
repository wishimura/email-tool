const statusConfig: Record<string, { label: string; color: string }> = {
  new: { label: "未対応", color: "bg-red-100 text-red-800" },
  reviewing: { label: "確認中", color: "bg-yellow-100 text-yellow-800" },
  drafted: { label: "下書き済", color: "bg-blue-100 text-blue-800" },
  replied: { label: "返信済", color: "bg-green-100 text-green-800" },
  closed: { label: "完了", color: "bg-gray-100 text-gray-600" },
};

export default function StatusBadge({ status }: { status: string }) {
  const config = statusConfig[status] || { label: status, color: "bg-gray-100 text-gray-600" };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
      {config.label}
    </span>
  );
}
