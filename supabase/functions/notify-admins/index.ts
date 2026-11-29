// Edge Function: e-mails owner + admins when a client reports a new issue.
// Trigger it with a Database Webhook (table: tasks, event: INSERT). See README step 5.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

Deno.serve(async (req) => {
  if (req.headers.get("x-webhook-secret") !== Deno.env.get("WEBHOOK_SECRET")) return new Response("forbidden", { status: 403 });
  const { type, record } = await req.json();
  if (type !== "INSERT" || record?.status !== "to_approve" || record?.source !== "reported") return new Response("skipped");

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: admins } = await sb.from("profiles").select("email").in("role", ["owner", "admin"]);
  const to = (admins ?? []).map((a) => a.email);
  if (!to.length) return new Response("no admins");

  const site = Deno.env.get("SITE_URL") ?? "";
  const html = `<div style="font-family:Georgia,serif;color:#16223b;max-width:520px">
    <h2 style="color:#233d73">A new issue has been reported</h2>
    <p><b>#${esc(record.num)} ${esc(record.title)}</b><br>${esc(record.domain)} · ${esc(record.category)} · urgency: ${esc(record.reported_urgency)}</p>
    <p>${esc(record.description)}</p>
    <p>Reported by <b>${esc(record.reporter_name)}</b> (${esc(record.reporter_relation)})<br>${esc(record.reporter_email)} ${esc(record.reporter_phone)}</p>
    <p><a href="${esc(site)}/#/task/${esc(record.id)}" style="background:#233d73;color:#fff;padding:10px 18px;border-radius:99px;text-decoration:none">Review and approve</a></p></div>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: Deno.env.get("MAIL_FROM"), to, subject: `New issue reported: ${record.title}`, html }),
  });
  return new Response(await res.text(), { status: res.status });
});
