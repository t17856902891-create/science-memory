// src/app/(app)/layout.tsx
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import AppNav from "@/components/AppNav";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/");

  return (
    <div className="min-h-dvh">
      <AppNav userName={session.user.name ?? session.user.email ?? "你"} />
      <main className="mx-auto max-w-3xl px-5 pb-24 pt-6">{children}</main>
    </div>
  );
}
