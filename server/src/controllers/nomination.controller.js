import Nomination from '../models/Nomination.js';

export const create = async (req, res, next) => {
  try {
    const { nomineeName, category, submitterName, submitterEmail, justification } = req.body;

    const nomination = await Nomination.create({
      nomineeName,
      category,
      submitterName,
      submitterEmail,
      justification,
    });

    return res.status(201).json({
      success: true,
      status: 201,
      message: 'Nomination submitted successfully. Our vetting committee will review it shortly.',
      data: nomination,
    });
  } catch (err) {
    return next(err);
  }
};

export const list = async (req, res, next) => {
  try {
    const { status, category, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (category) filter.category = category;

    const nominations = await Nomination.find(filter)
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await Nomination.countDocuments(filter);

    return res.status(200).json({
      success: true,
      status: 200,
      data: nominations,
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

// Public: list only APPROVED nominees, optionally filtered by category.
// Safe to expose with no auth — never returns pending/rejected entries or
// submitter contact details, so voters only see what's cleared for voting.
export const listApproved = async (req, res, next) => {
  try {
    const { category } = req.query;
    const filter = { status: 'approved' };
    if (category) filter.category = category;

    const nominations = await Nomination.find(filter)
      .select('nomineeName category createdAt')
      .sort({ nomineeName: 1 });

    return res.status(200).json({
      success: true,
      status: 200,
      data: nominations,
    });
  } catch (err) {
    return next(err);
  }
};

export const updateStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const nomination = await Nomination.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true },
    );

    if (!nomination) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Nomination not found',
      });
    }

    return res.status(200).json({
      success: true,
      status: 200,
      message: 'Nomination status updated',
      data: nomination,
    });
  } catch (err) {
    return next(err);
  }
};

// Admin only: permanently delete a single nomination record.
export const remove = async (req, res, next) => {
  try {
    const { id } = req.params;

    const nomination = await Nomination.findByIdAndDelete(id);

    if (!nomination) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Nomination not found',
      });
    }

    return res.status(200).json({
      success: true,
      status: 200,
      message: 'Nomination deleted',
      data: nomination,
    });
  } catch (err) {
    return next(err);
  }
};