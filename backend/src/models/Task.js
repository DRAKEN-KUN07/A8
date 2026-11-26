import mongoose from 'mongoose';

export const TASK_STATUSES = ['pending', 'in-progress', 'completed'];
export const TASK_PRIORITIES = ['low', 'medium', 'high'];

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      minlength: [1, 'Task title cannot be empty'],
      maxlength: [120, 'Task title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: TASK_STATUSES,
        message: 'Status must be one of: pending, in-progress, completed',
      },
      default: 'pending',
      index: true,
    },
    completed: {
      type: Boolean,
      default: false,
      index: true,
    },
    priority: {
      type: String,
      enum: {
        values: TASK_PRIORITIES,
        message: 'Priority must be one of: low, medium, high',
      },
      default: 'medium',
      index: true,
    },
    category: {
      type: String,
      trim: true,
      maxlength: [40, 'Category cannot exceed 40 characters'],
      default: 'General',
    },
    dueDate: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
    },
    toObject: {
      virtuals: true,
      versionKey: false,
    },
  }
);

taskSchema.index({ createdAt: -1 });
taskSchema.index({ title: 'text', description: 'text', category: 'text' });

taskSchema.pre('validate', function syncStatusAndCompleted(next) {
  if (this.isModified('status') && !this.isModified('completed')) {
    this.completed = this.status === 'completed';
  } else if (this.isModified('completed') && !this.isModified('status')) {
    if (this.completed) {
      this.status = 'completed';
    } else if (this.status === 'completed') {
      this.status = 'pending';
    }
  } else {
    this.completed = this.status === 'completed';
  }

  if (typeof this.category === 'string' && this.category.trim() === '') {
    this.category = 'General';
  }

  next();
});

export const Task = mongoose.model('Task', taskSchema);
