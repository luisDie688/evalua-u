const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const authRepository = require('../repositories/auth.repository');

const login = async (email, password) => {
    const user = await authRepository.findUserByEmail(email);

    // Mensaje genérico para no revelar si existe el correo
    if (!user) {
        throw new Error('Credenciales incorrectas');
    }

    if (!user.is_active) {
        throw new Error('Credenciales incorrectas');
    }

    const passwordValid = await bcrypt.compare(
        password,
        user.password_hash
    );

    if (!passwordValid) {
        throw new Error('Credenciales incorrectas');
    }

    if (user.roles.length === 0) {
        throw new Error('La cuenta no tiene roles asignados');
    }

    if (!process.env.JWT_SECRET) {
        throw new Error('Configuración de autenticación incompleta');
    }

    const token = jwt.sign(
        {
            universityId: user.university_id,
            roles: user.roles
        },
        process.env.JWT_SECRET,
        {
            subject: user.id,
            expiresIn: '15m',
            issuer: 'evalua-u',
            audience: 'evalua-u-api'
        }
    );

    await authRepository.updateLastLogin(user.id);

    return {
        user: {
            id: user.id,
            university_id: user.university_id,
            full_name: user.full_name,
            email: user.email,
            roles: user.roles
        },
        token
    };
};

module.exports = {
    login
};