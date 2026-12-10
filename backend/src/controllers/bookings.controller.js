const bookingsService = require('../services/bookings.service');

async function bookTickets(req, res, next) {
  try {
    const booking = await bookingsService.bookTickets({
      userId: req.user.id,
      eventId: req.params.id,
      tickets: req.body?.tickets,
    });
    res.status(201).json({ booking });
  } catch (err) {
    next(err);
  }
}

async function addSeats(req, res, next) {
  try {
    const event = await bookingsService.addSeats({
      eventId: req.params.id,
      seats: req.body?.seats,
    });
    res.status(200).json({ event });
  } catch (err) {
    next(err);
  }
}

module.exports = { bookTickets, addSeats };
