
const db = require('../config/database');

const getAll = async ({ universityId, isGlobal, search = '' }) => {
    const conditions = [];
    const params = [];

    if (!isGlobal) {
        conditions.push('p.university_id = ?');
        params.push(universityId);
    } else if (universityId) {
        conditions.push('p.university_id = ?');
        params.push(universityId);
    }

    if (search) {
        conditions.push('p.name LIKE ?');
        params.push(`%${search}%`);
    }

    const where = conditions.length
        ? `WHERE ${conditions.join(' AND ')}`
        : '';

    const [rows] = await db.query(
        `SELECT
            p.id,
            p.university_id,
            p.name,
            p.start_date,
            p.end_date,
            p.is_active,
            p.created_at,
            u.name AS university_name
         FROM academic_periods p
         INNER JOIN universities u ON u.id = p.university_id
         ${where}
         ORDER BY p.start_date DESC`,
        params
    );

    return rows;
};

const getById = async (id, universityId = null) => {
    const [rows] = await db.query(
        `SELECT p.*, u.name AS university_name
         FROM academic_periods p
         INNER JOIN universities u ON u.id = p.university_id
         WHERE p.id = ?
         ${universityId ? 'AND p.university_id = ?' : ''}`,
        universityId ? [id, universityId] : [id]
    );

    return rows[0];
};

const create = async ({
    universityId,
    name,
    startDate,
    endDate
}) => {
    const [result] = await db.query(
        `INSERT INTO academic_periods
            (university_id, name, start_date, end_date)
         VALUES (?, ?, ?, ?)`,
        [universityId, name, startDate, endDate]
    );

    return getById(result.insertId);
};

const update = async (
    id,
    universityId,
    { name, startDate, endDate }
) => {
    await db.query(
        `UPDATE academic_periods
         SET name = ?, start_date = ?, end_date = ?
         WHERE id = ? AND university_id = ?`,
        [name, startDate, endDate, id, universityId]
    );

    return getById(id, universityId);
};

const updateStatus = async (id, universityId, isActive) => {
    const [result] = await db.query(
        `UPDATE academic_periods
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
