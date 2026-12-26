import { ResetAccountForm } from "@/components/authentication/reset-account-form";
export const metadata = { title: "Reset account", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export default async function ResetAccountPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return <ResetAccountForm token={token ?? ""}/>;
}
