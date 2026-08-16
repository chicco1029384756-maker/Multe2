import { useEffect, useState } from "react";
import {
  Shield, Plus, Users, Utensils, Wallet, Settings, X, ChevronRight, Check,
  ExternalLink, CircleUser, Menu, Home, ClipboardList, Search, Trash2, Calendar,
  Copy, Bell, LogOut,
} from "lucide-react";
import { supabase } from "./supabaseClient";
import { setHomeIcon } from "./icon";
import iconAdmin from "./icon-admin.png";
import { Pill, SectionTitle, StatCard, cardTone, isScaduta } from "./ui";
import {
  getGiocatori, addGiocatore, getRegolamento, addRegolamentoItem as dbAddRegolamento,
  updateRegolamentoImporto as dbUpdateRegolamento, deleteRegolamentoItem as dbDeleteRegolamento,
  getMulte, assegnaMulta, segnaPagata, getCene, salvaCena, getContributi,
  aggiungiContributoCassa as dbAggiungiContributoCassa, applicaSaldo as dbApplicaSaldo,
  getImpostazione, setImpostazione,
} from "./data";

const NAV = [
  { id: "home", label: "Home", icon: Home },
  { id: "assegnate", label: "Multe assegnate", icon: Shield },
  { id: "pagamenti", label: "Pagamenti in sospeso", icon: Wallet },
  { id: "cene", label: "Cene", icon: Utensils },
  { id: "contributi", label: "Contributi", icon: Wallet },
  { id: "regolamento", label: "Elenco multe", icon: ClipboardList },
  { id: "giocatore", label: "Riepilogo giocatore", icon: Search },
  { id: "impostazioni", label: "Impostazioni", icon: Settings },
];

