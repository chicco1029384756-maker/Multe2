import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Shield, Users, ChevronRight, ExternalLink, LogOut } from "lucide-react";
import { getGiocatori, getMulte, getImpostazione } from "./data";
import { Pill, SectionTitle, StatCard, cardTone } from "./ui";
import { setHomeIcon } from "./icon";
import iconPlayer from "./icon-player.png";

export default function PlayerView() {
  const navigate = useNavigate();
  const [player, setPlayer] = useState(null);
  const [multe, setMulte] = useState([]);
  const [paypalLink, setPaypalLink] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [loading, setLoading] = useState(true);

  const giocatoreId = localStorage.getItem("giocatore_id");

  useEffect(() => {
    setHomeIcon(iconPlayer);
    if (!giocatoreId) { navigate("/"); return; }
    (async () => {
      const [giocatori, tutteLeMulte, link] = await Promise.all([getGiocatori(), getMulte(), getImpostazione("paypal_link")]);
      const me = giocatori.find((g) => g.id === giocatoreId);
      if (!me) { localStorage.removeItem("giocatore_id"); navigate("/"); return; }
      setPlayer(me);
      setMulte(tutteLeMulte);
      setPaypalLink(link);
      setLoading(false);
    })();
  }, [giocatoreId, navigate]);

  if (loading) return <div className="min-h-screen bg-bg flex items-center justify-center text-mute text-sm">Caricamento...</div>;

  const myFines = multe.filter((m) => m.giocatore_id === giocatoreId);
  const totalPending = myFines.filter((m) => m.stato === "sospeso").reduce((s, m) => s + Number(m.importo), 0);
  const raccoltoTotale = multe.filter((m) => m.stato === "pagato").reduce((s, m) => s + Number(m.importo), 0);
  const daPagareTotale = multe.filter((m) => m.stato === "sospeso").reduce((s, m) => s + Number(m.importo), 0);

  const logout = () => {
    localStorage.removeItem("giocatore_id");
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-bg text-ink pb-10">
      <div className="sticky top-0 z-20 border-b border-line bg-bg/95 backdrop-blur">
        <div className="max-w-md mx-auto px-4 pt-4 pb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield size={18} className="text-redcda" />
            <div>
              <div className="font-display font-bold text-base leading-none">Multe Castel 26/27</div>
              <div className="text-[11px] text-mute">{player?.nome}</div>
            </div>
          </div>
          <button onClick={() => setLoggingOut(true)}><LogOut size={18} className="text-mute" /></button>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 pt-5 space-y-6">
        <div className="rounded-2xl p-5 border border-line" style={{ background: "linear-gradient(135deg, #161616, #1D1D1D)" }}>
          {totalPending > 0 ? (
            <>
              <div className="text-xs text-mute mb-1">Ciao {player?.nome?.split(" ")[0]}, devi versare in cassa:</div>
              <div className="font-mono text-4xl font-bold text-redcda">{totalPending}€</div>
            </>
          ) : (
            <>
              <div className="text-xs text-mute mb-1">Ciao {player?.nome?.split(" ")[0]}</div>
              <div className="font-display font-bold text-xl">Sei in pari, nulla da versare 🎉</div>
            </>
          )}
          {paypalLink && totalPending > 0 && (
            <a href={paypalLink} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-display font-bold" style={{ background: "#C8112B", color: "#FFFFFF" }}>
              Vai al pagamento <ExternalLink size={14} />
            </a>
          )}
        </div>

        <div>
          <SectionTitle icon={Users}>Cassa squadra</SectionTitle>
          <div className="grid grid-cols-2 gap-3">
            <StatCard label="Saldo totale raccolto" value={raccoltoTotale} />
            <StatCard label="Saldo Totale da raccogliere" value={daPagareTotale} tone="red" />
          </div>
        </div>

        <div>
          <SectionTitle icon={Shield}>Le tue multe</SectionTitle>
          <div className="space-y-2">
            {myFines.map((m) => {
              const open = expandedId === m.id;
              return (
                <div key={m.id} className="rounded-xl overflow-hidden bg-surface border border-line">
                  <button onClick={() => setExpandedId(open ? null : m.id)} className="w-full flex items-center gap-3 p-3 text-left">
                    <div className="w-2.5 h-4 rounded-sm shrink-0" style={{ background: cardTone(m.stato) }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium">{m.motivo}</div>
                      <div className="flex items-center gap-1.5">
                        <Pill tone={m.stato === "pagato" ? "white" : "line"}>{m.stato === "pagato" ? "Pagata" : "Da pagare"}</Pill>
                        <Pill tone="line">{m.tipo === "cena" ? "Cena" : "Multa"}</Pill>
                      </div>
                    </div>
                    <div className="font-mono text-sm font-bold">€{m.importo}</div>
                    {m.descrizione && <ChevronRight size={16} className="text-mute" style={{ transform: open ? "rotate(90deg)" : "none" }} />}
                  </button>
                  {open && m.descrizione && (
                    <div className="px-3 pb-3 border-t border-line">
                      <div className="text-xs text-mute pt-2">{m.descrizione}</div>
                    </div>
                  )}
                </div>
              );
            })}
            {myFines.length === 0 && <div className="text-sm text-center py-6 text-mute">Nessuna multa. Bravo.</div>}
          </div>
        </div>

        <div className="rounded-xl p-4 bg-surface border border-line">
          <p className="text-xs">Le multe vengono raccolte l'ultimo giovedì di ogni mese. In caso di mancato pagamento l'importo subisce un aumento del 50%.</p>
          <p className="text-xs mt-2">Il FISCO è autorizzato ad aggiungere multe durante il corso della stagione. Per dubbi o spiegazioni chiedere sul gruppo.</p>
          <p className="text-[11px] mt-2 text-mute">Il FISCO è composto da: Saletti, Frinzi L., Rodighieri</p>
        </div>
      </div>

      {loggingOut && (
        <div className="fixed inset-0 z-30 flex items-center justify-center px-6" style={{ background: "rgba(0,0,0,0.7)" }} onClick={() => setLoggingOut(false)}>
          <div className="w-full max-w-xs rounded-xl p-5 bg-surface border border-line" onClick={(e) => e.stopPropagation()}>
            <p className="text-sm mb-5">Sei sicuro di voler uscire?</p>
            <div className="flex gap-2">
              <button onClick={() => setLoggingOut(false)} className="flex-1 rounded-lg py-2.5 text-sm bg-surface2 border border-line">Annulla</button>
              <button onClick={logout} className="flex-1 rounded-lg py-2.5 text-sm font-display font-bold" style={{ background: "#C8112B", color: "#FFFFFF" }}>Esci</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
