import { useCallback, useEffect, useState, type ReactNode } from "react";
import { apiRequest } from "@/lib/experience-api";
import {
  AUTH_EVENT,
  clearToken,
  getToken,
  type AuthRole,
} from "@/lib/auth-token";

const verifyPath: Record<AuthRole, string> = {
  admin: "auth/admin/me",
  partner: "partner/me",
  member: "community/experiences/auth/otp/me",
};

function toLogin(role: AuthRole) {
  const redirect = encodeURIComponent(
    window.location.pathname + window.location.search,
  );
  window.location.replace(`/login?redirect=${redirect}`);
}

// Renders nothing from the protected page until the server has accepted the signed-in token.
export function RequireAuth({
  role,
  children,
}: {
  role: AuthRole;
  children: ReactNode;
}) {
  const [allowed, setAllowed] = useState(false);
  const [retryError, setRetryError] = useState("");

  const verify = useCallback(async () => {
    if (!getToken(role)) return toLogin(role);
    setRetryError("");
    try {
      const { data } = await apiRequest<{
        mustChangePassword?: boolean;
        partner?: { mustChangePassword?: boolean };
      }>(verifyPath[role]);
      if (data.mustChangePassword || data.partner?.mustChangePassword) {
        window.location.replace(`/change-password?role=${role}`);
        return;
      }
      setAllowed(true);
    } catch (err) {
      const status = (err as { status?: number } | null)?.status;
      if (status === 401 || status === 403 || !getToken(role)) {
        clearToken(role);
        toLogin(role);
        return;
      }
      setRetryError(
        status === 429
          ? "Too many requests right now. Please wait a moment and retry."
          : "We could not verify your session right now. Please try again.",
      );
    }
  }, [role]);

  useEffect(() => {
    void verify();
    const onChange = () => {
      if (!getToken(role)) {
        setAllowed(false);
        toLogin(role);
      }
    };
    window.addEventListener(AUTH_EVENT, onChange);
    return () => window.removeEventListener(AUTH_EVENT, onChange);
  }, [role, verify]);

  if (!allowed) {
    if (retryError) {
      return (
        <main className="auth-gate" role="alert">
          <p>{retryError}</p>
          <button type="button" onClick={() => void verify()}>
            Retry
          </button>
        </main>
      );
    }
    return (
      <main className="auth-gate" role="status">
        Checking your sign-in…
      </main>
    );
  }
  return <>{children}</>;
}
