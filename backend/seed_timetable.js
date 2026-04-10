import sequelize from './config/database.js';
import Department from './models/Department.js';
import Subject from './models/Subject.js';
import Teacher from './models/Teacher.js';
import Timetable from './models/Timetable.js';

const seed = async () => {
    try {
        await sequelize.authenticate();
        console.log('✅ Connected to DB for Timetable Seeding');

        // Get all departments to seed across the entire institute
        let departments = await Department.findAll();
        if (departments.length === 0) {
            const [csDept] = await Department.findOrCreate({
                where: { name: 'Computer Science' },
                defaults: { code: 'CS' }
            });
            const [ceDept] = await Department.findOrCreate({
                where: { name: 'Civil Engineering' },
                defaults: { code: 'CE' }
            });
            departments = [csDept, ceDept];
        }

        // Get at least one teacher or create a dummy one
        let [teacher] = await Teacher.findAll();
        if (!teacher) {
            console.log('No teacher found in database. Using first teacher or creating one is complex since it requires User. Assuming one exists...');
            return;
        }

        const subjectEntries = [
            // Sem 1-2
            { name: 'Physics', code: 'PHY101', semester: 1, department: 'Computer Science', credits: 4 },
            { name: 'Maths', code: 'MAT101', semester: 1, department: 'Computer Science', credits: 4 },
            { name: 'Basic Programming', code: 'CSE101', semester: 2, department: 'Computer Science', credits: 4 },
            // Sem 3-4
            { name: 'Data Structures', code: 'CSE201', semester: 3, department: 'Computer Science', credits: 4 },
            { name: 'Circuits', code: 'ECE201', semester: 3, department: 'Computer Science', credits: 3 },
            { name: 'Mechanics', code: 'MEC201', semester: 4, department: 'Computer Science', credits: 3 },
            // Sem 5-6
            { name: 'Specialization Electives', code: 'CSE301', semester: 5, department: 'Computer Science', credits: 4 },
            { name: 'Technical Labs', code: 'CSL301', semester: 6, department: 'Computer Science', credits: 2 },
            // Sem 7-8
            { name: 'Specialized Topics', code: 'CSE401', semester: 7, department: 'Computer Science', credits: 4 },
            { name: 'Projects', code: 'PRJ401', semester: 7, department: 'Computer Science', credits: 6 },
            { name: 'Internship', code: 'INT402', semester: 8, department: 'Computer Science', credits: 8 },
            { name: 'Viva', code: 'VIV402', semester: 8, department: 'Computer Science', credits: 2 },
        ];

        console.log('Adding subjects...');
        const createdSubjects = [];
        for (const subj of subjectEntries) {
            const [subject] = await Subject.findOrCreate({
                where: { name: subj.name },
                defaults: subj
            });
            createdSubjects.push(subject);
        }

        console.log('Adding random timetable entries...');
        const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
        const times = ['09:00', '10:00', '11:00', '12:00', '01:00', '02:00'];
        const rooms = ['LH-101', 'LH-102', 'Lab-1'];

        // Clear existing timetable to prevent conflicts for this test
        await Timetable.destroy({ where: {} });

        let count = 0;
        // Seed full week densely for every department and semester
        for (const dept of departments) {
            for (let sem = 1; sem <= 8; sem++) {
                // Find subjects for this semester (or fallbacks)
                let semSubjects = createdSubjects.filter(s => s.semester == sem);
                if (semSubjects.length === 0) {
                    semSubjects = createdSubjects.slice(0, 3); // fallback
                }

                for (const day of days) {
                    // Try to schedule 4 random slots per day for this specific sem/dept
                    for (let i = 0; i < 4; i++) {
                        const subject = semSubjects[Math.floor(Math.random() * semSubjects.length)];
                        const startIdx = Math.floor(Math.random() * (times.length - 1));
                        const startTime = times[startIdx];
                        const endTime = times[startIdx + 1];
                        const room = rooms[Math.floor(Math.random() * rooms.length)];

                        try {
                            await Timetable.create({
                                departmentId: dept.id,
                                year: Math.ceil(sem / 2),
                                semester: sem,
                                section: 'A',
                                day: day,
                                startTime: startTime,
                                endTime: endTime,
                                subjectId: subject.id,
                                teacherId: teacher.id,
                                room: room,
                                type: subject.name.includes('Lab') ? 'Lab' : 'Lecture'
                            });
                            count++;
                        } catch (e) {
                            // Ignore conflicts (e.g., same time/room overlapping)
                        }
                    }
                }
            }
        }

        console.log(`✅ Seeding complete. Inserted subjects and ${count} timetable slots.`);
        process.exit();
    } catch (error) {
        console.error('❌ Seeding failed:', error);
        process.exit(1);
    }
};

seed();
