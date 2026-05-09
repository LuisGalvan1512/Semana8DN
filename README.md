# TechStore ERP - Sistema de Gestión de Inventario Seguro

TechStore ERP es una aplicación de grado empresarial diseñada para gestionar el inventario de una cadena de tiendas tecnológicas. Este proyecto implementa una arquitectura segura y moderna, destacando un motor robusto de **RBAC (Control de Acceso Basado en Roles)** y **ABAC (Control de Acceso Basado en Atributos)**, junto con autenticación **MFA (Autenticación Multifactor)**.

## 🚀 Tecnologías Utilizadas

- **Backend:** Node.js, Express, Sequelize (ORM), JSON Web Tokens (JWT), Speakeasy (MFA TOTP).
- **Frontend:** React, Vite, Tailwind CSS v4, Lucide React (Iconos).
- **Base de Datos:** PostgreSQL.
- **Infraestructura:** Docker y Docker Compose (Contenedorización completa).

## 🛡️ Características de Seguridad (Rubrica Implementada)

### 1. Autenticación y MFA
- Protección de endpoints con JWT.
- Login con validación de credenciales.
- Capa de seguridad adicional con códigos de 6 dígitos basados en tiempo (TOTP / MFA) obligatorios para todos los usuarios.

### 2. RBAC (Gestión de Roles)
Control estricto de acceso a nivel de módulos:
- **Admin:** Acceso total. Gestión de roles y usuarios.
- **Gerente / Empleado / Auditor:** Permisos limitados y bloqueados a nivel de rutas de API.

### 3. ABAC (Motor de Políticas por Atributos)
Políticas de acceso granulares para el CRUD de Productos:
- **SELECT:** Los empleados/gerentes solo ven productos de su sucursal. Los auditores ven todo en modo lectura.
- **INSERT:** Los empleados solo pueden crear productos estándar (no premium).
- **UPDATE:** Los gerentes pueden cambiar todo en su tienda *excepto la categoría*. Los empleados *solo pueden alterar el stock*.
- **DELETE:** Los empleados y auditores no pueden eliminar nada. Los gerentes pueden eliminar, pero *nunca un producto premium*.

---

## 🛠️ Guía de Instalación (Con Docker)

Requisitos previos: Tener [Docker](https://www.docker.com/) y [Docker Compose](https://docs.docker.com/compose/) instalados en tu sistema.

1. **Clonar el repositorio**
   ```bash
   git clone https://github.com/tu-usuario/techstore-erp.git
   cd techstore-erp
   ```

2. **Levantar los servicios (Backend + Base de Datos)**
   El proyecto incluye un `docker-compose.yml` que orquesta la API en Node.js y la BD en PostgreSQL.
   ```bash
   docker-compose up -d --build
   ```

3. **Inicializar datos semilla (Usuarios y Permisos base)**
   Ejecuta el script de "semilla" dentro del contenedor para crear los usuarios maestros:
   ```bash
   docker exec techstore_app node seed.js
   ```

4. **Levantar el Frontend (React)**
   Abre una nueva terminal, entra a la carpeta del frontend e inicia el servidor Vite:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

5. **Acceder a la Aplicación**
   Abre tu navegador en: [http://localhost:5173](http://localhost:5173)

---

## 🔑 Credenciales de Prueba

Para probar los diferentes niveles de seguridad, la base de datos ha sido pre-cargada con 4 perfiles. 
**La contraseña para todos es:** `Password123!`

*(Nota: En la pantalla de MFA, utiliza el botón **"Dev"** para autocompletar el código generado dinámicamente y poder ingresar).*

| Perfil | Email | Rol | Tienda | Limitaciones ABAC Principales a Probar |
|--------|-------|-----|--------|----------------------------------------|
| **Administrador** | `admin@techstore.com` | Admin | Lima (1) | Ninguna limitación. Acceso a CRUD de Roles y Usuarios. |
| **Gerente** | `gerente_lima@techstore.com` | Gerente | Lima (1) | No puede editar la "Categoría". No puede borrar productos "Premium". |
| **Empleado** | `empleado@techstore.com` | Empleado | Lima (1) | Solo puede editar el "Stock". No puede borrar nada. |
| **Auditor** | `auditor@techstore.com` | Auditor | Arequipa (2) | Visión global, pero completamente bloqueado para crear, editar o eliminar. |

---

## 🧪 Cómo probar el ABAC en el Frontend

1. Inicia sesión como **Empleado** (`empleado@techstore.com`).
2. Haz clic en "Editar" en un producto.
3. Intenta cambiarle el nombre o precio y presiona "Guardar".
4. Observa cómo el motor intercepta la llamada y el frontend muestra: **"Acceso Denegado por Políticas ABAC"**.
5. Cambia el campo "Stock" únicamente y presiona "Guardar". Observa cómo esta vez la acción sí es permitida.

## 📦 Comandos Útiles de Docker

- Ver los logs del backend: `docker logs techstore_app -f`
- Reiniciar el backend: `docker restart techstore_app`
- Detener todos los contenedores: `docker-compose down`
