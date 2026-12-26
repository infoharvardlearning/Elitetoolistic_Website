/**
 * Zaakpay Return Callback Handler for Vercel Serverless
 */
export default async function handler(req, res) {
  let orderId = '';
  let responseCode = '';
  let responseDescription = '';
  let amountPaisa = '';
  let pgTransId = '';

  if (req.method === 'POST') {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        const parsed = new URLSearchParams(body);
        orderId = parsed.get('orderId') || '';
        responseCode = parsed.get('responseCode') || '';
        responseDescription = parsed.get('responseDescription') || '';
        amountPaisa = parsed.get('amount') || '';
        pgTransId = parsed.get('pgTransId') || '';
      } catch (e) {}
    } else if (body && typeof body === 'object') {
      orderId = body.orderId || '';
      responseCode = body.responseCode || '';
      responseDescription = body.responseDescription || '';
      amountPaisa = body.amount || '';
      pgTransId = body.pgTransId || '';
    }
  }

  // Fallback to query parameters
  if (!orderId && req.query) {
    orderId = req.query.orderId || req.query.txnid || '';
    responseCode = req.query.responseCode || '';
    responseDescription = req.query.responseDescription || req.query.msg || '';
    amountPaisa = req.query.amount || '';
    pgTransId = req.query.pgTransId || '';
  }

  const isSuccess = responseCode === '100' || responseCode === '402';
  const amountRupees = amountPaisa ? (Number(amountPaisa) / 100).toFixed(2) : '100.00';

  const query = new URLSearchParams({
    gateway: 'zaakpay',
    status: isSuccess ? 'success' : 'failure',
    orderId: orderId,
    txnid: orderId,
    order_id: orderId,
    amount: amountRupees,
    pgTransId: pgTransId,
    code: responseCode,
    msg: responseDescription
  }).toString();

  const redirectUrl = isSuccess ? `/success?${query}` : `/failure?${query}`;
  res.writeHead(302, { Location: redirectUrl });
  res.end();
}
