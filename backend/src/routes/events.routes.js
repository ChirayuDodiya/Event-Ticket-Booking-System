const express = require('express');
const { authenticate, requireAdmin } = require('../middleware/auth.middleware');
const eventsController = require('../controllers/events.controller');

const router = express.Router();

router.use(authenticate);

router.get('/', eventsController.listUpcoming);
router.get('/search', eventsController.searchEvents);
router.post('/', requireAdmin, eventsController.createEvent);

module.exports = router;
