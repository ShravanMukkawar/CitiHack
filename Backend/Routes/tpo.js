const express = require('express');
const router = express.Router();
const tpoController = require('../Controller/tpoController');

// Create university TPO
router.post('/', tpoController.createTPO);

// Get all TPOs
router.get('/', tpoController.getAllTPOs);

// Get TPO by id
router.get('/:id', tpoController.getTPOById);

// Update TPO by id
router.put('/:id', tpoController.updateTPO);

// Delete TPO by id
router.delete('/:id', tpoController.deleteTPO);

module.exports = router;
