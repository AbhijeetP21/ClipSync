

# ClipSync - Administrador de Portapapeles Multidispositivo

Un administrador de portapapeles full-stack y autoalojable que sincroniza texto, fragmentos de código, imágenes y PDFs entre dispositivos en tiempo real. Cada usuario obtiene su propio portapapeles privado, aislado mediante Seguridad a Nivel de Fila (Row Level Security) de Postgres.

Demo en vivo: https://clipsync.abhijeetpachpute.com

## Características

- Sincronización en tiempo real entre dispositivos usando Supabase Realtime
- Clips de múltiples tipos: texto sin formato, fragmentos de código, imágenes y PDFs
- Carga de archivos a almacenamiento privado, con vistas previas de imágenes y PDFs dentro de la aplicación y descargas mediante URLs firmadas de corta duración
- Páginas guardadas: organiza los clips en páginas con nombre y guarda cualquier clip en una página (el archivo se copia para que el original y la nota guardada sean independientes)
- Papelera para notas guardadas: al eliminar una nota, esta se mueve a la papelera durante 7 días, donde puede restaurarse o eliminarse permanentemente, tras lo cual se purga automáticamente. Los archivos se conservan mientras están en la papelera
- Reordenamiento de notas guardadas mediante arrastrar y soltar
- Multiusuario: cualquier persona puede iniciar sesión y obtener su propio portapapeles privado
- Autenticación mediante enlace mágico sin contraseña y Google OAuth
- Temas claro, oscuro y del sistema
- Atajo de teclado: Ctrl+Enter (Cmd+Enter en macOS) para enviar un clip
- Diseño responsivo y mobile-first

## Stack Tecnológico

- Framework: Next.js 16 (App Router), React 19, TypeScript
- Estilos: Tailwind CSS v4 con componentes de shadcn/ui
- Gestión de estado: Zustand
- Backend: Supabase (Auth, Postgres, Storage, Realtime)
- Arrastrar y soltar: dnd-kit
- Notificaciones: Sonner
- Despliegue: Vercel

## Cómo Funciona

- La autenticación es gestionada por Supabase Auth. Cada fila de clip, página y nota lleva un `user_id`, y las políticas de Seguridad a Nivel de Fila (`auth.uid() = user_id`) garantizan que cada usuario solo pueda leer y escribir sus propios datos.
- Los archivos se almacenan en un bucket de almacenamiento privado de Supabase llamado `clips-files`, con espacio de nombres por usuario. Nunca son públicos; la aplicación genera URLs firmadas de corta duración para vistas previas y descargas.
- Las suscripciones en tiempo real mantienen los clips y las notas guardadas sincronizados entre los dispositivos de un usuario. Iniciar sesión con la misma cuenta en otro dispositivo muestra el mismo portapapeles.

## Requisitos Previos

- Node.js 20 o superior
- Un proyecto de Supabase
- npm

## Inicio Rápido

### 1. Clonar e instalar

```bash
git clone https://github.com/AbhijeetP21/ClipSync.git
cd ClipSync
npm install
```

### 2. Configurar variables de entorno

Copia el archivo de ejemplo y completa tus credenciales de Supabase:

```bash
cp .env.local.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key
```

Notas:
- La clave del navegador es la nueva clave publicable de Supabase (`sb_publishable_...`). La aplicación también acepta la clave heredada `NEXT_PUBLIC_SUPABASE_ANON_KEY` como alternativa.
- La clave del rol de servicio no se usa en el código de la aplicación, por lo que no necesitas configurarla.

### 3. Configurar la base de datos

En el panel de Supabase, abre el Editor SQL y ejecuta las migraciones en orden:

1. `supabase/migrations/001_initial_schema.sql` - crea las tablas `config`, `clips`, `saved_pages` y `saved_notes` con Seguridad a Nivel de Fila y políticas
2. `supabase/migrations/002_cleanup_function.sql` - crea funciones auxiliares de limpieza opcionales
3. `supabase/migrations/003_trash_bin.sql` - añade la columna `deleted_at` utilizada por la papelera de notas guardadas

### 4. Configurar almacenamiento

