// Admin-only, read-only: shows orders saved by the old v1 ordering system
// (before ordering moved to Instagram), so past records aren't lost.
// Safe to delete this file once you no longer need those records.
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
    const store = getStore("ignite-orders");
    const { blobs } = await store.list();
    const batches = await Promise.all(
      blobs.map(async (b) => ({
        pickupDate: b.key,
        orders: (await store.get(b.key, { type: "json" })) || [],
      }))
    );
    batches.sort((a, b) => (a.pickupDate < b.pickupDate ? 1 : -1));
    return jsonResponse(200, { batches });
  } catch (err) {
    console.error("get-orders error:", err);
    return jsonResponse(500, { error: "Could not load orders.", detail: err.message });
  }
};
