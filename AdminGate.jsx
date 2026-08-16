import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";
import AdminLogin from "./AdminLogin";
import AdminApp from "./AdminApp";

export default function AdminGate() {
  const [session, setSession] = useState(undefined); // undefined = loading, null = no session

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => listener.subscription.unsubscribe();
  }, []);

  if (session === undefined) return <div className="min-h-screen bg-bg flex items-center justify-center text-mute text-sm">Caricamento...</div>;
  if (!session) return <AdminLogin />;
  return <AdminApp session={session} />;
}
