import mongoose from 'mongoose';

const ProgressSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  date: {
    type: String,
    required: true,
    match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'],
  },
  waterIntakeLiters: {
    type: Number,
    default: 0,
    min: 0,
    max: 10,
  },
  workoutCompleted: {
    type: Boolean,
    default: false,
  },
  sleepHours: {
    type: Number,
    default: 0,
    min: 0,
    max: 24,
  },
  caloriesConsumed: {
    type: Number,
    default: 0,
    min: 0,
  },
  mealsLogged: [{
    name: String,
    calories: Number,
    time: String,
  }],
  bodyImages: {
    front: { type: String, default: '' },
    back: { type: String, default: '' },
    left: { type: String, default: '' },
    right: { type: String, default: '' },
  },
  flaggedForReview: {
    type: Boolean,
    default: false,
  },
  notes: {
    type: String,
    default: '',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Compound index: one entry per user per day
ProgressSchema.index({ userId: 1, date: 1 }, { unique: true });
ProgressSchema.index({ date: -1 });
ProgressSchema.index({ flaggedForReview: 1 });

export default mongoose.models.Progress || mongoose.model('Progress', ProgressSchema);
