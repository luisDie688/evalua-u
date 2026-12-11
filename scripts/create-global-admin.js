
require('dotenv').config();

const crypto = require('crypto');
const bcrypt = require('bcrypt');
const db = require('../src/config/database');

async function createGlobalAdmin() {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const email = 'admin@evalua-u.test';
        const fullName = 'Administrador Global EvaluaU';

        // Comprobar si ya existe
        const [existing] = await connection.execute(
            'SELECT id FROM users WHERE email = ?',
            [email]
        );

        if (existing.length > 0) {
            throw new Error('La cuenta de prueba ya existe');
        }

        // Buscar el rol por su nombre
        const [roles] = await connection.execute(
            'SELECT id FROM roles WHERE name = ?',
            ['GLOBAL_ADMIN']
        );

        if (roles.length === 0) {
            throw new Error('No existe el rol GLOBAL_ADMIN');
        }

        // Generar contraseña aleatoria
        const password = crypto.randomBytes(24).toString('base64url');

        // Generar hash bcrypt
        const passwordHash = await bcrypt.hash(password, 12);

        // Crear usuario global
        const [userResult] = await connection.execute(
            `INSERT INTO users
            (university_id, full_name, email, password_hash, is_active)
            VALUES (NULL, ?, ?, ?, 1)`,
            [fullName, email, passwordHash]
        );

        // Asignar rol
        await connection.execute(
            `INSERT INTO user_roles (user_id, role_id)
            VALUES (?, ?)`,
            [userResult.insertId, roles[0].id]
        );

        await connection.commit();

        console.log('\nAdministrador creado correctamente');
        console.log('ID:', userResult.insertId);
        console.log('Correo:', email);
        console.log('Contraseña temporal:', password);
        console.log('Rol: GLOBAL_ADMIN');

        console.log('\nGuarda la contraseña en un lugar seguro.');
    } catch (error) {
        await connection.rollback();
        console.error('Error:', error.message);
    } finally {
        connection.release();
        await db.end();
    }
}

createGlobalAdmin();
