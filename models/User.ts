import mongoose, { Schema, Model } from 'mongoose';

export interface IUser {
  _id: string;
  username: 'admin' | 'buch';
  password_hash: string;
  role: 'admin' | 'buch';
  created_at: Date;
}

const UserSchema = new Schema<IUser>(
  {
    username: { type: String, required: true, unique: true, enum: ['admin', 'buch'] },
    password_hash: { type: String, required: true },
    role: { type: String, required: true, enum: ['admin', 'buch'] },
    created_at: { type: Date, default: Date.now },
  },
  { collection: 'users', timestamps: false }
);

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>('User', UserSchema);