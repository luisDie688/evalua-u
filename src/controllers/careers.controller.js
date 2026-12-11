
const repository = require('../repositories/careers.repository');
const db = require('../config/database');

const getScope = (req) => {
    const isGlobal = req.user.roles.includes('GLOBAL_ADMIN');

    return {
        isGlobal,
        universityId: isGlobal
            ? null
            : req.user.universityId
    };
};

// LISTAR CARRERAS
const getCareers = async (req, res) => {
    try {
        const scope = getScope(req);

        const careers = await repository.getAll({
            ...scope,
            search: req.query.search || ''
        });

        res.json({
            success: true,
            total: careers.length,
            careers
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al consultar carreras'
        });
    }
};

// CONSULTAR UNA CARRERA
const getCareer = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Identificador inválido'
            });
        }

        const scope = getScope(req);

        const career = await repository.getById(
            id,
            scope.universityId
        );

        if (!career) {
            return res.status(404).json({
                success: false,
                message: 'Carrera no encontrada'
            });
        }

        res.json({
            success: true,
            career
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al consultar carrera'
        });
    }
};

// REGISTRAR CARRERA
const createCareer = async (req, res) => {
    try {
        const { name, code, description } = req.body;
        const scope = getScope(req);

        if (
            typeof name !== 'string' ||
            !name.trim() ||
            name.trim().length > 150 ||
            typeof code !== 'string' ||
            !code.trim() ||
            code.trim().length > 30
        ) {
            return res.status(400).json({
                success: false,
                message: 'Nombre y código son obligatorios y deben respetar su longitud'
            });
        }

        if (
            description != null &&
            (typeof description !== 'string' || description.length > 500)
        ) {
            return res.status(400).json({
                success: false,
                message: 'La descripción no es válida'
            });
        }

        let universityId;

        if (scope.isGlobal) {
            universityId = Number(req.body.university_id);

            if (!Number.isSafeInteger(universityId) || universityId <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Debes seleccionar una universidad válida'
                });
            }
        } else {
            universityId = Number(scope.universityId);
        }

        const [universities] = await db.query(
            `SELECT id FROM universities
             WHERE id = ? AND is_active = 1`,
            [universityId]
        );

        if (!universities.length) {
            return res.status(404).json({
                success: false,
                message: 'La universidad no existe o está inactiva'
            });
        }

        const career = await repository.create({
            universityId,
            name: name.trim(),
            code: code.trim(),
            description: description?.trim() || null
        });

        res.status(201).json({
            success: true,
            message: 'Carrera registrada correctamente',
            career
        });

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Ya existe una carrera con ese código en esta universidad'
            });
        }

        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al registrar carrera'
        });
    }
};

// EDITAR CARRERA
const editCareer = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const scope = getScope(req);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Identificador inválido'
            });
        }

        const existing = await repository.getById(
            id,
            scope.universityId
        );

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'Carrera no encontrada'
            });
        }

        const { name, code, description } = req.body;

        if (
            typeof name !== 'string' ||
            !name.trim() ||
            name.trim().length > 150 ||
            typeof code !== 'string' ||
            !code.trim() ||
            code.trim().length > 30
        ) {
            return res.status(400).json({
                success: false,
                message: 'Nombre y código son obligatorios'
            });
        }

        if (
            description != null &&
            (typeof description !== 'string' || description.length > 500)
        ) {
            return res.status(400).json({
                success: false,
                message: 'La descripción no es válida'
            });
        }

        const career = await repository.update(
            id,
            existing.university_id,
            {
                name: name.trim(),
                code: code.trim(),
                description: description?.trim() || null
            }
        );

        res.json({
            success: true,
            message: 'Carrera actualizada correctamente',
            career
        });

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Ese código ya está registrado en esta universidad'
            });
        }

        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al actualizar carrera'
        });
    }
};

// ACTIVAR / DESACTIVAR
const changeCareerStatus = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { is_active } = req.body;
        const scope = getScope(req);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Identificador inválido'
            });
        }

        if (typeof is_active !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'is_active debe ser true o false'
            });
        }

        const career = await repository.getById(
            id,
            scope.universityId
        );

        if (!career) {
            return res.status(404).json({
                success: false,
                message: 'Carrera no encontrada'
            });
        }

        await repository.updateStatus(
            id,
            career.university_id,
            is_active
        );

        res.json({
            success: true,
            message: 'Estado de la carrera actualizado'
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al actualizar carrera'
        });
    }
};

module.exports = {
    getCareers,
    getCareer,
    createCareer,
    editCareer,
    changeCareerStatus
};
