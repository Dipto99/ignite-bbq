// Receives "Book Us" event inquiries from the website form.
// 1. Validates the details.
// 2. Saves the inquiry to Netlify Blobs (view them on /admin.html).
// 3. If RESEND_API_KEY is set, emails the inquiry to BOOKING_NOTIFY_EMAIL
//    (defaults to samirfa99@gmail.com) with reply-to set to the customer.
// The website only shows "received" when this function returns ok: true.

const { getStore, connectLambda } = require("@netlify/blobs");
const { jsonResponse } = require("./_shared");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DEFAULT_NOTIFY = "samirfa99@gmail.com";

const LIMITS = {
  name: 120,
  email: 200,
  phone: 40,
  eventType: 80,
  eventDate: 10,
  location: 200,
  guestCount: 7,
  details: 3000,
};

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return jsonResponse(405, { ok: false, error: "Method not allowed." });
  }

  connectLambda(event);

  let data;
  try {
    data = JSON.parse(event.body || "{}");
  } catch {
    return jsonResponse(400, { ok: false, error: "Invalid request." });
  }

  // Spam trap: the hidden "company" field is only filled in by bots.
  // Pretend it worked so bots don't retry, but don't save anything.
  if (data.company) {
    return jsonResponse(200, { ok: true });
  }

  const f = {};
  for (const [key, max] of Object.entries(LIMITS)) {
    f[key] = String(data[key] ?? "").trim().slice(0, max);
  }

  const errors = [];
  if (f.name.length < 2) errors.push("name");
  if (!EMAIL_RE.test(f.email)) errors.push("email");
  if (f.phone.replace(/\D/g, "").length < 7) errors.push("phone");
  if (!f.eventType) errors.push("event type");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.eventDate)) errors.push("event date");
  if (f.location.length < 2) errors.push("location");
  const guests = Number(f.guestCount);
  if (!Number.isInteger(guests) || guests < 1) errors.push("guest count");

  if (errors.length) {
    return jsonResponse(400, {
      ok: false,
      error: `Please check these fields: ${errors.join(", ")}.`,
    });
  }

  const reference = "EVT-" + Math.random().toString(36).slice(2, 8).toUpperCase();
  const inquiry = {
    reference,
    ...f,
    guestCount: guests,
    createdAt: new Date().toISOString(),
  };

  try {
    const store = getStore("ignite-inquiries");
    await store.setJSON(`${inquiry.createdAt}_${reference}`, inquiry);
  } catch (err) {
    console.error("book-event: could not save inquiry", err);
    return jsonResponse(500, {
      ok: false,
      error: "We couldn't save your inquiry right now.",
    });
  }

  let emailed = false;
  if (process.env.RESEND_API_KEY) {
    try {
      await notifyBusiness(inquiry);
      emailed = true;
    } catch (err) {
      // The inquiry is already saved, so the customer still gets success.
      console.error("book-event: notification email failed", err);
    }
  }

  return jsonResponse(200, { ok: true, reference, emailed });
};

async function notifyBusiness(q) {
  const to = process.env.BOOKING_NOTIFY_EMAIL || DEFAULT_NOTIFY;
  const from = process.env.FROM_EMAIL || "Ignite BBQ Website <onboarding@resend.dev>";
  const row = (label, value) =>
    `<tr><td style="padding:6px 14px 6px 0;color:#8a6a50;vertical-align:top;">${label}</td><td style="padding:6px 0;">${esc(value)}</td></tr>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to,
      reply_to: q.email,
      subject: `New event inquiry: ${q.eventType} on ${q.eventDate} (${q.reference})`,
      html: `
        <div style="font-family:Arial,sans-serif;color:#1d140e;font-size:15px;">
          <h2 style="margin:0 0 12px;color:#c2410c;">New event booking inquiry</h2>
          <table style="border-collapse:collapse;">
            ${row("Reference", q.reference)}
            ${row("Name", q.name)}
            ${row("Email", q.email)}
            ${row("Phone", q.phone)}
            ${row("Event type", q.eventType)}
            ${row("Event date", q.eventDate)}
            ${row("Location", q.location)}
            ${row("Guests", q.guestCount)}
            ${row("Details", q.details || "(none)")}
          </table>
          <p style="margin-top:16px;color:#8a6a50;">Reply to this email to answer ${esc(q.name)} directly.</p>
        </div>`,
    }),
  });

  if (!res.ok) {
    throw new Error(`Resend API error: ${res.status} ${await res.text()}`);
  }
}

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
