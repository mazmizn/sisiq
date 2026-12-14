import { AuthPage } from "@/components/AuthPage";
import { getSafeNextPath } from "@/lib/auth-urls";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  return <AuthPage mode="register" nextPath={getSafeNextPath(params.next)} />;
}
