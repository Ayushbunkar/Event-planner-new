import Event from "../models/eventModel.js";
import Booking from "../models/bookingModel.js";

export const GetProfile = async (req, res, next) => {
  try {
    const currentUser = req.user;
    if (!currentUser) {
      const error = new Error("User Not Found !! Login Again");
      error.statusCode = 401;
      return next(error);
    }

    res.status(200).json({
      message: `Welcome back ${currentUser.name}`,
      data: currentUser,
    });
  } catch (error) {
    next(error);
  }
};
//asfs

export const UpdateProfile = async (req, res, next) => {
  try {
    const currentUser = req.user;
    const { name, phone, gender, occupation, address, city, state, district, } = req.body;
    if (!currentUser) {
      const error = new Error("User Not Found !! Login Again");
      error.statusCode = 401;
      return next(error);
    }

    const photo = req.file;
  } catch (error) {
    next(error);
  }
};

export const exportMyPersonalData = async (req, res, next) => {
  try {
    const [events, bookings] = await Promise.all([
      Event.find({ customerId: req.user._id }),
      Booking.find({ customerId: req.user._id }).select("bookingCode eventDate eventLocation guestCount pricing status"),
    ]);
    res.json({
      success: true,
      exportedAt: new Date().toISOString(),
      profile: req.user,
      events,
      bookings,
    });
  } catch (err) {
    next(err);
  }
};