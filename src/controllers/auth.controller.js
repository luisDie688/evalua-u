const authService = require('../services/auth.service');
const { loginSchema } = require('../validators/auth.validator');

const login = async (req, res) => {
    try {
        const validation = loginSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: 'Datos de inicio de sesión inválidos'
            });
        }

        const { email, password } = validation.data;

        const result = await authService.login(email, password);

        return res.status(200).json({
            success: true,
            message: 'Inicio de sesión exitoso',
            data: result
        });

    } catch (error) {
        if (
            error.message === 'Credenciales incorrectas' ||
            error.message === 'La cuenta no tiene roles asignados'
        ) {
            return res.status(401).json({
                success: false,
                message: error.message
            });
        }

        console.error('Error de autenticación:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

module.exports = {
    login
};