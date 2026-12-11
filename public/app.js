const API = '/api';

const loginView = document.getElementById('loginView');
const dashboardView = document.getElementById('dashboardView');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');

let currentSection = 'inicio';
let universities = [];
let currentUser = null;

function getToken() {
    return localStorage.getItem('evalua_token');
}

async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API}${endpoint}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${getToken()}`,
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Error en la solicitud');
    }

    return data;
}

loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const button = document.getElementById('loginButton');

    button.disabled = true;
    button.textContent = 'Ingresando...';
    loginError.textContent = '';

    try {
        const response = await fetch(`${API}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Credenciales incorrectas');
        }

        const token = data.data?.token || data.token;

        if (!token) {
            throw new Error('El servidor no devolvió un token válido');
        }

localStorage.setItem('evalua_token', token);

await loadDashboard();

    } catch (error) {
        loginError.textContent = error.message;
    } finally {
        button.disabled = false;
        button.textContent = 'Iniciar sesión';
    }
});

async function loadDashboard() {
    try {
        const data = await apiRequest('/users/profile');
        const user = data.user || data;
        currentUser = user;

        loginView.classList.add('hidden');
        dashboardView.classList.remove('hidden');

        document.getElementById('userName').textContent =
            user.fullName || user.full_name || user.email;

        document.getElementById('userRole').textContent =
            (user.roles || []).join(', ');

        showSection('inicio');

    } catch (error) {
        localStorage.removeItem('evalua_token');
        showLogin();
    }
}

function showLogin() {
    dashboardView.classList.add('hidden');
    loginView.classList.remove('hidden');
}

document.getElementById('logoutButton').addEventListener('click', () => {
    localStorage.removeItem('evalua_token');
    showLogin();
});

document.querySelectorAll('.nav-item').forEach(button => {
    button.addEventListener('click', () => {
        document.querySelectorAll('.nav-item').forEach(item =>
            item.classList.remove('active')
        );

        button.classList.add('active');
        showSection(button.dataset.section);
    });
});


function showSection(section) {
    currentSection = section;

    const titles = {
        inicio: 'Inicio',
        universidades: 'Universidades',
        usuarios: 'Usuarios',
        academico: 'Estructura académica',
        encuestas: 'Encuestas',
        campanas: 'Campañas',
        reportes: 'Reportes'
    };

    document.getElementById('sectionTitle').textContent =
        titles[section] || 'EvaluaU';

    if (section === 'inicio') {
        renderHome();
    } else if (section === 'universidades') {
        renderUniversities();
    } else if (section === 'usuarios') {
        renderUsers();
    }else if (section === 'academico') {
    renderCareers();
    } else if (section === 'academico') {
    renderCareers();
    } else if (section === 'periodos') {
    renderPeriods();
    } else if (section === 'grupos') {
    renderGroups();
    } else if (section === 'materias') {
    renderSubjects();
    } else {
        document.getElementById('contentArea').innerHTML = `
            <article class="panel">
                <h3>${titles[section]}</h3>
                <p>Este módulo se encuentra en desarrollo.</p>
            </article>
        `;
    }
}



async function renderHome() {
    const content = document.getElementById('contentArea');

    content.innerHTML = `
        <div class="welcome">
            <h1>Bienvenido a EvaluaU</h1>
            <p>Administra y supervisa los procesos de evaluación docente.</p>
        </div>

        <div class="stats">
            <article class="stat-card">
                <span>Universidades</span>
                <strong id="totalUniversities">...</strong>
            </article>

            <article class="stat-card">
                <span>Usuarios registrados</span>
                <strong id="totalUsers">...</strong>
            </article>

            <article class="stat-card">
                <span>Administradores</span>
                <strong id="totalAdmins">...</strong>
            </article>

            <article class="stat-card">
                <span>Coordinadores</span>
                <strong id="totalCoordinators">...</strong>
            </article>
        </div>

        <article class="panel">
            <h3>Estado del sistema</h3>
            <p>La sesión está iniciada correctamente.</p>
        </article>
    `;

    try {
        const [universityData, userData] = await Promise.all([
            apiRequest('/universities'),
            apiRequest('/management/users')
        ]);

        const users = userData.users || [];

        const admins = users.filter(user =>
            user.roles.includes('GLOBAL_ADMIN') ||
            user.roles.includes('INSTITUTIONAL_ADMIN')
        );

        const coordinators = users.filter(user =>
            user.roles.includes('COORDINATOR')
        );

        document.getElementById('totalUniversities').textContent =
            universityData.total;

        document.getElementById('totalUsers').textContent =
            users.length;

        document.getElementById('totalAdmins').textContent =
            admins.length;

        document.getElementById('totalCoordinators').textContent =
            coordinators.length;

    } catch (error) {
        console.error('Error al cargar estadísticas:', error);
        document.getElementById('totalUniversities').textContent = '--';
        document.getElementById('totalUsers').textContent = '--';
        document.getElementById('totalAdmins').textContent = '--';
        document.getElementById('totalCoordinators').textContent = '--';
    }
}


function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[char]);
}

async function renderUniversities(search = '') {
    const content = document.getElementById('contentArea');

    content.innerHTML = `
        <div class="module-header">
            <div>
                <h2>Gestión de universidades</h2>
                <p>Administra las instituciones registradas en EvaluaU.</p>
            </div>
            <button class="primary-button" id="newUniversity">
                + Nueva universidad
            </button>
        </div>

        <article class="panel">
            <input
                type="search"
                id="universitySearch"
                placeholder="Buscar por nombre o código..."
                value="${escapeHtml(search)}"
            >

            <div id="universityTable" class="table-container">
                Cargando universidades...
            </div>
        </article>

        <div id="universityModal"></div>
    `;

    document.getElementById('newUniversity').addEventListener('click', () => {
        openUniversityModal();
    });

    document.getElementById('universitySearch').addEventListener('input', event => {
        loadUniversities(event.target.value);
    });

    await loadUniversities(search);
}

