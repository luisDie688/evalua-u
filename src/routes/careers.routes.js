
const express = require('express');
const router = express.Router();

const {
    getCareers,
    getCareer,
    createCareer,
    editCareer,
    changeCareerStatus
} = require('../controllers/careers.controller');

const { authenticateToken } = require('../middlewares/auth.middleware');

const { authorizeRoles } = require('../middlewares/role.middleware');

router.use(authenticateToken);

router.use(
    authorizeRoles('GLOBAL_ADMIN', 'INSTITUTIONAL_ADMIN')
);

router.get('/', getCareers);
router.get('/:id', getCareer);
router.post('/', createCareer);
router.put('/:id', editCareer);
router.patch('/:id/status', changeCareerStatus);

module.exports = router;
