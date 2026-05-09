const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const authRoutes = require('./routes/authRoutes');
const roleRoutes = require('./routes/roleRoutes');
const userRoutes = require('./routes/userRoutes');
const productRoutes = require('./routes/productRoutes');

const app = express();

app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

// Logging general (ejercicio Fase 3 - logging de acciones)
app.use((req, res, next) => {
  if (req.method !== 'GET') {
    console.log(`[LOG] Accion: ${req.method} ${req.path} - Body:`, req.body);
  }
  next();
});

// Servir frontend estático
const path = require('path');
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', authRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);

module.exports = app;
