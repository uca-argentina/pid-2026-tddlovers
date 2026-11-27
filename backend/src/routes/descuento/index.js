import {
  aplicarDescuento,
  esSuPrimeraClase,
} from '../../db/descuento.js';

export default async function descuentosRoutes(app) {


     app.get('/', { onRequest: app.requireAuth }, async (request, reply) => {
        const {teacherId} = request.body ?? {};
        return reply.send(await esSuPrimeraClase(request.user.id, teacherId));
      });

        app.post(
          '/aplicar',
          { onRequest: [app.requireAuth, app.csrfProtection] },
          async (request, reply) => {
            const {porcentaje} = request.body ?? {};
            return reply.send(await aplicarDescuento(request.user.id, porcentaje));
          }
        );
        app.post(
          '/activar',
          { onRequest: [app.requireAuth, app.csrfProtection] },
          async (request, reply) => {
            const {porcentaje} = request.body ?? {};
            return reply.send(await aplicarDescuento(request.user.id, porcentaje));
          }
        );
                app.post(
          '/desactivar',
          { onRequest: [app.requireAuth, app.csrfProtection] },
          async (request, reply) => {
            const {porcentaje} = request.body ?? {};
            return reply.send(await aplicarDescuento(request.user.id, porcentaje));
          }
        );


}