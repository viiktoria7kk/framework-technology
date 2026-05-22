import { Schema } from 'mongoose';

const itemSchema = new Schema(
  {
    _id: { type: Number, required: true },
    name: { type: String, required: true, default: 'Unknown' },
    course: { type: Number, required: true, default: 1 },
    grades: { type: [Number], required: true, default: [] },
    dueDate: { type: String, default: '' },
    image: { type: String, default: null },
  },
  {
    versionKey: false,
    toJSON: {
      virtuals: true,
      transform(doc, ret) {
        ret.id = ret._id;
        delete ret._id;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
    },
  }
);

itemSchema.virtual('id').get(function getId() {
  return this._id;
});

export default function createItemModel(mongoose) {
  if (mongoose.models?.Item) {
    return mongoose.models.Item;
  }

  return mongoose.model('Item', itemSchema);
}
