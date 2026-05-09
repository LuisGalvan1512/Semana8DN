let currentToken = null;
let currentUserId = null;
let currentUserEmail = null;

// Terminal Log
const term = document.getElementById('terminal');
const log = (msg, type = 'text-gray') => {
    const d = document.createElement('div');
    d.innerHTML = `<span class="text-gray">[${new Date().toLocaleTimeString()}]</span> <span class="${type}">${msg}</span>`;
    term.appendChild(d);
    term.scrollTop = term.scrollHeight;
};

document.getElementById('clear-term').addEventListener('click', () => {
    term.innerHTML = '';
});

// UI Navigation
const navBtns = document.querySelectorAll('.nav-btn');
const panels = document.querySelectorAll('.scenario-panel');

navBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        navBtns.forEach(b => b.classList.remove('active'));
        panels.forEach(p => p.classList.add('hidden'));
        
        btn.classList.add('active');
        const scId = btn.getAttribute('data-scenario');
        document.getElementById(`scenario-${scId}`).classList.remove('hidden');
    });
});

// Session Management
const updateSessionUI = (email) => {
    const sInfo = document.getElementById('session-info');
    const logoutBtn = document.getElementById('logout-btn');
    if (email) {
        sInfo.innerHTML = `<p class="logged-in">👤 ${email}</p>`;
        logoutBtn.classList.remove('hidden');
        document.getElementById('btn-create-role').disabled = false;
        document.getElementById('s3-action-precio').disabled = false;
        document.getElementById('s3-action-categoria').disabled = false;
        document.getElementById('s4-action-delete').disabled = false;
    } else {
        sInfo.innerHTML = '<p class="not-logged">No has iniciado sesión</p>';
        logoutBtn.classList.add('hidden');
        document.getElementById('btn-create-role').disabled = true;
        document.getElementById('s3-action-precio').disabled = true;
        document.getElementById('s3-action-categoria').disabled = true;
        document.getElementById('s4-action-delete').disabled = true;
    }
};

document.getElementById('logout-btn').addEventListener('click', () => {
    currentToken = null;
    currentUserId = null;
    currentUserEmail = null;
    updateSessionUI(null);
    log('Sesión cerrada.', 'text-gray');
});

// ====== ESCENARIO 1: LOGIN MFA ======
document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const pwd = document.getElementById('login-password').value;
    currentUserEmail = email;

    log(`Intentando login con ${email}...`, 'text-blue');
    try {
        const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {'Content-Type':'application/json'},
            body: JSON.stringify({ email, password: pwd })
        });
        const data = await res.json();
        
        if (res.ok && data.requireMfa) {
            log('Credenciales válidas. MFA requerido.', 'text-yellow');
            document.getElementById('mfa-section').classList.remove('hidden');
            currentUserId = data.userId;
        } else {
            log(`Error: ${data.message}`, 'text-red');
        }
    } catch (err) {
        log(`Fallo en conexión: ${err.message}`, 'text-red');
    }
});

document.getElementById('get-dev-code').addEventListener('click', async () => {
    log('Solicitando código MFA en tiempo real al backend...', 'text-gray');
    const res = await fetch('/api/auth/dev/get-mfa-code', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ email: currentUserEmail })
    });
    const data = await res.json();
    document.getElementById('mfa-code').value = data.code;
    log(`Código obtenido: ${data.code}`, 'text-blue');
});

document.getElementById('verify-mfa-btn').addEventListener('click', async () => {
    const code = document.getElementById('mfa-code').value;
    log(`Verificando código: ${code}...`, 'text-blue');
    
    const res = await fetch('/api/auth/mfa/verify', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ userId: currentUserId, mfaCode: code })
    });
    const data = await res.json();
    
    if (res.ok) {
        currentToken = data.token;
        log('¡Autenticación MFA exitosa! Token JWT guardado en sesión.', 'text-green');
        document.getElementById('mfa-section').classList.add('hidden');
        updateSessionUI(currentUserEmail);
    } else {
        log(`MFA Rechazado: ${data.message}`, 'text-red');
    }
});


// Helper for automatic logins (S2, S3, S4)
const autoLogin = async (email) => {
    log(`=== Iniciando sesión rápida como ${email} ===`, 'text-blue');
    const res = await fetch('/api/auth/login', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ email, password: 'Password123!' }) });
    const data = await res.json();
    const mfaRes = await fetch('/api/auth/dev/get-mfa-code', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ email }) });
    const codeData = await mfaRes.json();
    const finalRes = await fetch('/api/auth/mfa/verify', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ userId: data.userId, mfaCode: codeData.code }) });
    const finalData = await finalRes.json();
    currentToken = finalData.token;
    currentUserEmail = email;
    updateSessionUI(email);
    log(`Sesión iniciada con éxito.`, 'text-green');
};

document.getElementById('run-s2-login').addEventListener('click', () => autoLogin('empleado@techstore.com'));
document.getElementById('run-s3-login').addEventListener('click', () => autoLogin('gerente_lima@techstore.com'));
document.getElementById('run-s4-login').addEventListener('click', () => autoLogin('empleado@techstore.com'));

// ====== ESCENARIO 2: RBAC ======
document.getElementById('rbac-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const rname = document.getElementById('new-role-name').value;
    log(`Ejecutando POST /api/roles => { nombre: '${rname}' }`, 'text-blue');
    
    const res = await fetch('/api/roles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${currentToken}` },
        body: JSON.stringify({ nombre: rname, descripcion: 'Test' })
    });
    const data = await res.json();
    
    if (res.status === 403) {
        log(`✅ RBAC Funciona: ${data.message} (Status: 403)`, 'text-green');
    } else {
        log(`Inesperado: ${JSON.stringify(data)}`, 'text-yellow');
    }
});

// ====== ESCENARIO 3: ABAC UPDATE ======
document.getElementById('s3-action-precio').addEventListener('click', async () => {
    log(`Ejecutando PUT /api/products/1 => { precio: 1800.00 }`, 'text-blue');
    const res = await fetch('/api/products/1', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${currentToken}` },
        body: JSON.stringify({ precio: 1800.00 })
    });
    if (res.ok) {
        log(`✅ ABAC Funciona: Precio actualizado exitosamente (Status: 200)`, 'text-green');
    } else {
        const data = await res.json();
        log(`Error: ${data.message}`, 'text-red');
    }
});

document.getElementById('s3-action-categoria').addEventListener('click', async () => {
    log(`Ejecutando PUT /api/products/1 => { categoria: 'Desktop' }`, 'text-blue');
    const res = await fetch('/api/products/1', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${currentToken}` },
        body: JSON.stringify({ categoria: 'Desktop' })
    });
    const data = await res.json();
    if (res.status === 403) {
        log(`✅ ABAC Funciona: Cambio de categoría bloqueado: ${data.message} (Status: 403)`, 'text-green');
    } else {
        log(`Inesperado: ${JSON.stringify(data)}`, 'text-yellow');
    }
});

// ====== ESCENARIO 4: ABAC DELETE ======
document.getElementById('s4-action-delete').addEventListener('click', async () => {
    log(`Ejecutando DELETE /api/products/2`, 'text-blue');
    const res = await fetch('/api/products/2', {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${currentToken}` }
    });
    const data = await res.json();
    if (res.status === 403) {
        log(`✅ ABAC Funciona: Eliminación denegada: ${data.message} (Status: 403)`, 'text-green');
    } else {
        log(`Inesperado: ${JSON.stringify(data)}`, 'text-yellow');
    }
});
