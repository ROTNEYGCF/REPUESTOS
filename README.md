# 🏍️ MotoRepuestos — Sistema de Inventario

Sistema web de gestión de inventario para tienda de repuestos de motocicletas multimarca.

## 📋 Características

- **Dashboard** con métricas en tiempo real
- **Gestión de productos** (CRUD completo con búsqueda y filtros)
- **Control de stock** (entradas, salidas, ajustes con historial)
- **Compatibilidad** de piezas con múltiples motocicletas
- **Importación Excel** (arrastrar y soltar)
- **Alertas** de stock mínimo y sin stock
- **API REST** preparada para e-commerce futuro

## 🚀 Instalación

### Requisitos
- Node.js 18+ ([descargar](https://nodejs.org))

### Pasos

```bash
# 1. Entrar al directorio
cd d:\ANTIGRAVITY\moto-inventario

# 2. Instalar dependencias
npm install

# 3. Iniciar servidor
npm start
```

Abre en el navegador: **http://localhost:3000**

## 📊 Formato del Excel

El archivo debe tener estas hojas:

| Hoja | Columnas requeridas |
|------|---------------------|
| `CATEGORIAS` | Categoria, Subcategoria, Codigo |
| `PLANTILLA_PRODUCTOS` | SKU*, Nombre*, Categoria, Subcategoria, Marca Repuesto, Precio, Stock, Descripcion |
| `PLANTILLA_APLICACIONES` | SKU*, Marca Moto*, Modelo*, Cilindrada, Año |

> * = campo requerido

## 🗄️ Base de datos

SQLite · archivo: `inventario.db` (se crea automáticamente al iniciar)

## 🔗 API REST

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/dashboard` | Métricas del sistema |
| GET/POST | `/api/productos` | Listar / crear productos |
| PUT/DELETE | `/api/productos/:sku` | Editar / eliminar |
| GET/POST | `/api/aplicaciones` | Compatibilidades |
| GET/POST | `/api/movimientos` | Historial de stock |
| POST | `/api/import/excel` | Importar desde Excel |

## 📁 Estructura del proyecto

```
moto-inventario/
├── server/
│   ├── index.js          ← Servidor Express
│   ├── database.js       ← SQLite + migraciones
│   └── routes/           ← Rutas API
├── public/
│   ├── index.html        ← SPA shell
│   ├── css/style.css     ← Tema visual
│   └── js/               ← Módulos de página
├── samples/              ← Tu archivo Excel
└── inventario.db         ← Base de datos (auto-generada)
```

## 🔮 Preparado para e-commerce

La API REST en `/api` está diseñada para integrarse con:
- WooCommerce (WordPress)
- Shopify (webhooks)
- Cualquier tienda online via JSON

