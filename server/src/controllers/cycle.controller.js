import mongoose from 'mongoose';
import Nomination from '../models/Nomination.js';
import Vote from '../models/Vote.js';
import ArchivedCycle from '../models/ArchivedCycle.js';

// Admin only: close out the current voting cycle.
// Snapshots every nomination + vote into a single ArchivedCycle record,
// then wipes the live collections so the next cycle starts clean.
// Wrapped in a transaction so a failure mid-way never leaves data
// half-archived and half-deleted.
export const closeCycle = async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    let archived;

    await session.withTransaction(async () => {
      const { label } = req.body;
      const cycleLabel = label && label.trim() ? label.trim() : String(new Date().getFullYear());

      const nominations = await Nomination.find({}).session(session).lean();
      const votes = await Vote.find({}).session(session).lean();

      if (nominations.length === 0 && votes.length === 0) {
        throw Object.assign(new Error('Nothing to archive — nominations and votes are already empty.'), { status: 400 });
      }

      const [created] = await ArchivedCycle.create(
        [{
          label: cycleLabel,
          closedBy: req.user?.email || req.user?.id || null,
          nominationsCount: nominations.length,
          votesCount: votes.length,
          nominations,
          votes,
        }],
        { session },
      );

      await Nomination.deleteMany({}).session(session);
      await Vote.deleteMany({}).session(session);

      archived = created;
    });

    return res.status(200).json({
      success: true,
      status: 200,
      message: `Voting cycle "${archived.label}" closed and archived (${archived.nominationsCount} nominations, ${archived.votesCount} votes).`,
      data: archived,
    });
  } catch (err) {
    if (err.status === 400) {
      return res.status(400).json({ success: false, status: 400, message: err.message });
    }
    return next(err);
  } finally {
    session.endSession();
  }
};

// Admin only: list archived cycles (summary only, no full payload).
export const listCycles = async (req, res, next) => {
  try {
    const cycles = await ArchivedCycle.find({})
      .select('label closedBy nominationsCount votesCount createdAt')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      status: 200,
      data: cycles,
    });
  } catch (err) {
    return next(err);
  }
};

// Admin only: retrieve one archived cycle's full nominations + votes payload.
export const getCycle = async (req, res, next) => {
  try {
    const { id } = req.params;
    const cycle = await ArchivedCycle.findById(id);

    if (!cycle) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Archived cycle not found',
      });
    }

    return res.status(200).json({
      success: true,
      status: 200,
      data: cycle,
    });
  } catch (err) {
    return next(err);
  }
};
