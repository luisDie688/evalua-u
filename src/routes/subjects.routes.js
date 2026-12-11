
const express = require('express');
const router = express.Router();

const controller = require('../controllers/subjects.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');
const { authorizeRoles } = require('../middlewares/role.middleware');

router.use(authenticateToken);
router.use(authorizeRoles('GLOBAL_ADMIN', 'INSTITUTIONAL_ADMIN'));

router.get('/', controller.getSubjects);
router.get('/:id', controller.getSubjectById);
router.post('/', controller.createSubject);
router.put('/:id', controller.updateSubject);
router.patch('/:id/status', controller.updateSubjectStatus);

module.exports = router;