export default function AdminApp({ session }) {
  const [adminSection, setAdminSection] = useState("home");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [adminNome, setAdminNome] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  const [giocatori, setGiocatori] = useState([]);
  const [regolamento, setRegolamento] = useState([]);
  const [multe, setMulte] = useState([]);
  const [cene, setCene] = useState([]);
  const [contributi, setContributi] = useState([]);
  const [paypalLink, setPaypalLinkState] = useState("");

  const [nuovoGiocatore, setNuovoGiocatore] = useState("");
  const [selectedPlayers, setSelectedPlayers] = useState([]);
  const [motivoSel, setMotivoSel] = useState("");
  const [importoCustom, setImportoCustom] = useState(0);
  const [descrizione, setDescrizione] = useState("");
  const [showAssign, setShowAssign] = useState(false);

  const [payFilter, setPayFilter] = useState("tutti");
  const [giocatoreSel, setGiocatoreSel] = useState(null);
  const [nuovoMotivo, setNuovoMotivo] = useState("");
  const [nuovoImporto, setNuovoImporto] = useState(5);

  const [showCenaForm, setShowCenaForm] = useState(false);
  const [editingCenaId, setEditingCenaId] = useState(null);
  const [cenaData, setCenaData] = useState("");
  const [cenaPrezzo, setCenaPrezzo] = useState(3);
  const [cenaPresenze, setCenaPresenze] = useState({});

  const [showWhatsappModal, setShowWhatsappModal] = useState(false);
  const [whatsappText, setWhatsappText] = useState("");

  const [contribGiocatore, setContribGiocatore] = useState("");
  const [contribImportoSaldo, setContribImportoSaldo] = useState(0);
  const [contribMetodoSaldo, setContribMetodoSaldo] = useState("cash");
  const [contribImportoCassa, setContribImportoCassa] = useState(0);
  const [contribMetodoCassa, setContribMetodoCassa] = useState("cash");
  const [contribNota, setContribNota] = useState("");

  const [toast, setToast] = useState(null);
  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2500); };
  const showError = (e) => showToast(`Errore: ${e.message || "riprova"}`);

  const reload = async () => {
    const [g, r, m, c, co, link] = await Promise.all([
      getGiocatori(), getRegolamento(), getMulte(), getCene(), getContributi(), getImpostazione("paypal_link"),
    ]);
    setGiocatori(g); setRegolamento(r); setMulte(m); setCene(c); setContributi(co); setPaypalLinkState(link);
    if (r.length > 0 && !motivoSel) { setMotivoSel(r[0].id); setImportoCustom(r[0].importo); }
  };

  useEffect(() => {
    setHomeIcon(iconAdmin);
    (async () => {
      const { data } = await supabase.from("admin_profili").select("nome").eq("id", session.user.id).single();
      setAdminNome(data?.nome || session.user.email);
      await reload();
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <div className="min-h-screen bg-bg flex items-center justify-center text-mute text-sm">Caricamento...</div>;

  const regEntry = regolamento.find((r) => r.id === motivoSel) || regolamento[0];

  const togglePlayer = (id) => setSelectedPlayers((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const assignFine = async () => {
    if (selectedPlayers.length === 0) return showToast("Seleziona almeno un giocatore");
    try {
      await assegnaMulta({ giocatoreIds: selectedPlayers, motivo: regEntry.motivo, importo: importoCustom, descrizione });
      await reload();
      showToast(`Multa assegnata a ${selectedPlayers.length} giocator${selectedPlayers.length > 1 ? "i" : "e"}`);
      setSelectedPlayers([]); setDescrizione(""); setShowAssign(false);
    } catch (e) { showError(e); }
  };

  const markPaid = async (id, metodo) => {
    try { await segnaPagata(id, metodo); await reload(); showToast(`Segnata pagata (${metodo === "cash" ? "cash" : "PayPal"})`); }
    catch (e) { showError(e); }
  };

  const totalPending = (pid) => multe.filter((m) => m.giocatore_id === pid && m.stato === "sospeso").reduce((s, m) => s + Number(m.importo), 0);
  const totalPaid = (pid) => multe.filter((m) => m.giocatore_id === pid && m.stato === "pagato").reduce((s, m) => s + Number(m.importo), 0);

  const generaMessaggioWhatsapp = () => {
    const pendenti = giocatori.map((p) => ({ nome: p.nome, tot: totalPending(p.id) })).filter((x) => x.tot > 0);
    if (pendenti.length === 0) return showToast("Nessuno ha multe da pagare");
    setWhatsappText("RECAP MULTE DA SALDARE QUESTA SERA:\n" + pendenti.map((p) => `-${p.nome}: ${p.tot} €`).join("\n"));
    setShowWhatsappModal(true);
  };
  const copiaMessaggioWhatsapp = async () => {
    try { await navigator.clipboard.writeText(whatsappText); showToast("Testo copiato negli appunti"); }
    catch { showToast("Copia il testo manualmente selezionandolo"); }
  };
  const inviaNotificaManuale = () => {
    const pendenti = giocatori.filter((p) => totalPending(p.id) > 0);
    if (pendenti.length === 0) return showToast("Nessuno ha multe da pagare");
    showToast(`Notifica inviata a ${pendenti.length} giocator${pendenti.length > 1 ? "i" : "e"} (richiede l'edge function per l'invio reale)`);
  };

  const aggiungiGiocatoreFn = async () => {
    if (!nuovoGiocatore.trim()) return showToast("Inserisci un nome");
    try { await addGiocatore(nuovoGiocatore.trim()); await reload(); setNuovoGiocatore(""); showToast("Giocatore aggiunto"); }
    catch (e) { showError(e); }
  };

  const aggiungiContributoCassaFn = async () => {
    if (!contribImportoCassa || contribImportoCassa <= 0) return showToast("Inserisci un importo valido");
    try {
      await dbAggiungiContributoCassa({ importo: contribImportoCassa, metodo: contribMetodoCassa, nota: contribNota });
      await reload();
      showToast("Contributo aggiunto alla cassa");
      setContribImportoCassa(0); setContribNota("");
    } catch (e) { showError(e); }
  };

  const applicaSaldoFn = async () => {
    if (!contribGiocatore) return showToast("Seleziona un giocatore");
    if (!contribImportoSaldo || contribImportoSaldo <= 0) return showToast("Inserisci un importo valido");
    try {
      await dbApplicaSaldo({ giocatoreId: contribGiocatore, importo: contribImportoSaldo, metodo: contribMetodoSaldo });
      await reload();
      showToast("Pagamento applicato");
      setContribGiocatore(""); setContribImportoSaldo(0);
    } catch (e) { showError(e); }
  };

  const totaleAssegnato = multe.reduce((s, m) => s + Number(m.importo), 0);
  const raccoltoTotale = multe.filter((m) => m.stato === "pagato").reduce((s, m) => s + Number(m.importo), 0) + contributi.reduce((s, c) => s + Number(c.importo), 0);
  const raccoltoCash = multe.filter((m) => m.stato === "pagato" && m.metodo === "cash").reduce((s, m) => s + Number(m.importo), 0) + contributi.filter((c) => c.metodo === "cash").reduce((s, c) => s + Number(c.importo), 0);
  const raccoltoPaypal = multe.filter((m) => m.stato === "pagato" && m.metodo === "paypal").reduce((s, m) => s + Number(m.importo), 0) + contributi.filter((c) => c.metodo === "paypal").reduce((s, c) => s + Number(c.importo), 0);
  const daPagareTotale = multe.filter((m) => m.stato === "sospeso").reduce((s, m) => s + Number(m.importo), 0);

  const goTo = (section) => { setAdminSection(section); setDrawerOpen(false); };

  const addRegolamentoItem = async () => {
    if (!nuovoMotivo.trim()) return showToast("Inserisci una motivazione");
    try { await dbAddRegolamento(nuovoMotivo.trim(), nuovoImporto); await reload(); setNuovoMotivo(""); setNuovoImporto(5); showToast("Motivazione aggiunta"); }
    catch (e) { showError(e); }
  };
  const updateRegolamentoImportoFn = async (id, val) => {
    try { await dbUpdateRegolamento(id, val); await reload(); } catch (e) { showError(e); }
  };
  const deleteRegolamentoItemFn = async (id) => {
    try { await dbDeleteRegolamento(id); await reload(); showToast("Motivazione rimossa"); } catch (e) { showError(e); }
  };

  const openCenaForm = (existing) => {
    if (existing) {
      setEditingCenaId(existing.id);
      setCenaData(existing.data);
      setCenaPrezzo(existing.prezzo);
      const pres = {};
      multe.filter((m) => m.cena_id === existing.id).forEach((m) => { pres[m.giocatore_id] = { presente: true, metodo: m.metodo || "da_pagare" }; });
      setCenaPresenze(pres);
    } else {
      setEditingCenaId(null);
      setCenaData(new Date().toISOString().slice(0, 10));
      setCenaPrezzo(3);
      setCenaPresenze(Object.fromEntries(giocatori.map((p) => [p.id, { presente: false, metodo: "da_pagare" }])));
    }
    setShowCenaForm(true);
  };
  const closeCenaForm = () => { setShowCenaForm(false); setEditingCenaId(null); };
  const toggleCenaPresente = (pid) => setCenaPresenze((c) => ({ ...c, [pid]: { ...(c[pid] || { metodo: "da_pagare" }), presente: !c[pid]?.presente } }));
  const setCenaMetodoFor = (pid, metodo) => setCenaPresenze((c) => ({ ...c, [pid]: { ...c[pid], metodo } }));

  const saveCena = async () => {
    const presenti = Object.entries(cenaPresenze).filter(([, v]) => v.presente);
    if (presenti.length === 0) return showToast("Segna almeno un presente");
    try {
      await salvaCena({ cenaId: editingCenaId, data: cenaData, prezzo: cenaPrezzo, presenze: cenaPresenze });
      await reload();
      showToast(editingCenaId ? "Cena aggiornata" : "Cena registrata");
      closeCenaForm();
    } catch (e) { showError(e); }
  };

  const filteredForPay = payFilter === "tutti" ? multe : multe.filter((m) => m.giocatore_id === payFilter);

  const salvaPaypalLink = async () => {
    try { await setImpostazione("paypal_link", paypalLink); showToast("Link salvato"); } catch (e) { showError(e); }
  };

  const logout = async () => { await supabase.auth.signOut(); };

  return (
    <div className="min-h-screen w-full bg-bg text-ink">
      <div className="sticky top-0 z-20 border-b border-line bg-bg/95 backdrop-blur">
        <div className="max-w-md mx-auto px-4 pt-4 pb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button onClick={() => setDrawerOpen(true)} className="p-1 -ml-1"><Menu size={20} /></button>
            <Shield size={18} className="text-redcda" />
            <div>
              <div className="font-display font-bold text-base leading-none">Multe Castel 26/27</div>
              <div className="text-[11px] text-mute">Admin · {adminNome}</div>
            </div>
          </div>
          <button onClick={() => setLoggingOut(true)}><LogOut size={18} className="text-mute" /></button>
        </div>
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex" style={{ background: "rgba(0,0,0,0.6)" }} onClick={() => setDrawerOpen(false)}>
          <div className="w-64 h-full p-4 bg-surface border-r border-line" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2"><Shield size={18} className="text-redcda" /><span className="font-display font-bold text-sm">Menu</span></div>
              <button onClick={() => setDrawerOpen(false)}><X size={18} className="text-mute" /></button>
            </div>
            <div className="space-y-1">
              {NAV.map((n) => (
                <button key={n.id} onClick={() => goTo(n.id)} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm"
                  style={{ background: adminSection === n.id ? "rgba(200,17,43,0.15)" : "transparent", color: adminSection === n.id ? "#F5F5F5" : "#F2F0EA" }}>
                  <n.icon size={16} className={adminSection === n.id ? "text-redcda" : "text-mute"} />
                  {n.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="max-w-md mx-auto px-4 pb-28 pt-5">
        {adminSection === "home" && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 gap-3">
              <StatCard label="Totale assegnato" value={totaleAssegnato} />
              <StatCard label="Da pagare" value={daPagareTotale} tone="red" onClick={() => setAdminSection("pagamenti")} />
              <StatCard label="Raccolto cash" value={raccoltoCash} />
              <StatCard label="Raccolto PayPal" value={raccoltoPaypal} />
            </div>
            <div>
              <SectionTitle icon={Shield}>Ultimi movimenti</SectionTitle>
              <div className="space-y-2">
                {multe.slice(0, 6).map((m) => {
                  const player = giocatori.find((p) => p.id === m.giocatore_id);
                  return (
                    <div key={m.id} className="rounded-xl p-3 flex items-center gap-3 bg-surface border border-line">
                      <div className="w-2.5 h-4 rounded-sm shrink-0" style={{ background: cardTone(m.stato) }} />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">{player?.nome}</div>
                        <div className="text-xs flex items-center gap-1.5 text-mute">{m.motivo} <Pill tone="line">{m.tipo === "cena" ? "Cena" : "Multa"}</Pill></div>
                      </div>
                      <div className="font-mono text-sm font-bold">€{m.importo}</div>
                    </div>
                  );
                })}
                {multe.length === 0 && <div className="text-sm text-center py-6 text-mute">Nessun movimento ancora.</div>}
              </div>
            </div>
          </div>
        )}

        {adminSection === "assegnate" && (
          <MulteAssegnateSection {...{ multe, giocatori, generaMessaggioWhatsapp, inviaNotificaManuale, setShowAssign }} />
        )}
        {adminSection === "pagamenti" && (
          <PagamentiSection {...{ giocatori, payFilter, setPayFilter, filteredForPay, markPaid }} />
        )}
        {adminSection === "cene" && (
          <CeneSection {...{ cene, giocatori, showCenaForm, openCenaForm, closeCenaForm, editingCenaId, cenaData, setCenaData, cenaPrezzo, setCenaPrezzo, cenaPresenze, toggleCenaPresente, setCenaMetodoFor, saveCena }} />
        )}
        {adminSection === "contributi" && (
          <ContributiSection {...{ giocatori, totalPending, contributi, contribGiocatore, setContribGiocatore, contribImportoSaldo, setContribImportoSaldo, contribMetodoSaldo, setContribMetodoSaldo, contribImportoCassa, setContribImportoCassa, contribMetodoCassa, setContribMetodoCassa, contribNota, setContribNota, aggiungiContributoCassa: aggiungiContributoCassaFn, applicaSaldo: applicaSaldoFn }} />
        )}
        {adminSection === "regolamento" && (
          <RegolamentoSection {...{ regolamento, nuovoMotivo, setNuovoMotivo, nuovoImporto, setNuovoImporto, addRegolamentoItem, updateRegolamentoImporto: updateRegolamentoImportoFn, deleteRegolamentoItem: deleteRegolamentoItemFn }} />
        )}
        {adminSection === "giocatore" && (
          <GiocatoreSection {...{ giocatori, multe, giocatoreSel, setGiocatoreSel, totalPending, totalPaid, markPaid, nuovoGiocatore, setNuovoGiocatore, aggiungiGiocatore: aggiungiGiocatoreFn }} />
        )}
        {adminSection === "impostazioni" && (
          <div>
            <SectionTitle icon={Settings}>Impostazioni</SectionTitle>
            <div className="rounded-xl p-4 bg-surface border border-line">
              <label className="text-xs text-mute mb-2 block">Link PayPal / colletta</label>
              <div className="flex gap-2">
                <input value={paypalLink} onChange={(e) => setPaypalLinkState(e.target.value)} className="flex-1 rounded-lg px-3 py-2 text-sm bg-surface2 border border-line" />
                <button onClick={salvaPaypalLink} className="px-3 rounded-lg text-xs font-display font-bold" style={{ background: "#C8112B", color: "#FFF" }}>Salva</button>
              </div>
            </div>
          </div>
        )}
      </div>

      {adminSection === "assegnate" && (
        <button onClick={() => setShowAssign(true)}
          className="fixed bottom-6 right-1/2 translate-x-1/2 flex items-center gap-2 rounded-full px-5 py-3 shadow-lg font-display font-bold text-sm"
          style={{ background: "#C8112B", color: "#FFFFFF" }}>
          <Plus size={18} /> Nuova multa
        </button>
      )}

      {showAssign && (
        <div className="fixed inset-0 z-30 flex items-end justify-center" style={{ background: "rgba(0,0,0,0.6)" }} onClick={() => setShowAssign(false)}>
          <div className="w-full max-w-md rounded-t-2xl p-5 max-h-[85vh] overflow-y-auto bg-surface border border-line" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-base">Nuova multa</h3>
              <button onClick={() => setShowAssign(false)}><X size={20} className="text-mute" /></button>
            </div>
            <div className="mb-4">
              <label className="text-xs text-mute mb-2 block">Giocatori ({selectedPlayers.length} selezionati)</label>
              <div className="flex flex-wrap gap-2">
                {giocatori.map((p) => (
                  <button key={p.id} onClick={() => togglePlayer(p.id)} className="text-xs px-3 py-1.5 rounded-full border flex items-center gap-1"
                    style={{ borderColor: selectedPlayers.includes(p.id) ? "#C8112B" : "#2A2A2A", background: selectedPlayers.includes(p.id) ? "rgba(200,17,43,0.15)" : "transparent" }}>
                    {selectedPlayers.includes(p.id) && <Check size={12} />} {p.nome}
                  </button>
                ))}
              </div>
            </div>
            <div className="mb-4">
              <label className="text-xs text-mute mb-2 block">Motivazione</label>
              <select value={motivoSel} onChange={(e) => { setMotivoSel(e.target.value); setImportoCustom(regolamento.find((r) => r.id === e.target.value).importo); }}
                className="w-full rounded-lg px-3 py-2.5 text-sm bg-surface2 border border-line">
                {regolamento.map((r) => <option key={r.id} value={r.id}>{r.motivo} — €{r.importo}</option>)}
              </select>
            </div>
            <div className="mb-4">
              <label className="text-xs text-mute mb-2 block">Importo (€)</label>
              <input type="number" value={importoCustom} onChange={(e) => setImportoCustom(Number(e.target.value))} className="w-full rounded-lg px-3 py-2.5 text-sm font-mono bg-surface2 border border-line text-redcda" />
            </div>
            <div className="mb-5">
              <label className="text-xs text-mute mb-2 block">Descrizione (opzionale)</label>
              <textarea value={descrizione} onChange={(e) => setDescrizione(e.target.value)} rows={2} className="w-full rounded-lg px-3 py-2.5 text-sm bg-surface2 border border-line resize-none" />
            </div>
            <button onClick={assignFine} className="w-full rounded-lg py-3 font-display font-bold text-sm" style={{ background: "#C8112B", color: "#FFF" }}>Conferma assegnazione</button>
          </div>
        </div>
      )}

      {showWhatsappModal && (
        <div className="fixed inset-0 z-30 flex items-end justify-center" style={{ background: "rgba(0,0,0,0.6)" }} onClick={() => setShowWhatsappModal(false)}>
          <div className="w-full max-w-md rounded-t-2xl p-5 bg-surface border border-line" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-base">Messaggio WhatsApp</h3>
              <button onClick={() => setShowWhatsappModal(false)}><X size={20} className="text-mute" /></button>
            </div>
            <textarea readOnly value={whatsappText} rows={7} className="w-full rounded-lg px-3 py-2.5 text-sm bg-surface2 border border-line resize-none mb-4" />
            <button onClick={copiaMessaggioWhatsapp} className="w-full flex items-center justify-center gap-2 rounded-lg py-3 font-display font-bold text-sm" style={{ background: "#C8112B", color: "#FFF" }}>
              <Copy size={16} /> Copia testo
            </button>
          </div>
        </div>
      )}

      {loggingOut && (
        <div className="fixed inset-0 z-30 flex items-center justify-center px-6" style={{ background: "rgba(0,0,0,0.7)" }} onClick={() => setLoggingOut(false)}>
          <div className="w-full max-w-xs rounded-xl p-5 bg-surface border border-line" onClick={(e) => e.stopPropagation()}>
            <p className="text-sm mb-5">Sei sicuro di voler uscire?</p>
            <div className="flex gap-2">
              <button onClick={() => setLoggingOut(false)} className="flex-1 rounded-lg py-2.5 text-sm bg-surface2 border border-line">Annulla</button>
              <button onClick={logout} className="flex-1 rounded-lg py-2.5 text-sm font-display font-bold" style={{ background: "#C8112B", color: "#FFF" }}>Esci</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 px-4 py-2.5 rounded-full text-sm flex items-center gap-2 bg-surface2 border border-line">
          <Check size={14} /> {toast}
        </div>
      )}
    </div>
  );
}

// ---- MULTE ASSEGNATE ----
function MulteAssegnateSection({ multe, giocatori, generaMessaggioWhatsapp, inviaNotificaManuale, setShowAssign }) {
  const soleMulte = multe.filter((m) => m.tipo === "multa");
  const [expandedId, setExpandedId] = useState(null);
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <button onClick={() => setShowAssign(true)} className="w-full flex items-center justify-center gap-2 rounded-xl py-3 font-display font-bold text-sm" style={{ background: "#C8112B", color: "#FFF" }}>
          <Plus size={18} /> Nuova multa
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={generaMessaggioWhatsapp} className="flex items-center justify-center gap-2 rounded-lg py-2.5 font-display font-bold text-xs" style={{ background: "#F5F5F5", color: "#0A0A0A" }}>
            <Copy size={14} /> Messaggio WhatsApp
          </button>
          <button onClick={inviaNotificaManuale} className="flex items-center justify-center gap-2 rounded-lg py-2.5 font-display font-bold text-xs" style={{ background: "#C8112B", color: "#FFF" }}>
            <Bell size={14} /> Notifica manuale
          </button>
        </div>
      </div>
      <div>
        <SectionTitle icon={Shield}>Elenco multe assegnate</SectionTitle>
        <div className="space-y-2">
          {soleMulte.map((m) => {
            const player = giocatori.find((p) => p.id === m.giocatore_id);
            const open = expandedId === m.id;
            return (
              <div key={m.id} className="rounded-xl overflow-hidden bg-surface border border-line">
                <button onClick={() => setExpandedId(open ? null : m.id)} className="w-full flex items-center gap-3 p-3 text-left">
                  <div className="w-2.5 h-4 rounded-sm shrink-0" style={{ background: cardTone(m.stato) }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{player?.nome}</div>
                    <div className="text-xs text-mute">{m.motivo}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-sm font-bold">€{m.importo}</div>
                    <Pill tone={m.stato === "pagato" ? "white" : isScaduta(m) ? "red" : "line"}>{m.stato === "pagato" ? "Pagata" : isScaduta(m) ? "Da pagare oltre tempo limite" : "Da pagare"}</Pill>
                  </div>
                  <ChevronRight size={16} className="text-mute" style={{ transform: open ? "rotate(90deg)" : "none" }} />
                </button>
                {open && m.descrizione && <div className="px-3 pb-3 border-t border-line"><div className="text-xs text-mute pt-2">{m.descrizione}</div></div>}
              </div>
            );
          })}
          {soleMulte.length === 0 && <div className="text-sm text-center py-6 text-mute">Nessuna multa assegnata.</div>}
        </div>
      </div>
    </div>
  );
}

// ---- PAGAMENTI ----
function PagamentiSection({ giocatori, payFilter, setPayFilter, filteredForPay, markPaid }) {
  const [confirming, setConfirming] = useState(null);
  const pendenti = filteredForPay.filter((m) => m.stato === "sospeso");
  const handleClick = (id, metodo) => {
    if (confirming && confirming.id === id && confirming.metodo === metodo) { markPaid(id, metodo); setConfirming(null); }
    else setConfirming({ id, metodo });
  };
  return (
    <div>
      <SectionTitle icon={Wallet}>Pagamenti in sospeso</SectionTitle>
      <select value={payFilter} onChange={(e) => setPayFilter(e.target.value)} className="w-full mb-2 rounded-lg px-3 py-2 text-sm bg-surface2 border border-line">
        <option value="tutti">Tutti i giocatori</option>
        {giocatori.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
      </select>
      <div className="space-y-2">
        {pendenti.map((m) => {
          const player = giocatori.find((p) => p.id === m.giocatore_id);
          const scaduta = isScaduta(m);
          const isConfirmingCash = confirming?.id === m.id && confirming.metodo === "cash";
          const isConfirmingPaypal = confirming?.id === m.id && confirming.metodo === "paypal";
          return (
            <div key={m.id} className="rounded-xl p-3 bg-surface" style={{ border: `1px solid ${scaduta ? "#C8112B" : "#2A2A2A"}` }}>
              <div className="flex items-center gap-3 mb-2">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium">{player?.nome}</div>
                  <div className="text-xs flex items-center gap-1.5 text-mute">
                    {m.motivo} · <span className="font-mono">€{m.importo}</span> <Pill tone="line">{m.tipo === "cena" ? "Cena" : "Multa"}</Pill>
                    {scaduta && <Pill tone="red">Da pagare oltre tempo limite</Pill>}
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => handleClick(m.id, "cash")} className="flex-1 text-xs font-display font-bold py-1.5 rounded-lg"
                  style={{ background: isConfirmingCash ? "transparent" : "#F5F5F5", color: isConfirmingCash ? "#F5F5F5" : "#0A0A0A", border: isConfirmingCash ? "1.5px solid #F5F5F5" : "none" }}>
                  {isConfirmingCash ? "Confermi cash?" : "Pagata cash"}
                </button>
                <button onClick={() => handleClick(m.id, "paypal")} className="flex-1 text-xs font-display font-bold py-1.5 rounded-lg"
                  style={{ background: isConfirmingPaypal ? "transparent" : "#C8112B", color: "#FFF", border: isConfirmingPaypal ? "1.5px solid #C8112B" : "none" }}>
                  {isConfirmingPaypal ? "Confermi PayPal?" : "Pagata PayPal"}
                </button>
              </div>
            </div>
          );
        })}
        {pendenti.length === 0 && <div className="text-sm text-center py-6 text-mute">Nessun pagamento in sospeso.</div>}
      </div>
    </div>
  );
}

// ---- CENE ----
function CeneSection({ cene, giocatori, showCenaForm, openCenaForm, closeCenaForm, editingCenaId, cenaData, setCenaData, cenaPrezzo, setCenaPrezzo, cenaPresenze, toggleCenaPresente, setCenaMetodoFor, saveCena }) {
  return (
    <div className="space-y-6">
      <button onClick={() => openCenaForm()} className="w-full flex items-center justify-center gap-2 rounded-xl py-3 font-display font-bold text-sm" style={{ background: "#C8112B", color: "#FFF" }}>
        <Plus size={16} /> Nuova cena
      </button>
      {showCenaForm && (
        <div className="rounded-xl p-4 space-y-4 bg-surface border border-line">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm">{editingCenaId ? "Modifica cena" : "Registra cena"}</h3>
            <button onClick={closeCenaForm}><X size={18} className="text-mute" /></button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-mute mb-1 block">Data</label>
              <input type="date" value={cenaData} onChange={(e) => setCenaData(e.target.value)} className="w-full rounded-lg px-3 py-2 text-sm bg-surface2 border border-line" />
            </div>
            <div>
              <label className="text-xs text-mute mb-1 block">Prezzo a persona (€)</label>
              <input type="number" value={cenaPrezzo} onChange={(e) => setCenaPrezzo(Number(e.target.value))} className="w-full rounded-lg px-3 py-2 text-sm font-mono bg-surface2 border border-line text-redcda" />
            </div>
          </div>
          <div>
            <label className="text-xs text-mute mb-2 block">Presenti e pagamento</label>
            <div className="rounded-lg overflow-hidden border border-line">
              {giocatori.map((p, i) => {
                const entry = cenaPresenze[p.id] || { presente: false, metodo: "da_pagare" };
                return (
                  <div key={p.id} className="flex items-center gap-3 px-3 py-2.5" style={{ borderTop: i ? "1px solid #2A2A2A" : "none" }}>
                    <button onClick={() => toggleCenaPresente(p.id)} className="w-5 h-5 rounded flex items-center justify-center shrink-0"
                      style={{ border: `1.5px solid ${entry.presente ? "#C8112B" : "#8A8A8A"}`, background: entry.presente ? "#C8112B" : "transparent" }}>
                      {entry.presente && <Check size={13} color="#FFF" />}
                    </button>
                    <span className="text-sm flex-1 truncate" style={{ opacity: entry.presente ? 1 : 0.4 }}>{p.nome}</span>
                    {entry.presente && (
                      <select value={entry.metodo} onChange={(e) => setCenaMetodoFor(p.id, e.target.value)} className="text-xs rounded-md px-2 py-1 bg-surface2 border border-line">
                        <option value="cash">Cash</option>
                        <option value="paypal">PayPal</option>
                        <option value="da_pagare">Da pagare</option>
                      </select>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          <button onClick={saveCena} className="w-full rounded-lg py-2.5 font-display font-bold text-sm" style={{ background: "#C8112B", color: "#FFF" }}>
            {editingCenaId ? "Salva modifiche" : "Salva cena"}
          </button>
        </div>
      )}
      <div>
        <SectionTitle icon={Calendar}>Storico cene</SectionTitle>
        <div className="space-y-2">
          {cene.map((c) => (
            <button key={c.id} onClick={() => openCenaForm(c)} className="w-full rounded-xl p-3 flex items-center justify-between text-left bg-surface border border-line">
              <div className="text-sm font-medium">{c.data}</div>
              <div className="flex items-center gap-2">
                <div className="font-mono text-sm font-bold">€{c.prezzo}/persona</div>
                <ChevronRight size={16} className="text-mute" />
              </div>
            </button>
          ))}
          {cene.length === 0 && <div className="text-sm text-center py-6 text-mute">Nessuna cena registrata ancora.</div>}
        </div>
      </div>
    </div>
  );
}

// ---- CONTRIBUTI ----
function ContributiSection({ giocatori, totalPending, contributi, contribGiocatore, setContribGiocatore, contribImportoSaldo, setContribImportoSaldo, contribMetodoSaldo, setContribMetodoSaldo, contribImportoCassa, setContribImportoCassa, contribMetodoCassa, setContribMetodoCassa, contribNota, setContribNota, aggiungiContributoCassa, applicaSaldo }) {
  const pendingSelezionato = contribGiocatore ? totalPending(contribGiocatore) : null;
  return (
    <div className="space-y-8">
      <div className="rounded-xl p-4 space-y-3 bg-surface border border-line">
        <h3 className="font-display font-bold text-sm">Contributo a cassa</h3>
        <p className="text-[11px] text-mute">Per soldi extra non legati a nessuno. Aumenta subito i totali raccolti.</p>
        <div className="grid grid-cols-2 gap-3">
          <input type="number" value={contribImportoCassa} onChange={(e) => setContribImportoCassa(Number(e.target.value))} placeholder="Importo €" className="w-full rounded-lg px-3 py-2 text-sm font-mono bg-surface2 border border-line text-redcda" />
          <select value={contribMetodoCassa} onChange={(e) => setContribMetodoCassa(e.target.value)} className="w-full rounded-lg px-3 py-2 text-sm bg-surface2 border border-line">
            <option value="cash">Cash</option><option value="paypal">PayPal</option>
          </select>
        </div>
        <input value={contribNota} onChange={(e) => setContribNota(e.target.value)} placeholder="Nota (opzionale)" className="w-full rounded-lg px-3 py-2 text-sm bg-surface2 border border-line" />
        <button onClick={aggiungiContributoCassa} className="w-full rounded-lg py-2.5 font-display font-bold text-sm" style={{ background: "#C8112B", color: "#FFF" }}>Aggiungi a cassa</button>
      </div>
      <div className="rounded-xl p-4 space-y-3 bg-surface border border-line">
        <h3 className="font-display font-bold text-sm">Salda multe di un giocatore</h3>
        <p className="text-[11px] text-mute">Copre le multe in sospeso in ordine. Eccedenza o pagamento parziale gestiti in automatico.</p>
        <select value={contribGiocatore} onChange={(e) => setContribGiocatore(e.target.value)} className="w-full rounded-lg px-3 py-2 text-sm bg-surface2 border border-line">
          <option value="">Seleziona giocatore...</option>
          {giocatori.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
        </select>
        {contribGiocatore && <div className="text-xs text-mute">In sospeso attualmente: <span className="font-mono text-redcda">€{pendingSelezionato}</span></div>}
        <div className="grid grid-cols-2 gap-3">
          <input type="number" value={contribImportoSaldo} onChange={(e) => setContribImportoSaldo(Number(e.target.value))} placeholder="Importo versato €" className="w-full rounded-lg px-3 py-2 text-sm font-mono bg-surface2 border border-line text-redcda" />
          <select value={contribMetodoSaldo} onChange={(e) => setContribMetodoSaldo(e.target.value)} className="w-full rounded-lg px-3 py-2 text-sm bg-surface2 border border-line">
            <option value="cash">Cash</option><option value="paypal">PayPal</option>
          </select>
        </div>
        <button onClick={applicaSaldo} className="w-full rounded-lg py-2.5 font-display font-bold text-sm" style={{ background: "#C8112B", color: "#FFF" }}>Applica pagamento</button>
      </div>
      <div>
        <SectionTitle icon={Wallet}>Storico contributi</SectionTitle>
        <div className="space-y-2">
          {contributi.map((c) => {
            const player = c.giocatore_id ? giocatori.find((p) => p.id === c.giocatore_id) : null;
            return (
              <div key={c.id} className="rounded-xl p-3 flex items-center gap-3 bg-surface border border-line">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium">{player ? player.nome : "Cassa comune"}</div>
                  <div className="text-xs flex items-center gap-1.5 text-mute">
                    {c.data} <Pill tone="line">{c.tipo === "cassa" ? "Cassa" : "Eccedenza"}</Pill> · {c.metodo === "cash" ? "cash" : "PayPal"}
                    {c.nota && <span>· {c.nota}</span>}
                  </div>
                </div>
                <div className="font-mono text-sm font-bold">€{c.importo}</div>
              </div>
            );
          })}
          {contributi.length === 0 && <div className="text-sm text-center py-6 text-mute">Nessun contributo ancora.</div>}
        </div>
      </div>
    </div>
  );
}

// ---- REGOLAMENTO ----
function RegolamentoSection({ regolamento, nuovoMotivo, setNuovoMotivo, nuovoImporto, setNuovoImporto, addRegolamentoItem, updateRegolamentoImporto, deleteRegolamentoItem }) {
  return (
    <div className="space-y-6">
      <div className="rounded-xl p-4 bg-surface border border-line">
        <p className="text-xs">Le multe vengono raccolte l'ultimo giovedì di ogni mese. In caso di mancato pagamento l'importo subisce un aumento del 50%.</p>
        <p className="text-xs mt-2">Il FISCO è autorizzato ad aggiungere multe durante il corso della stagione.</p>
        <p className="text-[11px] mt-2 text-mute">Il FISCO è composto da: Saletti, Frinzi L., Rodighieri</p>
      </div>
      <div>
        <SectionTitle icon={ClipboardList}>Motivazioni e importi</SectionTitle>
        <div className="space-y-2">
          {regolamento.map((r) => (
            <div key={r.id} className="rounded-xl p-3 flex items-center gap-3 bg-surface border border-line">
              <div className="flex-1 text-sm">{r.motivo}</div>
              <input type="number" defaultValue={r.importo} onBlur={(e) => updateRegolamentoImporto(r.id, Number(e.target.value))} className="w-16 rounded-lg px-2 py-1.5 text-sm font-mono text-right bg-surface2 border border-line text-redcda" />
              <button onClick={() => deleteRegolamentoItem(r.id)} className="p-1"><Trash2 size={16} className="text-mute" /></button>
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-xl p-4 space-y-3 bg-surface border border-line">
        <h3 className="font-display font-bold text-sm">Aggiungi motivazione</h3>
        <input value={nuovoMotivo} onChange={(e) => setNuovoMotivo(e.target.value)} placeholder="Es. Ritardo partita" className="w-full rounded-lg px-3 py-2 text-sm bg-surface2 border border-line" />
        <input type="number" value={nuovoImporto} onChange={(e) => setNuovoImporto(Number(e.target.value))} className="w-full rounded-lg px-3 py-2 text-sm font-mono bg-surface2 border border-line text-redcda" />
        <button onClick={addRegolamentoItem} className="w-full rounded-lg py-2.5 font-display font-bold text-sm" style={{ background: "#C8112B", color: "#FFF" }}>Aggiungi al regolamento</button>
      </div>
    </div>
  );
}

// ---- RIEPILOGO GIOCATORE ----
function GiocatoreSection({ giocatori, multe, giocatoreSel, setGiocatoreSel, totalPending, totalPaid, markPaid, nuovoGiocatore, setNuovoGiocatore, aggiungiGiocatore }) {
  const player = giocatori.find((p) => p.id === giocatoreSel);
  const items = giocatoreSel ? multe.filter((m) => m.giocatore_id === giocatoreSel) : [];
  const [expandedId, setExpandedId] = useState(null);
  return (
    <div className="space-y-6">
      <div className="rounded-xl p-4 space-y-3 bg-surface border border-line">
        <h3 className="font-display font-bold text-sm">Aggiungi giocatore</h3>
        <div className="flex gap-2">
          <input value={nuovoGiocatore} onChange={(e) => setNuovoGiocatore(e.target.value)} placeholder="Nome e cognome" className="flex-1 rounded-lg px-3 py-2 text-sm bg-surface2 border border-line" />
          <button onClick={aggiungiGiocatore} className="px-4 rounded-lg text-sm font-display font-bold flex items-center gap-1" style={{ background: "#C8112B", color: "#FFF" }}><Plus size={14} /> Aggiungi</button>
        </div>
      </div>
      <div>
        <SectionTitle icon={Search}>Cerca giocatore</SectionTitle>
        <select value={giocatoreSel || ""} onChange={(e) => setGiocatoreSel(e.target.value || null)} className="w-full rounded-lg px-3 py-2.5 text-sm bg-surface2 border border-line">
          <option value="">Seleziona un giocatore...</option>
          {giocatori.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
        </select>
      </div>
      {player && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <StatCard label="Totale versato" value={totalPaid(player.id)} />
            <StatCard label="In sospeso" value={totalPending(player.id)} tone="red" />
          </div>
          <div>
            <SectionTitle icon={CircleUser}>Storico {player.nome}</SectionTitle>
            <div className="space-y-2">
              {items.map((m) => {
                const open = expandedId === m.id;
                return (
                  <div key={m.id} className="rounded-xl overflow-hidden bg-surface border border-line">
                    <button onClick={() => setExpandedId(open ? null : m.id)} className="w-full flex items-center gap-3 p-3 text-left">
                      <div className="w-2.5 h-4 rounded-sm shrink-0" style={{ background: cardTone(m.stato) }} />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">{m.motivo}</div>
                        <div className="text-xs flex items-center gap-1.5 text-mute">
                          <Pill tone="line">{m.tipo === "cena" ? "Cena" : "Multa"}</Pill>
                          {m.metodo && <span>· {m.metodo === "cash" ? "cash" : "PayPal"}</span>}
                          {isScaduta(m) && <Pill tone="red">Da pagare oltre tempo limite</Pill>}
                        </div>
                      </div>
                      <div className="font-mono text-sm font-bold">€{m.importo}</div>
                      <ChevronRight size={16} className="text-mute" style={{ transform: open ? "rotate(90deg)" : "none" }} />
                    </button>
                    {open && (
                      <div className="px-3 pb-3 border-t border-line">
                        {m.descrizione && <div className="text-xs text-mute pt-2 pb-2">{m.descrizione}</div>}
                        {m.stato === "sospeso" && (
                          <div className="flex gap-2 pt-2">
                            <button onClick={() => markPaid(m.id, "cash")} className="flex-1 text-xs font-display font-bold py-1.5 rounded-lg" style={{ background: "#F5F5F5", color: "#0A0A0A" }}>Pagata cash</button>
                            <button onClick={() => markPaid(m.id, "paypal")} className="flex-1 text-xs font-display font-bold py-1.5 rounded-lg" style={{ background: "#C8112B", color: "#FFF" }}>Pagata PayPal</button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              {items.length === 0 && <div className="text-sm text-center py-6 text-mute">Nessun movimento per questo giocatore.</div>}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
