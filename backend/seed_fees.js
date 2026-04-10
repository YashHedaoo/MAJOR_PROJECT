import sequelize from './config/database.js';
import User from './models/User.js';
import FeeStructure from './models/FeeStructure.js';
import FeePayment from './models/FeePayment.js';
import { v4 as uuidv4 } from 'uuid';

const seedFees = async () => {
    try {
        await sequelize.authenticate();
        console.log('✅ Connected to DB for Fees Seeding');

        const students = await User.findAll({ where: { role: 'student' } });
        if (students.length === 0) {
            console.log('No students found. Please seed users first.');
            process.exit();
        }

        // Clear existing fee records
        await FeePayment.destroy({ where: {} });
        await FeeStructure.destroy({ where: {} });

        // Create Fee Structures
        const structures = [
            {
                name: 'Tuition Fee (Sem 6)',
                amount: 85000.00,
                department: 'Computer Science', // Will map generic to CS for now
                academicYear: '2024-25',
                semester: 6,
                dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // Due in 30 days
                lateFeeApplicable: true,
                lateFeeAmount: 500,
                lateFeePerDay: 50
            },
            {
                name: 'Hostel Fee (Annual)',
                amount: 45000.00,
                department: 'All', // Generic
                academicYear: '2024-25',
                semester: null,
                dueDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // Overdue by 5 days
                lateFeeApplicable: true,
                lateFeeAmount: 1000,
                lateFeePerDay: 100
            },
            {
                name: 'Library & Activities Fee',
                amount: 5000.00,
                department: 'Civil Engineering',
                academicYear: '2024-25',
                semester: 6,
                dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
                lateFeeApplicable: false,
                lateFeeAmount: 0,
                lateFeePerDay: 0
            }
        ];

        const createdStructures = [];
        for (const s of structures) {
            const fs = await FeeStructure.create(s);
            createdStructures.push(fs);
        }

        console.log('✅ Created Fee Structures');

        // Distribute Payments (Simulate some paid, some pending, some partial)
        for (const student of students) {
            // Assign 1st fee (Tuition)
            const tuition = createdStructures[0];
            const isPaid = Math.random() > 0.5;

            await FeePayment.create({
                transactionId: uuidv4(),
                amountPaid: isPaid ? tuition.amount : 0,
                paymentMethod: isPaid ? 'Online' : 'Cash',
                status: isPaid ? 'Paid' : 'Pending',
                remainingAmount: isPaid ? 0 : tuition.amount,
                studentId: student.id,
                feeStructureId: tuition.id
            });

            // Assign Hostel fee (Overdue, some have partial payments)
            const hostel = createdStructures[1];
            const isPartial = Math.random() > 0.5;
            const amountPaid = isPartial ? 20000 : 0;

            await FeePayment.create({
                transactionId: uuidv4(),
                amountPaid: amountPaid,
                paymentMethod: 'Bank Transfer',
                status: isPartial ? 'Partial' : 'Pending',
                remainingAmount: hostel.amount - amountPaid,
                penaltyApplied: hostel.lateFeeAmount + (5 * hostel.lateFeePerDay), // Applied penalty
                studentId: student.id,
                feeStructureId: hostel.id
            });
        }

        console.log('✅ Populated dummy pending and paid payments for students');
        process.exit();
    } catch (error) {
        console.error('❌ Seeding failed:', error);
        process.exit(1);
    }
};

seedFees();
