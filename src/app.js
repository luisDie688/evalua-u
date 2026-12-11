const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');

const app = express();

const path = require('path');

app.use(express.static(path.join(__dirname, '../public')));

// Seguridad HTTP
app.use(helmet());

// CORS
app.use(cors());

// Interpretar JSON
app.use(express.json({ limit: '1mb' }));

// Limitar solicitudes
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: 'draft-8',
    legacyHeaders: false
});

app.use('/api', limiter);

// Ruta de prueba
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'API de EvaluaU funcionando correctamente'
    });
});

const authRoutes = require('./routes/auth.routes');

app.use('/api/auth', authRoutes);

const usersRoutes = require('./routes/users.routes');

app.use('/api/users', usersRoutes);

const universitiesRoutes = require('./routes/universities.routes');

app.use('/api/universities', universitiesRoutes);

const managementUsersRoutes = require('./routes/management-users.routes');

app.use('/api/management/users', managementUsersRoutes);

const careersRoutes = require('./routes/careers.routes');

app.use('/api/careers', careersRoutes);

const periodsRoutes = require('./routes/periods.routes');
const groupsRoutes = require('./routes/groups.routes');
const subjectsRoutes = require('./routes/subjects.routes');

app.use('/api/periods', periodsRoutes);
app.use('/api/groups', groupsRoutes);
app.use('/api/subjects', subjectsRoutes);

module.exports = app;