import mongoose from 'mongoose';

const nominationSchema = new mongoose.Schema(
  {
    nomineeName: {
      type: String,
      required: [true, 'Nominee name is required'],
      trim: true,
      minlength: [2, 'Nominee name must be at least 2 characters'],
      maxlength: [120, 'Nominee name must not exceed 120 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
    },
    submitterName: {
      type: String,
      required: [true, 'Your name is required'],
      trim: true,
      minlength: [2, 'Your name must be at least 2 characters'],
      maxlength: [120, 'Your name must not exceed 120 characters'],
    },
    submitterEmail: {
      type: String,
      required: [true, 'Your email is required'],
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    justification: {
      type: String,
      trim: true,
      maxlength: [1000, 'Justification must not exceed 1000 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'under_review', 'approved', 'rejected'],
      default: 'pending',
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

const Nomination = mongoose.model('Nomination', nominationSchema);

export default Nomination;
