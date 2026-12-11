const db = require('../config/database');

const findUserByEmail = async (email) => {
    const sql = `
        SELECT
            u.id,
            u.university_id,
            u.full_name,
            u.email,
            u.password_hash,
            u.is_active,
            r.name AS role_name
        FROM users u
        LEFT JOIN user_roles ur
            ON ur.user_id = u.id
        LEFT JOIN roles r
            ON r.id = ur.role_id
        WHERE u.email = ?
    `;

    const [rows] = await db.execute(sql, [email]);

    if (rows.length === 0) {
        return null;
    }

    const user = {
        id: rows[0].id,
        university_id: rows[0].university_id,
        full_name: rows[0].full_name,
        email: rows[0].email,
        password_hash: rows[0].password_hash,
        is_active: rows[0].is_active,
        roles: rows
            .map(row => row.role_name)
            .filter(role => role !== null)
    };

    return user;
};

const updateLastLogin = async (userId) => {
    const sql = `
        UPDATE users
        SET last_login = CURRENT_TIMESTAMP
        WHERE id = ?
    `;

    await db.execute(sql, [userId]);
};

module.exports = {
    findUserByEmail,
    updateLastLogin
};