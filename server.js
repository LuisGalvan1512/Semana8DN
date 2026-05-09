const app = require('./app');
const { sequelize, Role } = require('./models/setup');

const PORT = process.env.PORT || 3000;

// Inicialización de roles por defecto
const initRoles = async () => {
  const roles = ['Admin', 'Gerente', 'Empleado', 'Auditor'];
  for (const role of roles) {
    await Role.findOrCreate({
      where: { nombre: role },
      defaults: { descripcion: `Rol de ${role}` }
    });
  }
};

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('Conexión a la base de datos establecida exitosamente.');
    
    // Sincronizar modelos (En producción no usar force: true)
    await sequelize.sync({ alter: true });
    console.log('Modelos sincronizados con la base de datos.');

    await initRoles();
    console.log('Roles inicializados.');

    app.listen(PORT, () => {
      console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('No se pudo conectar a la base de datos:', error);
  }
};

startServer();
