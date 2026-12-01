// server/src/utils/daraja.js
//
// Helper functions for Safaricom Daraja STK Push (Lipa Na M-Pesa Online).
// Reads DARAJA_* variables from .env (see config/env.js pattern).

import axios from 'axios';

const BASE_URL =
  process.env.DARAJA_ENV === 'production'
    ? 'https://api.safaricom.co.ke'
    : 'https://sandbox.safaricom.co.ke';

// Get a short-lived OAuth access token from Safaricom.
export const getAccessToken = async () => {
  const key = process.env.DARAJA_CONSUMER_KEY;
  const secret = process.env.DARAJA_CONSUMER_SECRET;
  const auth = Buffer.from(key + ':' + secret).toString('base64');

  const res = await axios.get(
    BASE_URL + '/oauth/v1/generate?grant_type=client_credentials',
    { headers: { Authorization: 'Basic ' + auth } },
  );

  return res.data.access_token;
};

// Timestamp in the exact format Safaricom expects: YYYYMMDDHHmmss
const getTimestamp = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return (
    d.getFullYear() +
    pad(d.getMonth() + 1) +
    pad(d.getDate()) +
    pad(d.getHours()) +
    pad(d.getMinutes()) +
    pad(d.getSeconds())
  );
};

// Normalize a Kenyan phone number to Safaricom's required 2547XXXXXXXX format.
export const normalizePhone = (phone) => {
  let p = String(phone).trim().replace(/\s+/g, '');
  if (p.startsWith('+')) p = p.slice(1);
  if (p.startsWith('0')) p = '254' + p.slice(1);
  if (p.startsWith('7') || p.startsWith('1')) p = '254' + p;
  return p;
};

// Trigger an STK Push prompt on the voter's phone for the given amount.
// Returns Safaricom's response, which includes CheckoutRequestID -- the
// identifier used later to match the async callback to this attempt.
export const initiateStkPush = async (params) => {
  const phone = params.phone;
  const amount = params.amount;
  const accountReference = params.accountReference;
  const description = params.description;

  const token = await getAccessToken();
  const shortcode = process.env.DARAJA_SHORTCODE;
  const passkey = process.env.DARAJA_PASSKEY;
  const timestamp = getTimestamp();

  const rawPassword = shortcode + passkey + timestamp;
  const encodedPassword = Buffer.from(rawPassword).toString('base64');

  const normalizedPhone = normalizePhone(phone);
  const callbackUrl = process.env.CALLBACK_BASE_URL + '/api/payments/callback';

  const payload = {};
  payload['BusinessShortCode'] = shortcode;
  payload['Password'] = encodedPassword;
  payload['Timestamp'] = timestamp;
  payload['TransactionType'] = 'CustomerPayBillOnline';
  payload['Amount'] = amount;
  payload['PartyA'] = normalizedPhone;
  payload['PartyB'] = shortcode;
  payload['PhoneNumber'] = normalizedPhone;
  payload['CallBackURL'] = callbackUrl;
  payload['AccountReference'] = accountReference || 'AngazaAwardsVote';
  payload['TransactionDesc'] = description || 'Angaza Awards Vote';

  const res = await axios.post(BASE_URL + '/mpesa/stkpush/v1/processrequest', payload, {
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
  });

  return res.data;
};
