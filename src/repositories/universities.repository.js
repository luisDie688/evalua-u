
const db = require('../config/database');

const getAll = async (search = '') => {
    const [rows] = await db.query(
        `SELECT id, name, code, description, is_active,
                created_at, updated_at
         FROM universities
         WHERE name LIKE ? OR code LIKE ?
         ORDER BY id DESC`,
        [`%${search}%`, `%${search}%`]
    );

    return rows;
};

const getById = async (id) => {
    const [rows] = await db.query(
        `SELECT id, name, code, description, is_active,
                created_at, updated_at
         FROM universities
         WHERE id = ?`,
        [id]
    );

    return rows[0];
};

const create = async ({ name, code, description }) => {
    const [result] = await db.query(
        `INSERT INTO universities (name, code, description)
         VALUES (?, ?, ?)`,
        [name, code, description || null]
    );

    return getById(result.insertId);
};

const update = async (id, { name, code, description }) => {
    await db.query(
        `UPDATE universities
         SET name = ?, code = ?, description = ?
         WHERE id = ?`,
        [name, code, description || null, id]
    );

    return getById(id);
};

const updateStatus = async (id, isActive) => {
    await db.query(
        `UPDATE universities
         SET is_active = ?
         WHERE id = ?`,
        [isActive, id]
    );

    return getById(id);
};

module.exports = {
    getAll,
    getById,
    create,
    update,
    updateStatus
};
