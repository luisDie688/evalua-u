
const repository = require('../repositories/periods.repository');
const db = require('../config/database');

const getScope = (req) => {
    const isGlobal = req.user.roles.includes('GLOBAL_ADMIN');

    return {
        isGlobal,
        universityId: isGlobal ? null : req.user.universityId
    };
};

const validDate = (value) => {
    if (typeof value !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(`${value}T00:00:00Z`);

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value;
};

// LISTAR PERIODOS
const getPeriods = async (req, res) => {
    try {
        const scope = getScope(req);

        const periods = await repository.getAll({
            ...scope,
            search: req.query.search || '',
            universityId: scope.isGlobal
                ? (req.query.university_id
                    ? Number(req.query.university_id)
                    : null)
                : scope.universityId
        });

        res.json({
            success: true,
            total: periods.length,
            periods
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al consultar periodos académicos'
        });
    }
};

// CONSULTAR UN PERIODO
const getPeriod = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Identificador inválido'
            });
        }

        const scope = getScope(req);

        const period = await repository.getById(
            id,
            scope.universityId
        );

        if (!period) {
            return res.status(404).json({
                success: false,
                message: 'Periodo académico no encontrado'
            });
        }

        res.json({ success: true, period });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al consultar periodo'
        });
    }
};

// REGISTRAR PERIODO
const createPeriod = async (req, res) => {
    try {
        const { name, start_date, end_date } = req.body;
        const scope = getScope(req);

        if (
            typeof name !== 'string' ||
            !name.trim() ||
            name.trim().length > 80
        ) {
            return res.status(400).json({
                success: false,
                message: 'El nombre es obligatorio y admite máximo 80 caracteres'
            });
        }

        if (!validDate(start_date) || !validDate(end_date)) {
            return res.status(400).json({
                success: false,
                message: 'Las fechas deben tener formato YYYY-MM-DD y ser válidas'
            });
        }

        if (end_date < start_date) {
            return res.status(400).json({
                success: false,
                message: 'La fecha final no puede ser anterior a la inicial'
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
                message: 'Universidad no encontrada o inactiva'
            });
        }

        const period = await repository.create({
            universityId,
            name: name.trim(),
            startDate: start_date,
            endDate: end_date
        });

        res.status(201).json({
            success: true,
            message: 'Periodo académico registrado correctamente',
            period
        });

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Ya existe un periodo con ese nombre en esta universidad'
            });
        }

        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al registrar periodo académico'
        });
    }
};

// EDITAR PERIODO
const editPeriod = async (req, res) => {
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
                message: 'Periodo académico no encontrado'
            });
        }

        const { name, start_date, end_date } = req.body;

        if (
            typeof name !== 'string' ||
            !name.trim() ||
            name.trim().length > 80
        ) {
            return res.status(400).json({
                success: false,
                message: 'El nombre es obligatorio'
            });
        }

        if (!validDate(start_date) || !validDate(end_date) ||
            end_date < start_date) {
            return res.status(400).json({
                success: false,
                message: 'Verifica las fechas del periodo'
            });
        }

        const period = await repository.update(
            id,
            existing.university_id,
            {
                name: name.trim(),
                startDate: start_date,
                endDate: end_date
            }
        );

        res.json({
            success: true,
            message: 'Periodo actualizado correctamente',
            period
        });

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Ya existe un periodo con ese nombre'
            });
        }

        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al actualizar periodo'
        });
    }
};

// ACTIVAR / DESACTIVAR
const changePeriodStatus = async (req, res) => {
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

        const period = await repository.getById(
            id,
            scope.universityId
        );

        if (!period) {
            return res.status(404).json({
                success: false,
                message: 'Periodo no encontrado'
            });
        }

        await repository.updateStatus(
            id,
            period.university_id,
            is_active
        );

        res.json({
            success: true,
            message: 'Estado del periodo actualizado'
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al actualizar periodo'
        });
    }
};

module.exports = {
    getPeriods,
    getPeriod,
    createPeriod,
    editPeriod,
    changePeriodStatus
};
