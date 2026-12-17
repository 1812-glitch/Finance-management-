import mongoose from 'mongoose';

const potSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    totalCents: { type: Number, required: true, default: 0, min: 0, validate: Number.isInteger },
    targetCents: { type: Number, required: true, min: 1, validate: Number.isInteger },
    accent: { type: String, default: 'bg-secondary' },
    border: { type: String, default: 'border-secondary' },
  },
  { timestamps: true },
);

export const Pot = mongoose.model('Pot', potSchema);
