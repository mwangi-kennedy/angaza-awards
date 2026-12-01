import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    checkoutRequestId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    merchantRequestId: {
      type: String,
      default: '',
    },
    phone: {
      type: String,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'pending',
    },
    resultCode: {
      type: Number,
      default: null,
    },
    resultDesc: {
      type: String,
      default: '',
    },
    mpesaReceiptNumber: {
      type: String,
      default: '',
    },
    // Link back to the vote this payment is for, so the callback can mark
    // the Vote as completed once payment succeeds.
    voteRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vote',
      default: null,
    },
  },
  { timestamps: true },
);

const Payment = mongoose.model('Payment', paymentSchema);

export default Payment;
