import mongoose from 'mongoose';

const { Schema } = mongoose;

// A single archived award cycle (voting year). Stores a full snapshot of
// the nominations and votes collections at the moment the cycle was
// closed, so the live tables can be cleared while this data stays
// retrievable from the admin page whenever it's needed.
const archivedCycleSchema = new Schema(
  {
    label: {
      type: String,
      required: true,
      trim: true,
      // e.g. "2026" or "2026 Gala" — whatever the admin names the cycle.
    },
    closedBy: {
      type: String, // admin email/id who triggered the close-out
      default: null,
    },
    nominationsCount: { type: Number, default: 0 },
    votesCount: { type: Number, default: 0 },
    // Schema.Types.Mixed keeps this resilient to future field changes on
    // Nomination/Vote — whatever shape they were in gets preserved as-is.
    nominations: { type: [Schema.Types.Mixed], default: [] },
    votes: { type: [Schema.Types.Mixed], default: [] },
  },
  { timestamps: true },
);

export default mongoose.model('ArchivedCycle', archivedCycleSchema);
