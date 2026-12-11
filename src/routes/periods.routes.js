
const express = require('express');
const router = express.Router();

const {
    getPeriods,
    getPeriod,
    createPeriod,
    editPeriod,
    changePeriodStatus
} = require('../controllers/periods.controller');

const { authenticateToken } = require('../middlewares/auth.middleware');
const { authorizeRoles } = require('../middlewares/role.middleware');

router.use(authenticateToken);
router.use(authorizeRoles('GLOBAL_ADMIN', 'INSTITUTIONAL_ADMIN'));

router.get('/', getPeriods);
router.get('/:id', getPeriod);
router.post('/', createPeriod);
router.put('/:id', editPeriod);
router.patch('/:id/status', changePeriodStatus);

module.exports = router;
