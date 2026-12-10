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

async function updateEvent(req, res, next) {
  try {
    const event = await eventsService.updateEvent(req.params.id, req.body);
    res.status(200).json({ event });
  } catch (err) {
    next(err);
  }
}

async function deleteEvent(req, res, next) {
  try {
    const result = await eventsService.deleteEvent(req.params.id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = { createEvent, listUpcoming, searchEvents, updateEvent, deleteEvent };
