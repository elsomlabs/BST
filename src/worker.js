// B's Sweet Treats: order request handler.
// Static files in /public are served by Cloudflare. This Worker handles POST /api/order
// and emails the request (with any inspiration photos attached) to TO_EMAIL.

const MAX_PHOTOS = 4;
const MAX_TOTAL_BYTES = 20 * 1024 * 1024; // keep well under the 25 MiB email limit

const PACKAGES = [
  ["package_small", "Small package ($85)"],
  ["package_medium", "Medium package ($110)"],
  ["package_large", "Large package ($135)"],
];
const ITEMS = [
  ["dozen_oreos", "Dipped Oreos"],
  ["dozen_pretzels", "Dipped pretzels"],
  ["dozen_cakepops", "Cake pops"],
  ["dozen_rkt", "Rice Krispies treats"],
];
const ADDONS = {
  marble: "Marble",
  splatter: "Gold / silver splatter",
  sprinkles: "Sprinkles / pearls",
  molds: "Molds",
  wrapped: "Individually wrapped",
};

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const clean = (v, max = 2000) => String(v ?? "").trim().slice(0, max);

function prettyDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  if (!m) return iso || "";
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

function prettyTime(t) {
  const m = /^(\d{2}):(\d{2})$/.exec(t || "");
  if (!m) return t || "";
  const h = +m[1];
  return `${((h + 11) % 12) + 1}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}

async function handleOrder(request, env) {
  let fd;
  try {
    fd = await request.formData();
  } catch {
    return json({ error: "Your request couldn't be read. Please try again." }, 400);
  }

  // Honeypot: real people never fill this hidden field.
  if (clean(fd.get("company"))) return json({ ok: true });

  const name = clean(fd.get("name"), 120);
  const email = clean(fd.get("email"), 200);
  const phone = clean(fd.get("phone"), 40);
  const eventDate = clean(fd.get("event_date"), 20);

  const missing = [];
  if (!name) missing.push("your name");
  if (!/^\S+@\S+\.\S+$/.test(email)) missing.push("a valid email");
  if (!phone) missing.push("your phone number");
  if (!eventDate) missing.push("your event date");
  if (missing.length) return json({ error: "Please add " + missing.join(", ") + "." }, 400);

  const mode = clean(fd.get("mode"), 20);
  const rush = clean(fd.get("rush"), 5) === "yes";
  const delivery = clean(fd.get("fulfilment"), 20) === "Delivery";
  const whenText = [prettyDate(clean(fd.get("pickup_date"), 20)), prettyTime(clean(fd.get("pickup_time"), 10))].filter(Boolean).join(" at ") || "Not given";

  // What they ordered
  const orderLines = [];
  if (mode === "package") {
    for (const [key, label] of PACKAGES) {
      const n = parseInt(fd.get(key), 10) || 0;
      if (n > 0) orderLines.push(`${label} x ${n}`);
    }
    if (!orderLines.length) orderLines.push("Package (none chosen)");
  } else {
    for (const [key, label] of ITEMS) {
      const n = parseInt(fd.get(key), 10) || 0;
      if (n > 0) orderLines.push(`${label}: ${n} dozen`);
    }
    if (!orderLines.length) orderLines.push("By the dozen (no quantities chosen)");
  }
  const addons = fd.getAll("addons").map((a) => ADDONS[a]).filter(Boolean);
  const flavours = fd.getAll("flavours").map((f) => clean(f, 30));
  const custom = clean(fd.get("custom"), 5) === "yes";

  const rows = [
    ["Event date", prettyDate(eventDate) + (rush ? "  (RUSH: under 7 days, +$25)" : "")],
    ["Event type", clean(fd.get("event_type"), 60)],
    ["Delivery or pickup", delivery ? "Delivery (fee by distance)" : "Pickup"],
    ["Delivery address", delivery ? clean(fd.get("address"), 300) || "Not given" : ""],
    [delivery ? "Delivery date and time" : "Pickup date and time", whenText],
    ["Order", orderLines.join("\n")],
    ["Pretzel style", clean(fd.get("pretzel_style"), 40)],
    ["Cake pop flavours", flavours.join(", ")],
    ["Chocolate", clean(fd.get("chocolate"), 40)],
    ["Colors", `${clean(fd.get("colours"), 200) || "Not given"} (${clean(fd.get("colour_count"), 5) || "1-2"})`],
    ["Add-ons", addons.join(", ") || "None"],
    ["Custom design", custom ? clean(fd.get("custom_design"), 3000) || "Yes (no description)" : "No"],
    ["Starting estimate", clean(fd.get("estimate"), 40)],
    ["Notes", clean(fd.get("notes"), 3000) || "None"],
    ["Name", name],
    ["Phone", phone],
    ["Email", email],
  ].filter(([, v]) => v);

  // Photos
  const attachments = [];
  let total = 0;
  for (let i = 1; i <= MAX_PHOTOS; i++) {
    const f = fd.get("photo_" + i);
    if (!f || typeof f === "string" || !f.size) continue;
    if (!/^image\//.test(f.type)) continue;
    total += f.size;
    if (total > MAX_TOTAL_BYTES) break;
    attachments.push({
      content: await f.arrayBuffer(),
      filename: clean(f.name, 80).replace(/[^\w.\- ]/g, "_") || `inspiration-${i}.jpg`,
      type: f.type,
      disposition: "attachment",
    });
  }

  const subject = `${rush ? "RUSH " : ""}Order request: ${name}, ${prettyDate(eventDate)}`;

  const text =
    rows.map(([k, v]) => `${k}: ${v}`).join("\n") +
    (attachments.length ? `\n\n${attachments.length} inspiration photo(s) attached.` : "") +
    "\n\nReply to this email to send the customer their quote.";

  const html = `<!doctype html><html><body style="margin:0;background:#EAEEF3;font-family:Arial,Helvetica,sans-serif;color:#0D3B66">
<div style="max-width:640px;margin:0 auto;padding:24px">
  <h1 style="margin:0 0 4px;font-size:24px">New order request${rush ? ' <span style="background:#642305;color:#fff;font-size:14px;padding:4px 10px;border-radius:999px;vertical-align:middle">RUSH +$25</span>' : ""}</h1>
  <p style="margin:0 0 18px;color:#4A6B8A">From the B's Sweet Treats website. Reply to this email to send ${esc(name.split(" ")[0])} a quote.</p>
  <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;background:#fff;border-radius:14px;border-collapse:separate;overflow:hidden">
    ${rows
      .map(
        ([k, v], i) => `<tr style="background:${i % 2 ? "#F6F8FB" : "#FFFFFF"}">
      <td style="padding:12px 14px;font-weight:bold;width:34%;vertical-align:top">${esc(k)}</td>
      <td style="padding:12px 14px;white-space:pre-line">${esc(v)}</td></tr>`
      )
      .join("")}
  </table>
  ${attachments.length ? `<p style="margin:16px 0 0">${attachments.length} inspiration photo${attachments.length > 1 ? "s" : ""} attached.</p>` : ""}
</div></body></html>`;

  // TO_EMAIL can hold several addresses separated by commas, spaces or new lines.
  const recipients = String(env.TO_EMAIL || "").split(/[\s,;]+/).filter((a) => /^\S+@\S+\.\S+$/.test(a));

  if (!recipients.length || !env.FROM_EMAIL) {
    console.error("TO_EMAIL or FROM_EMAIL is not set");
    return json({ error: "Online ordering isn't switched on yet. Please message B on Facebook." }, 503);
  }

  try {
    await env.EMAIL.send({
      to: recipients,
      from: { email: env.FROM_EMAIL, name: env.FROM_NAME || "B's Sweet Treats website" },
      replyTo: { email, name },
      subject,
      text,
      html,
      attachments,
    });
  } catch (e) {
    console.error("Email send failed", e && e.code, e && e.message);
    return json({ error: "Your request didn't send. Please try again in a minute, or message B on Facebook." }, 502);
  }

  return json({ ok: true });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/order") {
      if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
      return handleOrder(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
