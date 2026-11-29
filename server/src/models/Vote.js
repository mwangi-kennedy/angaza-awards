import mongoose from 'mongoose';

const voteSchema = new mongoose.Schema(
  {
    nomineeName: {
      type: String,
      required: [true, 'Nominee name is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
    },
    voterPhone: {
      type: String,
      required: [true, 'Voter phone number is required'],
      trim: true,
    },
    // Set once the M-Pesa Daraja callback confirms payment (see payments module).
    paymentStatus: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'pending',
    },
    transactionRef: {
      type: String,
      trim: true,
      default: '',
    },
    amount: {
      type: Number,
      default: 10, // KES 10 per vote
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

// Prevent counting a vote until payment is confirmed completed.
voteSchema.index({ category: 1, nomineeName: 1, paymentStatus: 1 });

const Vote = mongoose.model('Vote', voteSchema);

export default Vote;
