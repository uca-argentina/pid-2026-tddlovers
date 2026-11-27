import Fastify from 'fastify';
import rateLimit from '@fastify/rate-limit';
import csrfProtection from '@fastify/csrf-protection';
import sessionPlugin from './plugins/session.js';
import authRoutes from './routes/auth/index.js';
import subjectsRoutes from './routes/subjects/index.js';
import usersRoutes from './routes/users/index.js';
import teachersRoutes from './routes/teachers/index.js';
import bookingsRoutes from './routes/bookings/index.js';
import classesRoutes from './routes/classes/index.js';
import availabilityRoutes from './routes/availability/index.js';
import adminRoutes from './routes/admin/index.js';
import packsRoutes from './routes/packs/index.js';
import favoritesRoutes from './routes/favorites/index.js';
import homeworkRoutes from './routes/homework/index.js';
import neuronasRoutes from './routes/neuronas/index.js';
import descuentosRoutes from './routes/descuento/index.js';

/**
 * Arma la app de Fastify, pero no la levanta: registra el rate limit global,
 * la sesión (plugins/session.js), la protección CSRF, el manejo de errores en
 * español y todos los grupos de rutas bajo /api/* (cada uno en
 * routes/<área>/index.js).
 *
 * Está separado de `index.js` para que los tests puedan importar `buildApp()`
 * y usar `app.inject()`: así no se ocupa ningún puerto real, los tests son
 * rápidos y no se pelean entre ellos por el :4000.
 *
 * @param {object} [opts] - opciones extra para Fastify() que pisan las de acá
 *   (los tests pasan, por ejemplo, `{ logger: false }`).
 * @returns {import('fastify').FastifyInstance} la app lista para `listen()` o `inject()`.
 * Lo usan: index.js y los tests de routes/* y app.test.js.
 */
export function buildApp(opts = {}) {
  // trustProxy: en producción los pedidos llegan a través de proxies (el
  // rewrite del frontend y el balanceador de Render), así que sin esto Fastify
  // ve la IP del proxy en vez de la del usuario — y los límites por IP serían
  // un único cupo compartido por todos.
  const app = Fastify({ logger: true, trustProxy: true, ...opts });

  // Tope global. 20/minuto era demasiado poco: abrir el calendario ya pide
  // varias rutas (csrf-token, /me, clases, materias) y navegando un rato
  // normal se llegaba al límite, con el 429 apareciendo como si fuera un
  // error de la app. Las rutas caras siguen con su propio tope más bajo
  // (register y login, 5/minuto, definidos en routes/auth).
  //
  // OJO en dev: todos los pedidos llegan con la IP del contenedor de Vite,
  // no la del usuario, así que TODO el equipo comparte el mismo cupo.
  app.register(rateLimit, {
    max: 300,
    timeWindow: '1 minute',
  });

  app.register(sessionPlugin);
  // La protección CSRF necesita que las cookies estén registradas antes
  // (guarda el secreto en una cookie firmada), así que va después de
  // sessionPlugin.
  app.register(csrfProtection, {
    // path: '/' es necesario, no decorativo. Sin él la cookie queda atada al
    // directorio de la URL que la emitió (/api/auth/), así que no viaja a
    // ninguna otra ruta protegida y el pedido muere con "Missing csrf secret".
    // No se notaba mientras todo lo protegido colgaba de /api/auth.
    cookieOpts: { signed: true, path: '/', sameSite: 'lax' },
  });

  // Los errores que arma Fastify traen internas en inglés ("Missing csrf
  // secret", "Route GET:/x not found") que se mostrarían tal cual en la UI,
  // que es toda en español. Acá se normaliza todo error que las rutas no
  // hayan manejado ellas mismas.
  app.setErrorHandler((error, request, reply) => {
    const status = error.statusCode ?? 500;

    if (status >= 500) {
      request.log.error(error);
      return reply.code(status).send({ message: 'Ocurrió un error inesperado.' });
    }

    const messages = {
      403: 'Tu sesión expiró o el formulario no es válido. Recargá la página.',
      429: 'Demasiados intentos. Esperá un minuto y volvé a intentar.',
    };

    return reply.code(status).send({ message: messages[status] ?? error.message });
  });

  app.setNotFoundHandler((request, reply) => {
    return reply.code(404).send({ message: 'Recurso no encontrado' });
  });

  app.get('/', async () => {
    return { status: 'ok' };
  });

  app.register(authRoutes, { prefix: '/api/auth' });
  app.register(subjectsRoutes, { prefix: '/api/subjects' });
  app.register(usersRoutes, { prefix: '/api/users' });
  app.register(teachersRoutes, { prefix: '/api/teachers' });
  app.register(bookingsRoutes, { prefix: '/api/bookings' });
  app.register(classesRoutes, { prefix: '/api/classes' });
  app.register(availabilityRoutes, { prefix: '/api/availability' });
  app.register(adminRoutes, { prefix: '/api/admin' });
  app.register(packsRoutes, { prefix: '/api/packs' });
  app.register(favoritesRoutes, { prefix: '/api/favorites' });
  app.register(homeworkRoutes, { prefix: '/api/homework' });
  app.register(neuronasRoutes, { prefix: '/api/neuronas' });
  app.register(descuentosRoutes, { prefix: '/api/descuentos'})

  return app;
}
