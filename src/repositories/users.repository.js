
const db = require('../config/database');
const bcrypt = require('bcrypt');

const getAll = async ({ universityId, isGlobal, search = '' }) => {
    const conditions = [];
    const params = [];

    if (!isGlobal) {
        conditions.push('u.university_id = ?');
        params.push(universityId);
    }

    if (search) {
        conditions.push('(u.full_name LIKE ? OR u.email LIKE ?)');
        params.push(`%${search}%`, `%${search}%`);
    }

    const where = conditions.length
        ? `WHERE ${conditions.join(' AND ')}`
        : '';

    const [rows] = await db.query(
        `SELECT
            u.id,
            u.university_id,
            u.full_name,
            u.email,
            u.is_active,
            u.created_at,
            un.name AS university_name,
            GROUP_CONCAT(DISTINCT r.name) AS roles
         FROM users u
         LEFT JOIN universities un ON un.id = u.university_id
         LEFT JOIN user_roles ur ON ur.user_id = u.id
         LEFT JOIN roles r ON r.id = ur.role_id
         ${where}
         GROUP BY u.id
         ORDER BY u.id DESC`,
        params
    );

    return rows.map(user => ({
        ...user,
        roles: user.roles ? user.roles.split(',') : []
    }));
};

const getById = async (id) => {
    const [rows] = await db.query(
        `SELECT id, university_id, full_name, email, is_active
         FROM users WHERE id = ?`,
        [id]
    );

    return rows[0];
};

const create = async ({
    universityId,
    fullName,
    email,
    password,
    roleName
}) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [universities] = await connection.query(
            `SELECT id FROM universities
             WHERE id = ? AND is_active = 1`,
            [universityId]
        );

        if (!universities.length) {
            throw new Error('UNIVERSITY_NOT_FOUND');
        }

        const [roles] = await connection.query(
            'SELECT id FROM roles WHERE name = ?',
            [roleName]
        );

        if (!roles.length) {
            throw new Error('ROLE_NOT_FOUND');
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const [result] = await connection.query(
            `INSERT INTO users
                (university_id, full_name, email, password_hash)
             VALUES (?, ?, ?, ?)`,
            [universityId, fullName, email, passwordHash]
        );

        await connection.query(
            `INSERT INTO user_roles (user_id, role_id)
             VALUES (?, ?)`,
            [result.insertId, roles[0].id]
        );

        await connection.commit();

        return {
            id: result.insertId,
            university_id: universityId,
            full_name: fullName,
            email,
            role: roleName,
            is_active: 1
        };

    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

const updateStatus = async (id, isActive) => {
    const [result] = await db.query(
        `UPDATE users SET is_active = ? WHERE id = ?`,
        [isActive, id]
    );

    return result.affectedRows;
};

module.exports = {
    getAll,
    getById,
    create,
    updateStatus
};
