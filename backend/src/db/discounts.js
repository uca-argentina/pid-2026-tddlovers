import { getPool } from './pool.js';

const OFFER_COLUMNS = `
  d.id,
  d.teacher_id AS "teacherId",
  d.discount_percentage AS "discountPercentage",
  d.active AS "discountIsActive",
  d.created_at AS "createdAt"
`;

export async function listTeacherDiscounts(teacherId) {
  const result = await getPool().query(
    `SELECT ${OFFER_COLUMNS}
      FROM teacher_discounts d
      WHERE d.teacher_id = $1 AND d.active`,
    [teacherId]
  );
  return result.rows;
}

export async function createDiscountOffer(teacherId, { discountPercentage }) {
  const result = await getPool().query(
    `INSERT INTO teacher_discounts (teacher_id, discount_percentage)
      VALUES ($1, $2)
      RETURNING id`,
    [teacherId, discountPercentage]
  );
  return findDiscountOfferById(result.rows[0].id);
}

export async function deactivateDiscountOffer(teacherId, id) {
  const result = await getPool().query(
    `UPDATE teacher_discounts SET active = false WHERE id = $1 AND teacher_id = $2 AND active`,
    [id, teacherId]
  );
  return result.rowCount > 0;
}

export async function findDiscountOfferById(id) {
  const result = await getPool().query(
    `SELECT ${OFFER_COLUMNS},
            d.active,
            u.nombre || ' ' || u.apellido AS "teacherName",
            u.approval_status AS "teacherApprovalStatus"
      FROM teacher_discounts d
      JOIN users u ON u.id = d.teacher_id
      WHERE d.id = $1`,
    [id]
  );
  return result.rows[0] ?? null;
}

// Un paquete comprado con sus cuentas, en clases del paquete (una reserva
// puede usar más de una: pack_tokens). `attended` son las que usaron las
// reservas realizadas (las que descontaron) y `reserved` las de las reservas
// en curso; ausentes y canceladas no cuentan. `excludeBookingId` deja afuera una reserva: al
// reprogramar, la vieja se cancela en la misma transacción y no tiene que
// ocupar lugar; `exclude` es el parámetro de la consulta que lo trae.
const studentPackColumns = (exclude = 'NULL') => `
  sp.id,
  sp.pack_id AS "packId",
  sp.teacher_id AS "teacherId",
  t.nombre || ' ' || t.apellido AS "teacherName",
  t.approval_status = 'approved' AS "teacherApproved",
  sp.class_count AS "classCount",
  sp.class_minutes AS "classMinutes",
  sp.price_cents AS "priceCents",
  sp.purchased_at AS "purchasedAt",
  to_char(sp.expires_on, 'YYYY-MM-DD') AS "expiresOn",
  (
    SELECT COALESCE(sum(b.pack_tokens), 0)::int FROM class_bookings b
    WHERE b.student_pack_id = sp.id AND b.status = 'realizada'
  ) AS attended,
  (
    SELECT COALESCE(sum(b.pack_tokens), 0)::int FROM class_bookings b
    WHERE b.student_pack_id = sp.id
      AND b.status IN ('pendiente', 'aceptada', 'confirmada')
      AND (${exclude}::uuid IS NULL OR b.id <> ${exclude}::uuid)
  ) AS reserved
`;

/**
 * Los paquetes que compró el alumno, opcionalmente solo los de un docente.
 * Los más recientes primero.
 *
 * @param {object} args
 * @param {string} args.studentId - request.user.id del alumno.
 * @param {string|null} [args.teacherId] - el docente de la ventana, al reservar.
 * @param {string|null} [args.excludeBookingId] - la reserva vieja, al reprogramar.
 * @returns {Promise<Array<{id, packId, teacherId, teacherName, teacherApproved, classCount,
 *   classMinutes, priceCents, purchasedAt, expiresOn, attended, reserved}>>} sin
 *   `remaining`/`available`/`usable`: esos los calcula StudentPack (lib/classPacks.js).
 * Origen: student_packs JOIN users + sumas de class_bookings.pack_tokens.
 * Lo usan: routes/packs/index.js (GET /mine) y routes/bookings/index.js (priceBooking).
 */
export async function listStudentPacks({ studentId, teacherId = null, excludeBookingId = null }) {
  // FILTRO: solo los paquetes del propio alumno (y del docente pedido, al
  // reservar). NO se ocultan los vencidos, agotados o de docentes dados de
  // baja: el alumno tiene que ver lo que compró; `usable` (StudentPack#summary)
  // le dice al front cuáles sirven para reservar.
  const result = await getPool().query(
    `SELECT ${studentPackColumns('$3')}
     FROM student_packs sp
     JOIN users t ON t.id = sp.teacher_id
     WHERE sp.student_id = $1 AND ($2::uuid IS NULL OR sp.teacher_id = $2::uuid)
     ORDER BY sp.purchased_at DESC`,
    [studentId, teacherId, excludeBookingId]
  );
  return result.rows;
}

/**
 * Un paquete comprado con sus cuentas, para re-chequear dentro de la
 * transacción de una reserva (db/bookings.js), con el paquete ya bloqueado.
 * Las mismas columnas que listStudentPacks: la regla de si queda lugar la
 * decide StudentPack (lib/classPacks.js), no el SQL. null si no existe.
 *
 * @param {pg.PoolClient} client - la transacción de la reserva, con 'pack:' tomado.
 * @param {{id: string, excludeBookingId?: string|null}} args - id = booking.studentPackId.
 * @returns {Promise<object|null>} misma forma que listStudentPacks.
 * Lo usa: db/bookings.js (reservePackSlot).
 */
export async function findStudentPack(client, { id, excludeBookingId = null }) {
  const result = await client.query(
    `SELECT ${studentPackColumns('$2')}
     FROM student_packs sp
     JOIN users t ON t.id = sp.teacher_id
     WHERE sp.id = $1`,
    [id, excludeBookingId]
  );
  return result.rows[0] ?? null;
}

/**
 * Registra la compra. Cantidad, duración y precio se COPIAN del paquete: si
 * el docente lo cambia o lo deja de ofrecer después, lo comprado no se mueve.
 * No se cobra nada.
 *
 * @param {object} args
 * @param {object} args.offer - fila de findOfferById (ya chequeada activa y de docente aprobado).
 * @param {string} args.studentId - request.user.id.
 * @param {string} args.expiresOn - 'YYYY-MM-DD' calculado por expiryFor (lib/classPacks.js).
 * @returns {Promise<object>} el paquete comprado, misma forma que listStudentPacks.
 * Origen: INSERT en student_packs y re-lectura.
 * Lo usa: routes/packs/index.js (POST /:id/buy).
 */
export async function buyPack({ offer, studentId, expiresOn }) {
  const result = await getPool().query(
    `INSERT INTO student_packs (
       pack_id, student_id, teacher_id, class_count, class_minutes, price_cents, expires_on
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7::date)
     RETURNING id`,
    [
      offer.id,
      studentId,
      offer.teacherId,
      offer.classCount,
      offer.classMinutes,
      offer.priceCents,
      expiresOn,
    ]
  );
  const packs = await getPool().query(
    `SELECT ${studentPackColumns()}
     FROM student_packs sp
     JOIN users t ON t.id = sp.teacher_id
     WHERE sp.id = $1`,
    [result.rows[0].id]
  );
  return packs.rows[0];
}
