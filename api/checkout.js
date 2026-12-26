import crypto from 'crypto';

export default async function handler(req, res) {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Forwarded-For');

    if (req.method === 'OPTIONS') {
        return res.status(204).end();
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        let input = req.body;
        if (typeof input === 'string') {
            try {
                input = JSON.parse(input);
            } catch (e) {
                input = {};
            }
        }
        input = input || {};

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

        const origin = input.origin || req.headers?.origin || 'https://elitetoolistic.com';
        const redirectUrl = input.redirect_url || input.success_redirect || `${origin}/contact?payment=success`;
        const uniqueRequestId = 'ORD' + Date.now().toString().slice(-10) + Math.floor(Math.random() * 900 + 100);

        // ============================================
        // 1. PayU Gateway Flow
        // ============================================
        if (gateway === 'payu') {
            const PAYU_KEY = 'uGwFHE';
            const PAYU_SALT = 'RGTXMuIy9KQtE2BXzDaEt64xUFukX8VI';
            const PAYU_ACTION_URL = 'https://secure.payu.in/_payment';
            const txnid = 'TXN' + Date.now().toString().slice(-10) + Math.floor(Math.random() * 900 + 100);
            const amountFormatted = orderAmount.toFixed(2);
            const productInfo = 'Elite Toolistic Course Enrollment';
            const surl = `${origin}/api/payu_callback.php?status=success`;
            const furl = `${origin}/api/payu_callback.php?status=failure`;
            const hashString = [PAYU_KEY, txnid, amountFormatted, productInfo, firstName, email, '', '', '', '', '', '', '', '', '', '', PAYU_SALT].join('|');
            const hash = crypto.createHash('sha512').update(hashString).digest('hex').toLowerCase();

            return res.status(200).json({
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
            });
        }

        // ============================================
        // 2. Zaakpay (Mobikwik) Gateway Flow
        // Docs: test.MD & https://developer.zaakpay.com/docs/redirect-flow
        // ============================================
        if ($gateway === 'zaakpay' || gateway === 'zaakpay') {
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

            const clientIp = (req.headers['x-forwarded-for']?.split(',')[0] || req.headers['x-real-ip'] || req.socket?.remoteAddress || '127.0.0.1').trim();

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
                merchantIpAddress: clientIp,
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

            return res.status(200).json({
                success: true,
                gateway: 'zaakpay',
                action: ZAAKPAY_ACTION_URL,
                orderId: orderId,
                params: params
            });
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
                const shaymRes = await fetch(`${shaymBaseUrl}/create_order`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'User-Agent': 'EliteToolistic/1.0' },
                    body: JSON.stringify({
                        mid: shaymMid,
                        apikey: shaymApiKey,
                        client_txn_id: clientTxnId,
                        amount: amountStr,
                        customer_mobile: mobile
                    })
                });
                respData = await shaymRes.json();
                if (respData && (respData.status === true || String(respData.status) === '1' || String(respData.status).toLowerCase() === 'true') && respData.upiLink) {
                    upiLink = respData.upiLink;
                }
            } catch (e) {
                console.warn('Shaymavenue order error:', e);
            }

            if (!upiLink) {
                upiLink = `upi://pay?pa=paytm-83967761@ptybl&pn=ELITE%20TOOLISTIC&mc=7372&tr=${clientTxnId}&am=${amountStr}&cu=INR`;
            }

            const checkoutUrl = `${origin}/api/pay_shaym.php?txn=${encodeURIComponent(clientTxnId)}&amount=${encodeURIComponent(amountStr)}&upi=${encodeURIComponent(upiLink)}`;

            return res.status(200).json({
                success: true,
                gateway: 'shaymavenue',
                checkout_url: checkoutUrl,
                PaymentProcessUrl: checkoutUrl,
                client_txn_id: clientTxnId,
                upiLink: upiLink,
                amount: orderAmount,
                raw: respData
            });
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

            const checkoutUrl = `${origin}/api/pay_payalma.php?txn=${encodeURIComponent(clientTxnId)}&amount=${encodeURIComponent(amountStr)}&upi=${encodeURIComponent(upiLink)}`;

            return res.status(200).json({
                success: true,
                gateway: 'payalma',
                checkout_url: checkoutUrl,
                PaymentProcessUrl: checkoutUrl,
                client_txn_id: clientTxnId,
                upiLink: upiLink,
                amount: orderAmount,
                raw: payalmaData
            });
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

        // Check for error responses from PayG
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
                        const ipRes = await fetch('https://api.ipify.org?format=json');
                        const ipData = await ipRes.json();
                        detectedIp = ipData.ip || '';
                    } catch (e) {
                        detectedIp = 'server';
                    }
                }
                msg = `Server IP [${detectedIp}] is not whitelisted in PayG dashboard (Code: 0055). Please whitelist IP ${detectedIp} in PayG Settings -> IP Whitelist.`;
            }

            return res.status(response.status >= 400 ? response.status : 400).json({
                error: msg || 'Payment gateway error',
                code: code,
                details: data
            });
        }

        // Return PaymentProcessUrl & OrderKeyId
        const paymentUrl = data.PaymentProcessUrl;
        if (paymentUrl) {
            return res.status(200).json({
                success: true,
                checkout_url: paymentUrl,
                PaymentProcessUrl: paymentUrl,
                OrderKeyId: data.OrderKeyId || '',
                raw: data
            });
        }

        return res.status(response.status).json(data);
    } catch (error) {
        console.error('PayG Vercel Error:', error);
        return res.status(500).json({ error: error.message || 'Payment initiation failed' });
    }
}
