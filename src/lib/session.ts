// src/lib/session.ts
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

// 在 API 路由里取当前登录用户;未登录返回 null。
export async function getCurrentUserId(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  return session?.user?.id ?? null;
}
