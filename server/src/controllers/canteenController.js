import { Canteen } from '../models/Canteen.js';

export async function listCanteens(_req, res, next) {
  try {
    const canteens = await Canteen.find().sort({ name: 1 });
    return res.status(200).json({
      canteens: canteens.map((c) => ({
        id: c._id.toString(),
        name: c.name,
        location: c.location,
      })),
    });
  } catch (err) {
    return next(err);
  }
}
