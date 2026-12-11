const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {

        if (!req.user || !req.user.roles) {
            return res.status(401).json({
                success: false,
                message: 'Usuario no autenticado'
            });
        }

        const hasPermission = req.user.roles.some(role =>
            allowedRoles.includes(role)
        );

        if (!hasPermission) {
            return res.status(403).json({
                success: false,
                message: 'No tienes permisos para realizar esta operación'
            });
        }

        next();
    };
};

module.exports = {
    authorizeRoles
};