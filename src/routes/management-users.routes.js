
const express = require('express');
const router = express.Router();

const {
    getUsers,
    createUser,
    changeStatus
} = require('../controllers/users.controller');

const { authenticateToken } = require('../middlewares/auth.middleware');
const { authorizeRoles } = require('../middlewares/role.middleware');

router.use(authenticateToken);

router.use(
    authorizeRoles('GLOBAL_ADMIN', 'INSTITUTIONAL_ADMIN')
);

router.get('/', getUsers);
router.post('/', createUser);
router.patch('/:id/status', changeStatus);

module.exports = router;
