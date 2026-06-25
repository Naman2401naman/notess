import { AppNav } from "@/components/app/app-nav";
import { requireUser } from "@/lib/auth/session";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

  return (
    <div className="min-h-screen md:flex">
      <AppNav userName={user.name} />
      <main className="flex-1 px-5 py-6 md:px-8 lg:px-10">{children}</main>
    </div>
  );
}
