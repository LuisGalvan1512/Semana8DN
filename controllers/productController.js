const { Product } = require('../models/setup');

const getProducts = async (req, res) => {
  try {
    let products = await Product.findAll();
    
    // Filtrar en memoria por ABAC si no es Admin o Auditor
    const { checkPolicy } = require('../utils/policy-engine');
    products = products.filter(p => checkPolicy('SELECT_PRODUCT', req.userRoles, req.user, p));

    res.json(products);
  } catch (error) {
    res.status(500).json({ message: 'Error obteniendo productos', error: error.message });
  }
};

const createProduct = async (req, res) => {
  try {
    const newProduct = await Product.create({
      ...req.body,
      creado_por: req.user.id
    });
    res.status(201).json(newProduct);
  } catch (error) {
    res.status(500).json({ message: 'Error creando producto', error: error.message });
  }
};

const updateProduct = async (req, res) => {
  try {
    const product = req.product; // Obtenido del middleware ABAC
    
    // Solo actualizar los campos permitidos según ABAC
    Object.keys(req.body).forEach(key => {
      product[key] = req.body[key];
    });

    await product.save();
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: 'Error actualizando producto', error: error.message });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const product = req.product; // Obtenido del middleware ABAC
    await product.destroy();
    res.json({ message: 'Producto eliminado exitosamente' });
  } catch (error) {
    res.status(500).json({ message: 'Error eliminando producto', error: error.message });
  }
};

module.exports = {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct
};
