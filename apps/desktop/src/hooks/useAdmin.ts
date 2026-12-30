import type { StudioClient } from "../lib/supabase";
import { useEffect, useEffectEvent, useState } from "react";
import type { Session } from "@supabase/supabase-js";

export type AdminStatus = "checking" | "admin" | "denied";

const MISSING_SETUP_FUNCTIONS =
  "The studio's setup functions are missing from your Supabase project, so it can't offer to create the admin account. Run the latest supabase/schema.sql in the Supabase SQL Editor, then reopen the studio.";

interface Callbacks {
  /** The signed-in account isn't the admin; it has been signed out again. */
  onDenied: (message: string) => void;
  /** The account is the admin. `created` is true when it just claimed the role (first-time setup). */
  onAdmin: (created: boolean) => void;
}

/**
 * Only the single admin may use the studio. If no admin exists yet, the signed-in account claims
 * the role (first-time setup). Anyone else is signed out again.
 */
export function useAdmin(client: StudioClient | null, session: Session | null, callbacks: Callbacks) {
  // null = not known yet. false = first-time setup: the studio asks the user to create the admin account.
  const [existsState, setExistsState] = useState<{
    client: StudioClient;
    exists: boolean;
    setupError: string;
  } | null>(null);
  const [statusState, setStatusState] = useState<{ userId: string; status: AdminStatus } | null>(null);

  const current = client !== null && existsState?.client === client ? existsState : null;
  const adminExists = current ? current.exists : null;
  // Kept separate from sign-in errors so a failed sign-in doesn't hide it.
  const setupError = current?.setupError ?? "";

  function setAdminExists(exists: boolean) {
    if (!client) return;
    setExistsState((prev) => ({
      client,
      exists,
      setupError: prev?.client === client ? prev.setupError : "",
    }));
  }

  // Find out whether the admin account has been created yet (first-time setup).
  useEffect(() => {
    if (!client) return;
    let cancelled = false;
    client.rpc("admin_exists").then(({ data, error }) => {
      if (cancelled) return;
      // Can't tell: fall back to the sign-in screen and say why.
      if (error) setExistsState({ client, exists: true, setupError: MISSING_SETUP_FUNCTIONS });
      else setExistsState({ client, exists: data === true, setupError: "" });
    });
    return () => {
      cancelled = true;
    };
  }, [client]);

  const userId = session?.user.id;
  const signInProvider = session?.user.app_metadata?.provider;

  const handleClaim = useEffectEvent(async (claimed: boolean, errorMessage: string | null) => {
    if (!client || !userId) return;
    if (errorMessage !== null || !claimed) {
      setStatusState({ userId, status: "denied" });
      callbacks.onDenied(
        errorMessage !== null
          ? `Couldn't verify admin access: ${errorMessage}. Make sure supabase/schema.sql has been run.`
          : signInProvider === "github"
            ? "This GitHub account isn't linked to the studio admin. Sign in with email and password, then use \"Link GitHub\"."
            : "This account isn't the studio admin. Only the user in public.admins can sign in.",
      );
      await client.auth.signOut();
      return;
    }
    callbacks.onAdmin(adminExists === false);
    setAdminExists(true);
    setStatusState({ userId, status: "admin" });
  });

  useEffect(() => {
    if (!client || !userId) return;
    let cancelled = false;
    client.rpc("claim_admin").then(({ data, error }) => {
      if (!cancelled) handleClaim(data === true, error ? error.message : null);
    });
    return () => {
      cancelled = true;
    };
  }, [client, userId]);

  const adminStatus: AdminStatus =
    userId && statusState?.userId === userId ? statusState.status : "checking";

  return { adminStatus, adminExists, setAdminExists, setupError };
}
