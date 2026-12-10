/** Clears the site's content cache after editing data outside the admin panel.
 *   node --env-file=.env.local scripts/revalidate.mjs [baseUrl] [tag ...]
 */
const [base = "http://localhost:3000", ...tags] = process.argv.slice(2);
const res = await fetch(`${base}/api/revalidate`, {
  method: "POST",
  headers: { authorization: `Bearer ${process.env.REVALIDATE_SECRET}`, "content-type": "application/json" },
  body: JSON.stringify(tags.length ? { tags } : {}),
});
console.log(res.status, await res.text());
