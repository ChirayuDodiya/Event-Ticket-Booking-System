const express = require('express');
const { authenticate } = require('../middleware/auth.middleware');
const bookingsController = require('../controllers/bookings.controller');

const router = express.Router();

router.use(authenticate);

router.get('/me', bookingsController.listMyBookings);
router.post('/:id/cancel', bookingsController.cancelBooking);

module.exports = router;
