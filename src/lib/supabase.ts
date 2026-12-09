import { createClient, SupabaseClient } from "@supabase/supabase-js";

// P0-1 Security: Strictly read from environment variables to prevent client-side database hijacking
export const getSupabaseConfig = (): { url: string; anonKey: string } => {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL || "").trim();
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || "").trim();

  return {
    url: envUrl,
    anonKey: envKey,
  };
};

export const resetSupabaseClient = () => {
  supabaseInstance = null;
  cachedUrl = "";
  cachedKey = "";
};

export const saveSupabaseConfig = (_url: string, _anonKey: string) => {
  // Deprecated: LocalStorage configuration override disabled for security (P0-1 audit)
  resetSupabaseClient();
};

let supabaseInstance: SupabaseClient | null = null;
let cachedUrl = "";
let cachedKey = "";

export const getSupabaseClient = (): SupabaseClient | null => {
  const { url, anonKey } = getSupabaseConfig();

  if (!url || !anonKey) {
    return null;
  }

  // Validate URL format
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    return null;
  }

  try {
    // If config has changed or instance doesn't exist, instantiate fresh client
    if (!supabaseInstance || cachedUrl !== url || cachedKey !== anonKey) {
      supabaseInstance = createClient(url, anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
        },
        realtime: {
          params: {
            eventsPerSecond: 10,
          },
        },
      });
      cachedUrl = url;
      cachedKey = anonKey;
    }
    return supabaseInstance;
  } catch (error) {
    console.error("[Supabase] Failed to initialize client:", error);
    return null;
  }
};

export const isSupabaseConfigured = (): boolean => {
  const { url, anonKey } = getSupabaseConfig();
  return Boolean(url && anonKey && (url.startsWith("http://") || url.startsWith("https://")));
};

export const testSupabaseConnection = async (): Promise<{ success: boolean; message: string }> => {
  const client = getSupabaseClient();
  if (!client) {
    return {
      success: false,
      message: "Database client is not configured in this environment.",
    };
  }

  try {
    const { error } = await client.from("projects").select("id").limit(1);
    if (error) {
      if (import.meta.env.DEV) {
        console.warn("[Supabase] Connectivity check returned error:", error);
      }
      if (error.code === "42P01" || error.message?.includes("does not exist")) {
        return {
          success: true,
          message: "Supabase endpoint reachable. Initial schema setup may still be pending.",
        };
      }
      return {
        success: false,
        message: "Unable to verify database connectivity. Check environment credentials and access permissions.",
      };
    }
    return {
      success: true,
      message: "Supabase connection active and verified.",
    };
  } catch (err: unknown) {
    if (import.meta.env.DEV) {
      console.warn("[Supabase] Connectivity check exception:", err);
    }
    return {
      success: false,
      message: "Failed to reach Supabase server. Check your network and URL configuration.",
    };
  }
};
