import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Shield } from "lucide-react";
import { supabase } from "./supabaseClient";
import { setHomeIcon } from "./icon";
import iconAdmin from "./icon-admin.png";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errore, setErrore] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => { setHomeIcon(iconAdmin); }, []);

  const login = async (e) => {
    e.preventDefault();
    setErrore("");
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) { setErrore("Email o password non corretti"); return; }
    navigate("/admin");
  };

  return (
    <div className="min-h-screen bg-bg text-ink flex flex-col items-center justify-center px-6">
      <Shield size={32} className="text-redcda mb-3" />
      <h1 className="font-display font-bold text-xl uppercase tracking-wide mb-1">Accesso admin</h1>
      <p className="text-mute text-sm mb-8">Multe Castel 26/27</p>

      <form onSubmit={login} className="w-full max-w-xs space-y-3">
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email"
          className="w-full rounded-lg px-4 py-3 text-sm bg-surface border border-line text-ink" />
        <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password"
          className="w-full rounded-lg px-4 py-3 text-sm bg-surface border border-line text-ink" />
        {errore && <p className="text-xs text-redcda">{errore}</p>}
        <button type="submit" disabled={loading} className="w-full rounded-lg py-3 font-display font-bold text-sm uppercase tracking-wide" style={{ background: "#C8112B", color: "#FFFFFF" }}>
          {loading ? "Accesso..." : "Entra"}
        </button>
        <button type="button" onClick={() => navigate("/")} className="w-full text-center text-xs text-mute pt-2">
          Torna alla vista giocatore
        </button>
      </form>
    </div>
  );
}
