import { supabase } from "./supabaseClient";

// ---------- GIOCATORI ----------
export async function getGiocatori() {
  const { data, error } = await supabase.from("giocatori").select("*").order("nome");
  if (error) throw error;
  return data;
}

export async function addGiocatore(nome) {
  const { error } = await supabase.from("giocatori").insert({ nome });
  if (error) throw error;
}

// ---------- REGOLAMENTO ----------
export async function getRegolamento() {
  const { data, error } = await supabase.from("regolamento").select("*").eq("attivo", true).order("creato_il");
  if (error) throw error;
  return data;
}

export async function addRegolamentoItem(motivo, importo) {
  const { error } = await supabase.from("regolamento").insert({ motivo, importo });
  if (error) throw error;
}

export async function updateRegolamentoImporto(id, importo) {
  const { error } = await supabase.from("regolamento").update({ importo }).eq("id", id);
  if (error) throw error;
}

export async function deleteRegolamentoItem(id) {
  const { error } = await supabase.from("regolamento").update({ attivo: false }).eq("id", id);
  if (error) throw error;
}

// ---------- MULTE ----------
export async function getMulte() {
  const { data, error } = await supabase.from("multe").select("*").order("creato_il", { ascending: false });
  if (error) throw error;
  return data;
}

export async function assegnaMulta({ giocatoreIds, motivo, importo, descrizione }) {
  const rows = giocatoreIds.map((giocatore_id) => ({
    giocatore_id, tipo: "multa", motivo, importo, descrizione: descrizione || "", stato: "sospeso", metodo: null,
  }));
  const { error } = await supabase.from("multe").insert(rows);
  if (error) throw error;
}

export async function segnaPagata(id, metodo) {
  const { error } = await supabase.from("multe").update({ stato: "pagato", metodo, pagato_il: new Date().toISOString() }).eq("id", id);
  if (error) throw error;
}

// Divide una multa in due righe: una pagata (parziale) e una sospesa (residuo)
export async function pagaParziale(item, paidPortion, metodo) {
  const { error: e1 } = await supabase.from("multe").insert({
    giocatore_id: item.giocatore_id, tipo: item.tipo, motivo: `${item.motivo} (parziale)`,
    importo: paidPortion, stato: "pagato", metodo, pagato_il: new Date().toISOString(), cena_id: item.cena_id,
  });
  if (e1) throw e1;
  const { error: e2 } = await supabase.from("multe").insert({
    giocatore_id: item.giocatore_id, tipo: item.tipo, motivo: `${item.motivo} (residuo)`,
    importo: item.importo - paidPortion, stato: "sospeso", metodo: null, cena_id: item.cena_id,
  });
  if (e2) throw e2;
  const { error: e3 } = await supabase.from("multe").delete().eq("id", item.id);
  if (e3) throw e3;
}

// ---------- CENE ----------
export async function getCene() {
  const { data, error } = await supabase.from("cene").select("*").order("data", { ascending: false });
  if (error) throw error;
  return data;
}

export async function salvaCena({ cenaId, data: dataCena, prezzo, presenze }) {
  let cena_id = cenaId;
  if (cena_id) {
    const { error } = await supabase.from("cene").update({ data: dataCena, prezzo }).eq("id", cena_id);
    if (error) throw error;
    // rimuove i vecchi movimenti collegati per rigenerarli
    const { error: delErr } = await supabase.from("multe").delete().eq("cena_id", cena_id);
    if (delErr) throw delErr;
  } else {
    const { data: nuovaCena, error } = await supabase.from("cene").insert({ data: dataCena, prezzo }).select().single();
    if (error) throw error;
    cena_id = nuovaCena.id;
  }

  const presentiIds = Object.entries(presenze).filter(([, v]) => v.presente).map(([k]) => k);
  const rows = presentiIds.map((giocatore_id) => {
    const metodo = presenze[giocatore_id].metodo;
    return {
      giocatore_id, tipo: "cena", motivo: `Cena ${dataCena}`, importo: prezzo, cena_id,
      stato: metodo === "da_pagare" ? "sospeso" : "pagato",
      metodo: metodo === "da_pagare" ? null : metodo,
      pagato_il: metodo === "da_pagare" ? null : new Date().toISOString(),
    };
  });
  if (rows.length > 0) {
    const { error } = await supabase.from("multe").insert(rows);
    if (error) throw error;
  }
  return cena_id;
}

// ---------- CONTRIBUTI ----------
export async function getContributi() {
  const { data, error } = await supabase.from("contributi").select("*").order("creato_il", { ascending: false });
  if (error) throw error;
  return data;
}

export async function aggiungiContributoCassa({ importo, metodo, nota }) {
  const { error } = await supabase.from("contributi").insert({ tipo: "cassa", giocatore_id: null, importo, metodo, nota: nota || "" });
  if (error) throw error;
}

export async function registraEccedenza({ giocatoreId, importo, metodo }) {
  const { error } = await supabase.from("contributi").insert({
    tipo: "eccedenza", giocatore_id: giocatoreId, importo, metodo, nota: "Eccedenza da saldo multe",
  });
  if (error) throw error;
}

// Applica un pagamento alle multe sospese di un giocatore, in ordine di creazione
export async function applicaSaldo({ giocatoreId, importo, metodo }) {
  const { data: pending, error } = await supabase
    .from("multe").select("*").eq("giocatore_id", giocatoreId).eq("stato", "sospeso").order("creato_il");
  if (error) throw error;

  let remaining = importo;
  for (const item of pending) {
    if (remaining <= 0) break;
    if (remaining >= item.importo) {
      await segnaPagata(item.id, metodo);
      remaining -= item.importo;
    } else {
      await pagaParziale(item, remaining, metodo);
      remaining = 0;
    }
  }
  if (remaining > 0) {
    await registraEccedenza({ giocatoreId, importo: remaining, metodo });
  }
}

// ---------- IMPOSTAZIONI ----------
export async function getImpostazione(chiave) {
  const { data, error } = await supabase.from("impostazioni").select("valore").eq("chiave", chiave).single();
  if (error) return "";
  return data?.valore || "";
}

export async function setImpostazione(chiave, valore) {
  const { error } = await supabase.from("impostazioni").upsert({ chiave, valore });
  if (error) throw error;
}
