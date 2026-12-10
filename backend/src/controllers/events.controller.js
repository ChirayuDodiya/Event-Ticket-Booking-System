const eventsService = require('../services/events.service');

async function createEvent(req, res, next) {
  try {
    const event = await eventsService.createEvent(req.body);
    res.status(201).json({ event });
  } catch (err) {
    next(err);
  }
}

async function listUpcoming(_req, res, next) {
  try {
    const events = await eventsService.listUpcomingEvents();
    res.status(200).json({ events });
  } catch (err) {
    next(err);
  }
}

async function searchEvents(req, res, next) {
  try {
    const events = await eventsService.searchEvents(req.query);
    res.status(200).json({ events });
  } catch (err) {
    next(err);
  }
}

module.exports = { createEvent, listUpcoming, searchEvents };
