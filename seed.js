const { sequelize, User, Role, UsuarioRoles, Product } = require('./models/setup');
const { generateSecret } = require('./utils/mfa.utils');

const seedDB = async () => {
  try {
    // Sincroniza y borra todo
    await sequelize.sync({ force: true });
    console.log('📦 Base de datos reseteada');

    // 1. Crear Roles
    const roles = await Promise.all([
      Role.create({ nombre: 'Admin', descripcion: 'Administrador del Sistema' }),
      Role.create({ nombre: 'Gerente', descripcion: 'Gerente de Tienda' }),
      Role.create({ nombre: 'Empleado', descripcion: 'Empleado de Ventas' }),
      Role.create({ nombre: 'Auditor', descripcion: 'Auditor del Sistema' })
    ]);
    console.log('✅ Roles creados');

    // Generar secretos para MFA
    const secretAdmin = await generateSecret('admin@techstore.com');
    const secretGerente = await generateSecret('gerente_lima@techstore.com');
    const secretEmpleado = await generateSecret('empleado@techstore.com');
    const secretAuditor = await generateSecret('auditor@techstore.com');

    // 2. Crear Usuarios
    const users = await Promise.all([
      User.create({
        email: 'admin@techstore.com',
        password: 'Password123!',
        nombre_completo: 'Admin Supremo',
        tienda_id: 1,
        mfa_habilitado: true,
        mfa_secret: secretAdmin.secret
      }),
      User.create({
        email: 'gerente_lima@techstore.com',
        password: 'Password123!',
        nombre_completo: 'Gerente Lima',
        tienda_id: 1,
        mfa_habilitado: true,
        mfa_secret: secretGerente.secret
      }),
      User.create({
        email: 'empleado@techstore.com',
        password: 'Password123!',
        nombre_completo: 'Empleado Ventas',
        tienda_id: 1,
        mfa_habilitado: true,
        mfa_secret: secretEmpleado.secret
      }),
      User.create({
        email: 'auditor@techstore.com',
        password: 'Password123!',
        nombre_completo: 'Auditor Externo',
        tienda_id: 2,
        mfa_habilitado: true,
        mfa_secret: secretAuditor.secret
      })
    ]);
    console.log('✅ Usuarios creados');

    // 3. Asignar Roles a Usuarios
    await Promise.all([
      UsuarioRoles.create({ usuario_id: users[0].id, rol_id: roles[0].id }), // Admin
      UsuarioRoles.create({ usuario_id: users[1].id, rol_id: roles[1].id }), // Gerente
      UsuarioRoles.create({ usuario_id: users[2].id, rol_id: roles[2].id }), // Empleado
      UsuarioRoles.create({ usuario_id: users[3].id, rol_id: roles[3].id })  // Auditor
    ]);
    console.log('✅ Roles asignados');

    // 4. Crear Productos
    await Promise.all([
      Product.create({
        nombre: 'Laptop HP',
        descripcion: 'Laptop premium 16GB RAM',
        precio: 1500.00,
        stock: 5,
        categoria: 'Laptops',
        tienda_id: 1,
        es_premium: true,
        creado_por: users[0].id
      }),
      Product.create({
        nombre: 'Mouse Logitech',
        descripcion: 'Mouse inalámbrico',
        precio: 25.00,
        stock: 50,
        categoria: 'Accesorios',
        tienda_id: 1,
        es_premium: false,
        creado_por: users[0].id
      })
    ]);
    console.log('✅ Productos creados');

    console.log('\n=============================================');
    console.log('🎉 SEED COMPLETADO CORRECTAMENTE');
    console.log('=============================================');
    console.log('Puedes iniciar sesión con cualquiera de los siguientes usuarios:');
    console.log('- admin@techstore.com (Password123!)');
    console.log('- gerente_lima@techstore.com (Password123!)');
    console.log('- empleado@techstore.com (Password123!)');
    console.log('- auditor@techstore.com (Password123!)');
    console.log('Nota: El MFA requerirá usar un token generado por script en los tests o desactivar validación estricta.');
    
  } catch (error) {
    console.error('❌ Error en el seed:', error);
  } finally {
    process.exit();
  }
};

seedDB();
