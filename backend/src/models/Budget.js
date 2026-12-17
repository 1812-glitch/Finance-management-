import mongoose from 'mongoose';

const budgetSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    category: { type: String, required: true, trim: true },
    maxCents: { type: Number, required: true, min: 1, validate: Number.isInteger },
    accent: { type: String, default: 'bg-secondary' },
    border: { type: String, default: 'border-secondary' },
    stroke: { type: String, default: '#3F665C' },
  },
  { timestamps: true },
);

budgetSchema.index({ userId: 1, category: 1 }, { unique: true });

export const Budget = mongoose.model('Budget', budgetSchema);
