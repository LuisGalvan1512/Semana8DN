const abacPolicies = {
  // Acción: SELECT (Consultar)
  'SELECT_PRODUCT': (userRoles, user, product) => {
    if (userRoles.includes('Admin') || userRoles.includes('Auditor')) return true;
    if (userRoles.includes('Gerente') || userRoles.includes('Empleado')) {
      return product.tienda_id === user.tienda_id;
    }
    return false;
  },

  // Acción: INSERT (Crear)
  'INSERT_PRODUCT': (userRoles, user, newProduct) => {
    if (userRoles.includes('Admin')) return true;
    if (userRoles.includes('Gerente')) {
      return newProduct.tienda_id === user.tienda_id;
    }
    if (userRoles.includes('Empleado')) {
      return newProduct.tienda_id === user.tienda_id && newProduct.es_premium === false;
    }
    return false;
  },

  // Acción: UPDATE (Actualizar)
  'UPDATE_PRODUCT': (userRoles, user, product, updateData) => {
    console.log('--- ABAC DEBUG ---');
    console.log('UserRoles:', userRoles);
    console.log('user.tienda_id:', user.tienda_id);
    console.log('product.tienda_id:', product.tienda_id);
    console.log('updateData:', updateData);
    
    if (userRoles.includes('Admin')) return true;
    if (userRoles.includes('Gerente')) {
      // Excepto categoría (se verifica que no cambie, incluso si se envía string vacío)
      if (updateData.categoria !== undefined && String(updateData.categoria) !== String(product.categoria)) {
        console.log('Failed at categoria check');
        return false;
      }
      // No puede transferir el producto a otra tienda
      if (updateData.tienda_id !== undefined && String(updateData.tienda_id) !== String(user.tienda_id)) {
        console.log('Failed at tienda_id check');
        return false;
      }
      
      const isStoreMatch = String(product.tienda_id) === String(user.tienda_id);
      console.log('isStoreMatch:', isStoreMatch);
      return isStoreMatch;
    }
    if (userRoles.includes('Empleado')) {
      // Solo campo stock
      if (product.tienda_id !== user.tienda_id) return false;
      
      const keys = Object.keys(updateData);
      for (let key of keys) {
        if (key !== 'stock' && updateData[key] !== undefined && String(updateData[key]) !== String(product[key])) {
          return false; // Intentó cambiar otro campo distinto al stock
        }
      }
      return true;
    }
    return false;
  },

  // Acción: DELETE (Eliminar)
  'DELETE_PRODUCT': (userRoles, user, product) => {
    if (userRoles.includes('Admin')) return true;
    if (userRoles.includes('Gerente')) {
      return product.tienda_id === user.tienda_id && product.es_premium === false;
    }
    return false;
  }
};

const checkPolicy = (action, userRoles, user, resource, data = null) => {
  const policy = abacPolicies[action];
  if (!policy) return false;
  return policy(userRoles, user, resource, data);
};

module.exports = {
  checkPolicy
};
