const { getStore, connectLambda } = require("@netlify/blobs");
const {
  MAX_BOOKINGS,
  getCurrentBatchKey,
  generateOrderNumber,
  jsonResponse,
} = require("./_shared");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return jsonResponse(405, { error: "Method not allowed." });
  }

  connectLambda(event);

  let data;
  try {
    data = JSON.parse(event.body || "{}");
  } catch {
    return jsonResponse(400, { error: "Invalid request body." });
  }

  const name = String(data.name || "").trim();
  const email = String(data.email || "").trim();

  if (!name || !email) {
    return jsonResponse(400, { error: "Please fill in every field." });
  }

  if (!EMAIL_RE.test(email)) {
    return jsonResponse(400, { error: "That email address doesn't look right." });
  }

  try {
    const store = getStore("ignite-orders");
    const batchKey = getCurrentBatchKey();
    const orders = (await store.get(batchKey, { type: "json" })) || [];

    if (orders.length >= MAX_BOOKINGS) {
      return jsonResponse(409, { error: "Sold out for this week.", spotsLeft: 0 });
    }

    const order = {
      orderNumber: generateOrderNumber(),
      name,
      email,
      pickupDate: batchKey,
      paid: false,
      createdAt: new Date().toISOString(),
    };

    orders.push(order);
    await store.setJSON(batchKey, orders);

    if (process.env.RESEND_API_KEY) {
      try {
        await sendConfirmationEmail(order);
      } catch (emailErr) {
        console.error("Email send failed:", emailErr);
      }
    }

    return jsonResponse(200, {
      orderNumber: order.orderNumber,
      spotsLeft: Math.max(MAX_BOOKINGS - orders.length, 0),
    });
  } catch (err) {
    console.error("create-order error:", err);
    return jsonResponse(500, { error: "Something went wrong saving your order." });
  }
};

async function sendConfirmationEmail(order) {
  const fromAddress = process.env.FROM_EMAIL || "Ignite BBQ <orders@ignitebbq.com>";

  const html = `
    <div style="margin:0;padding:0;background:#0b0502;font-family:Georgia, 'Times New Roman', serif;color:#f7e7d1;">
      <div style="max-width:640px;margin:0 auto;padding:32px 20px;">
        <div style="background:linear-gradient(180deg,#1a0903 0%, #0b0502 100%);border:1px solid rgba(255,122,26,0.28);border-radius:24px;overflow:hidden;box-shadow:0 0 40px rgba(255,82,0,0.15);">

          <div style="padding:32px 32px 18px;text-align:center;border-bottom:1px solid rgba(255,122,26,0.15);">
            <div style="font-size:12px;letter-spacing:3px;text-transform:uppercase;color:#ff9b4a;margin-bottom:10px;">
              Ignite BBQ
            </div>
            <h1 style="margin:0;color:#fff1dc;font-size:36px;line-height:1;">
              Order Confirmed 🔥
            </h1>
            <p style="margin:14px 0 0;color:#d7b48a;font-size:16px;line-height:1.6;">
              Your weekly BBQ order has been received.
            </p>
          </div>

          <div style="padding:28px 32px;">
            <p style="margin:0 0 16px;color:#f7e7d1;font-size:16px;line-height:1.7;">
              Hi ${escapeHtml(order.name)},
            </p>

            <p style="margin:0 0 18px;color:#f7e7d1;font-size:16px;line-height:1.7;">
              Thanks for ordering from Ignite BBQ. Your order has been confirmed and added to this week's list.
            </p>

            <div style="background:rgba(255,122,26,0.08);border:1px solid rgba(255,122,26,0.2);border-radius:18px;padding:20px 22px;margin:22px 0;">
              <p style="margin:0 0 10px;color:#cfa06c;font-size:12px;letter-spacing:2px;text-transform:uppercase;">
                Order Number
              </p>
              <p style="margin:0;color:#fff1dc;font-size:28px;font-weight:bold;">
                ${escapeHtml(order.orderNumber)}
              </p>
            </div>

            <div style="background:linear-gradient(180deg,rgba(255,100,20,0.12),rgba(255,60,0,0.06));border:1px solid rgba(255,122,26,0.24);border-radius:18px;padding:20px 22px;margin:22px 0;">
              <p style="margin:0 0 10px;color:#ffb06a;font-size:12px;letter-spacing:2px;text-transform:uppercase;">
                Payment Details
              </p>
              <p style="margin:0;color:#fff1dc;font-size:16px;line-height:1.8;">
                Total: <strong>\$27.00</strong><br>
                Please send your e-transfer before pickup or upon arrival to:
              </p>
              <p style="margin:12px 0 0;color:#ffcf9d;font-size:22px;font-weight:bold;">
                samirfa99@gmail.com
              </p>
            </div>

            <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,122,26,0.14);border-radius:18px;padding:18px 20px;margin:22px 0;">
              <p style="margin:0;color:#f7e7d1;font-size:16px;line-height:1.8;">
                Pickup date: <strong>Saturday, ${escapeHtml(order.pickupDate)}</strong>
              </p>
            </div>

            <p style="margin:18px 0 0;color:#d7b48a;font-size:15px;line-height:1.7;">
              Please keep this email for your records and have your order number ready if needed.
            </p>

            <p style="margin:14px 0 0;color:#d7b48a;font-size:15px;line-height:1.7;">
              We appreciate your support — see you at the smoker.
            </p>
          </div>

          <div style="padding:18px 32px 30px;text-align:center;border-top:1px solid rgba(255,122,26,0.15);color:#a67c58;font-size:13px;line-height:1.6;">
            Ignite BBQ · Real Flavor. Real Fire.
          </div>
        </div>
      </div>
    </div>
  `;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromAddress,
      to: order.email,
      subject: `Ignite BBQ Order Confirmation — ${order.orderNumber}`,
      html,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Resend API error: ${res.status} ${text}`);
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}