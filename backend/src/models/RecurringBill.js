import mongoose from 'mongoose';

const recurringBillSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    day: { type: Number, required: true, min: 1, max: 31, validate: Number.isInteger },
    amountCents: { type: Number, required: true, min: 1, validate: Number.isInteger },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const RecurringBill = mongoose.model('RecurringBill', recurringBillSchema);
