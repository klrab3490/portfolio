import { useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { createDesktopSupabaseClient, getSavedSupabaseConfig } from "./lib/supabase";
import { useSession } from "./hooks/useSession";
import { useAdmin } from "./hooks/useAdmin";
import { projectsKey } from "./hooks/useProjects";
import ConnectScreen from "./screens/ConnectScreen";
import SignInScreen from "./screens/SignInScreen";
import ProjectsScreen from "./screens/ProjectsScreen";
import UpdateBanner from "./components/UpdateBanner";

interface Connection {
  client: SupabaseClient | null;
  url: string;
}

export default function App() {
  return (
    <>
      <Screens />
      <UpdateBanner />
    </>
  );
}

function Screens() {
  const queryClient = useQueryClient();
  const [connection, setConnection] = useState<Connection>(() => {
    const config = getSavedSupabaseConfig();
    return { client: createDesktopSupabaseClient(config.url, config.key), url: config.url.trim() };
  });
  const { client } = connection;
  const [showConfig, setShowConfig] = useState(() => {
    const config = getSavedSupabaseConfig();
    return !config.url || !config.key;
  });

  // Errors from signing in and from the admin check share the sign-in form's error line.
  const [authError, setAuthError] = useState("");
  // Shown on the projects screen.
  const [notice, setNotice] = useState("");

  const { session, authReady } = useSession(client);
  const { adminStatus, adminExists, setAdminExists, setupError } = useAdmin(client, session, {
    onDenied: setAuthError,
    onAdmin: (created) => {
      if (created) {
        setNotice(
          "Admin account created. Now turn off \"Allow new users to sign up\" in Supabase (Authentication → Sign In / Providers)."
        );
      }
    },
  });

  async function handleSignOut() {
    if (!client) return;
    await client.auth.signOut();
    queryClient.removeQueries({ queryKey: projectsKey });
    setAuthError("");
    setNotice("");
  }

  if (showConfig || !client) {
    return (
      <ConnectScreen
        onCancel={client ? () => setShowConfig(false) : undefined}
        onConnected={(nextClient, url) => {
          setConnection({ client: nextClient, url });
          setAuthError("");
          setShowConfig(false);
          setNotice("Supabase connection saved.");
        }}
      />
    );
  }

  if (!authReady || (session && adminStatus === "checking") || (!session && adminExists === null)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-100">
        <div className="flex items-center gap-2 text-sm text-stone-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          {session ? "Checking admin access…" : "Loading…"}
        </div>
      </div>
    );
  }

  if (!session || adminStatus !== "admin") {
    return (
      <SignInScreen
        client={client}
        adminExists={session ? true : adminExists !== false}
        setAdminExists={setAdminExists}
        setupError={setupError}
        authError={authError}
        setAuthError={setAuthError}
        onOpenSettings={() => setShowConfig(true)}
      />
    );
  }

  return (
    <ProjectsScreen
      client={client}
      scope={connection.url}
      session={session}
      notice={notice}
      setNotice={setNotice}
      onOpenSettings={() => setShowConfig(true)}
      onSignOut={handleSignOut}
    />
  );
}
