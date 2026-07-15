import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type Profile = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  bio: string;
  college: string;
  degree: string;
  department: string;
  year: string;
  skills: string[];
  portfolio: {
    github?: string;
    linkedin?: string;
    website?: string;
    email?: string;
    custom?: { label: string; url: string }[];
  };
  credits: number;
  reputation: number;
};

type AuthContextValue = {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  signInAsGuest: (email?: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const MOCK_PROFILE: Profile = {
  id: "demo-guest-id",
  full_name: "Demo Guest",
  avatar_url: null,
  bio: "Passionate developer exploring student projects.",
  college: "SkillBridge Academy",
  degree: "B.Tech",
  department: "Computer Science",
  year: "3rd Year",
  skills: ["React", "TypeScript", "Tailwind CSS"],
  portfolio: {
    github: "https://github.com",
    linkedin: "https://linkedin.com"
  },
  credits: 500,
  reputation: 95
};

const MOCK_SESSION = (email: string = "guest@demo.com"): Session => ({
  access_token: "mock-token",
  token_type: "bearer",
  expires_in: 3600,
  refresh_token: "mock-refresh-token",
  user: {
    id: "demo-guest-id",
    aud: "authenticated",
    role: "authenticated",
    email: email,
    email_confirmed_at: new Date().toISOString(),
    phone: "",
    confirmed_at: new Date().toISOString(),
    last_sign_in_at: new Date().toISOString(),
    app_metadata: {},
    user_metadata: {
      full_name: "Demo Guest"
    },
    identities: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
});

async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
  if (error) {
    console.error("[auth] fetchProfile", error);
    return null;
  }
  return (data as Profile) ?? null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = async (userId: string | undefined) => {
    if (!userId) {
      setProfile(null);
      return;
    }
    const p = await fetchProfile(userId);
    setProfile(p);
  };

  useEffect(() => {
    let mounted = true;

    // Check localStorage first for guest session
    const guestSessionStr = typeof window !== 'undefined' ? localStorage.getItem("sb_guest_session") : null;
    const guestProfileStr = typeof window !== 'undefined' ? localStorage.getItem("sb_guest_profile") : null;
    if (guestSessionStr && guestProfileStr) {
      try {
        setSession(JSON.parse(guestSessionStr));
        setProfile(JSON.parse(guestProfileStr));
        setLoading(false);
      } catch (e) {
        console.error("Error parsing guest session", e);
      }
    }

    // Listener first
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!mounted) return;
      if (newSession) {
        setSession(newSession);
        // Defer profile fetch to avoid deadlocks in the callback
        setTimeout(() => {
          if (mounted) void loadProfile(newSession?.user.id);
        }, 0);
      }
    });

    // Initial session (only if no guest session)
    if (!guestSessionStr) {
      supabase.auth.getSession().then(async ({ data }) => {
        if (!mounted) return;
        if (data.session) {
          setSession(data.session);
          await loadProfile(data.session?.user.id);
        }
        setLoading(false);
      });
    }

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signInAsGuest = async (userEmail?: string) => {
    const email = userEmail || "guest@demo.com";
    const name = email.split("@")[0];
    const formattedName = name.charAt(0).toUpperCase() + name.slice(1);
    const guestProfile: Profile = {
      ...MOCK_PROFILE,
      full_name: `${formattedName} (Guest)`,
      portfolio: {
        ...MOCK_PROFILE.portfolio,
        email: email
      }
    };
    const guestSession = MOCK_SESSION(email);

    localStorage.setItem("sb_guest_session", JSON.stringify(guestSession));
    localStorage.setItem("sb_guest_profile", JSON.stringify(guestProfile));

    setSession(guestSession);
    setProfile(guestProfile);
  };

  const value: AuthContextValue = {
    user: session?.user ?? null,
    session,
    profile,
    loading,
    refreshProfile: async () => {
      if (session?.user.id && session.user.id !== "demo-guest-id") {
        await loadProfile(session.user.id);
      }
    },
    signOut: async () => {
      localStorage.removeItem("sb_guest_session");
      localStorage.removeItem("sb_guest_profile");
      setSession(null);
      setProfile(null);
      try {
        await supabase.auth.signOut();
      } catch (e) {
        console.error("Supabase signout failed", e);
      }
    },
    signInAsGuest
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export function initialsOf(name: string | null | undefined): string {
  if (!name) return "?";
  return name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function avatarColorFor(id: string): string {
  const palette = [
    "from-blue-500 to-indigo-600",
    "from-emerald-500 to-teal-600",
    "from-amber-500 to-orange-600",
    "from-rose-500 to-pink-600",
    "from-violet-500 to-purple-600",
    "from-cyan-500 to-blue-600",
    "from-fuchsia-500 to-pink-600",
    "from-lime-500 to-emerald-600",
  ];
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return palette[h % palette.length];
}
