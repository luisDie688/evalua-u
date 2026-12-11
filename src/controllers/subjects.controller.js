
const repository = require('../repositories/subjects.repository');

const isValidId = value =>
    Number.isInteger(Number(value)) && Number(value) > 0;

const getUniversityScope = req => ({
    universityId: req.user.roles.includes('GLOBAL_ADMIN')
        ? null
        : req.user.universityId
});

const validateSubject = ({ code, name, semester, credits }) => {
    const cleanCode = String(code || '').trim();
    const cleanName = String(name || '').trim();

    const cleanSemester =
        semester === '' || semester === null || semester === undefined
            ? null
            : Number(semester);

    const cleanCredits =
        credits === '' || credits === null || credits === undefined
            ? null
            : Number(credits);

    if (!cleanCode || cleanCode.length > 30) {
        return { error: 'El código es obligatorio y debe tener máximo 30 caracteres.' };
    }

    if (!cleanName || cleanName.length > 150) {
        return { error: 'El nombre es obligatorio y debe tener máximo 150 caracteres.' };
    }

    if (
        cleanSemester !== null &&
        (!Number.isInteger(cleanSemester) ||
            cleanSemester < 1 ||
            cleanSemester > 255)
    ) {
        return { error: 'El semestre debe estar entre 1 y 255.' };
    }

    if (
        cleanCredits !== null &&
        (!Number.isFinite(cleanCredits) ||
            cleanCredits < 0 ||
            cleanCredits > 999.9 ||
            Math.round(cleanCredits * 10) !== cleanCredits * 10)
    ) {
        return { error: 'Los créditos deben ser un número entre 0 y 999.9, con máximo un decimal.' };
    }

    return {
        value: {
            code: cleanCode,
            name: cleanName,
            semester: cleanSemester,
            credits: cleanCredits
        }
    };
};

// GET /api/subjects
const getSubjects = async (req, res) => {
    try {
        const { universityId } = getUniversityScope(req);
        const careerId = req.query.career_id || null;
        const search = String(req.query.search || '').trim();

        if (careerId && !isValidId(careerId)) {
            return res.status(400).json({
                success: false,
                message: 'El ID de la carrera no es válido.'
            });
        }

        const subjects = await repository.getAll({
            universityId,
            careerId,
            search
        });

        return res.json({
            success: true,
            data: subjects
        });
    } catch (error) {
        console.error('Error al consultar materias:', error);
        return res.status(500).json({
            success: false,
            message: 'Error al consultar las materias.'
        });
    }
};

// GET /api/subjects/:id
const getSubjectById = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: 'El ID de la materia no es válido.'
            });
        }

        const { universityId } = getUniversityScope(req);
        const subject = await repository.getById(
            req.params.id,
            universityId
        );

        if (!subject) {
            return res.status(404).json({
                success: false,
                message: 'Materia no encontrada.'
            });
        }

        return res.json({
            success: true,
            data: subject
        });
    } catch (error) {
        console.error('Error al consultar materia:', error);
        return res.status(500).json({
            success: false,
            message: 'Error al consultar la materia.'
        });
    }
};

// POST /api/subjects
const createSubject = async (req, res) => {
    try {
        const { universityId } = getUniversityScope(req);
        const { career_id } = req.body;

        if (!isValidId(career_id)) {
            return res.status(400).json({
                success: false,
                message: 'Debes seleccionar una carrera válida.'
            });
        }

        const validation = validateSubject(req.body);

        if (validation.error) {
            return res.status(400).json({
                success: false,
                message: validation.error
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

        if (!career.is_active) {
            return res.status(400).json({
                success: false,
                message: 'No puedes registrar materias en una carrera inactiva.'
            });
        }

        const subject = await repository.create({
            careerId: Number(career_id),
            ...validation.value
        });

        return res.status(201).json({
            success: true,
            message: 'Materia registrada correctamente.',
            data: subject
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Ya existe una materia con ese código en la carrera.'
            });
        }

        console.error('Error al registrar materia:', error);
        return res.status(500).json({
            success: false,
            message: 'Error al registrar la materia.'
        });
    }
};

// PUT /api/subjects/:id
const updateSubject = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: 'El ID de la materia no es válido.'
            });
        }

        const { universityId } = getUniversityScope(req);
        const validation = validateSubject(req.body);

        if (validation.error) {
            return res.status(400).json({
                success: false,
                message: validation.error
            });
        }

        const existing = await repository.getById(
            req.params.id,
            universityId
        );

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'Materia no encontrada.'
            });
        }

        await repository.update(
            req.params.id,
            validation.value,
            universityId
        );

        const updated = await repository.getById(
            req.params.id,
            universityId
        );

        return res.json({
            success: true,
            message: 'Materia actualizada correctamente.',
            data: updated
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Ya existe una materia con ese código en la carrera.'
            });
        }

        console.error('Error al actualizar materia:', error);
        return res.status(500).json({
            success: false,
            message: 'Error al actualizar la materia.'
        });
    }
};

// PATCH /api/subjects/:id/status
const updateSubjectStatus = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: 'El ID de la materia no es válido.'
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
                message: 'Materia no encontrada.'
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
                ? 'Materia activada correctamente.'
                : 'Materia desactivada correctamente.'
        });
    } catch (error) {
        console.error('Error al cambiar estado de materia:', error);
        return res.status(500).json({
            success: false,
            message: 'Error al cambiar el estado de la materia.'
        });
    }
};

module.exports = {
    getSubjects,
    getSubjectById,
    createSubject,
    updateSubject,
    updateSubjectStatus
};
