import { inspect, BadInput } from "./core.mjs";

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", "x-robots-tag": "noindex" } });

export default async (req) => {
  const from = req.headers.get("sec-fetch-site"); // set by browsers, and can't be faked by another site's page
  if (from && from !== "same-origin") return json({ error: "Please use the checker on our website." }, 403);
  let url;
  try {
    const text = await req.text();
    if (text.length > 1000) throw 0;
    url = JSON.parse(text).url;
  } catch { return json({ error: "Type your website address first." }, 400); }
  try { return json(await inspect(url)); }
  catch (e) {
    if (e instanceof BadInput) return json({ error: e.message }, 400);
    console.error("site-check", e?.code || e?.message);
    return json({ error: "Our checker had a problem. Try again in a minute." }, 500);
  }
};

export const config = { path: "/api/site-check", method: "POST", rateLimit: { windowSize: 60, windowLimit: 8, aggregateBy: ["ip", "domain"] } };
