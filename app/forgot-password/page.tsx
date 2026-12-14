import { AuthPage } from "@/components/AuthPage";
import { getSafeNextPath } from "@/lib/auth-urls";

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  return <AuthPage mode="forgot" nextPath={getSafeNextPath(params.next)} />;
}
