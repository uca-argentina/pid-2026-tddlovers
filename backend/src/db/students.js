import { getPool } from './pool.js';

export async function listStudentTeachers(studentId) {
    const result = await getPool().query(
        `SELECT DISTINCT c.teacher_id
        FROM class_bookings cb
        JOIN classes c ON c.id = cb.class_id
        WHERE cb.student_id = $1 AND (cb.status = 'confirmada'::booking_status OR cb.status = 'realizada'::booking_status)`,
        [studentId]
    );
    return result.rows;
}