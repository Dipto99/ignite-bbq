// RETIRED in v2: online ordering and checkout were removed. Customers now
// order through Instagram. This stub only answers "gone" so nothing can
// be booked or charged through the old endpoint.
// You can delete this file.
exports.handler = async () => ({
  statusCode: 410,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    error: "Online ordering has moved to Instagram: https://www.instagram.com/ignitebbq.26/",
  }),
});
