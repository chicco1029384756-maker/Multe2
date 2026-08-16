import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Shield } from "lucide-react";
import { getGiocatori } from "./data";
import { setHomeIcon } from "./icon";
import iconPlayer from "./icon-player.png";

export default function PlayerWelcome() {
  const [giocatori, setGiocatori] = useState([]);
  const [selected, setSelected] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    setHomeIcon(iconPlayer);
    getGiocatori().then((g) => { setGiocatori(g); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  const entra = () => {
    localStorage.setItem("giocatore_id", selected);
    navigate("/giocatore");
  };

  const nomeSelezionato = giocatori.find((g) => g.id === selected)?.nome;

  return (
    <div className="min-h-screen bg-bg text-ink flex flex-col items-center justify-center px-6">
      <Shield size={32} className="text-redcda mb-3" />
      <h1 className="font-display font-bold text-2xl uppercase tracking-wide mb-1">Multe Castel 26/27</h1>
      <p className="text-mute text-sm mb-8">Benvenuto, entra come:</p>

      {loading ? (
        <p className="text-mute text-sm">Caricamento...</p>
      ) : (
        <div className="w-full max-w-xs space-y-4">
          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            className="w-full rounded-lg px-4 py-3 text-sm bg-surface border border-line text-ink"
          >
            <option value="">Seleziona il tuo nome...</option>
            {giocatori.map((g) => <option key={g.id} value={g.id}>{g.nome}</option>)}
          </select>

          <button
            disabled={!selected}
            onClick={() => setConfirming(true)}
            className="w-full rounded-lg py-3 font-display font-bold text-sm uppercase tracking-wide"
            style={{ background: selected ? "#C8112B" : "#2A2A2A", color: selected ? "#FFFFFF" : "#8A8A8A" }}
          >
            Continua
          </button>

          <button onClick={() => navigate("/admin")} className="w-full text-center text-xs text-mute pt-2">
            Admin
          </button>
        </div>
      )}

      {confirming && (
        <div className="fixed inset-0 z-30 flex items-center justify-center px-6" style={{ background: "rgba(0,0,0,0.7)" }} onClick={() => setConfirming(false)}>
          <div className="w-full max-w-xs rounded-xl p-5 bg-surface border border-line" onClick={(e) => e.stopPropagation()}>
            <p className="text-sm mb-5">Confermi di voler entrare come <strong>{nomeSelezionato}</strong>?</p>
            <div className="flex gap-2">
              <button onClick={() => setConfirming(false)} className="flex-1 rounded-lg py-2.5 text-sm bg-surface2 text-ink border border-line">Annulla</button>
              <button onClick={entra} className="flex-1 rounded-lg py-2.5 text-sm font-display font-bold" style={{ background: "#C8112B", color: "#FFFFFF" }}>Conferma</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
