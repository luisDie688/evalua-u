
const express = require('express');
const router = express.Router();

const controller = require('../controllers/groups.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');
const { authorizeRoles } = require('../middlewares/role.middleware');

router.use(authenticateToken);
router.use(authorizeRoles('GLOBAL_ADMIN', 'INSTITUTIONAL_ADMIN'));

router.get('/', controller.getGroups);
router.get('/:id', controller.getGroupById);
router.post('/', controller.createGroup);
router.put('/:id', controller.updateGroup);
router.patch('/:id/status', controller.updateGroupStatus);

module.exports = router;
