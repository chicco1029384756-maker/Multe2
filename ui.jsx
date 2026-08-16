import { ChevronRight } from "lucide-react";

export function Pill({ children, tone = "line" }) {
  const bgMap = { red: "#C8112B", white: "#F5F5F5", line: "#2A2A2A" };
  const fgMap = { red: "#FFFFFF", white: "#0A0A0A", line: "#8A8A8A" };
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium" style={{ background: bgMap[tone], color: fgMap[tone] }}>
      {children}
    </span>
  );
}

export function SectionTitle({ icon: Icon, children, action }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <div className="flex items-center gap-2">
        <Icon size={16} className="text-redcda" />
        <h2 className="font-display font-bold text-sm uppercase tracking-wider text-ink">{children}</h2>
      </div>
      {action}
    </div>
  );
}

export function StatCard({ label, value, tone = "white", onClick }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag onClick={onClick} className="rounded-xl p-4 text-left w-full bg-surface border border-line" style={{ cursor: onClick ? "pointer" : "default" }}>
      <div className="text-[11px] text-mute flex items-center justify-between">
        {label} {onClick && <ChevronRight size={13} />}
      </div>
      <div className={`font-mono text-2xl font-bold ${tone === "red" ? "text-redcda" : "text-whitecda"}`}>€{value}</div>
    </Tag>
  );
}

export function cardTone(stato) {
  return stato === "pagato" ? "#F5F5F5" : "#C8112B";
}

// Ultimo giovedì di un dato mese/anno (mese 0-indicizzato)
function ultimoGiovedì(anno, mese) {
  const ultimoGiorno = new Date(anno, mese + 1, 0);
  const scarto = (ultimoGiorno.getDay() - 4 + 7) % 7;
  return new Date(anno, mese + 1, 0 - scarto);
}

// La più recente scadenza (ultimo giovedì) già passata rispetto ad oggi
function scadenzaCorrente() {
  const oggi = new Date();
  let scad = ultimoGiovedì(oggi.getFullYear(), oggi.getMonth());
  if (oggi < scad) scad = ultimoGiovedì(oggi.getFullYear(), oggi.getMonth() - 1);
  return scad;
}

// Indicatore visivo (nessun importo cambia): sospesa da prima dell'ultima scadenza mensile
export function isScaduta(m) {
  if (m.stato !== "sospeso" || !m.creato_il) return false;
  return new Date(m.creato_il) < scadenzaCorrente();
}
