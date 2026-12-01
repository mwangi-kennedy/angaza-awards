import Vote from '../models/Vote.js';
import Payment from '../models/Payment.js';
import { initiateStkPush } from '../utils/daraja.js';

// Public: start a vote. Creates a pending Vote + Payment, then triggers the
// STK Push prompt on the voter's phone. The vote only counts once Safaricom
// confirms payment via the callback below.
export const initiateVotePayment = async (req, res, next) => {
  try {
    const { nomineeName, category, voterPhone } = req.body;
    const amount = 10; // KES 10 per vote, fixed

    const vote = await Vote.create({
      nomineeName,
      category,
      voterPhone,
      paymentStatus: 'pending',
      amount,
    });

    let stkResponse;
    try {
      stkResponse = await initiateStkPush({
        phone: voterPhone,
        amount,
        accountReference: `Vote-${category}`,
        description: `Vote for ${nomineeName}`,
      });
    } catch (stkErr) {
      await Vote.findByIdAndDelete(vote._id);
      return res.status(502).json({
        success: false,
        status: 502,
        message: 'Could not reach M-Pesa. Please try again.',
      });
    }

    if (!stkResponse || stkResponse.ResponseCode !== '0') {
      await Vote.findByIdAndDelete(vote._id);
      return res.status(400).json({
        success: false,
        status: 400,
        message: stkResponse?.ResponseDescription || 'Failed to initiate payment.',
      });
    }

    await Payment.create({
      checkoutRequestId: stkResponse.CheckoutRequestID,
      merchantRequestId: stkResponse.MerchantRequestID,
      phone: voterPhone,
      amount,
      status: 'pending',
      voteRef: vote._id,
    });

    return res.status(200).json({
      success: true,
      status: 200,
      message: 'Check your phone to complete the M-Pesa payment.',
      data: { checkoutRequestId: stkResponse.CheckoutRequestID, voteId: vote._id },
    });
  } catch (err) {
    return next(err);
  }
};

// Safaricom calls this URL automatically once the user completes (or
// cancels/fails) the STK Push prompt. Never trust the frontend for this —
// only this server-to-server callback confirms payment.
export const handleCallback = async (req, res) => {
  try {
    const stkCallback = req.body?.Body?.stkCallback;
    if (!stkCallback) {
      return res.status(400).json({ success: false, message: 'Invalid callback payload' });
    }

    const { CheckoutRequestID, ResultCode, ResultDesc, CallbackMetadata } = stkCallback;

    const payment = await Payment.findOne({ checkoutRequestId: CheckoutRequestID });
    if (!payment) {
      // Still acknowledge so Safaricom stops retrying.
      return res.status(200).json({ success: true });
    }

    if (ResultCode === 0) {
      const items = CallbackMetadata?.Item || [];
      const receiptItem = items.find((i) => i.Name === 'MpesaReceiptNumber');

      payment.status = 'completed';
      payment.resultCode = ResultCode;
      payment.resultDesc = ResultDesc;
      payment.mpesaReceiptNumber = receiptItem?.Value || '';
      await payment.save();

      if (payment.voteRef) {
        await Vote.findByIdAndUpdate(payment.voteRef, {
          paymentStatus: 'completed',
          transactionRef: payment.mpesaReceiptNumber,
        });
      }
    } else {
      payment.status = 'failed';
      payment.resultCode = ResultCode;
      payment.resultDesc = ResultDesc;
      await payment.save();

      if (payment.voteRef) {
        await Vote.findByIdAndUpdate(payment.voteRef, { paymentStatus: 'failed' });
      }
    }

    // Safaricom just needs a 200 acknowledging receipt.
    return res.status(200).json({ success: true });
  } catch (err) {
    return res.status(200).json({ success: true }); // acknowledge anyway to stop retries
  }
};

// Public: frontend polls this to check if payment completed yet.
export const getPaymentStatus = async (req, res, next) => {
  try {
    const { checkoutRequestId } = req.params;
    const payment = await Payment.findOne({ checkoutRequestId });
    if (!payment) {
      return res.status(404).json({ success: false, status: 404, message: 'Payment not found' });
    }
    return res.status(200).json({
      success: true,
      status: 200,
      data: { status: payment.status, mpesaReceiptNumber: payment.mpesaReceiptNumber },
    });
  } catch (err) {
    return next(err);
  }
};
