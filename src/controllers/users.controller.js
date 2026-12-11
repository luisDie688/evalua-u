
const repository = require('../repositories/users.repository');

const getUsers = async (req, res) => {
    try {
        const isGlobal = req.user.roles.includes('GLOBAL_ADMIN');

        const users = await repository.getAll({
            isGlobal,
            universityId: req.user.universityId,
            search: req.query.search || ''
        });

        res.json({
            success: true,
            total: users.length,
            users
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al consultar usuarios'
        });
    }
};

const createUser = async (req, res) => {
    try {
        const {
            full_name,
            email,
            password,
            university_id,
            role
        } = req.body;

        if (
            typeof full_name !== 'string' ||
            !full_name.trim() ||
            full_name.trim().length > 150 ||
            typeof email !== 'string' ||
            !email.trim() ||
            email.length > 180 ||
            typeof password !== 'string' ||
            password.length < 12 ||
            password.length > 100
        ) {
            return res.status(400).json({
                success: false,
                message: 'Verifica nombre, correo y contraseña (mínimo 12 caracteres)'
            });
        }

        const isGlobal = req.user.roles.includes('GLOBAL_ADMIN');

        if (!['INSTITUTIONAL_ADMIN', 'COORDINATOR'].includes(role)) {
            return res.status(400).json({
                success: false,
                message: 'Rol no permitido para este registro'
            });
        }

        if (!isGlobal && role !== 'COORDINATOR') {
            return res.status(403).json({
                success: false,
                message: 'No puedes crear administradores institucionales'
            });
        }

        const universityId = isGlobal
            ? Number(university_id)
            : Number(req.user.universityId);

        if (!Number.isSafeInteger(universityId) || universityId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Universidad inválida'
            });
        }

        if (isGlobal && !university_id) {
            return res.status(400).json({
                success: false,
                message: 'Debes seleccionar una universidad'
            });
        }

        const user = await repository.create({
            universityId,
            fullName: full_name.trim(),
            email: email.trim().toLowerCase(),
            password,
            roleName: role
        });

        res.status(201).json({
            success: true,
            message: 'Usuario registrado correctamente',
            user
        });

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Este correo electrónico ya está registrado'
            });
        }

        if (error.message === 'UNIVERSITY_NOT_FOUND') {
            return res.status(404).json({
                success: false,
                message: 'La universidad no existe o está inactiva'
            });
        }

        if (error.message === 'ROLE_NOT_FOUND') {
            return res.status(400).json({
                success: false,
                message: 'El rol solicitado no existe'
            });
        }

        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al registrar usuario'
        });
    }
};

const changeStatus = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { is_active } = req.body;

        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Identificador inválido'
            });
        }

        if (typeof is_active !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'El estado debe ser true o false'
            });
        }

        if (String(req.user.id) === String(id)) {
            return res.status(400).json({
                success: false,
                message: 'No puedes modificar el estado de tu propia cuenta'
            });
        }

        const user = await repository.getById(id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Usuario no encontrado'
            });
        }

        const isGlobal = req.user.roles.includes('GLOBAL_ADMIN');

        if (!isGlobal &&
            Number(user.university_id) !== Number(req.user.universityId)) {
            return res.status(403).json({
                success: false,
                message: 'No tienes acceso a este usuario'
            });
        }

        await repository.updateStatus(id, is_active);

        res.json({
            success: true,
            message: 'Estado actualizado correctamente'
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al actualizar usuario'
        });
    }
};

module.exports = {
    getUsers,
    createUser,
    changeStatus
};