async function loadUniversities(search = '') {
    const table = document.getElementById('universityTable');

    try {
        const data = await apiRequest(
            `/universities?search=${encodeURIComponent(search)}`
        );

        universities = data.universities || [];

        if (universities.length === 0) {
            table.innerHTML = '<p>No se encontraron universidades.</p>';
            return;
        }

        table.innerHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Universidad</th>
                        <th>Código</th>
                        <th>Estado</th>
                        <th>Acciones</th>
                    </tr>
                </thead>
                <tbody>
                    ${universities.map(university => `
                        <tr>
                            <td>${university.id}</td>
                            <td>
                                <strong>${escapeHtml(university.name)}</strong>
                                <small>${escapeHtml(university.description || '')}</small>
                            </td>
                            <td>${escapeHtml(university.code)}</td>
                            <td>
                                <span class="status ${
                                    university.is_active ? 'active-status' : 'inactive-status'
                                }">
                                    ${university.is_active ? 'Activa' : 'Inactiva'}
                                </span>
                            </td>
                            <td>
                                <div class="actions">
                                    <button class="edit-button"
                                        data-edit="${university.id}">
                                        Editar
                                    </button>
                                    <button class="status-button"
                                        data-status="${university.id}">
                                        ${university.is_active ? 'Desactivar' : 'Activar'}
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;

        table.querySelectorAll('[data-edit]').forEach(button => {
            button.addEventListener('click', () => {
                const university = universities.find(
                    item => item.id == button.dataset.edit
                );
                openUniversityModal(university);
            });
        });

        table.querySelectorAll('[data-status]').forEach(button => {
            button.addEventListener('click', () => {
                toggleUniversity(button.dataset.status);
            });
        });

    } catch (error) {
        table.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
    }
}

function openUniversityModal(university = null) {
    const editing = Boolean(university);
    const modal = document.getElementById('universityModal');

    modal.innerHTML = `
        <div class="modal-overlay">
            <form class="modal-card" id="universityForm">
                <h2>${editing ? 'Editar universidad' : 'Nueva universidad'}</h2>
                <p>Completa los datos de la institución.</p>

                <label>Nombre</label>
                <input name="name" maxlength="150" required
                    value="${escapeHtml(university?.name || '')}">

                <label>Código</label>
                <input name="code" maxlength="30" required
                    value="${escapeHtml(university?.code || '')}">

                <label>Descripción</label>
                <textarea name="description" maxlength="500">${escapeHtml(
                    university?.description || ''
                )}</textarea>

                <div class="modal-actions">
                    <button type="button" class="cancel-button" id="cancelModal">
                        Cancelar
                    </button>
                    <button type="submit" class="primary-button">
                        ${editing ? 'Guardar cambios' : 'Registrar'}
                    </button>
                </div>

                <p id="modalError" class="error"></p>
            </form>
        </div>
    `;

    document.getElementById('cancelModal').addEventListener('click', () => {
        modal.innerHTML = '';
    });

    document.getElementById('universityForm').addEventListener('submit', async event => {
        event.preventDefault();

        const form = new FormData(event.target);

        const payload = {
            name: form.get('name').trim(),
            code: form.get('code').trim(),
            description: form.get('description').trim()
        };

        const errorElement = document.getElementById('modalError');

        try {
            const endpoint = editing
                ? `/universities/${university.id}`
                : '/universities';

            await apiRequest(endpoint, {
                method: editing ? 'PUT' : 'POST',
                body: JSON.stringify(payload)
            });

            modal.innerHTML = '';
            await loadUniversities(
                document.getElementById('universitySearch')?.value || ''
            );

        } catch (error) {
            errorElement.textContent = error.message;
        }
    });
}

async function toggleUniversity(id) {
    const university = universities.find(item => item.id == id);

    if (!university) return;

    const action = university.is_active ? 'desactivar' : 'activar';

    if (!confirm(`¿Deseas ${action} esta universidad?`)) return;

    try {
        await apiRequest(`/universities/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({
                is_active: !Boolean(university.is_active)
            })
        });

        await loadUniversities(
            document.getElementById('universitySearch')?.value || ''
        );

    } catch (error) {
        alert(error.message);
    }
}



async function renderUsers(search = '') {
    const content = document.getElementById('contentArea');

    content.innerHTML = `
        <div class="module-header">
            <div>
                <h2>Gestión de usuarios</h2>
                <p>Administra las cuentas y los permisos de EvaluaU.</p>
            </div>
            <button class="primary-button" id="newUser">
                + Nuevo usuario
            </button>
        </div>

        <article class="panel">
            <input
                type="search"
                id="userSearch"
                placeholder="Buscar por nombre o correo..."
                value="${escapeHtml(search)}"
            >

            <div id="usersTable" class="table-container">
                Cargando usuarios...
            </div>
        </article>

        <div id="userModal"></div>
    `;

    document.getElementById('newUser').addEventListener('click', () => {
        openUserModal();
    });

    document.getElementById('userSearch').addEventListener('input', event => {
        loadUsers(event.target.value);
    });

    await loadUsers(search);
}

