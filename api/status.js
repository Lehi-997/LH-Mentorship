// Asks Stack Hero whether a prompt was paid.
const FEE = parseInt(process.env.FEE || '250', 10);
module.exports = async (req, res) => {
  const txn = String((req.query && req.query.txn) || '');
  if (!/^TRX[A-Z0-9]{6,40}$/.test(txn)) return res.status(400).json({ ok: false });
  try {
    const r = await fetch('https://stackhero.co.ke/v1/tstatus', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Account-Id': process.env.STACKHERO_ACCOUNT_ID, 'X-Secret-Key': process.env.STACKHERO_SECRET_KEY },
      body: JSON.stringify({ transaction_request_id: txn })
    }).then(x => x.json());
    const d = (r && r.success && r.data) || {};
    if (d.status === 'success' && Number(d.amount || FEE) >= FEE) return res.status(200).json({ ok: true, status: 'paid', receipt: d.mpesa_receipt || '' });
    return res.status(200).json({ ok: true, status: ['cancelled', 'timeout', 'failed'].includes(d.status) ? d.status : 'pending' });
  } catch (e) { console.error(e); return res.status(500).json({ ok: false }); }
};
