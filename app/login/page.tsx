import { AuthPage } from "@/components/AuthPage";
import { getSafeNextPath } from "@/lib/auth-urls";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    next?: string;
    auth_error?: string;
    password_updated?: string;
  }>;
}) {
  const params = await searchParams;
  return (
    <AuthPage
      mode="login"
      nextPath={getSafeNextPath(params.next)}
      initialNotice={params.password_updated === "1" ? "passwordUpdated" : undefined}
      showCallbackError={params.auth_error === "1"}
    />
  );
}