async function loadUsers(search = '') {
    const table = document.getElementById('usersTable');

    try {
        const data = await apiRequest(
            `/management/users?search=${encodeURIComponent(search)}`
        );

        const users = data.users || [];

        if (!users.length) {
            table.innerHTML = '<p>No se encontraron usuarios.</p>';
            return;
        }

        table.innerHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Usuario</th>
                        <th>Correo</th>
                        <th>Universidad</th>
                        <th>Rol</th>
                        <th>Estado</th>
                        <th>Acciones</th>
                    </tr>
                </thead>
                <tbody>
                    ${users.map(user => {
                        const isOwnAccount =
                            String(user.id) === String(currentUser.id);

                        return `
                            <tr>
                                <td>
                                    <strong>${escapeHtml(user.full_name)}</strong>
                                    <small>ID: ${user.id}</small>
                                </td>
                                <td>${escapeHtml(user.email)}</td>
                                <td>${escapeHtml(
                                    user.university_name || 'Global'
                                )}</td>
                                <td>${user.roles.map(role =>
                                    `<span class="role-tag">${escapeHtml(role)}</span>`
                                ).join(' ')}</td>
                                <td>
                                    <span class="status ${
                                        user.is_active ? 'active-status' : 'inactive-status'
                                    }">
                                        ${user.is_active ? 'Activo' : 'Inactivo'}
                                    </span>
                                </td>
                                <td>
                                    ${
                                        isOwnAccount ||
                                        user.roles.includes('GLOBAL_ADMIN')
                                        ? '<span>Protegido</span>'
                                        : `
                                            <button class="status-button"
                                                data-user-status="${user.id}"
                                                data-active="${user.is_active}">
                                                ${user.is_active ? 'Desactivar' : 'Activar'}
                                            </button>
                                        `
                                    }
                                </td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        `;

        table.querySelectorAll('[data-user-status]').forEach(button => {
            button.addEventListener('click', () => {
                toggleUserStatus(
                    button.dataset.userStatus,
                    button.dataset.active === '1' ||
                    button.dataset.active === 'true'
                );
            });
        });

    } catch (error) {
        table.innerHTML = `
            <p class="error">${escapeHtml(error.message)}</p>
        `;
    }
}

async function openUserModal() {
    const modal = document.getElementById('userModal');
    const isGlobal = currentUser.roles.includes('GLOBAL_ADMIN');

    try {
        let universityOptions = '';

        if (isGlobal) {
            const data = await apiRequest('/universities');
            universities = data.universities || [];

            universityOptions = universities
                .filter(university => university.is_active)
                .map(university => `
                    <option value="${university.id}">
                        ${escapeHtml(university.name)}
                    </option>
                `).join('');
        }

        modal.innerHTML = `
            <div class="modal-overlay">
                <form class="modal-card" id="userForm">
                    <h2>Registrar usuario</h2>
                    <p>Introduce los datos de la nueva cuenta.</p>

                    <label>Nombre completo</label>
                    <input name="full_name" maxlength="150" required>

                    <label>Correo electrónico</label>
                    <input name="email" type="email" maxlength="180" required>

                    <label>Contraseña temporal</label>
                    <input name="password" type="password"
                        minlength="12" maxlength="100" required>

                    <label>Rol</label>
                    <select name="role" required>
                        ${isGlobal ? `
                            <option value="INSTITUTIONAL_ADMIN">
                                Administrador institucional
                            </option>
                        ` : ''}
                        <option value="COORDINATOR">Coordinador</option>
                    </select>

                    ${isGlobal ? `
                        <label>Universidad</label>
                        <select name="university_id" required>
                            <option value="">Selecciona una universidad</option>
                            ${universityOptions}
                        </select>
                    ` : ''}

                    <div class="modal-actions">
                        <button type="button" class="cancel-button"
                            id="cancelUser">
                            Cancelar
                        </button>
                        <button type="submit" class="primary-button">
                            Registrar usuario
                        </button>
                    </div>

                    <p id="userModalError" class="error"></p>
                </form>
            </div>
        `;

        document.getElementById('cancelUser').addEventListener('click', () => {
            modal.innerHTML = '';
        });

        document.getElementById('userForm').addEventListener(
            'submit',
            async event => {
                event.preventDefault();

                const form = new FormData(event.target);

                const payload = {
                    full_name: form.get('full_name').trim(),
                    email: form.get('email').trim(),
                    password: form.get('password'),
                    role: form.get('role')
                };

                if (isGlobal) {
                    payload.university_id = Number(
                        form.get('university_id')
                    );
                }

                const errorElement =
                    document.getElementById('userModalError');

                try {
                    await apiRequest('/management/users', {
                        method: 'POST',
                        body: JSON.stringify(payload)
                    });

                    modal.innerHTML = '';
                    await loadUsers(
                        document.getElementById('userSearch')?.value || ''
                    );

                } catch (error) {
                    errorElement.textContent = error.message;
                }
            }
        );

    } catch (error) {
        modal.innerHTML = `
            <p class="error">${escapeHtml(error.message)}</p>
        `;
    }
}

async function toggleUserStatus(id, currentStatus) {
    const action = currentStatus ? 'desactivar' : 'activar';

    if (!confirm(`¿Deseas ${action} este usuario?`)) return;

    try {
        await apiRequest(`/management/users/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({
                is_active: !currentStatus
            })
        });

        await loadUsers(
            document.getElementById('userSearch')?.value || ''
        );

    } catch (error) {
        alert(error.message);
    }
}


async function renderCareers(search = '', universityFilter = '') {
    const content = document.getElementById('contentArea');
    const isGlobal = currentUser.roles.includes('GLOBAL_ADMIN');

    let universitySelector = '';

    if (isGlobal) {
        try {
            const data = await apiRequest('/universities');
            universities = data.universities || [];

            universitySelector = `
                <select id="careerUniversityFilter">
                    <option value="">Todas las universidades</option>
                    ${universities.map(u => `
                        <option value="${u.id}" ${
                            String(universityFilter) === String(u.id)
                                ? 'selected' : ''
                        }>
                            ${escapeHtml(u.name)}
                        </option>
                    `).join('')}
                </select>
            `;
        } catch (error) {
            content.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
            return;
        }
    }

    content.innerHTML = `
        <div class="module-header">
            <div>
                <h2>Gestión de carreras</h2>
                <p>Administra las carreras académicas de las universidades.</p>
            </div>

            <button class="primary-button" id="newCareer">
                + Nueva carrera
            </button>
        </div>

        <article class="panel">
            <div class="career-filters">
                <input
                    type="search"
                    id="careerSearch"
                    placeholder="Buscar carrera o código..."
                    value="${escapeHtml(search)}"
                >
                ${universitySelector}
            </div>

            <div id="careersTable" class="table-container">
                Cargando carreras...
            </div>
        </article>

        <div id="careerModal"></div>
    `;

    document.getElementById('newCareer').addEventListener('click', () => {
        openCareerModal();
    });

    document.getElementById('careerSearch').addEventListener('input', event => {
        loadCareers(event.target.value);
    });

    if (isGlobal) {
        document.getElementById('careerUniversityFilter')
            .addEventListener('change', event => {
                renderCareers(search, event.target.value);
            });
    }

    await loadCareers(search, universityFilter);
}

async function loadCareers(search = '', universityFilter = '') {
    const table = document.getElementById('careersTable');

    try {
        const query = new URLSearchParams();

        if (search) query.set('search', search);

        if (universityFilter) {
            query.set('university_id', universityFilter);
        }

        const data = await apiRequest(
            `/careers?${query.toString()}`
        );

        const careers = data.careers || [];

        if (!careers.length) {
            table.innerHTML = '<p>No hay carreras registradas.</p>';
            return;
        }

        table.innerHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Carrera</th>
                        <th>Código</th>
                        <th>Universidad</th>
                        <th>Estado</th>
                        <th>Acciones</th>
                    </tr>
                </thead>
                <tbody>
                    ${careers.map(career => `
                        <tr>
                            <td>
                                <strong>${escapeHtml(career.name)}</strong>
                                <small>${escapeHtml(career.description || '')}</small>
                            </td>
                            <td>${escapeHtml(career.code)}</td>
                            <td>${escapeHtml(career.university_name)}</td>
                            <td>
                                <span class="status ${
                                    career.is_active ? 'active-status' : 'inactive-status'
                                }">
                                    ${career.is_active ? 'Activa' : 'Inactiva'}
                                </span>
                            </td>
                            <td>
                                <div class="actions">
                                    <button class="edit-button"
                                        data-career-edit="${career.id}">
                                        Editar
                                    </button>

                                    <button class="status-button"
                                        data-career-status="${career.id}"
                                        data-active="${career.is_active}">
                                        ${career.is_active ? 'Desactivar' : 'Activar'}
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;

        table.querySelectorAll('[data-career-edit]').forEach(button => {
            button.addEventListener('click', () => {
                const career = careers.find(
                    item => String(item.id) === button.dataset.careerEdit
                );

                openCareerModal(career);
            });
        });

        table.querySelectorAll('[data-career-status]').forEach(button => {
            button.addEventListener('click', () => {
                toggleCareerStatus(
                    button.dataset.careerStatus,
                    button.dataset.active === '1' ||
                    button.dataset.active === 'true'
                );
            });
        });

    } catch (error) {
        table.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
    }
}

async function openCareerModal(career = null) {
    const modal = document.getElementById('careerModal');
    const editing = Boolean(career);
    const isGlobal = currentUser.roles.includes('GLOBAL_ADMIN');

    let universityField = '';

    if (isGlobal) {
        try {
            const data = await apiRequest('/universities');

            universities = (data.universities || []).filter(
                university => university.is_active
            );

            universityField = `
                <label>Universidad</label>
                <select name="university_id" required>
                    <option value="">Selecciona una universidad</option>
                    ${universities.map(university => `
                        <option value="${university.id}"
                            ${String(career?.university_id) === String(university.id) ? 'selected' : ''}>
                            ${escapeHtml(university.name)}
                        </option>
                    `).join('')}
                </select>
            `;
        } catch (error) {
            alert(error.message);
            return;
        }
    }

    modal.innerHTML = `
        <div class="modal-overlay">
            <form class="modal-card" id="careerForm">
                <h2>${editing ? 'Editar carrera' : 'Registrar carrera'}</h2>
                <p>Completa la información académica.</p>

                ${universityField}

                <label>Nombre de la carrera</label>
                <input name="name" maxlength="150" required
                    value="${escapeHtml(career?.name || '')}">

                <label>Código</label>
                <input name="code" maxlength="30" required
                    value="${escapeHtml(career?.code || '')}">

                <label>Descripción</label>
                <textarea name="description" maxlength="500">${escapeHtml(
                    career?.description || ''
                )}</textarea>

                <div class="modal-actions">
                    <button type="button" class="cancel-button" id="cancelCareer">
                        Cancelar
                    </button>
                    <button type="submit" class="primary-button">
                        ${editing ? 'Guardar cambios' : 'Registrar carrera'}
                    </button>
                </div>

                <p id="careerError" class="error"></p>
            </form>
        </div>
    `;

    document.getElementById('cancelCareer').addEventListener('click', () => {
        modal.innerHTML = '';
    });

    document.getElementById('careerForm').addEventListener('submit', async event => {
        event.preventDefault();

        const form = new FormData(event.target);

        const payload = {
            name: form.get('name').trim(),
            code: form.get('code').trim(),
            description: form.get('description').trim()
        };

        if (isGlobal) {
            payload.university_id = Number(form.get('university_id'));
        }

        try {
            const endpoint = editing
                ? `/careers/${career.id}`
                : '/careers';

            await apiRequest(endpoint, {
                method: editing ? 'PUT' : 'POST',
                body: JSON.stringify(payload)
            });

            modal.innerHTML = '';
            await loadCareers(
                document.getElementById('careerSearch')?.value || '',
                document.getElementById('careerUniversityFilter')?.value || ''
            );

        } catch (error) {
            document.getElementById('careerError').textContent = error.message;
        }
    });
}

async function toggleCareerStatus(id, currentStatus) {
    const action = currentStatus ? 'desactivar' : 'activar';

    if (!confirm(`¿Deseas ${action} esta carrera?`)) return;

    try {
        await apiRequest(`/careers/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({
                is_active: !currentStatus
            })
        });

        await loadCareers(
            document.getElementById('careerSearch')?.value || '',
            document.getElementById('careerUniversityFilter')?.value || ''
        );

    } catch (error) {
        alert(error.message);
    }
}


async function renderPeriods(search = '', universityFilter = '') {
    const content = document.getElementById('contentArea');
    const isGlobal = currentUser.roles.includes('GLOBAL_ADMIN');

    let universitySelector = '';

    if (isGlobal) {
        try {
            const data = await apiRequest('/universities');
            universities = data.universities || [];

            universitySelector = `
                <select id="periodUniversityFilter">
                    <option value="">Todas las universidades</option>
                    ${universities.map(u => `
                        <option value="${u.id}"
                            ${String(universityFilter) === String(u.id) ? 'selected' : ''}>
                            ${escapeHtml(u.name)}
                        </option>
                    `).join('')}
                </select>
            `;
        } catch (error) {
            content.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
            return;
        }
    }

    content.innerHTML = `
        <div class="module-header">
            <div>
                <h2>Periodos académicos</h2>
                <p>Administra los ciclos escolares de cada universidad.</p>
            </div>

            <button class="primary-button" id="newPeriod">
                + Nuevo periodo
            </button>
        </div>

        <article class="panel">
            <div class="career-filters">
                <input type="search" id="periodSearch"
                    placeholder="Buscar periodo..."
                    value="${escapeHtml(search)}">
                ${universitySelector}
            </div>

            <div id="periodsTable" class="table-container">
                Cargando periodos...
            </div>
        </article>

        <div id="periodModal"></div>
    `;

    document.getElementById('newPeriod').addEventListener('click', () => {
        openPeriodModal();
    });

    document.getElementById('periodSearch').addEventListener('input', event => {
        loadPeriods(event.target.value, universityFilter);
    });

    if (isGlobal) {
        document.getElementById('periodUniversityFilter')
            .addEventListener('change', event => {
                loadPeriods(search, event.target.value);
            });
    }

    await loadPeriods(search, universityFilter);
}

async function loadPeriods(search = '', universityFilter = '') {
    const table = document.getElementById('periodsTable');

    try {
        const query = new URLSearchParams();

        if (search) query.set('search', search);
        if (universityFilter) query.set('university_id', universityFilter);

        const data = await apiRequest(`/periods?${query.toString()}`);
        const periods = data.periods || [];

        if (!periods.length) {
            table.innerHTML = '<p>No hay periodos académicos registrados.</p>';
            return;
        }

        table.innerHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Periodo</th>
                        <th>Universidad</th>
                        <th>Fecha inicial</th>
                        <th>Fecha final</th>
                        <th>Estado</th>
                        <th>Acciones</th>
                    </tr>
                </thead>
                <tbody>
                    ${periods.map(period => `
                        <tr>
                            <td><strong>${escapeHtml(period.name)}</strong></td>
                            <td>${escapeHtml(period.university_name)}</td>
                            <td>${formatDate(period.start_date)}</td>
                            <td>${formatDate(period.end_date)}</td>
                            <td>
                                <span class="status ${
                                    period.is_active ? 'active-status' : 'inactive-status'
                                }">
                                    ${period.is_active ? 'Activo' : 'Inactivo'}
                                </span>
                            </td>
                            <td>
                                <div class="actions">
                                    <button class="edit-button"
                                        data-period-edit="${period.id}">
                                        Editar
                                    </button>
                                    <button class="status-button"
                                        data-period-status="${period.id}"
                                        data-active="${period.is_active}">
                                        ${period.is_active ? 'Desactivar' : 'Activar'}
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;

        table.querySelectorAll('[data-period-edit]').forEach(button => {
            button.addEventListener('click', () => {
                const period = periods.find(
                    item => String(item.id) === button.dataset.periodEdit
                );
                openPeriodModal(period);
            });
        });

        table.querySelectorAll('[data-period-status]').forEach(button => {
            button.addEventListener('click', () => {
                togglePeriodStatus(
                    button.dataset.periodStatus,
                    button.dataset.active === '1' ||
                    button.dataset.active === 'true'
                );
            });
        });

    } catch (error) {
        table.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
    }
}

function formatDate(value) {
    if (!value) return '--';

    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? escapeHtml(value)
        : date.toLocaleDateString('es-MX', { timeZone: 'UTC' });
}

async function openPeriodModal(period = null) {
    const modal = document.getElementById('periodModal');
    const editing = Boolean(period);
    const isGlobal = currentUser.roles.includes('GLOBAL_ADMIN');

    let universityField = '';

    if (isGlobal) {
        try {
            const data = await apiRequest('/universities');
            universities = (data.universities || []).filter(u => u.is_active);

            universityField = `
                <label>Universidad</label>
                <select name="university_id" required>
                    <option value="">Selecciona una universidad</option>
                    ${universities.map(u => `
                        <option value="${u.id}"
                            ${String(period?.university_id) === String(u.id) ? 'selected' : ''}>
                            ${escapeHtml(u.name)}
                        </option>
                    `).join('')}
                </select>
            `;
        } catch (error) {
            alert(error.message);
            return;
        }
    }

    modal.innerHTML = `
        <div class="modal-overlay">
            <form class="modal-card" id="periodForm">
                <h2>${editing ? 'Editar periodo' : 'Nuevo periodo académico'}</h2>
                <p>Define el ciclo escolar y su duración.</p>

                ${universityField}

                <label>Nombre del periodo</label>
                <input name="name" maxlength="80" required
                    placeholder="Ej. Enero-Junio 2027"
                    value="${escapeHtml(period?.name || '')}">

                <label>Fecha de inicio</label>
                <input type="date" name="start_date" required
                    value="${formatDateForInput(period?.start_date)}">

                <label>Fecha de finalización</label>
                <input type="date" name="end_date" required
                    value="${formatDateForInput(period?.end_date)}">

                <div class="modal-actions">
                    <button type="button" class="cancel-button" id="cancelPeriod">
                        Cancelar
                    </button>
                    <button type="submit" class="primary-button">
                        ${editing ? 'Guardar cambios' : 'Registrar periodo'}
                    </button>
                </div>

                <p id="periodError" class="error"></p>
            </form>
        </div>
    `;

    document.getElementById('cancelPeriod').addEventListener('click', () => {
        modal.innerHTML = '';
    });

    document.getElementById('periodForm').addEventListener('submit', async event => {
        event.preventDefault();

        const form = new FormData(event.target);

        const payload = {
            name: form.get('name').trim(),
            start_date: form.get('start_date'),
            end_date: form.get('end_date')
        };

        if (isGlobal) {
            payload.university_id = Number(form.get('university_id'));
        }

        const errorElement = document.getElementById('periodError');

        if (payload.end_date < payload.start_date) {
            errorElement.textContent =
                'La fecha final no puede ser anterior a la fecha inicial.';
            return;
        }

        try {
            await apiRequest(
                editing ? `/periods/${period.id}` : '/periods',
                {
                    method: editing ? 'PUT' : 'POST',
                    body: JSON.stringify(payload)
                }
            );

            modal.innerHTML = '';

            await loadPeriods(
                document.getElementById('periodSearch')?.value || '',
                document.getElementById('periodUniversityFilter')?.value || ''
            );

        } catch (error) {
            errorElement.textContent = error.message;
        }
    });
}

function formatDateForInput(value) {
    if (!value) return '';

    if (typeof value === 'string') {
        const match = value.match(/^\d{4}-\d{2}-\d{2}/);
        if (match) return match[0];
    }

    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? ''
        : date.toISOString().slice(0, 10);
}

async function togglePeriodStatus(id, currentStatus) {
    const action = currentStatus ? 'desactivar' : 'activar';

    if (!confirm(`¿Deseas ${action} este periodo académico?`)) return;

    try {
        await apiRequest(`/periods/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({
                is_active: !currentStatus
            })
        });

        await loadPeriods(
            document.getElementById('periodSearch')?.value || '',
            document.getElementById('periodUniversityFilter')?.value || ''
        );

    } catch (error) {
        alert(error.message);
    }
}


async function renderGroups(search = '', universityFilter = '') {
    const content = document.getElementById('contentArea');
    const isGlobal = currentUser.roles.includes('GLOBAL_ADMIN');

    let universitySelector = '';

    if (isGlobal) {
        try {
            const data = await apiRequest('/universities');
            universities = data.universities || [];

            universitySelector = `
                <select id="groupUniversityFilter">
                    <option value="">Todas las universidades</option>
                    ${universities.map(u => `
                        <option value="${u.id}" ${
                            String(universityFilter) === String(u.id)
                                ? 'selected' : ''
                        }>
                            ${escapeHtml(u.name)}
                        </option>
                    `).join('')}
                </select>
            `;
        } catch (error) {
            content.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
            return;
        }
    }

    content.innerHTML = `
        <div class="module-header">
            <div>
                <h2>Gestión de grupos académicos</h2>
                <p>Administra los grupos de las diferentes carreras.</p>
            </div>

            <button class="primary-button" id="newGroup">
                + Nuevo grupo
            </button>
        </div>

        <article class="panel">
            <div class="career-filters">
                <input
                    type="search"
                    id="groupSearch"
                    placeholder="Buscar grupo o carrera..."
                    value="${escapeHtml(search)}"
                >
                ${universitySelector}
            </div>

            <div id="groupsTable" class="table-container">
                Cargando grupos...
            </div>
        </article>

        <div id="groupModal"></div>
    `;

    document.getElementById('newGroup').addEventListener('click', () => {
        openGroupModal();
    });

    document.getElementById('groupSearch').addEventListener('input', event => {
        loadGroups(event.target.value, universityFilter);
    });

    if (isGlobal) {
        document.getElementById('groupUniversityFilter')
            .addEventListener('change', event => {
                renderGroups(search, event.target.value);
            });
    }

    await loadGroups(search, universityFilter);
}


async function loadGroups(search = '', universityFilter = '') {
    const table = document.getElementById('groupsTable');

    if (!table) return;

    try {
        const query = new URLSearchParams();

        if (search) query.set('search', search);

        const data = await apiRequest(`/groups?${query.toString()}`);

        let groups = Array.isArray(data.data)
            ? data.data
            : Array.isArray(data.groups)
                ? data.groups
                : [];

        if (universityFilter) {
            groups = groups.filter(group =>
                String(group.university_id) === String(universityFilter)
            );
        }

        if (!groups.length) {
            table.innerHTML = '<p>No hay grupos registrados.</p>';
            return;
        }

        table.innerHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Grupo</th>
                        <th>Carrera</th>
                        <th>Universidad</th>
                        <th>Turno</th>
                        <th>Semestre</th>
                        <th>Estado</th>
                        <th>Acciones</th>
                    </tr>
                </thead>

                <tbody>
                    ${groups.map(group => `
                        <tr>
                            <td><strong>${escapeHtml(group.name)}</strong></td>
                            <td>${escapeHtml(group.career_name || '')}</td>
                            <td>${escapeHtml(group.university_name || '')}</td>
                            <td>${escapeHtml(group.shift || 'No especificado')}</td>
                            <td>${group.semester || 'No especificado'}</td>
                            <td>
                                <span class="status ${
                                    group.is_active ? 'active-status' : 'inactive-status'
                                }">
                                    ${group.is_active ? 'Activo' : 'Inactivo'}
                                </span>
                            </td>
                            <td>
                                <div class="actions">
                                    <button class="edit-button"
                                        data-group-edit="${group.id}">
                                        Editar
                                    </button>

                                    <button class="status-button"
                                        data-group-status="${group.id}"
                                        data-active="${group.is_active}">
                                        ${group.is_active ? 'Desactivar' : 'Activar'}
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;

        table.querySelectorAll('[data-group-edit]').forEach(button => {
            button.addEventListener('click', () => {
                const group = groups.find(
                    item => String(item.id) === button.dataset.groupEdit
                );

                openGroupModal(group);
            });
        });

        table.querySelectorAll('[data-group-status]').forEach(button => {
            button.addEventListener('click', () => {
                toggleGroupStatus(
                    button.dataset.groupStatus,
                    button.dataset.active === '1' ||
                    button.dataset.active === 'true'
                );
            });
        });

    } catch (error) {
        table.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
    }
}


async function openGroupModal(group = null) {
    const modal = document.getElementById('groupModal');
    const editing = Boolean(group);

    let careers = [];

    try {
        const data = await apiRequest('/careers');
        careers = (data.careers || []).filter(career => career.is_active);
    } catch (error) {
        alert(error.message);
        return;
    }

    if (!careers.length) {
        alert('Primero debes registrar y activar al menos una carrera.');
        return;
    }

    modal.innerHTML = `
        <div class="modal-overlay">
            <form class="modal-card" id="groupForm">
                <h2>${editing ? 'Editar grupo' : 'Registrar grupo'}</h2>
                <p>Completa la información del grupo académico.</p>

                <label>Carrera</label>
                <select name="career_id" required ${editing ? 'disabled' : ''}>
                    <option value="">Selecciona una carrera</option>
                    ${careers.map(career => `
                        <option value="${career.id}"
                            ${String(group?.career_id) === String(career.id) ? 'selected' : ''}>
                            ${escapeHtml(career.name)} (${escapeHtml(career.code)})
                            ${career.university_name
                                ? ` - ${escapeHtml(career.university_name)}`
                                : ''}
                        </option>
                    `).join('')}
                </select>

                <label>Nombre del grupo</label>
                <input
                    name="name"
                    maxlength="50"
                    required
                    placeholder="Ej. 1A, 2B, ISC-301"
                    value="${escapeHtml(group?.name || '')}"
                >

                <label>Turno</label>
                <select name="shift">
                    <option value="">No especificado</option>
                    <option value="Matutino" ${group?.shift === 'Matutino' ? 'selected' : ''}>
                        Matutino
                    </option>
                    <option value="Vespertino" ${group?.shift === 'Vespertino' ? 'selected' : ''}>
                        Vespertino
                    </option>
                    <option value="Nocturno" ${group?.shift === 'Nocturno' ? 'selected' : ''}>
                        Nocturno
                    </option>
                    <option value="Mixto" ${group?.shift === 'Mixto' ? 'selected' : ''}>
                        Mixto
                    </option>
                </select>

                <label>Semestre</label>
                <input
                    type="number"
                    name="semester"
                    min="1"
                    max="255"
                    placeholder="Ej. 3"
                    value="${group?.semester || ''}"
                >

                <div class="modal-actions">
                    <button type="button" class="cancel-button" id="cancelGroup">
                        Cancelar
                    </button>

                    <button type="submit" class="primary-button">
                        ${editing ? 'Guardar cambios' : 'Registrar grupo'}
                    </button>
                </div>

                <p id="groupError" class="error"></p>
            </form>
        </div>
    `;

    document.getElementById('cancelGroup').addEventListener('click', () => {
        modal.innerHTML = '';
    });

    document.getElementById('groupForm').addEventListener('submit', async event => {
        event.preventDefault();

        const form = new FormData(event.target);

        const payload = {
            name: String(form.get('name') || '').trim(),
            shift: form.get('shift') || null,
            semester: form.get('semester') || null
        };

        if (!editing) {
            payload.career_id = Number(form.get('career_id'));
        }

        try {
            const endpoint = editing
                ? `/groups/${group.id}`
                : '/groups';

            await apiRequest(endpoint, {
                method: editing ? 'PUT' : 'POST',
                body: JSON.stringify(payload)
            });

            modal.innerHTML = '';

            await loadGroups(
                document.getElementById('groupSearch')?.value || '',
                document.getElementById('groupUniversityFilter')?.value || ''
            );

        } catch (error) {
            document.getElementById('groupError').textContent = error.message;
        }
    });
}


async function toggleGroupStatus(id, currentlyActive) {
    const action = currentlyActive ? 'desactivar' : 'activar';

    if (!confirm(`¿Seguro que deseas ${action} este grupo?`)) {
        return;
    }

    try {
        await apiRequest(`/groups/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({
                is_active: !currentlyActive
            })
        });

        await loadGroups(
            document.getElementById('groupSearch')?.value || '',
            document.getElementById('groupUniversityFilter')?.value || ''
        );

    } catch (error) {
        alert(error.message);
    }
}


async function renderSubjects(search = '', universityFilter = '') {
    const content = document.getElementById('contentArea');
    const isGlobal = currentUser.roles.includes('GLOBAL_ADMIN');

    let universitySelector = '';

    if (isGlobal) {
        try {
            const data = await apiRequest('/universities');
            universities = data.universities || [];

            universitySelector = `
                <select id="subjectUniversityFilter">
                    <option value="">Todas las universidades</option>
                    ${universities.map(u => `
                        <option value="${u.id}" ${
                            String(universityFilter) === String(u.id)
                                ? 'selected' : ''
                        }>
                            ${escapeHtml(u.name)}
                        </option>
                    `).join('')}
                </select>
            `;
        } catch (error) {
            content.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
            return;
        }
    }

    content.innerHTML = `
        <div class="module-header">
            <div>
                <h2>Gestión de materias</h2>
                <p>Administra las materias correspondientes a cada carrera.</p>
            </div>

            <button class="primary-button" id="newSubject">
                + Nueva materia
            </button>
        </div>

        <article class="panel">
            <div class="career-filters">
                <input
                    type="search"
                    id="subjectSearch"
                    placeholder="Buscar materia, código o carrera..."
                    value="${escapeHtml(search)}"
                >
                ${universitySelector}
            </div>

            <div id="subjectsTable" class="table-container">
                Cargando materias...
            </div>
        </article>

        <div id="subjectModal"></div>
    `;

    document.getElementById('newSubject').addEventListener('click', () => {
        openSubjectModal();
    });

    document.getElementById('subjectSearch').addEventListener('input', event => {
        loadSubjects(event.target.value, universityFilter);
    });

    if (isGlobal) {
        document.getElementById('subjectUniversityFilter')
            .addEventListener('change', event => {
                renderSubjects(search, event.target.value);
            });
    }

    await loadSubjects(search, universityFilter);
}


async function loadSubjects(search = '', universityFilter = '') {
    const table = document.getElementById('subjectsTable');

    if (!table) return;

    try {
        const query = new URLSearchParams();

        if (search) query.set('search', search);

        const data = await apiRequest(`/subjects?${query.toString()}`);

        let subjects = Array.isArray(data.data)
            ? data.data
            : Array.isArray(data.subjects)
                ? data.subjects
                : [];

        if (universityFilter) {
            subjects = subjects.filter(subject =>
                String(subject.university_id) === String(universityFilter)
            );
        }

        if (!subjects.length) {
            table.innerHTML = '<p>No hay materias registradas.</p>';
            return;
        }

        table.innerHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Materia</th>
                        <th>Código</th>
                        <th>Carrera</th>
                        <th>Universidad</th>
                        <th>Semestre</th>
                        <th>Créditos</th>
                        <th>Estado</th>
                        <th>Acciones</th>
                    </tr>
                </thead>

                <tbody>
                    ${subjects.map(subject => `
                        <tr>
                            <td><strong>${escapeHtml(subject.name)}</strong></td>
                            <td>${escapeHtml(subject.code)}</td>
                            <td>${escapeHtml(subject.career_name || '')}</td>
                            <td>${escapeHtml(subject.university_name || '')}</td>
                            <td>${subject.semester || 'No especificado'}</td>
                            <td>${subject.credits ?? 'No especificados'}</td>
                            <td>
                                <span class="status ${
                                    subject.is_active ? 'active-status' : 'inactive-status'
                                }">
                                    ${subject.is_active ? 'Activa' : 'Inactiva'}
                                </span>
                            </td>
                            <td>
                                <div class="actions">
                                    <button class="edit-button"
                                        data-subject-edit="${subject.id}">
                                        Editar
                                    </button>

                                    <button class="status-button"
                                        data-subject-status="${subject.id}"
                                        data-active="${subject.is_active}">
                                        ${subject.is_active ? 'Desactivar' : 'Activar'}
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;

        table.querySelectorAll('[data-subject-edit]').forEach(button => {
            button.addEventListener('click', () => {
                const subject = subjects.find(
                    item => String(item.id) === button.dataset.subjectEdit
                );

                openSubjectModal(subject);
            });
        });

        table.querySelectorAll('[data-subject-status]').forEach(button => {
            button.addEventListener('click', () => {
                toggleSubjectStatus(
                    button.dataset.subjectStatus,
                    button.dataset.active === '1' ||
                    button.dataset.active === 'true'
                );
            });
        });

    } catch (error) {
        table.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
    }
}


async function openSubjectModal(subject = null) {
    const modal = document.getElementById('subjectModal');
    const editing = Boolean(subject);

    let careers = [];

    try {
        const data = await apiRequest('/careers');

        careers = (data.careers || []).filter(career => career.is_active);
    } catch (error) {
        alert(error.message);
        return;
    }

    if (!careers.length) {
        alert('Primero debes registrar y activar al menos una carrera.');
        return;
    }

    modal.innerHTML = `
        <div class="modal-overlay">
            <form class="modal-card" id="subjectForm">
                <h2>${editing ? 'Editar materia' : 'Registrar materia'}</h2>
                <p>Completa la información de la materia.</p>

                <label>Carrera</label>
                <select name="career_id" required ${editing ? 'disabled' : ''}>
                    <option value="">Selecciona una carrera</option>
                    ${careers.map(career => `
                        <option value="${career.id}"
                            ${String(subject?.career_id) === String(career.id) ? 'selected' : ''}>
                            ${escapeHtml(career.name)}
                            (${escapeHtml(career.code)})
                            ${career.university_name
                                ? ` - ${escapeHtml(career.university_name)}`
                                : ''}
                        </option>
                    `).join('')}
                </select>

                <label>Nombre de la materia</label>
                <input
                    name="name"
                    maxlength="150"
                    required
                    placeholder="Ej. Bases de datos"
                    value="${escapeHtml(subject?.name || '')}"
                >

                <label>Código</label>
                <input
                    name="code"
                    maxlength="30"
                    required
                    placeholder="Ej. BD-301"
                    value="${escapeHtml(subject?.code || '')}"
                >

                <label>Semestre</label>
                <input
                    type="number"
                    name="semester"
                    min="1"
                    max="255"
                    placeholder="Ej. 3"
                    value="${subject?.semester || ''}"
                >

                <label>Créditos</label>
                <input
                    type="number"
                    name="credits"
                    min="0"
                    max="999.9"
                    step="0.1"
                    placeholder="Ej. 6.0"
                    value="${subject?.credits ?? ''}"
                >

                <div class="modal-actions">
                    <button type="button" class="cancel-button" id="cancelSubject">
                        Cancelar
                    </button>

                    <button type="submit" class="primary-button">
                        ${editing ? 'Guardar cambios' : 'Registrar materia'}
                    </button>
                </div>

                <p id="subjectError" class="error"></p>
            </form>
        </div>
    `;

    document.getElementById('cancelSubject').addEventListener('click', () => {
        modal.innerHTML = '';
    });

    document.getElementById('subjectForm').addEventListener('submit', async event => {
        event.preventDefault();

        const form = new FormData(event.target);

        const payload = {
            name: String(form.get('name') || '').trim(),
            code: String(form.get('code') || '').trim(),
            semester: form.get('semester') || null,
            credits: form.get('credits') || null
        };

        if (!editing) {
            payload.career_id = Number(form.get('career_id'));
        }

        try {
            const endpoint = editing
                ? `/subjects/${subject.id}`
                : '/subjects';

            await apiRequest(endpoint, {
                method: editing ? 'PUT' : 'POST',
                body: JSON.stringify(payload)
            });

            modal.innerHTML = '';

            await loadSubjects(
                document.getElementById('subjectSearch')?.value || '',
                document.getElementById('subjectUniversityFilter')?.value || ''
            );

        } catch (error) {
            document.getElementById('subjectError').textContent = error.message;
        }
    });
}


async function toggleSubjectStatus(id, currentlyActive) {
    const action = currentlyActive ? 'desactivar' : 'activar';

    if (!confirm(`¿Seguro que deseas ${action} esta materia?`)) {
        return;
    }

    try {
        await apiRequest(`/subjects/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({
                is_active: !currentlyActive
            })
        });

        await loadSubjects(
            document.getElementById('subjectSearch')?.value || '',
            document.getElementById('subjectUniversityFilter')?.value || ''
        );

    } catch (error) {
        alert(error.message);
    }
}

loadDashboard();