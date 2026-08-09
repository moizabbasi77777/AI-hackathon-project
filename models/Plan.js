import mongoose from 'mongoose';

const PlanSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  type: {
    type: String,
    enum: ['diet', 'workout'],
    required: true,
  },
  content: {
    type: mongoose.Schema.Types.Mixed,
    required: true,
  },
  isOverriddenByAdmin: {
    type: Boolean,
    default: false,
  },
  adminNotes: {
    type: String,
    default: '',
  },
  version: {
    type: Number,
    default: 1,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

PlanSchema.index({ userId: 1, type: 1 });
PlanSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

export default mongoose.models.Plan || mongoose.model('Plan', PlanSchema);
