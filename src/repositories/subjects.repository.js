
const db = require('../config/database');

const getAll = async ({ universityId = null, careerId = null, search = '' } = {}) => {
    let sql = `
        SELECT
            s.id,
            s.career_id,
            s.code,
            s.name,
            s.semester,
            s.credits,
            s.is_active,
            c.name AS career_name,
            c.code AS career_code,
            c.university_id,
            u.name AS university_name
        FROM subjects s
        INNER JOIN careers c ON c.id = s.career_id
        INNER JOIN universities u ON u.id = c.university_id
        WHERE 1 = 1
    `;

    const params = [];

    if (universityId) {
        sql += ' AND c.university_id = ?';
        params.push(universityId);
    }

    if (careerId) {
        sql += ' AND s.career_id = ?';
        params.push(careerId);
    }

    if (search) {
        sql += ` AND (
            s.name LIKE ?
            OR s.code LIKE ?
            OR c.name LIKE ?
        )`;

        const term = `%${search}%`;
        params.push(term, term, term);
    }

    sql += ' ORDER BY u.name, c.name, s.semester, s.name';

    const [rows] = await db.query(sql, params);
    return rows;
};

const getById = async (id, universityId = null) => {
    let sql = `
        SELECT
            s.*,
            c.name AS career_name,
            c.university_id
        FROM subjects s
        INNER JOIN careers c ON c.id = s.career_id
        WHERE s.id = ?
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

const create = async ({ careerId, code, name, semester, credits }) => {
    const [result] = await db.query(
        `INSERT INTO subjects
            (career_id, code, name, semester, credits)
         VALUES (?, ?, ?, ?, ?)`,
        [careerId, code, name, semester, credits]
    );

    return getById(result.insertId);
};

const update = async (
    id,
    { code, name, semester, credits },
    universityId = null
) => {
    let sql = `
        UPDATE subjects s
        INNER JOIN careers c ON c.id = s.career_id
        SET
            s.code = ?,
            s.name = ?,
            s.semester = ?,
            s.credits = ?
        WHERE s.id = ?
    `;

    const params = [code, name, semester, credits, id];

    if (universityId) {
        sql += ' AND c.university_id = ?';
        params.push(universityId);
    }

    const [result] = await db.query(sql, params);
    return result.affectedRows > 0;
};

const updateStatus = async (id, isActive, universityId = null) => {
    let sql = `
        UPDATE subjects s
        INNER JOIN careers c ON c.id = s.career_id
        SET s.is_active = ?
        WHERE s.id = ?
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
