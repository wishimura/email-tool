"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth", { method: "DELETE" });
    router.push("/login");
  };

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-screen-lg mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/inquiries" className="font-bold text-lg text-gray-900">
          📩 問い合わせ
        </Link>
        <nav className="flex items-center gap-3">
          <Link
            href="/inquiries"
            className={`text-sm px-3 py-1.5 rounded-md ${
              pathname.startsWith("/inquiries")
                ? "bg-blue-50 text-blue-700 font-medium"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            一覧
          </Link>
          <Link
            href="/settings"
            className={`text-sm px-3 py-1.5 rounded-md ${
              pathname === "/settings"
                ? "bg-blue-50 text-blue-700 font-medium"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            設定
          </Link>
          <button
            onClick={handleLogout}
            className="text-sm text-gray-500 hover:text-red-600 ml-2"
          >
            ログアウト
          </button>
        </nav>
      </div>
    </header>
  );
}
