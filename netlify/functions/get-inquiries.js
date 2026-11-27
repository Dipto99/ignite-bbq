// Admin-only: lists event booking inquiries for /admin.html.
// Protected by the ADMIN_KEY environment variable.
const { getStore, connectLambda } = require("@netlify/blobs");
const { jsonResponse } = require("./_shared");

exports.handler = async (event) => {
  connectLambda(event);

  if (!process.env.ADMIN_KEY) {
    return jsonResponse(500, {
      error: "Admin access isn't configured yet. Set the ADMIN_KEY environment variable in Netlify.",
    });
  }
  const provided = event.headers["x-admin-key"];
  if (!provided || provided !== process.env.ADMIN_KEY) {
    return jsonResponse(401, { error: "Incorrect admin key." });
  }

  try {
    const store = getStore("ignite-inquiries");
    const { blobs } = await store.list();
    const inquiries = (
      await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" })))
    ).filter(Boolean);
    inquiries.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    return jsonResponse(200, { inquiries });
  } catch (err) {
    console.error("get-inquiries error:", err);
    return jsonResponse(500, { error: "Could not load inquiries.", detail: err.message });
  }
};
