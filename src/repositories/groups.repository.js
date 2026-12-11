
const db = require('../config/database');

const getAll = async ({ universityId = null, careerId = null, search = '' } = {}) => {
    let sql = `
        SELECT
            g.id,
            g.career_id,
            g.name,
            g.shift,
            g.semester,
            g.is_active,
            c.name AS career_name,
            c.code AS career_code,
            c.university_id,
            u.name AS university_name
        FROM academic_groups g
        INNER JOIN careers c ON c.id = g.career_id
        INNER JOIN universities u ON u.id = c.university_id
        WHERE 1 = 1
    `;

    const params = [];

    if (universityId) {
        sql += ' AND c.university_id = ?';
        params.push(universityId);
    }

    if (careerId) {
        sql += ' AND g.career_id = ?';
        params.push(careerId);
    }

    if (search) {
        sql += ` AND (
            g.name LIKE ?
            OR c.name LIKE ?
            OR c.code LIKE ?
        )`;
        const term = `%${search}%`;
        params.push(term, term, term);
    }

    sql += ' ORDER BY u.name, c.name, g.name';

    const [rows] = await db.query(sql, params);
    return rows;
};

const getById = async (id, universityId = null) => {
    let sql = `
        SELECT
            g.*,
            c.name AS career_name,
            c.university_id
        FROM academic_groups g
        INNER JOIN careers c ON c.id = g.career_id
        WHERE g.id = ?
    `;

    const params = [id];

    if (universityId) {
        sql += ' AND c.university_id = ?';
        params.push(universityId);
    }

    const [rows] = await db.query(sql, params);
    return rows[0] || null;
};

const careerExists = async (careerId, universityId = null) => {
    let sql = `
        SELECT id, university_id, is_active
        FROM careers
        WHERE id = ?
    `;

    const params = [careerId];

    if (universityId) {
        sql += ' AND university_id = ?';
        params.push(universityId);
    }

    const [rows] = await db.query(sql, params);
    return rows[0] || null;
};

const create = async ({ careerId, name, shift, semester }) => {
    const [result] = await db.query(
        `INSERT INTO academic_groups
            (career_id, name, shift, semester)
         VALUES (?, ?, ?, ?)`,
        [careerId, name, shift, semester]
    );

    return getById(result.insertId);
};

const update = async (id, { name, shift, semester }, universityId = null) => {
    let sql = `
        UPDATE academic_groups g
        INNER JOIN careers c ON c.id = g.career_id
        SET g.name = ?, g.shift = ?, g.semester = ?
        WHERE g.id = ?
    `;

    const params = [name, shift, semester, id];

    if (universityId) {
        sql += ' AND c.university_id = ?';
        params.push(universityId);
    }

    const [result] = await db.query(sql, params);
    return result.affectedRows > 0;
};

const updateStatus = async (id, isActive, universityId = null) => {
    let sql = `
        UPDATE academic_groups g
        INNER JOIN careers c ON c.id = g.career_id
        SET g.is_active = ?
        WHERE g.id = ?
    `;

    const params = [isActive, id];

    if (universityId) {
        sql += ' AND c.university_id = ?';
        params.push(universityId);
    }

    const [result] = await db.query(sql, params);
    return result.affectedRows > 0;
};

module.exports = {
    getAll,
    getById,
    careerExists,
    create,
    update,
    updateStatus
};
