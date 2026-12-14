import { AuthPage } from "@/components/AuthPage";
import { getSafeNextPath } from "@/lib/auth-urls";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    next?: string;
    auth_error?: string;
    auth_error_description?: string;
    error?: string;
    error_code?: string;
    error_description?: string;
    password_updated?: string;
  }>;
}) {
  const params = await searchParams;
  const callbackErrorMessage = (
    params.auth_error_description ||
    params.error_description ||
    params.error_code ||
    params.error
  )
    ?.trim()
    .slice(0, 240);

  return (
    <AuthPage
      mode="login"
      nextPath={getSafeNextPath(params.next)}
      initialNotice={params.password_updated === "1" ? "passwordUpdated" : undefined}
      showCallbackError={params.auth_error === "1" || Boolean(callbackErrorMessage)}
      callbackErrorMessage={callbackErrorMessage}
    />
  );
}
