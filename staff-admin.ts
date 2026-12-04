// Supabase > Edge Functions > Deploy a new function > Via Editor
// Function name: staff-admin   ("Verify JWT" OFF karein)
// Kaam: Owner panel se naya teacher/admin login banana, password badalna, hatana.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const J = (o: unknown) => new Response(JSON.stringify(o), { headers: { ...cors, "Content-Type": "application/json" } });
const E = (k: string) => Deno.env.get(k) || "";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const db = createClient(E("SUPABASE_URL"), E("SUPABASE_SERVICE_ROLE_KEY"));
    const t = (req.headers.get("Authorization") || "").replace("Bearer ", "");
    const { data: { user } } = await db.auth.getUser(t);
    if (!user) return J({ error: "Pehle login karein" });
    const { data: me } = await db.from("staff").select("access").eq("user_id", user.id).maybeSingle();
    if (!me || me.access !== "owner") return J({ error: "Sirf Owner ye kar sakta hai" });
    const b = await req.json();
    if (b.action === "create") {
      const email = String(b.email || "").trim().toLowerCase(), password = String(b.password || "");
      if (!email || password.length < 8) return J({ error: "Email aur kam se kam 8 akshar ka password chahiye" });
      if (!["teacher", "admin"].includes(b.access)) return J({ error: "Galat access" });
      const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
      if (error) return J({ error: error.message });
      const { error: e2 } = await db.from("staff").insert({ user_id: data.user.id, email, name: b.name || null, post: b.access, access: b.access, fees_access: ["none", "view", "edit"].includes(b.fees_access) ? b.fees_access : "none" });
      if (e2) { await db.auth.admin.deleteUser(data.user.id); return J({ error: e2.message }); }
      return J({ ok: true });
    }
    const { data: tg } = await db.from("staff").select("user_id,access").eq("user_id", b.user_id).maybeSingle();
    if (!tg) return J({ error: "Staff nahi mila" });
    if (tg.access === "owner") return J({ error: "Owner par ye nahi ho sakta" });
    if (b.action === "password") {
      if (String(b.password || "").length < 8) return J({ error: "Password kam se kam 8 akshar ka ho" });
      const { error } = await db.auth.admin.updateUserById(b.user_id, { password: b.password });
      return error ? J({ error: error.message }) : J({ ok: true });
    }
    if (b.action === "delete") {
      const { error } = await db.auth.admin.deleteUser(b.user_id);
      return error ? J({ error: error.message }) : J({ ok: true });
    }
    return J({ error: "Galat action" });
  } catch (e) {
    return J({ error: String(e) });
  }
});
