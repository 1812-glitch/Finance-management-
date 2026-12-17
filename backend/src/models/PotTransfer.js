import mongoose from 'mongoose';

const potTransferSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    potId: { type: mongoose.Schema.Types.ObjectId, ref: 'Pot', required: true, index: true },
    type: { type: String, enum: ['deposit', 'withdraw'], required: true },
    amountCents: { type: Number, required: true, min: 1, validate: Number.isInteger },
  },
  { timestamps: true },
);

export const PotTransfer = mongoose.model('PotTransfer', potTransferSchema);
