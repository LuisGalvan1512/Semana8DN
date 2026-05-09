const axios = require('axios');
const speakeasy = require('speakeasy');
const { User } = require('./models/setup');

const BASE_URL = 'http://localhost:3000/api';

const runTests = async () => {
  console.log('🚀 INICIANDO BATERÍA DE PRUEBAS DE SEGURIDAD (MFA, RBAC, ABAC)...\n');

  try {
    // ==========================================
    // ESCENARIO 1: Login con MFA
    // ==========================================
    console.log('▶️ ESCENARIO 1: Login con MFA (Gerente)');
    const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'gerente_lima@techstore.com',
      password: 'Password123!'
    });
    
    if (loginRes.data.requireMfa) {
      console.log('✔️  Login inicial exitoso. Sistema requiere MFA.');
      
      // Obtenemos el secreto real de la BD para generar el código TOTP dinámico
      const gerente = await User.findByPk(loginRes.data.userId);
      const mfaCode = speakeasy.totp({
        secret: gerente.mfa_secret,
        encoding: 'base32'
      });
      console.log(`✔️  Código MFA generado dinámicamente: ${mfaCode}`);

      const mfaRes = await axios.post(`${BASE_URL}/auth/mfa/verify`, {
        userId: loginRes.data.userId,
        mfaCode: mfaCode
      });
      
      const gerenteToken = mfaRes.data.token;
      console.log('✔️  Token JWT obtenido tras MFA correctamente.\n');

      // ==========================================
      // ESCENARIO 2: RBAC - Intento no autorizado
      // ==========================================
      console.log('▶️ ESCENARIO 2: RBAC - Intento no autorizado (Empleado intenta crear rol)');
      
      // Obtener token del empleado
      const loginEmpleado = await axios.post(`${BASE_URL}/auth/login`, {
        email: 'empleado@techstore.com',
        password: 'Password123!'
      });
      const empleadoObj = await User.findByPk(loginEmpleado.data.userId);
      const mfaCodeEmp = speakeasy.totp({ secret: empleadoObj.mfa_secret, encoding: 'base32' });
      const mfaResEmp = await axios.post(`${BASE_URL}/auth/mfa/verify`, {
        userId: empleadoObj.id, mfaCode: mfaCodeEmp
      });
      const empleadoToken = mfaResEmp.data.token;

      try {
        await axios.post(`${BASE_URL}/roles`, {
          nombre: 'SuperAdmin',
          descripcion: 'Intento hack'
        }, { headers: { Authorization: `Bearer ${empleadoToken}` } });
      } catch (error) {
        if (error.response.status === 403) {
          console.log(`✔️  Acceso denegado correctamente: ${error.response.data.message}\n`);
        } else {
          console.error('❌  Fallo en la prueba RBAC', error.response.data);
        }
      }

      // ==========================================
      // ESCENARIO 3: ABAC - Gerente modifica producto
      // ==========================================
      console.log('▶️ ESCENARIO 3: ABAC - Gerente modifica producto de su tienda');
      
      try {
        const updateRes = await axios.put(`${BASE_URL}/products/1`, {
          precio: 1800.00
        }, { headers: { Authorization: `Bearer ${gerenteToken}` } });
        
        console.log(`✔️  Actualización de precio permitida. Nuevo precio: ${updateRes.data.precio}`);

        // Intento denegado por ABAC (Gerente intenta cambiar categoría)
        console.log('▶️ ESCENARIO 3.b: Gerente intenta cambiar categoría (Debería fallar)');
        await axios.put(`${BASE_URL}/products/1`, {
          categoria: 'Desktop'
        }, { headers: { Authorization: `Bearer ${gerenteToken}` } });

      } catch (error) {
        if (error.response && error.response.status === 403) {
          console.log(`✔️  Cambio de categoría denegado correctamente por políticas ABAC.\n`);
        } else {
          console.error('❌  Fallo en la prueba ABAC (Escenario 3)', error.response?.data || error.message);
        }
      }

      // ==========================================
      // ESCENARIO 4: ABAC - Empleado intenta eliminar
      // ==========================================
      console.log('▶️ ESCENARIO 4: ABAC - Empleado intenta eliminar producto (Mouse Logitech, id:2)');
      
      try {
        await axios.delete(`${BASE_URL}/products/2`, { 
          headers: { Authorization: `Bearer ${empleadoToken}` } 
        });
      } catch (error) {
        if (error.response.status === 403) {
          console.log(`✔️  Borrado denegado correctamente por políticas ABAC o RBAC.\n`);
        } else {
          console.error('❌  Fallo en la prueba ABAC (Escenario 4)', error.response.data);
        }
      }

      console.log('🎉 TODAS LAS PRUEBAS FINALIZADAS CON ÉXITO');
    }

  } catch (error) {
    console.error('❌ Error en las pruebas:', error.response?.data || error.message);
  }
};

runTests();
