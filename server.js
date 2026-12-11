require('dotenv').config();

const app = require('./src/app');
const db = require('./src/config/database');

const PORT = process.env.PORT || 3000;

async function startServer() {
    try {
        // Comprobar conexión con MySQL
        const connection = await db.getConnection();

        console.log('MySQL conectado correctamente');

        connection.release();

        // Iniciar servidor
        app.listen(PORT, () => {
            console.log(`EvaluaU ejecutándose en http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error('Error al iniciar EvaluaU:', error.message);
        process.exit(1);
    }
}

startServer();