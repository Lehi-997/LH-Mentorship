// Sends the M-Pesa prompt. Secret key stays here (Vercel environment variable).
const FEE = parseInt(process.env.FEE || '250', 10);
function norm(p) {
  let d = String(p || '').replace(/\D/g, '');
  if (d.length === 10 && d[0] === '0') d = '254' + d.slice(1);
  return /^254[17]\d{8}$/.test(d) ? d : '';
}
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } } b = b || {};
  const ref = String(b.ref || '').toUpperCase(), phone = norm(b.phone);
  if (!/^[A-Z0-9]{6,12}$/.test(ref)) return res.status(400).json({ ok: false, error: 'Bad reference.' });
  if (!phone) return res.status(400).json({ ok: false, error: 'Please enter a valid Safaricom number.' });
  try {
    const r = await fetch('https://stackhero.co.ke/v1/stkpush', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Account-Id': process.env.STACKHERO_ACCOUNT_ID, 'X-Secret-Key': process.env.STACKHERO_SECRET_KEY },
      body: JSON.stringify({ phone, amount: FEE, reference: ref, description: 'Nexus Mentor' })
    }).then(x => x.json());
    if (!r.success) {
      console.error('stkpush', JSON.stringify(r.error || r));
      const c = r.error && r.error.code;
      return res.status(502).json({ ok: false, error: c === 'rate_limited' ? 'Too many attempts. Wait a minute and try again.' : 'We could not send the prompt right now.' });
    }
    return res.status(200).json({ ok: true, txn: r.data.transaction_request_id });
  } catch (e) { console.error(e); return res.status(500).json({ ok: false, error: 'Something went wrong.' }); }
};
