// src/lib/auth.ts
import type { NextAuthOptions } from "next-auth";
import GitHubProvider from "next-auth/providers/github";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    GitHubProvider({
      clientId: process.env.GITHUB_ID!,
      clientSecret: process.env.GITHUB_SECRET!,
    }),
  ],
  session: { strategy: "database" },
  pages: {
    signIn: "/", // 落地页即登录页
  },
  callbacks: {
    async session({ session, user }) {
      // 把 user.id 暴露到 session,API 层据此隔离用户数据
      if (session.user) session.user.id = user.id;
      return session;
    },
  },
};
