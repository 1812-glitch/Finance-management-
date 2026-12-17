import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    categoryName: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    amountCents: { type: Number, required: true, validate: Number.isInteger },
    occurredAt: { type: Date, required: true },
    recurringBillId: { type: mongoose.Schema.Types.ObjectId, ref: 'RecurringBill', default: null },
  },
  { timestamps: true },
);

transactionSchema.index({ userId: 1, occurredAt: -1 });
transactionSchema.index({ userId: 1, categoryName: 1, occurredAt: -1 });

export const Transaction = mongoose.model('Transaction', transactionSchema);
