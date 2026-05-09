import { useState, useEffect } from 'react';
import axios from 'axios';
import { Package, Users, LogOut, Shield, AlertTriangle, CheckCircle, Store, Plus, Edit, Trash2, X, Key } from 'lucide-react';
import './App.css';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')) || null);
  
  const [activeTab, setActiveTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [systemUsers, setSystemUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [notification, setNotification] = useState(null);

  // Login State
  const [mfaRequired, setMfaRequired] = useState(false);
  const [loginData, setLoginData] = useState({ email: 'admin@techstore.com', password: 'Password123!', mfaCode: '' });

  // Modal State
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  
  const [editingItem, setEditingItem] = useState(null);
  
  const [productForm, setProductForm] = useState({ nombre: '', descripcion: '', precio: '', stock: '', categoria: '', es_premium: false, tienda_id: 1 });
  const [roleForm, setRoleForm] = useState({ nombre: '', descripcion: '' });

  const getStoreName = (id) => {
    if (id === 1) return 'Tienda Lima';
    if (id === 2) return 'Tienda Arequipa';
    if (id === 3) return 'Tienda Trujillo';
    return `Tienda ${id}`;
  };

  const showNotification = (msg, type = 'error') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const fetchData = async () => {
    if (!token) return;
    try {
      if (activeTab === 'products') {
        const res = await axios.get('/api/products');
        setProducts(res.data);
      } else if (activeTab === 'users') {
        const res = await axios.get('/api/users');
        setSystemUsers(res.data);
      } else if (activeTab === 'roles') {
        const res = await axios.get('/api/roles');
        setRoles(res.data);
      }
    } catch (err) {
      if (err.response?.status === 403) showNotification('Acceso Denegado (RBAC)', 'error');
      else showNotification(`Error al cargar datos: ${err.response?.data?.message || err.message}`);
    }
  };

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchData();
    }
  }, [token, activeTab]);

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      if (!mfaRequired) {
        const res = await axios.post('/api/auth/login', { email: loginData.email, password: loginData.password });
        if (res.data.requireMfa) {
          setMfaRequired(true);
          setLoginData(prev => ({ ...prev, userId: res.data.userId }));
        }
      } else {
        const res = await axios.post('/api/auth/mfa/verify', { userId: loginData.userId, mfaCode: loginData.mfaCode });
        setToken(res.data.token);
        setUser({ email: loginData.email, tienda_id: res.data.tienda_id });
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify({ email: loginData.email, tienda_id: res.data.tienda_id }));
        setMfaRequired(false);
      }
    } catch (err) {
      showNotification(err.response?.data?.message || 'Error de autenticación');
    }
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setMfaRequired(false);
  };

  // --- PRODUCT CRUD ---
  const handleProductSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingItem) {
        const payload = {};
        Object.keys(productForm).forEach(key => {
          if (String(productForm[key]) !== String(editingItem[key])) payload[key] = productForm[key];
        });
        await axios.put(`/api/products/${editingItem.id}`, payload);
        showNotification('Producto actualizado exitosamente (Políticas ABAC aplicadas)', 'success');
      } else {
        await axios.post('/api/products', productForm);
        showNotification('Producto creado exitosamente', 'success');
      }
      setIsProductModalOpen(false);
      fetchData();
    } catch (err) {
      showNotification(err.response?.data?.message || 'Acceso denegado por políticas ABAC');
      setIsProductModalOpen(false);
    }
  };

  const handleDeleteProduct = async (id) => {
    try {
      await axios.delete(`/api/products/${id}`);
      showNotification('Producto eliminado', 'success');
      fetchData();
    } catch (err) {
      showNotification(err.response?.data?.message || 'Acceso denegado (ABAC)');
    }
  };

  // --- ROLE CRUD ---
  const handleRoleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingItem) {
        await axios.put(`/api/roles/${editingItem.id}`, roleForm);
        showNotification('Rol actualizado', 'success');
      } else {
        await axios.post('/api/roles', roleForm);
        showNotification('Rol creado', 'success');
      }
      setIsRoleModalOpen(false);
      fetchData();
    } catch (err) {
      showNotification(err.response?.data?.message || 'Acceso denegado (RBAC)');
      setIsRoleModalOpen(false);
    }
  };

  const handleDeleteRole = async (id) => {
    try {
      await axios.delete(`/api/roles/${id}`);
      showNotification('Rol eliminado', 'success');
      fetchData();
    } catch (err) {
      showNotification(err.response?.data?.message || 'Error al eliminar rol');
    }
  };

  const autofillMfa = async () => {
    try {
      const res = await axios.post('/api/auth/dev/get-mfa-code', { email: loginData.email });
      setLoginData(prev => ({ ...prev, mfaCode: res.data.code }));
    } catch (err) {
      showNotification('Error obteniendo código de validación');
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4 font-sans">
        <div className="bg-gray-800 rounded-xl shadow-2xl p-8 w-full max-w-md border border-gray-700">
          <div className="text-center mb-8">
            <Store className="w-12 h-12 text-blue-500 mx-auto mb-3" />
            <h1 className="text-2xl font-bold text-white">TechStore ERP</h1>
            <p className="text-gray-400 text-sm mt-1">Sistema de Gestión Centralizado</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            {!mfaRequired ? (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Correo Electrónico</label>
                  <input type="email" required value={loginData.email} onChange={e => setLoginData({...loginData, email: e.target.value})} className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Contraseña</label>
                  <input type="password" required value={loginData.password} onChange={e => setLoginData({...loginData, password: e.target.value})} className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
              </>
            ) : (
              <div className="bg-blue-900/20 border border-blue-500/50 p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-3 text-blue-400">
                  <Shield className="w-5 h-5" />
                  <span className="font-semibold">Autenticación MFA</span>
                </div>
                <p className="text-sm text-gray-400 mb-4">Ingresa el código TOTP generado en tu aplicación.</p>
                <div className="flex gap-2">
                  <input type="text" required placeholder="000000" maxLength="6" value={loginData.mfaCode} onChange={e => setLoginData({...loginData, mfaCode: e.target.value})} className="w-full text-center tracking-[0.5em] text-lg bg-gray-900 border border-gray-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-blue-500 outline-none" />
                  <button type="button" onClick={autofillMfa} className="px-3 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm text-white transition-colors" title="Autocompletar (Dev)">Dev</button>
                </div>
              </div>
            )}
            <button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-2.5 rounded-lg transition-colors">
              {mfaRequired ? 'Verificar y Entrar' : 'Iniciar Sesión'}
            </button>
          </form>
          {notification && (
            <div className="mt-4 p-3 rounded-lg bg-red-500/20 border border-red-500 text-red-400 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {notification.msg}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white flex font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-gray-800 border-r border-gray-700 flex flex-col">
        <div className="p-6 flex items-center gap-3">
          <Store className="w-8 h-8 text-blue-500" />
          <span className="text-xl font-bold">TechStore</span>
        </div>
        <nav className="flex-1 px-4 py-4 space-y-2">
          <button onClick={() => setActiveTab('products')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'products' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-gray-700'}`}>
            <Package className="w-5 h-5" /> Inventario
          </button>
          <button onClick={() => setActiveTab('users')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'users' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-gray-700'}`}>
            <Users className="w-5 h-5" /> Usuarios
          </button>
          <button onClick={() => setActiveTab('roles')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'roles' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-gray-700'}`}>
            <Shield className="w-5 h-5" /> Roles (RBAC)
          </button>
        </nav>
        <div className="p-4 border-t border-gray-700">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 font-bold">
              {user.email.charAt(0).toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-medium truncate">{user.email}</p>
              <p className="text-xs text-green-400 flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Online</p>
            </div>
          </div>
          <button onClick={handleLogout} className="w-full flex items-center gap-2 justify-center px-4 py-2 bg-gray-700 hover:bg-red-500/20 hover:text-red-400 rounded-lg transition-colors text-sm">
            <LogOut className="w-4 h-4" /> Cerrar Sesión
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        {notification && (
          <div className={`absolute top-6 left-1/2 -translate-x-1/2 px-6 py-3 rounded-lg shadow-xl flex items-center gap-3 transition-all z-50 ${notification.type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}>
            {notification.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
            <span className="font-medium">{notification.msg}</span>
          </div>
        )}

        <header className="h-16 border-b border-gray-700 flex items-center px-8 bg-gray-800/50">
          <h2 className="text-xl font-semibold">
            {activeTab === 'products' ? 'Gestión de Inventario (ABAC)' : 
             activeTab === 'users' ? 'Gestión de Usuarios' : 
             'Configuración de Roles (RBAC)'}
          </h2>
        </header>

        <div className="p-8 overflow-y-auto relative">
          
          {/* ---- TAB: PRODUCTS ---- */}
          {activeTab === 'products' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <p className="text-gray-400">Las acciones aquí son evaluadas por el motor ABAC en tiempo real.</p>
                <button onClick={() => { setEditingItem(null); setProductForm({ nombre: '', descripcion: '', precio: '', stock: '', categoria: '', es_premium: false, tienda_id: 1 }); setIsProductModalOpen(true); }} className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2">
                  <Plus className="w-5 h-5" /> Nuevo Producto
                </button>
              </div>
              <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-gray-900/50 text-gray-400 text-sm">
                    <tr><th className="p-4">Producto</th><th className="p-4">Categoría</th><th className="p-4 text-right">Precio</th><th className="p-4 text-right">Stock</th><th className="p-4 text-center">Tienda</th><th className="p-4 text-center">Acciones</th></tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700">
                    {products.map(p => (
                      <tr key={p.id} className="hover:bg-gray-700/30">
                        <td className="p-4"><p className="font-medium">{p.nombre}</p><p className="text-xs text-gray-500">{p.es_premium ? '🌟 Premium' : 'Estándar'}</p></td>
                        <td className="p-4 text-gray-300">{p.categoria}</td>
                        <td className="p-4 text-right">${Number(p.precio).toFixed(2)}</td>
                        <td className="p-4 text-right"><span className={`px-2 py-1 rounded-full text-xs ${p.stock < 10 ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}>{p.stock} u</span></td>
                        <td className="p-4 text-center text-gray-400"><span className="px-3 py-1 bg-gray-900 rounded-lg text-sm border border-gray-700">{getStoreName(p.tienda_id)}</span></td>
                        <td className="p-4 text-center">
                          <button onClick={() => { setEditingItem(p); setProductForm({...p}); setIsProductModalOpen(true); }} className="p-2 text-gray-400 hover:text-blue-400"><Edit className="w-4 h-4" /></button>
                          <button onClick={() => handleDeleteProduct(p.id)} className="p-2 text-gray-400 hover:text-red-400"><Trash2 className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    ))}
                    {products.length === 0 && <tr><td colSpan="6" className="p-8 text-center text-gray-500">No hay productos. (O tu rol solo permite lectura de tu tienda específica).</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ---- TAB: USERS ---- */}
          {activeTab === 'users' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <p className="text-gray-400">Solo administradores pueden gestionar usuarios.</p>
              </div>
              <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-gray-900/50 text-gray-400 text-sm">
                    <tr><th className="p-4">Usuario</th><th className="p-4">Email</th><th className="p-4 text-center">MFA</th><th className="p-4 text-center">Tienda Asignada</th></tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700">
                    {systemUsers.map(u => (
                      <tr key={u.id} className="hover:bg-gray-700/30">
                        <td className="p-4 font-medium">{u.nombre_completo}</td>
                        <td className="p-4 text-gray-300">{u.email}</td>
                        <td className="p-4 text-center">{u.mfa_habilitado ? <span className="text-green-400 text-xs px-2 py-1 bg-green-500/20 rounded">Activo</span> : <span className="text-red-400 text-xs">Inactivo</span>}</td>
                        <td className="p-4 text-center text-gray-400">{getStoreName(u.tienda_id)}</td>
                      </tr>
                    ))}
                    {systemUsers.length === 0 && <tr><td colSpan="4" className="p-8 text-center text-gray-500">Acceso denegado (Solo Administradores pueden ver esto).</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ---- TAB: ROLES ---- */}
          {activeTab === 'roles' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <p className="text-gray-400">Políticas RBAC. Solo administradores pueden crear o eliminar.</p>
                <button onClick={() => { setEditingItem(null); setRoleForm({ nombre: '', descripcion: '' }); setIsRoleModalOpen(true); }} className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2">
                  <Plus className="w-5 h-5" /> Nuevo Rol
                </button>
              </div>
              <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-gray-900/50 text-gray-400 text-sm">
                    <tr><th className="p-4">Nombre del Rol</th><th className="p-4">Descripción</th><th className="p-4 text-center">Acciones</th></tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700">
                    {roles.map(r => (
                      <tr key={r.id} className="hover:bg-gray-700/30">
                        <td className="p-4 font-medium text-indigo-300"><Shield className="inline w-4 h-4 mr-2" />{r.nombre}</td>
                        <td className="p-4 text-gray-300">{r.descripcion}</td>
                        <td className="p-4 text-center">
                          <button onClick={() => { setEditingItem(r); setRoleForm({...r}); setIsRoleModalOpen(true); }} className="p-2 text-gray-400 hover:text-blue-400"><Edit className="w-4 h-4" /></button>
                          <button onClick={() => handleDeleteRole(r.id)} className="p-2 text-gray-400 hover:text-red-400"><Trash2 className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    ))}
                    {roles.length === 0 && <tr><td colSpan="3" className="p-8 text-center text-gray-500">Acceso denegado.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* MODALS */}
          {isProductModalOpen && (
            <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
              <div className="bg-gray-800 border border-gray-700 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
                <div className="p-4 border-b border-gray-700 flex justify-between bg-gray-900/50"><h3 className="font-bold">{editingItem ? 'Editar Producto' : 'Crear Producto'}</h3><button onClick={() => setIsProductModalOpen(false)}><X className="w-5 h-5 text-gray-400 hover:text-white"/></button></div>
                <form onSubmit={handleProductSubmit} className="p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2"><label className="block text-sm text-gray-400 mb-1">Nombre</label><input required value={productForm.nombre} onChange={e => setProductForm({...productForm, nombre: e.target.value})} className="w-full bg-gray-900 border border-gray-600 rounded p-2 text-white" /></div>
                    <div className="col-span-2"><label className="block text-sm text-gray-400 mb-1">Descripción</label><input required value={productForm.descripcion} onChange={e => setProductForm({...productForm, descripcion: e.target.value})} className="w-full bg-gray-900 border border-gray-600 rounded p-2 text-white" /></div>
                    <div><label className="block text-sm text-gray-400 mb-1">Categoría</label><input required value={productForm.categoria} onChange={e => setProductForm({...productForm, categoria: e.target.value})} className="w-full bg-gray-900 border border-gray-600 rounded p-2 text-white" /></div>
                    <div><label className="block text-sm text-gray-400 mb-1">Tienda ID</label><select value={productForm.tienda_id} onChange={e => setProductForm({...productForm, tienda_id: Number(e.target.value)})} className="w-full bg-gray-900 border border-gray-600 rounded p-2 text-white"><option value={1}>1 - Tienda Lima</option><option value={2}>2 - Tienda Arequipa</option></select></div>
                    <div><label className="block text-sm text-gray-400 mb-1">Precio ($)</label><input required type="number" step="0.01" value={productForm.precio} onChange={e => setProductForm({...productForm, precio: e.target.value})} className="w-full bg-gray-900 border border-gray-600 rounded p-2 text-white" /></div>
                    <div><label className="block text-sm text-gray-400 mb-1">Stock</label><input required type="number" value={productForm.stock} onChange={e => setProductForm({...productForm, stock: e.target.value})} className="w-full bg-gray-900 border border-gray-600 rounded p-2 text-white" /></div>
                  </div>
                  <div className="flex items-center gap-2 pt-2"><input type="checkbox" id="es_premium" checked={productForm.es_premium} onChange={e => setProductForm({...productForm, es_premium: e.target.checked})} className="w-4 h-4 bg-gray-900" /><label htmlFor="es_premium" className="text-sm">Marcar como Premium 🌟</label></div>
                  <div className="pt-4 flex justify-end gap-3 border-t border-gray-700 mt-6"><button type="button" onClick={() => setIsProductModalOpen(false)} className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg">Cancelar</button><button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg">Guardar</button></div>
                </form>
              </div>
            </div>
          )}

          {isRoleModalOpen && (
            <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
              <div className="bg-gray-800 border border-gray-700 rounded-xl shadow-2xl w-full max-w-sm overflow-hidden">
                <div className="p-4 border-b border-gray-700 flex justify-between bg-gray-900/50"><h3 className="font-bold">{editingItem ? 'Editar Rol' : 'Crear Rol'}</h3><button onClick={() => setIsRoleModalOpen(false)}><X className="w-5 h-5 text-gray-400 hover:text-white"/></button></div>
                <form onSubmit={handleRoleSubmit} className="p-6 space-y-4">
                  <div><label className="block text-sm text-gray-400 mb-1">Nombre del Rol</label><input required value={roleForm.nombre} onChange={e => setRoleForm({...roleForm, nombre: e.target.value})} className="w-full bg-gray-900 border border-gray-600 rounded p-2 text-white" /></div>
                  <div><label className="block text-sm text-gray-400 mb-1">Descripción</label><input required value={roleForm.descripcion} onChange={e => setRoleForm({...roleForm, descripcion: e.target.value})} className="w-full bg-gray-900 border border-gray-600 rounded p-2 text-white" /></div>
                  <div className="pt-4 flex justify-end gap-3 border-t border-gray-700 mt-6"><button type="button" onClick={() => setIsRoleModalOpen(false)} className="px-4 py-2 bg-gray-700 rounded-lg">Cancelar</button><button type="submit" className="px-4 py-2 bg-indigo-600 rounded-lg">Guardar Rol</button></div>
                </form>
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}

export default App;
