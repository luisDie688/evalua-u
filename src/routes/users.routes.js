const express = require('express');
const router = express.Router();

const { authenticateToken } = require('../middlewares/auth.middleware');
const { authorizeRoles } = require('../middlewares/role.middleware');

router.get(
    '/profile',
    authenticateToken,
    (req, res) => {
        res.json({
            success: true,
            message: 'Acceso autorizado',
            user: req.user
        });
    }
);

router.get(
    '/administration',
    authenticateToken,
    authorizeRoles('GLOBAL_ADMIN', 'INSTITUTIONAL_ADMIN'),
    (req, res) => {
        res.json({
            success: true,
            message: 'Bienvenido al módulo de administración'
        });
    }
);

module.exports = router;