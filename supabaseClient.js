import { createClient } from "@supabase/supabase-js";

// Le chiavi vengono lette dalle variabili d'ambiente (impostate su Netlify).
// In locale, crea un file .env con questi stessi nomi (vedi .env.example).
const env = (typeof import.meta !== "undefined" && import.meta.env) || {};
const supabaseUrl = env.VITE_SUPABASE_URL || "https://gerhlxgresrqhefgbued.supabase.co";
const supabaseKey = env.VITE_SUPABASE_ANON_KEY || "sb_publishable_zUpW8Ts79-uai0pSNVTYxg_2NmDYSPY";

export const supabase = createClient(supabaseUrl, supabaseKey);
