import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import crypto from 'crypto';

function apiCheckoutPlugin() {
  const devTransactions = new Map();

  return {
    name: 'api-checkout-plugin',
    configureServer(server) {
      // PayU Return / Callback Middleware
      const payuCallbackHandler = (req, res) => {
        let body = '';
        req.on('data', chunk => {
          body += chunk.toString();
        });

        req.on('end', () => {
          let status = 'failure';
          let txnid = '';
          let amount = '';
          try {
            const parsed = new URLSearchParams(body);
            status = (parsed.get('status') || '').toLowerCase();
            txnid = parsed.get('txnid') || '';
            amount = parsed.get('amount') || '';
          } catch (e) {}

          const isSuccess = status === 'success' || (req.url && req.url.includes('status=success'));
          const query = new URLSearchParams({
            status: isSuccess ? 'success' : 'failure',
            txnid: txnid || '',
            amount: amount || '',
            gateway: 'payu'
          }).toString();

          const redirectPath = isSuccess ? `/success?${query}` : `/failure?${query}`;
          res.writeHead(302, { Location: redirectPath });
          res.end();
        });
      };

      // Zaakpay Return / Callback Middleware
      const zaakpayCallbackHandler = (req, res) => {
        let body = '';
        req.on('data', chunk => {
          body += chunk.toString();
        });

        req.on('end', () => {
          let orderId = '';
          let responseCode = '';
          let responseDescription = '';
          let amountPaisa = '';
          let pgTransId = '';
          let checksum = '';

          try {
            const parsed = new URLSearchParams(body);
            orderId = parsed.get('orderId') || '';
            responseCode = parsed.get('responseCode') || '';
            responseDescription = parsed.get('responseDescription') || '';
            amountPaisa = parsed.get('amount') || '';
            pgTransId = parsed.get('pgTransId') || '';
            checksum = parsed.get('checksum') || '';
          } catch (e) {}

          if (!orderId && req.url) {
            try {
              const urlObj = new URL(req.url, 'http://localhost:3000');
              orderId = urlObj.searchParams.get('orderId') || '';
              responseCode = urlObj.searchParams.get('responseCode') || '';
              responseDescription = urlObj.searchParams.get('responseDescription') || '';
              amountPaisa = urlObj.searchParams.get('amount') || '';
              pgTransId = urlObj.searchParams.get('pgTransId') || '';
              checksum = urlObj.searchParams.get('checksum') || '';
            } catch (e) {}
          }

          const isSuccess = responseCode === '100' || responseCode === '402' || (req.url && req.url.includes('status=success'));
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

          const redirectPath = isSuccess ? `/success?${query}` : `/failure?${query}`;
          res.writeHead(302, { Location: redirectPath });
          res.end();
        });
      };

      // Zaakpay Status Verification Middleware
      const zaakpayStatusHandler = async (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Access-Control-Allow-Origin', '*');
        const urlObj = new URL(req.url, 'http://localhost:3000');
        const orderId = urlObj.searchParams.get('orderId') || urlObj.searchParams.get('txn') || urlObj.searchParams.get('client_txn_id') || '';
        if (!orderId) {
          res.statusCode = 400;
          return res.end(JSON.stringify({ status: 'error', message: 'Missing orderId parameter' }));
        }

        try {
          const secretKey = process.env.ZAAKPAY_SECRET_KEY || '118e1112c21b49dc9fab715379a27f4e';
          const mid = process.env.ZAAKPAY_MERCHANT_IDENTIFIER || 'eb4dbfce670645f39f6d44586032e888';
          const statusPayload = {
            merchantIdentifier: mid,
            orderId: orderId,
            version: 13
          };
          const jsonPayloadStr = JSON.stringify(statusPayload);
          const checksum = crypto.createHmac('sha256', secretKey).update(jsonPayloadStr).digest('hex');

          const checkRes = await fetch(process.env.ZAAKPAY_STATUS_URL || 'https://api.zaakpay.com/api/payments/v1/status', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'checksum': checksum
            },
            body: jsonPayloadStr
          });

          if (checkRes.ok) {
            const checkData = await checkRes.json();
            const code = checkData?.message?.code;
            if (code === 100 || code === 402) {
              const orderDetail = checkData?.data?.orders?.[0]?.orderDetail;
              const amt = orderDetail?.amount ? (Number(orderDetail.amount) / 100).toFixed(2) : '100';
              return res.end(JSON.stringify({
                status: 'SUCCESS',
                verified: true,
                orderId: orderId,
                amount: amt,
                redirect: `/success?gateway=zaakpay&txnid=${encodeURIComponent(orderId)}&order_id=${encodeURIComponent(orderId)}&amount=${encodeURIComponent(amt)}`,
                data: checkData
              }));
            }
          }
        } catch (e) {
          console.warn('Zaakpay status verification check failed:', e);
        }

        const localTxn = devTransactions.get(orderId);
        if (localTxn && localTxn.status === 'SUCCESS') {
          return res.end(JSON.stringify({
            status: 'SUCCESS',
            verified: true,
            orderId: orderId,
            amount: localTxn.amount || '100',
            redirect: `/success?gateway=zaakpay&txnid=${encodeURIComponent(orderId)}&order_id=${encodeURIComponent(orderId)}&amount=${encodeURIComponent(localTxn.amount || '100')}`
          }));
        }

        res.end(JSON.stringify({
          status: 'PENDING',
          verified: false,
          orderId: orderId,
          message: 'Waiting for Zaakpay confirmation.'
        }));
      };

      // Shaymavenue Status Verification Middleware
      const shaymStatusHandler = async (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Access-Control-Allow-Origin', '*');
        const urlObj = new URL(req.url, 'http://localhost:3000');
        const txnId = urlObj.searchParams.get('txn') || urlObj.searchParams.get('client_txn_id') || '';
        if (!txnId) {
          res.statusCode = 400;
          return res.end(JSON.stringify({ status: 'error', message: 'Missing txn parameter' }));
        }

        try {
          const checkRes = await fetch('https://shaymavenue.in/api/v1/check_status', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'User-Agent': 'EliteToolistic/1.0' },
            body: JSON.stringify({
              mid: 'SHYAM9746534378',
              apikey: 'Qm9@Lx4#Tp7!Vz2$',
              client_txn_id: txnId,
              route: 1
            })
          });
          const checkData = await checkRes.json();
          const remoteStatus = ((checkData?.data?.status || checkData?.status || '') + '').toUpperCase();
          if (remoteStatus === 'SUCCESS') {
            return res.end(JSON.stringify({
              status: 'SUCCESS',
              verified: true,
              client_txn_id: txnId,
              amount: checkData?.data?.amount || '100',
              utr: checkData?.data?.utr || '',
              redirect: `/success?gateway=shaymavenue&txnid=${encodeURIComponent(txnId)}&amount=${encodeURIComponent(checkData?.data?.amount || '100')}`
            }));
          }
        } catch (e) {}

        const localTxn = devTransactions.get(txnId);
        if (localTxn && localTxn.status === 'SUCCESS') {
          return res.end(JSON.stringify({
            status: 'SUCCESS',
            verified: true,
            client_txn_id: txnId,
            amount: localTxn.amount || '100',
            redirect: `/success?gateway=shaymavenue&txnid=${encodeURIComponent(txnId)}&amount=${encodeURIComponent(localTxn.amount || '100')}`
          }));
        }

        res.end(JSON.stringify({
          status: 'PENDING',
          verified: false,
          client_txn_id: txnId,
          message: 'Waiting for payment confirmation.'
        }));
      };

      // PayAlma Status Verification Middleware
      const payalmaStatusHandler = async (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Access-Control-Allow-Origin', '*');
        const urlObj = new URL(req.url, 'http://localhost:3000');
        const txnId = urlObj.searchParams.get('txn') || urlObj.searchParams.get('client_txn_id') || '';
        const action = (urlObj.searchParams.get('action') || '').toLowerCase();

        if (!txnId) {
          res.statusCode = 400;
          return res.end(JSON.stringify({ status: 'error', message: 'Missing txn parameter' }));
        }

        const localTxn = devTransactions.get(txnId);

        // If transaction is verified as SUCCESS locally (e.g. by Webhook or API status verification)
        if (localTxn && localTxn.status === 'SUCCESS') {
          const amt = localTxn?.amount || '100';
          return res.end(JSON.stringify({
            status: 'SUCCESS',
            verified: true,
            client_txn_id: txnId,
            amount: amt,
            redirect: `/success?gateway=payalma&txnid=${encodeURIComponent(txnId)}&amount=${encodeURIComponent(amt)}`
          }));
        }

        // Check remote PayAlma status if purchase ID is present
        if (localTxn?.payalma_id) {
          try {
            const checkRes = await fetch(`https://gate.payalma.com/api/v1/purchases/${localTxn.payalma_id}/`, {
              headers: {
                'Authorization': 'Bearer q_H9dTYyAEtoFVVhGPkREQLc27gGVIq3g8EONZemZN4wEvcqcZBou-7LckEecYcxVyjW46kSrvV6sSSNNnOWXA=='
              }
            });
            if (checkRes.ok) {
              const checkData = await checkRes.json();
              if (checkData.status === 'paid' || checkData.marked_as_paid === true) {
                if (localTxn) localTxn.status = 'SUCCESS';
                const amt = localTxn?.amount || '100';
                return res.end(JSON.stringify({
                  status: 'SUCCESS',
                  verified: true,
                  client_txn_id: txnId,
                  amount: amt,
                  redirect: `/success?gateway=payalma&txnid=${encodeURIComponent(txnId)}&amount=${encodeURIComponent(amt)}`
                }));
              }
            }
          } catch (e) {}
        }

        res.end(JSON.stringify({
          status: 'PENDING',
          verified: false,
          client_txn_id: txnId,
          message: 'Awaiting PayAlma gateway confirmation...'
        }));
      };

      const checkoutHandler = async (req, res, next) => {
        if (req.method === 'OPTIONS') {
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
          res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Forwarded-For, X-Requested-With');
          res.statusCode = 204;
          return res.end();
        }

        if (req.method === 'GET') {
          res.setHeader('Content-Type', 'application/json');
          res.statusCode = 200;
          return res.end(JSON.stringify({
            status: 'active',
            gateways: ['payu', 'zaakpay', 'payg', 'shaymavenue', 'payalma'],
            message: 'EliteToolistic Multi-Gateway Vite Dev API is active'
          }));
        }

        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          return res.end(JSON.stringify({ error: 'Method not allowed' }));
        }

        let body = '';
        req.on('data', chunk => {
          body += chunk.toString();
        });

        req.on('end', async () => {
          try {
            let input = JSON.parse(body || '{}');
            const gateway = (input.gateway || 'payu').toLowerCase();

            // Determine Order Amount (in INR Rupees)
            let originalAmount = 100.00;
            if (input.originalAmount && Number(input.originalAmount) > 0) {
              originalAmount = Math.round(Number(input.originalAmount) * 100) / 100;
            } else if (input.amount && Number(input.amount) > 0) {
              originalAmount = Math.round(Number(input.amount) * 100) / 100;
            } else if (input.purchase && Array.isArray(input.purchase.products)) {
              let sum = 0;
              for (const prod of input.purchase.products) {
                const price = Number(prod.price) || 0;
                const qty = Number(prod.quantity) || 1;
                sum += (price * qty);
              }
              originalAmount = sum > 10000 ? Math.round(sum) / 100 : Math.round(sum * 100) / 100;
            }

            let orderAmount = originalAmount;

            // Coupon verification & discount deduction
            const appliedCoupon = String(input.coupon || input.couponApplied || input.discount_code || '').trim().toUpperCase();
            let couponDiscount = 0;

            if (appliedCoupon) {
              switch (appliedCoupon) {
                case 'ELITE21':
                  couponDiscount = 21000.00;
                  break;
                case 'ELITEOFF':
                  couponDiscount = 9000.00;
                  break;
                case 'ELITE5000':
                  couponDiscount = 5000.00;
                  break;
                case 'ELITE4500':
                  couponDiscount = 4500.00;
                  break;
                case 'ELITE10':
                  couponDiscount = Math.round(originalAmount * 10) / 100;
                  break;
                case 'TEST987':
                case 'ELITETEST10':
                  couponDiscount = Math.max(0, originalAmount - 10.00);
                  break;
                case 'ELITETEST100':
                case 'TEST100':
                  couponDiscount = Math.max(0, originalAmount - 100.00);
                  break;
                case 'ELITE140':
                case 'ELITEPARTPAY':
                  // Expired coupons - no discount
                  couponDiscount = 0;
                  break;
              }

              if (couponDiscount > 0) {
                if (input.originalAmount && Number(input.originalAmount) > 0) {
                  orderAmount = Math.max(1.00, Number(input.originalAmount) - couponDiscount);
                } else if (input.amount && Number(input.amount) > 0) {
                  const explicitAmount = Number(input.amount);
                  if (Math.abs(explicitAmount - (originalAmount - couponDiscount)) < 2.0) {
                    orderAmount = Math.max(1.00, explicitAmount);
                  } else {
                    orderAmount = Math.max(1.00, originalAmount - couponDiscount);
                  }
                } else {
                  orderAmount = Math.max(1.00, originalAmount - couponDiscount);
                }
              }
            } else if (input.amount && Number(input.amount) > 0) {
              orderAmount = Math.round(Number(input.amount) * 100) / 100;
            }

            orderAmount = Math.max(1.00, Math.round(orderAmount * 100) / 100);

            // Extract Customer Information
            const fullName = (input.customer?.name || input.client?.full_name || 'Valued Learner').trim();
            const nameParts = fullName.split(' ');
            const firstName = nameParts[0] || 'Valued';
            const lastName = nameParts.slice(1).join(' ') || 'Learner';
            const email = (input.customer?.email || input.client?.email || 'customer@elitetoolistic.com').trim();
            let mobile = (input.customer?.mobile || input.client?.phone || '9876543210').trim();
            if (!mobile || mobile.replace(/[^0-9]/g, '').length < 10) {
              mobile = '9876543210';
            }

            const origin = input.origin || 'http://localhost:3000';
            const redirectUrl = input.redirect_url || input.success_redirect || `${origin}/success`;
            const uniqueRequestId = 'ORD' + Date.now().toString().slice(-10) + Math.floor(Math.random() * 900 + 100);

            // ============================================
            // 1. PayU Gateway Flow
            // ============================================
            if (gateway === 'payu') {
              const PAYU_KEY = 'uGwFHE';
              const PAYU_SALT = 'RGTXMuIy9KQtE2BXzDaEt64xUFukX8VI';
              const PAYU_CLIENT_ID = 'e8d7d32f00844387cafdb5b13c4b4bdb43ded59f0e4483fd0db5c246a60305b1';
              const PAYU_CLIENT_SECRET = 'f7f72dfe17ae222aec26a33ad43bbbc6aa1fe0227e508ad35140c3db20434e84';
              const PAYU_ACTION_URL = 'https://secure.payu.in/_payment';

              const txnid = 'TXN' + Date.now().toString().slice(-10) + Math.floor(Math.random() * 900 + 100);
              const amountFormatted = orderAmount.toFixed(2);
              const productInfo = 'Elite Toolistic Course Enrollment';
              const surl = `${origin}/api/payu_callback.php?status=success`;
              const furl = `${origin}/api/payu_callback.php?status=failure`;

              // Standard PayU hash sequence:
              // key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||SALT
              const hashString = [PAYU_KEY, txnid, amountFormatted, productInfo, firstName, email, '', '', '', '', '', '', '', '', '', '', PAYU_SALT].join('|');
              const hash = crypto.createHash('sha512').update(hashString).digest('hex').toLowerCase();

              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.setHeader('Access-Control-Allow-Origin', '*');
              return res.end(JSON.stringify({
                success: true,
                gateway: 'payu',
                action: PAYU_ACTION_URL,
                params: {
                  key: PAYU_KEY,
                  txnid: txnid,
                  amount: amountFormatted,
                  productinfo: productInfo,
                  firstname: firstName,
                  lastname: lastName,
                  email: email,
                  phone: mobile,
                  surl: surl,
                  furl: furl,
                  hash: hash,
                  service_provider: 'payu_paisa'
                }
              }));
            }

            // ============================================
            // 2. Zaakpay (Mobikwik) Gateway Flow
            // Docs: https://developer.zaakpay.com/docs/redirect-flow
            // ============================================
            if (gateway === 'zaakpay') {
              const ZAAKPAY_MID = process.env.ZAAKPAY_MERCHANT_IDENTIFIER || 'eb4dbfce670645f39f6d44586032e888';
              const ZAAKPAY_KEY = process.env.ZAAKPAY_SECRET_KEY || '118e1112c21b49dc9fab715379a27f4e';
              const ZAAKPAY_ACTION_URL = process.env.ZAAKPAY_ACTION_URL || 'https://api.zaakpay.com/api/paymentTransact/V13';

              const orderId = 'ZP' + Date.now().toString().slice(-10) + Math.floor(Math.random() * 900 + 100);
              const amountPaisa = String(Math.round(orderAmount * 100));

              let cleanFirst = firstName.replace(/[^a-zA-Z0-9]/g, '').trim() || 'Learner';
              let cleanLast = lastName.replace(/[^a-zA-Z0-9]/g, '').trim() || 'Student';
              if (cleanFirst.toLowerCase() === cleanLast.toLowerCase()) {
                cleanLast = 'Student';
              }
              cleanFirst = cleanFirst.slice(0, 30);
              cleanLast = cleanLast.slice(0, 30);

              // Zaakpay production requires a public HTTPS return URL matching the registered merchant domain
              const isLocalOrigin = !origin || origin.includes('localhost') || origin.includes('127.0.0.1') || origin.startsWith('http://');
              const returnUrl = (isLocalOrigin || !input.returnUrl) ? 'https://elitetoolistic.com/api/zaakpay_callback.php' : input.returnUrl;
              const productDescription = 'Elite Toolistic Course Enrollment';
              const txnDate = new Date().toISOString().slice(0, 10);

              const params = {
                amount: amountPaisa,
                buyerCountry: 'IND',
                buyerEmail: email,
                buyerFirstName: cleanFirst,
                buyerLastName: cleanLast,
                buyerPhoneNumber: mobile,
                currency: 'INR',
                merchantIdentifier: ZAAKPAY_MID,
                merchantIpAddress: '127.0.0.1',
                mode: '0', // 0 = Skip domain check
                orderId: orderId,
                productDescription: productDescription,
                purpose: '0', // 0 = Service
                returnUrl: returnUrl,
                showMobile: 'DETECT',
                txnDate: txnDate, // Required by Zaakpay to index and display in merchant dashboard
                txnType: '1',
                zpPayOption: '1' // 1 = button_redirect
              };

              const sortedKeys = Object.keys(params).sort();
              let checksumStr = '';
              for (const k of sortedKeys) {
                if (params[k] !== undefined && params[k] !== null && params[k] !== '') {
                  checksumStr += `${k}=${params[k]}&`;
                }
              }

              const checksum = crypto.createHmac('sha256', ZAAKPAY_KEY).update(checksumStr).digest('hex');
              params.checksum = checksum;

              devTransactions.set(orderId, {
                gateway: 'zaakpay',
                orderId: orderId,
                amount: orderAmount,
                customer_name: fullName,
                customer_email: email,
                status: 'PENDING',
                created_at: new Date().toISOString()
              });

              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.setHeader('Access-Control-Allow-Origin', '*');
              return res.end(JSON.stringify({
                success: true,
                gateway: 'zaakpay',
                action: ZAAKPAY_ACTION_URL,
                orderId: orderId,
                params: params
              }));
            }

            // ============================================
            // 3. Shaymavenue (BiswaITSolution) Gateway Flow
            // ============================================
            if (gateway === 'shaymavenue' || gateway === 'shaym' || gateway === 'upi') {
              const shaymMid = 'SHYAM9746534378';
              const shaymApiKey = 'Qm9@Lx4#Tp7!Vz2$';
              const shaymBaseUrl = 'https://shaymavenue.in/api/v1';
              const clientTxnId = 'SHYAM' + Date.now().toString().slice(-10) + Math.floor(Math.random() * 900 + 100);
              const amountStr = String(Math.round(orderAmount));

              let upiLink = '';
              let respData = null;

              try {
                const response = await fetch(`${shaymBaseUrl}/create_order`, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': 'EliteToolistic/1.0'
                  },
                  body: JSON.stringify({
                    mid: shaymMid,
                    apikey: shaymApiKey,
                    client_txn_id: clientTxnId,
                    amount: amountStr,
                    customer_mobile: mobile
                  })
                });
                respData = await response.json();
                if (respData && (respData.status === true || String(respData.status) === '1' || String(respData.status).toLowerCase() === 'true') && respData.upiLink) {
                  upiLink = respData.upiLink;
                }
              } catch (err) {
                console.warn('Vite Shaymavenue order creation error:', err);
              }

              if (!upiLink) {
                upiLink = `upi://pay?pa=paytm-83967761@ptybl&pn=ELITE%20TOOLISTIC&mc=7372&tr=${clientTxnId}&am=${amountStr}&cu=INR`;
              }

              devTransactions.set(clientTxnId, {
                gateway: 'shaymavenue',
                client_txn_id: clientTxnId,
                amount: orderAmount,
                customer_name: fullName,
                customer_email: email,
                customer_mobile: mobile,
                upiLink: upiLink,
                created_at: new Date().toISOString(),
                status: 'PENDING'
              });

              const checkoutUrl = `/api/pay_shaym.html?txn=${encodeURIComponent(clientTxnId)}&amount=${encodeURIComponent(amountStr)}&upi=${encodeURIComponent(upiLink)}`;

              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.setHeader('Access-Control-Allow-Origin', '*');
              return res.end(JSON.stringify({
                success: true,
                gateway: 'shaymavenue',
                checkout_url: checkoutUrl,
                PaymentProcessUrl: checkoutUrl,
                client_txn_id: clientTxnId,
                upiLink: upiLink,
                amount: orderAmount,
                raw: respData
              }));
            }

            // ============================================
            // 3. PayAlma Gateway Flow
            // ============================================
            if (gateway === 'payalma') {
              const PAYALMA_API_URL = 'https://gate.payalma.com/api/v1/purchases/';
              const PAYALMA_BRAND_ID = '9a0999f4-1298-4336-8b85-7c5d86238553';
              const PAYALMA_API_KEY = 'q_H9dTYyAEtoFVVhGPkREQLc27gGVIq3g8EONZemZN4wEvcqcZBou-7LckEecYcxVyjW46kSrvV6sSSNNnOWXA==';
              const PAYALMA_UPI_VPA = 'payalma@icici';

              const clientTxnId = ('ALMA' + Date.now() + Math.random().toString(36).substring(2, 6)).toUpperCase();
              const amountStr = orderAmount.toFixed(2);
              const upiLink = `upi://pay?pa=${PAYALMA_UPI_VPA}&pn=ELITE%20TOOLISTIC&mc=7372&tr=${clientTxnId}&am=${amountStr}&cu=INR`;

              let payalmaData = null;
              try {
                const paisaAmount = Math.round(orderAmount * 100);
                let payalmaProducts = [];
                if (input.purchase && Array.isArray(input.purchase.products) && input.purchase.products.length === 1) {
                  payalmaProducts = [
                    {
                      name: input.purchase.products[0].name || 'Course Enrollment',
                      price: paisaAmount,
                      quantity: 1
                    }
                  ];
                } else if (input.purchase && Array.isArray(input.purchase.products) && input.purchase.products.length > 1) {
                  let prodSum = 0;
                  for (const p of input.purchase.products) {
                    const pPrice = Number(p.price) || 0;
                    prodSum += (pPrice > 10000 ? pPrice : Math.round(pPrice * 100)) * (Number(p.quantity) || 1);
                  }
                  payalmaProducts = input.purchase.products.map(p => {
                    const pPrice = Number(p.price) || 0;
                    const basePaisa = pPrice > 10000 ? pPrice : Math.round(pPrice * 100);
                    const pricePaisa = prodSum > 0 ? Math.max(100, Math.round((basePaisa / prodSum) * paisaAmount)) : paisaAmount;
                    return {
                      name: p.name || 'Course Enrollment',
                      price: pricePaisa,
                      quantity: Number(p.quantity) || 1
                    };
                  });
                } else {
                  payalmaProducts = [
                    {
                      name: 'Course Enrollment',
                      price: paisaAmount,
                      quantity: 1
                    }
                  ];
                }

                const payalmaPayload = {
                  brand_id: PAYALMA_BRAND_ID,
                  client: {
                    email: email,
                    full_name: fullName,
                    phone: mobile,
                    country: 'IN'
                  },
                  purchase: {
                    currency: 'INR',
                    products: payalmaProducts
                  },
                  success_redirect: redirectUrl,
                  failure_redirect: input.failure_redirect || `${origin}/failure`,
                  cancel_redirect: `${origin}/failure`
                };

                const response = await fetch(PAYALMA_API_URL, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${PAYALMA_API_KEY}`
                  },
                  body: JSON.stringify(payalmaPayload)
                });
                payalmaData = await response.json();
              } catch (almaErr) {
                console.warn('PayAlma API purchase registration note:', almaErr?.message || almaErr);
              }

              devTransactions.set(clientTxnId, {
                gateway: 'payalma',
                client_txn_id: clientTxnId,
                amount: orderAmount,
                customer_name: fullName,
                customer_email: email,
                customer_mobile: mobile,
                upiLink: upiLink,
                payalma_id: payalmaData?.id || null,
                created_at: new Date().toISOString(),
                status: 'PENDING'
              });

              const checkoutUrl = `/api/pay_payalma.html?txn=${encodeURIComponent(clientTxnId)}&amount=${encodeURIComponent(amountStr)}&upi=${encodeURIComponent(upiLink)}`;

              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.setHeader('Access-Control-Allow-Origin', '*');
              return res.end(JSON.stringify({
                success: true,
                gateway: 'payalma',
                checkout_url: checkoutUrl,
                PaymentProcessUrl: checkoutUrl,
                client_txn_id: clientTxnId,
                upiLink: upiLink,
                amount: orderAmount,
                raw: payalmaData
              }));
            }

            // ============================================
            // 4. PayG Gateway Flow
            // ============================================
            const PAYG_MID = '7CD3014B5F92738';
            const PAYG_AUTH_KEY = '0xcdc9c2104f990a4f871fd2e7f28d2e';
            const PAYG_AUTH_TOKEN = '0x093ebb3de7f0df468aa94fbbfabeca';
            const PAYG_ENC_KEY = '0x8dba5a069e1cad4ab92198f9292bfb';
            const PAYG_SECURE_HASH_KEY = '0xdf17607f3ccd654eb01626a0b1abf5';
            const PAYG_API_URL = 'https://apiv2.payg.in/payment/api/order/create';

            const paygPayload = {
              MID: PAYG_MID,
              UniqueRequestId: uniqueRequestId,
              OrderAmount: orderAmount,
              OrderType: 'PAYMENT',
              CustomerData: {
                FirstName: firstName,
                LastName: lastName,
                Email: email,
                MobileNo: mobile
              },
              ProductData: JSON.stringify({
                PaymentReason: 'Elite Toolistic Course Enrollment'
              }),
              RedirectUrl: redirectUrl
            };

            const authString = `${PAYG_AUTH_KEY}:${PAYG_AUTH_TOKEN}:M:${PAYG_MID}`;
            const authHeader = 'Basic ' + Buffer.from(authString).toString('base64');

            const response = await fetch(PAYG_API_URL, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': authHeader
              },
              body: JSON.stringify(paygPayload)
            });

            const data = await response.json();
            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Access-Control-Allow-Origin', '*');

            let isError = false;
            let errObj = {};
            let code = '';
            let msg = '';

            if (Array.isArray(data) && data[0]) {
              errObj = data[0];
              code = errObj.Code || errObj.code || '';
              msg = errObj.DeveloperMessage || errObj.Message || errObj.message || '';
              if (code || msg) isError = true;
            } else if (data && (data.Code || data.code || data.status === false)) {
              errObj = data;
              code = errObj.Code || errObj.code || '';
              msg = errObj.DeveloperMessage || errObj.Message || errObj.message || '';
              isError = true;
            }

            if (!response.ok) {
              isError = true;
              if (!msg) msg = 'Payment gateway responded with status ' + response.status;
            }

            if (isError && !data.PaymentProcessUrl) {
              if (code === '0055' || (typeof msg === 'string' && msg.toLowerCase().includes('not whitelisted'))) {
                let detectedIp = '';
                const ipMatch = typeof msg === 'string' && msg.match(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/);
                if (ipMatch) {
                  detectedIp = ipMatch[0];
                } else {
                  try {
                    const ipRes = await fetch('https://api.ipify.org?format=json', { timeout: 2000 });
                    const ipData = await ipRes.json();
                    detectedIp = ipData.ip || '';
                  } catch (e) {
                    detectedIp = 'local/server';
                  }
                }
                msg = `Server IP [${detectedIp}] is not whitelisted in PayG dashboard (Code: 0055). Please whitelist IP ${detectedIp} in PayG Settings -> IP Whitelist.`;
              }

              res.statusCode = response.status >= 400 ? response.status : 400;
              return res.end(JSON.stringify({ error: msg || 'Payment gateway error', code: code, details: data }));
            }

            const paymentUrl = data.PaymentProcessUrl;
            if (paymentUrl) {
              res.statusCode = 200;
              return res.end(JSON.stringify({
                success: true,
                gateway: 'payg',
                checkout_url: paymentUrl,
                PaymentProcessUrl: paymentUrl,
                OrderKeyId: data.OrderKeyId || '',
                raw: data
              }));
            }

            res.statusCode = response.status;
            res.end(JSON.stringify(data));
          } catch (error) {
            console.error('Vite Middleware Error:', error);
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: error.message || 'Payment initiation failed' }));
          }
        });
      };

      server.middlewares.use('/api/payu_callback.php', payuCallbackHandler);
      server.middlewares.use('/api/payu_callback', payuCallbackHandler);
      server.middlewares.use('/api/zaakpay_callback.php', zaakpayCallbackHandler);
      server.middlewares.use('/api/zaakpay_callback', zaakpayCallbackHandler);
      server.middlewares.use('/api/zaakpay_status.php', zaakpayStatusHandler);
      server.middlewares.use('/api/zaakpay_status', zaakpayStatusHandler);
      server.middlewares.use('/api/shaym_status.php', shaymStatusHandler);
      server.middlewares.use('/api/shaym_status', shaymStatusHandler);
      server.middlewares.use('/api/pay_shaym.php', (req, res) => {
        const url = req.url || '';
        const search = url.includes('?') ? url.slice(url.indexOf('?')) : '';
        res.writeHead(302, { Location: `/api/pay_shaym.html${search}` });
        res.end();
      });
      server.middlewares.use('/api/payalma_status.php', payalmaStatusHandler);
      server.middlewares.use('/api/payalma_status', payalmaStatusHandler);
      server.middlewares.use('/api/pay_payalma.php', (req, res) => {
        const url = req.url || '';
        const search = url.includes('?') ? url.slice(url.indexOf('?')) : '';
        res.writeHead(302, { Location: `/api/pay_payalma.html${search}` });
        res.end();
      });
      server.middlewares.use('/api/checkout.php', checkoutHandler);
      server.middlewares.use('/api/checkout', checkoutHandler);
    }
  };
}

export default defineConfig({
  plugins: [react(), apiCheckoutPlugin()],
  server: {
    port: 3000,
    open: true
  },
  build: {
    outDir: 'dist',
    sourcemap: false
  }
});
