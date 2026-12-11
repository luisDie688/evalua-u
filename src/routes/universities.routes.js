
const express = require('express');
const router = express.Router();

const {
    getUniversities,
    getUniversity,
    createUniversity,
    editUniversity,
    changeStatus
} = require('../controllers/universities.controller');

const { authenticateToken } = require('../middlewares/auth.middleware');
const { authorizeRoles } = require('../middlewares/role.middleware');

router.use(authenticateToken);
router.use(authorizeRoles('GLOBAL_ADMIN'));

router.get('/', getUniversities);
router.get('/:id', getUniversity);
router.post('/', createUniversity);
router.put('/:id', editUniversity);
router.patch('/:id/status', changeStatus);

module.exports = router;
