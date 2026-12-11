
const repository = require('../repositories/groups.repository');

const isValidId = (value) =>
    Number.isInteger(Number(value)) && Number(value) > 0;

const getUniversityScope = (req) => {
    const isGlobal = req.user.roles.includes('GLOBAL_ADMIN');

    return {
        isGlobal,
        universityId: isGlobal ? null : req.user.universityId
    };
};

// GET /api/groups
const getGroups = async (req, res) => {
    try {
        const { isGlobal, universityId } = getUniversityScope(req);
        const careerId = req.query.career_id || null;
        const search = String(req.query.search || '').trim();

        if (careerId && !isValidId(careerId)) {
            return res.status(400).json({
                success: false,
                message: 'El ID de la carrera no es válido.'
            });
        }

        const groups = await repository.getAll({
            universityId,
            careerId,
            search
        });

        return res.json({
            success: true,
            data: groups
        });
    } catch (error) {
        console.error('Error al consultar grupos:', error);
        return res.status(500).json({
            success: false,
            message: 'Error al consultar los grupos.'
        });
    }
};

// GET /api/groups/:id
const getGroupById = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: 'El ID del grupo no es válido.'
            });
        }

        const { universityId } = getUniversityScope(req);

        const group = await repository.getById(
            req.params.id,
            universityId
        );

        if (!group) {
            return res.status(404).json({
                success: false,
                message: 'Grupo no encontrado.'
            });
        }

        return res.json({
            success: true,
            data: group
        });
    } catch (error) {
        console.error('Error al consultar grupo:', error);
        return res.status(500).json({
            success: false,
            message: 'Error al consultar el grupo.'
        });
    }
};

// POST /api/groups
const createGroup = async (req, res) => {
    try {
        const { isGlobal, universityId } = getUniversityScope(req);
        const { career_id, name, shift, semester, university_id } = req.body;

        if (!isValidId(career_id)) {
            return res.status(400).json({
                success: false,
                message: 'Debes seleccionar una carrera válida.'
            });
        }

        const cleanName = String(name || '').trim();
        const cleanShift = shift ? String(shift).trim() : null;
        const cleanSemester = semester === '' || semester === null ||
            semester === undefined ? null : Number(semester);

        if (!cleanName || cleanName.length > 50) {
            return res.status(400).json({
                success: false,
                message: 'El nombre es obligatorio y debe tener máximo 50 caracteres.'
            });
        }

        if (cleanShift && cleanShift.length > 30) {
            return res.status(400).json({
                success: false,
                message: 'El turno debe tener máximo 30 caracteres.'
            });
        }

        if (
            cleanSemester !== null &&
            (!Number.isInteger(cleanSemester) ||
                cleanSemester < 1 ||
                cleanSemester > 255)
        ) {
            return res.status(400).json({
                success: false,
                message: 'El semestre debe ser un número entre 1 y 255.'
            });
        }

        const career = await repository.careerExists(
            career_id,
            universityId
        );

        if (!career) {
            return res.status(404).json({
                success: false,
                message: 'La carrera no existe o no pertenece a tu universidad.'
            });
        }

        if (!career.is_active && career.is_active !== undefined) {
            return res.status(400).json({
                success: false,
                message: 'No puedes crear grupos en una carrera inactiva.'
            });
        }

        const group = await repository.create({
            careerId: Number(career_id),
            name: cleanName,
            shift: cleanShift || null,
            semester: cleanSemester
        });

        return res.status(201).json({
            success: true,
            message: 'Grupo registrado correctamente.',
            data: group
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Ya existe un grupo con ese nombre en la carrera seleccionada.'
            });
        }

        console.error('Error al registrar grupo:', error);
        return res.status(500).json({
            success: false,
            message: 'Error al registrar el grupo.'
        });
    }
};

// PUT /api/groups/:id
const updateGroup = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: 'El ID del grupo no es válido.'
            });
        }

        const { universityId } = getUniversityScope(req);
        const { name, shift, semester } = req.body;

        const cleanName = String(name || '').trim();
        const cleanShift = shift ? String(shift).trim() : null;
        const cleanSemester = semester === '' || semester === null ||
            semester === undefined ? null : Number(semester);

        if (!cleanName || cleanName.length > 50) {
            return res.status(400).json({
                success: false,
                message: 'El nombre es obligatorio y debe tener máximo 50 caracteres.'
            });
        }

        if (cleanShift && cleanShift.length > 30) {
            return res.status(400).json({
                success: false,
                message: 'El turno debe tener máximo 30 caracteres.'
            });
        }

        if (
            cleanSemester !== null &&
            (!Number.isInteger(cleanSemester) ||
                cleanSemester < 1 ||
                cleanSemester > 255)
        ) {
            return res.status(400).json({
                success: false,
                message: 'El semestre debe ser un número entre 1 y 255.'
            });
        }

        const existing = await repository.getById(
            req.params.id,
            universityId
        );

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'Grupo no encontrado.'
            });
        }

        await repository.update(
            req.params.id,
            {
                name: cleanName,
                shift: cleanShift || null,
                semester: cleanSemester
            },
            universityId
        );

        const updated = await repository.getById(
            req.params.id,
            universityId
        );

        return res.json({
            success: true,
            message: 'Grupo actualizado correctamente.',
            data: updated
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Ya existe un grupo con ese nombre en la carrera.'
            });
        }

        console.error('Error al actualizar grupo:', error);
        return res.status(500).json({
            success: false,
            message: 'Error al actualizar el grupo.'
        });
    }
};

// PATCH /api/groups/:id/status
const updateGroupStatus = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: 'El ID del grupo no es válido.'
            });
        }

        const { universityId } = getUniversityScope(req);
        const { is_active } = req.body;

        if (typeof is_active !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'El estado debe ser verdadero o falso.'
            });
        }

        const existing = await repository.getById(
            req.params.id,
            universityId
        );

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'Grupo no encontrado.'
            });
        }

        await repository.updateStatus(
            req.params.id,
            is_active,
            universityId
        );

        return res.json({
            success: true,
            message: is_active
                ? 'Grupo activado correctamente.'
                : 'Grupo desactivado correctamente.'
        });
    } catch (error) {
        console.error('Error al cambiar estado del grupo:', error);
        return res.status(500).json({
            success: false,
            message: 'Error al cambiar el estado del grupo.'
        });
    }
};

module.exports = {
    getGroups,
    getGroupById,
    createGroup,
    updateGroup,
    updateGroupStatus
};
