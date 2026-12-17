import mongoose from 'mongoose';

const billPaymentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    recurringBillId: { type: mongoose.Schema.Types.ObjectId, ref: 'RecurringBill', required: true },
    period: { type: String, required: true, match: /^\d{4}-\d{2}$/ },
    transactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction', required: true },
    paidAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

// Enforces once-per-month payment idempotency at the database level.
billPaymentSchema.index({ recurringBillId: 1, period: 1 }, { unique: true });

export const BillPayment = mongoose.model('BillPayment', billPaymentSchema);
