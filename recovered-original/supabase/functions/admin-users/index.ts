import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const j = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const okEmail = (e: unknown) => typeof e === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const okPass = (p: unknown) => typeof p === "string" && p.length >= 8;
const okName = (n: unknown) => typeof n === "string" && n.trim().length > 0 && n.length <= 120;
const sha256 = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((b) => b.toString(16).padStart(2, "0")).join("");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return j({ error: "POST only" }, 405);
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
  let b: Record<string, any>;
  try { b = await req.json(); } catch { return j({ error: "Bad request" }, 400); }

  async function makeUser(name: string, email: string, password: string, role: string, client_id: string | null, vendor_id: string | null) {
    const { data, error } = await admin.auth.admin.createUser({ email: email.trim().toLowerCase(), password, email_confirm: true, user_metadata: { name } });
    if (error || !data.user) return { error: /already/i.test(error?.message || "") ? "This email already has a login" : (error?.message || "Could not create login") };
    const { error: pe } = await admin.from("profiles").insert({ id: data.user.id, name: name.trim(), email: email.trim().toLowerCase(), role, client_id, vendor_id });
    if (pe) { await admin.auth.admin.deleteUser(data.user.id); return { error: pe.message }; }
    return { id: data.user.id };
  }

  // First run: create the one master login, only with the setup code and only while no master exists
  if (b.action === "bootstrap") {
    const { count, error } = await admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "master");
    if (error) return j({ error: error.message }, 500);
    if ((count ?? 0) > 0) return j({ error: "Setup is already done. Sign in instead." }, 403);
    const { data: setup } = await admin.from("app_setup").select("code_hash, used_at").eq("id", 1).maybeSingle();
    if (!setup || setup.used_at || typeof b.code !== "string" || (await sha256(b.code.trim())) !== setup.code_hash) return j({ error: "Setup code is not correct" }, 403);
    if (!okName(b.name) || !okEmail(b.email) || !okPass(b.password)) return j({ error: "Enter a name, a valid email and a password of at least 8 characters" }, 400);
    const r = await makeUser(b.name, b.email, b.password, "master", null, null);
    if (r.error) return j(r, 400);
    await admin.from("app_setup").update({ used_at: new Date().toISOString() }).eq("id", 1);
    return j({ ok: true });
  }

  // Everything else: caller must be the master
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u } = await admin.auth.getUser(token);
  if (!u?.user) return j({ error: "Please sign in again" }, 401);
  const { data: me } = await admin.from("profiles").select("role, disabled").eq("id", u.user.id).maybeSingle();
  if (!me || me.role !== "master" || me.disabled) return j({ error: "Only the master admin can do this" }, 403);

  if (b.action === "create_user") {
    const role = b.role;
    if (!["coord", "exec", "accounts", "designer", "client", "vendor"].includes(role)) return j({ error: "Unknown role" }, 400);
    if (!okName(b.name) || !okEmail(b.email) || !okPass(b.password)) return j({ error: "Enter a name, a valid email and a password of at least 8 characters" }, 400);
    let client_id: string | null = null, vendor_id: string | null = null;
    if (role === "client") {
      const { data } = await admin.from("clients").select("id").eq("id", b.client_id).maybeSingle();
      if (!data) return j({ error: "Client not found" }, 400);
      client_id = data.id;
    }
    if (role === "vendor") {
      const { data } = await admin.from("vendors").select("id").eq("id", b.vendor_id).maybeSingle();
      if (!data) return j({ error: "Vendor not found" }, 400);
      vendor_id = data.id;
    }
    const r = await makeUser(b.name, b.email, b.password, role, client_id, vendor_id);
    return r.error ? j(r, 400) : j({ ok: true, id: r.id });
  }

  if (b.action === "set_disabled") {
    if (b.user_id === u.user.id) return j({ error: "You cannot turn off your own login" }, 400);
    const { data: t } = await admin.from("profiles").select("id, role").eq("id", b.user_id).maybeSingle();
    if (!t || t.role === "master") return j({ error: "Login not found" }, 400);
    const off = !!b.disabled;
    const { error } = await admin.auth.admin.updateUserById(t.id, { ban_duration: off ? "876000h" : "none" });
    if (error) return j({ error: error.message }, 400);
    await admin.from("profiles").update({ disabled: off }).eq("id", t.id);
    return j({ ok: true });
  }

  if (b.action === "reset_password") {
    if (!okPass(b.password)) return j({ error: "Password needs at least 8 characters" }, 400);
    const { data: t } = await admin.from("profiles").select("id").eq("id", b.user_id).maybeSingle();
    if (!t) return j({ error: "Login not found" }, 400);
    const { error } = await admin.auth.admin.updateUserById(t.id, { password: b.password });
    return error ? j({ error: error.message }, 400) : j({ ok: true });
  }

  if (b.action === "delete_user") {
    if (b.user_id === u.user.id) return j({ error: "You cannot remove your own login" }, 400);
    const { data: t } = await admin.from("profiles").select("id, role").eq("id", b.user_id).maybeSingle();
    if (!t || t.role === "master") return j({ error: "Login not found" }, 400);
    const { error } = await admin.auth.admin.deleteUser(t.id);
    if (error) return j({ error: error.message }, 400);
    await admin.from("profiles").delete().eq("id", t.id);
    return j({ ok: true });
  }

  return j({ error: "Unknown action" }, 400);
});
