import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    name: { type: String, required: true, trim: true },
    currentBalanceCents: { type: Number, required: true, default: 0, validate: Number.isInteger },
    currency: { type: String, default: 'USD' },
  },
  { timestamps: true },
);

export const User = mongoose.model('User', userSchema);
