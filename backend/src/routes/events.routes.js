const express = require('express');
const { authenticate, requireAdmin } = require('../middleware/auth.middleware');
const eventsController = require('../controllers/events.controller');
const bookingsController = require('../controllers/bookings.controller');

const router = express.Router();

router.use(authenticate);

router.get('/', eventsController.listUpcoming);
router.get('/search', eventsController.searchEvents);
router.post('/', requireAdmin, eventsController.createEvent);
router.put('/:id', requireAdmin, eventsController.updateEvent);
router.delete('/:id', requireAdmin, eventsController.deleteEvent);
router.post('/:id/book', bookingsController.bookTickets);
router.post('/:id/add-seats', requireAdmin, bookingsController.addSeats);

module.exports = router;