1. Ve a Storage y crea un nuevo bucket llamado `clips-files`. Mantenlo privado.
2. En el Editor SQL, añade las políticas de acceso:

```sql
create policy "Users can upload files"
on storage.objects for insert
with check (bucket_id = 'clips-files' and auth.uid() = owner);

create policy "Users can read their files"
on storage.objects for select
using (bucket_id = 'clips-files' and auth.uid() = owner);

create policy "Users can delete their files"
on storage.objects for delete
using (bucket_id = 'clips-files' and auth.uid() = owner);
```

### 5. Habilitar Realtime

En Database, abre Publications y habilita la publicación `supabase_realtime` para las tablas `clips` y `saved_notes`.

### 6. Configurar la autenticación

1. En Authentication, bajo URL Configuration, establece la Site URL en `http://localhost:3000` para desarrollo local y añade `http://localhost:3000/**` a la lista de redirección permitida.
2. Habilita el proveedor de Email para inicio de sesión con enlace mágico.
3. Para habilitar el inicio de sesión con Google, configura el proveedor de Google con un Client ID y Client Secret desde Google Cloud Console, y añade la URL de devolución de Supabase (`https://your-project.supabase.co/auth/v1/callback`) a los URIs de redirección autorizados en Google Cloud Console.

De forma predeterminada, el enviador de correo incorporado de Supabase tiene límites de tasa estrictos y está destinado solo para pruebas. Para una entrega confiable de enlaces mágicos a cualquier destinatario, configura un SMTP personalizado (por ejemplo, Resend) con un dominio de envío verificado.

### 7. Ejecutar el servidor de desarrollo

```bash
npm run dev
```

Abre http://localhost:3000.

## Estructura del Proyecto

```
ClipSync/
├── src/
│   ├── app/                 # Next.js App Router routes
│   │   ├── login/           # Sign-in page
│   │   ├── auth/callback/   # OAuth and magic-link callback
│   │   ├── clipboard/       # Main clipboard view
│   │   └── saved/           # Saved pages and per-page view
│   ├── components/          # UI components
│   │   └── ui/              # shadcn/ui primitives
│   ├── hooks/               # Data hooks (useAuth, useClips, useSavedPages)
│   ├── lib/                 # Supabase client, Zustand store, realtime helpers, utils
│   └── types/               # TypeScript type definitions
├── supabase/migrations/     # SQL migrations
└── public/                  # Static assets
```

## Scripts Disponibles

- `npm run dev` - iniciar el servidor de desarrollo
- `npm run build` - compilar para producción
- `npm run start` - iniciar el servidor de producción
- `npm run lint` - ejecutar ESLint
- `npm run typecheck` - ejecutar el compilador de TypeScript sin generar archivos

## Despliegue en Vercel

1. Envía el repositorio a GitHub e impórtalo en Vercel. El preset de Next.js se detecta automáticamente.
2. Añade las variables de entorno `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` en la configuración del proyecto de Vercel.
3. Despliega y luego anota la URL de producción.
4. En Supabase, bajo Authentication y URL Configuration, establece la Site URL en tu URL de Vercel y añade `https://your-app.vercel.app/**` a la lista de redirección permitida. El URI de redirección de Google permanece como la devolución de Supabase y no cambia.

Después de la primera importación, cada push a la rama de producción desencadena un despliegue automático.

## Notas de Seguridad

- La Seguridad a Nivel de Fila está habilitada en todas las tablas, por lo que los usuarios solo pueden acceder a sus propios datos.
- El bucket de almacenamiento es privado. Los archivos se sirven solo a través de URLs firmadas de corta duración.
- Una Content Security Policy (CSP) y otros encabezados de seguridad se configuran en `next.config.ts`.

## Licencia

Este proyecto está licenciado bajo la licencia Creative Commons Atribución-NoComercial 4.0 Internacional (CC BY-NC 4.0).

- Gratuito para uso personal, educativo y otro uso no comercial
- Se requiere atribución
- No se permite el uso comercial sin una licencia separada del autor

Consulta el archivo [LICENSE](LICENSE) o https://creativecommons.org/licenses/by-nc/4.0/ para los términos completos.
