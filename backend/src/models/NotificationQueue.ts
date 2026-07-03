import { Schema, model, Document, Types } from 'mongoose';

export type NotificationType = 'email' | 'calendar' | 'reminder';
export type NotificationStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface INotificationQueue extends Document {
  _id: Types.ObjectId;
  type: NotificationType;
  payload: Record<string, any>;
  status: NotificationStatus;
  attempts: number;
  maxAttempts: number;
  lastError?: string | null;
  nextRetryAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const notificationQueueSchema = new Schema<INotificationQueue>(
  {
    type: { type: String, enum: ['email', 'calendar', 'reminder'], required: true },
    payload: { type: Schema.Types.Mixed, required: true },
    status: { type: String, enum: ['pending', 'processing', 'completed', 'failed'], default: 'pending' },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 5 },
    lastError: { type: String, default: null },
    nextRetryAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

notificationQueueSchema.index({ status: 1, nextRetryAt: 1 });

export const NotificationQueue = model<INotificationQueue>('NotificationQueue', notificationQueueSchema);
