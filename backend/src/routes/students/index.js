import {listStudentTeachers} from '../../db/students.js'

export default async function studentsRoutes(app) {
    app.get('/me/teachers', {onRequest: [app.requireAuth]}, async (request, reply) => {
        return reply.send(await listStudentTeachers(request.user.id));
    });
}