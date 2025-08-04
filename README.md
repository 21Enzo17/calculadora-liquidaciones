# Calculadora de Liquidaciones

Una aplicación web moderna para calcular indemnizaciones por despido y liquidaciones laborales.

## 🚀 Tecnologías

- **Next.js 15** - Framework de React
- **TypeScript** - Tipado estático
- **Tailwind CSS** - Estilos
- **Radix UI** - Componentes de interfaz
- **React Hook Form** - Manejo de formularios
- **Zod** - Validación de esquemas

## 📦 Instalación

```bash
# Instalar dependencias
pnpm install

# Ejecutar en desarrollo
pnpm dev

# Construir para producción
pnpm build
```

## 🌐 Despliegue en Netlify

### Opción 1: Despliegue automático (Recomendado)

1. **Conecta tu repositorio a Netlify:**
   - Ve a [netlify.com](https://netlify.com)
   - Conecta tu cuenta de GitHub/GitLab/Bitbucket
   - Selecciona este repositorio

2. **Configuración automática:**
   - Netlify detectará automáticamente la configuración desde `netlify.toml`
   - Build command: `npm run build`
   - Publish directory: `out`

3. **Variables de entorno (si las necesitas):**
   - Ve a Site settings > Environment variables
   - Agrega las variables necesarias

### Opción 2: Despliegue manual

```bash
# Construir el proyecto
pnpm build

# Subir la carpeta 'out' a Netlify manualmente
```

## 🔧 Configuración

El proyecto está configurado para:
- ✅ Exportación estática (`output: 'export'`)
- ✅ Optimización de imágenes deshabilitada para static export
- ✅ Trailing slashes para mejor compatibilidad
- ✅ Headers de seguridad configurados
- ✅ Redirects para SPA configurados

## 📁 Estructura del proyecto

```
├── app/                  # App Router de Next.js
├── components/          # Componentes reutilizables
│   └── ui/             # Componentes de UI (shadcn)
├── hooks/              # Hooks personalizados
├── lib/                # Utilidades y funciones
├── public/             # Archivos estáticos
├── styles/             # Estilos globales
├── netlify.toml        # Configuración de Netlify
└── next.config.mjs     # Configuración de Next.js
```

## 🎯 Funcionalidades

- 📊 Cálculo de indemnizaciones por despido
- 📋 Formularios intuitivos y validados
- 📱 Diseño responsive
- 🌙 Modo oscuro/claro
- 📄 Exportación a PDF
- 📊 Tablas de cálculos detalladas

## 🛠️ Desarrollo

```bash
# Instalar dependencias
pnpm install

# Desarrollo con hot reload
pnpm dev

# Verificar tipos
pnpm type-check

# Linter
pnpm lint

# Build de producción
pnpm build
```

## 📄 Licencia

MIT License
