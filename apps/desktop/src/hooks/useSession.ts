import type { StudioClient } from "../lib/supabase";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";

/**
 * The Supabase session of `client`. Supabase persists it (with its refresh token) in
 * localStorage, so a restart keeps the user signed in. `authReady` is false until the saved
 * session (if any) has been read, so the sign-in screen doesn't flash on launch.
 */
export function useSession(client: StudioClient | null) {
  // Tagged with its client, so switching projects never shows the old project's session.
  const [state, setState] = useState<{ client: StudioClient; session: Session | null } | null>(null);

  useEffect(() => {
    if (!client) return;
    let active = true;
    client.auth.getSession().then(({ data }) => {
      if (active) setState({ client, session: data.session });
    });
    const { data: listener } = client.auth.onAuthStateChange((_event, next) => {
      if (active) setState({ client, session: next });
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [client]);

  const authReady = client !== null && state?.client === client;
  return { session: authReady ? state.session : null, authReady };
}
