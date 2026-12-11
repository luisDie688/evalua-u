
const repository = require('../repositories/universities.repository');

const getUniversities = async (req, res) => {
    try {
        const search = req.query.search || '';
        const universities = await repository.getAll(search);

        res.json({
            success: true,
            total: universities.length,
            universities
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al consultar universidades'
        });
    }
};

const getUniversity = async (req, res) => {
    try {
        const university = await repository.getById(req.params.id);

        if (!university) {
            return res.status(404).json({
                success: false,
                message: 'Universidad no encontrada'
            });
        }

        res.json({ success: true, university });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al consultar universidad'
        });
    }
};

const createUniversity = async (req, res) => {
    try {
        const { name, code, description } = req.body;

        if (
            typeof name !== 'string' || !name.trim() ||
            typeof code !== 'string' || !code.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: 'El nombre y el código son obligatorios'
            });
        }

        if (name.trim().length > 150 || code.trim().length > 30) {
            return res.status(400).json({
                success: false,
                message: 'El nombre o código excede la longitud permitida'
            });
        }

        if (description != null &&
            (typeof description !== 'string' || description.length > 500)) {
            return res.status(400).json({
                success: false,
                message: 'La descripción no es válida'
            });
        }

        const university = await repository.create({
            name: name.trim(),
            code: code.trim(),
            description: description?.trim() || null
        });

        res.status(201).json({
            success: true,
            message: 'Universidad registrada correctamente',
            university
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'El código de universidad ya está registrado'
            });
        }

        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al registrar universidad'
        });
    }
};

const editUniversity = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Identificador inválido'
            });
        }

        const existing = await repository.getById(id);

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'Universidad no encontrada'
            });
        }

        const { name, code, description } = req.body;

        if (
            typeof name !== 'string' || !name.trim() ||
            typeof code !== 'string' || !code.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: 'El nombre y el código son obligatorios'
            });
        }

        if (name.trim().length > 150 || code.trim().length > 30) {
            return res.status(400).json({
                success: false,
                message: 'El nombre o código excede la longitud permitida'
            });
        }

        if (description != null &&
            (typeof description !== 'string' || description.length > 500)) {
            return res.status(400).json({
                success: false,
                message: 'La descripción no es válida'
            });
        }

        const university = await repository.update(id, {
            name: name.trim(),
            code: code.trim(),
            description: description?.trim() || null
        });

        res.json({
            success: true,
            message: 'Universidad actualizada correctamente',
            university
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'El código ya pertenece a otra universidad'
            });
        }

        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al actualizar universidad'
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
                message: 'is_active debe ser true o false'
            });
        }

        const existing = await repository.getById(id);

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'Universidad no encontrada'
            });
        }

        const university = await repository.updateStatus(id, is_active);

        res.json({
            success: true,
            message: 'Estado actualizado correctamente',
            university
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al actualizar estado'
        });
    }
};

module.exports = {
    getUniversities,
    getUniversity,
    createUniversity,
    editUniversity,
    changeStatus
};
