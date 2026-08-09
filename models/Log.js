import mongoose from 'mongoose';

// Chat message log
const ChatLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  role: {
    type: String,
    enum: ['user', 'assistant'],
    required: true,
  },
  message: {
    type: String,
    required: true,
  },
  contextUsed: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
  flagged: {
    type: Boolean,
    default: false,
  },
  flagReason: {
    type: String,
    default: '',
  },
  tokensUsed: {
    type: Number,
    default: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

ChatLogSchema.index({ userId: 1, createdAt: -1 });
ChatLogSchema.index({ flagged: 1 });

// Admin action audit log
const AdminLogSchema = new mongoose.Schema({
  adminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  action: {
    type: String,
    required: true,
    enum: [
      'ban_user',
      'unban_user',
      'override_plan',
      'delete_image',
      'flag_content',
      'unflag_content',
      'delete_message',
      'system_config',
    ],
  },
  targetUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

AdminLogSchema.index({ adminId: 1, createdAt: -1 });
AdminLogSchema.index({ action: 1 });
AdminLogSchema.index({ createdAt: -1 });

// System error/API log
const SystemLogSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['api_call', 'error', 'warning', 'info'],
    required: true,
  },
  source: {
    type: String,
    default: 'system',
  },
  message: {
    type: String,
    required: true,
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

SystemLogSchema.index({ type: 1, createdAt: -1 });

export const ChatLog = mongoose.models.ChatLog || mongoose.model('ChatLog', ChatLogSchema);
export const AdminLog = mongoose.models.AdminLog || mongoose.model('AdminLog', AdminLogSchema);
export const SystemLog = mongoose.models.SystemLog || mongoose.model('SystemLog', SystemLogSchema);
