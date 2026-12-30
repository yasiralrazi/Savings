// Vercel function: forwards requests to Google Apps Script, keeping its URL private.
module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  try {
    const r = await fetch(process.env.SHEET_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify(req.body),
    });
    res.status(200).json(await r.json());
  } catch {
    res.status(502).json({ error: "sheet" });
  }
};
