import { getPool } from './pool.js';

export async function aplicarDescuento(profesorId, porcentaje){
    await getPool().query(
    `UPDATE users SET descuento = $2
     WHERE id = $1`,
    [profesorId, porcentaje]
  );
}

export async function esSuPrimeraClase(studentId, teacherId ) {
  const result = await getPool().query(
    `SELECT users.nombre, users.apellido
     FROM users
     JOIN class_bookings
     JOIN classes
     WHERE class_bookings.student_id = $1
     AND classes.teacher_id = $2
     AND class_bookings.status = 'confirmada'
     OR class_bookings.status = 'realizada'`,
    [studentId, teacherId]
  );
  return result.rows;
}

export async function obtenerDescuento(teacherId) {

    const result = await getPool().query(
        `SELECT users.descuento
        FROM users
        WHERE users.id = $1`,
        [teacherId]
    );
    return result.rows[0];
    
}

export async function desactivarDescuento(profesorId){
    await getPool().query(
    `UPDATE users SET descuento_activo = False
     WHERE id = $1`,
    [profesorId]
  );
}

export async function activarDescuento(profesorId){
    await getPool().query(
    `UPDATE users SET descuento_activo = True
     WHERE id = $1`,
    [profesorId]
  );
}