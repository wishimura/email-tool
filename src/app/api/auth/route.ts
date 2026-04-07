import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signToken } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: "メールアドレスとパスワードを入力してください" }, { status: 400 });
    }

    let user;
    try {
      user = await prisma.user.findUnique({ where: { email } });
    } catch (dbErr) {
      console.error("[Auth] DB error:", dbErr);
      return NextResponse.json({ error: "データベース接続エラー" }, { status: 500 });
    }

    if (!user) {
      return NextResponse.json({ error: "認証に失敗しました" }, { status: 401 });
    }

    let valid;
    try {
      valid = await bcrypt.compare(password, user.password);
    } catch (bcryptErr) {
      console.error("[Auth] bcrypt error:", bcryptErr);
      return NextResponse.json({ error: "認証処理エラー" }, { status: 500 });
    }

    if (!valid) {
      return NextResponse.json({ error: "認証に失敗しました" }, { status: 401 });
    }

    const token = signToken(user.id);
    const res = NextResponse.json({ success: true });
    res.cookies.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    return res;
  } catch (err) {
    console.error("[Auth] Unexpected error:", err);
    return NextResponse.json({ error: "サーバーエラー" }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ success: true });
  res.cookies.set("token", "", { maxAge: 0, path: "/" });
  return res;
}
