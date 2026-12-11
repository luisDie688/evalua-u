
const db = require('../config/database');

const getAll = async ({ universityId, isGlobal, search = '' }) => {
    const conditions = [];
    const params = [];

    if (!isGlobal) {
        conditions.push('c.university_id = ?');
        params.push(universityId);
    } else if (universityId) {
        conditions.push('c.university_id = ?');
        params.push(universityId);
    }

    if (search) {
        conditions.push('(c.name LIKE ? OR c.code LIKE ?)');
        params.push(`%${search}%`, `%${search}%`);
    }

    const where = conditions.length
        ? `WHERE ${conditions.join(' AND ')}`
        : '';

    const [rows] = await db.query(
        `SELECT
            c.id,
            c.university_id,
            c.name,
            c.code,
            c.description,
            c.is_active,
            c.created_at,
            u.name AS university_name
         FROM careers c
         INNER JOIN universities u ON u.id = c.university_id
         ${where}
         ORDER BY c.id DESC`,
        params
    );

    return rows;
};

const getById = async (id, universityId = null) => {
    const [rows] = await db.query(
        `SELECT c.*, u.name AS university_name
         FROM careers c
         INNER JOIN universities u ON u.id = c.university_id
         WHERE c.id = ?
         ${universityId ? 'AND c.university_id = ?' : ''}`,
        universityId ? [id, universityId] : [id]
    );

    return rows[0];
};

const create = async ({ universityId, name, code, description }) => {
    const [result] = await db.query(
        `INSERT INTO careers
            (university_id, name, code, description)
         VALUES (?, ?, ?, ?)`,
        [universityId, name, code, description || null]
    );

    return getById(result.insertId);
};

const update = async (id, universityId, { name, code, description }) => {
    await db.query(
        `UPDATE careers
         SET name = ?, code = ?, description = ?
         WHERE id = ? AND university_id = ?`,
        [name, code, description || null, id, universityId]
    );

    return getById(id, universityId);
};

const updateStatus = async (id, universityId, isActive) => {
    const [result] = await db.query(
        `UPDATE careers
         SET is_active = ?
         WHERE id = ? AND university_id = ?`,
        [isActive, id, universityId]
    );

    return result.affectedRows;
};

module.exports = {
    getAll,
    getById,
    create,
    update,
    updateStatus
};
