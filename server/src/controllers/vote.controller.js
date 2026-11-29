import Vote from '../models/Vote.js';

// Public: cast a vote. Starts as 'pending' until a payment callback confirms it.
// (If you don't have M-Pesa wired up yet, you can temporarily default paymentStatus
//  to 'completed' in Vote.js so votes count immediately — not recommended for production.)
export const cast = async (req, res, next) => {
  try {
    const { nomineeName, category, voterPhone } = req.body;

    const vote = await Vote.create({
      nomineeName,
      category,
      voterPhone,
    });

    return res.status(201).json({
      success: true,
      status: 201,
      message: 'Vote recorded. Complete the M-Pesa prompt to confirm it.',
      data: vote,
    });
  } catch (err) {
    return next(err);
  }
};

// Admin: paginated raw vote log.
export const list = async (req, res, next) => {
  try {
    const { category, paymentStatus, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (category) filter.category = category;
    if (paymentStatus) filter.paymentStatus = paymentStatus;

    const votes = await Vote.find(filter)
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await Vote.countDocuments(filter);

    return res.status(200).json({
      success: true,
      status: 200,
      data: votes,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (err) {
    return next(err);
  }
};

// Admin: live tally — completed votes grouped by category + nominee.
export const tally = async (req, res, next) => {
  try {
    const { category } = req.query;

    const match = { paymentStatus: 'completed' };
    if (category) match.category = category;

    const results = await Vote.aggregate([
      { $match: match },
      {
        $group: {
          _id: { category: '$category', nomineeName: '$nomineeName' },
          votes: { $sum: 1 },
        },
      },
      { $sort: { votes: -1 } },
      {
        $group: {
          _id: '$_id.category',
          nominees: {
            $push: { nomineeName: '$_id.nomineeName', votes: '$votes' },
          },
          totalVotes: { $sum: '$votes' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return res.status(200).json({
      success: true,
      status: 200,
      data: results.map((r) => ({
        category: r._id,
        totalVotes: r.totalVotes,
        nominees: r.nominees,
      })),
    });
  } catch (err) {
    return next(err);
  }
};
