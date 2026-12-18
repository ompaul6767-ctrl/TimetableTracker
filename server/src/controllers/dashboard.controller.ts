import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';

/**
 * Computes SRS DB-01..DB-09 dashboard summary for the active department and term.
 */
export const getDashboardSummary = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const department = await prisma.department.findFirst({
      where: { isActive: true },
      include: { settings: true },
    });

    const currentTerm = await prisma.academicTerm.findFirst({
      where: { isCurrent: true },
      select: { id: true, year: true, semester: true },
    });

    const [
      facultyList,
      subjects,
      divisions,
      batchCount,
      classrooms,
      laboratories,
      departmentCount,
      termCount,
      timeSlotCount,
      assignments,
      timetables,
      availabilityFacultyIds,
      unresolvedConflicts,
    ] = await Promise.all([
      prisma.faculty.findMany({
        where: { isActive: true },
        orderBy: { employeeCode: 'asc' },
        select: {
          id: true,
          employeeCode: true,
          firstName: true,
          lastName: true,
          email: true,
          designation: true,
          maxDailyHours: true,
          maxWeeklyHours: true,
          userId: true,
        },
      }),
      prisma.subject.findMany({
        where: { isActive: true },
        select: { id: true, type: true, theoryHoursPerWeek: true, practicalHoursPerWeek: true },
      }),
      prisma.division.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        include: {
          batches: {
            where: { isActive: true },
            orderBy: { name: 'asc' },
            select: { id: true, name: true, strength: true },
          },
        },
      }),
      prisma.batch.count({ where: { isActive: true } }),
      prisma.classroom.findMany({ where: { isActive: true }, select: { id: true, capacity: true } }),
      prisma.laboratory.findMany({ where: { isActive: true }, select: { id: true, capacity: true } }),
      prisma.department.count({ where: { isActive: true } }),
      prisma.academicTerm.count({ where: { isCurrent: true } }),
      prisma.timeSlot.count({ where: { isActive: true } }),
      currentTerm
        ? prisma.teachingAssignment.findMany({
            where: { termId: currentTerm.id, isActive: true },
            select: { facultyId: true, divisionId: true, batchId: true, hoursPerWeek: true },
          })
        : Promise.resolve([]),
      currentTerm
        ? prisma.timetable.findMany({
            where: { termId: currentTerm.id },
            orderBy: { version: 'desc' },
            take: 5,
            select: { id: true, name: true, status: true, version: true, publishedAt: true, updatedAt: true },
          })
        : Promise.resolve([]),
      prisma.facultyAvailability.findMany({
        distinct: ['facultyId'],
        select: { facultyId: true },
      }),
      prisma.timetableConflict.count({ where: { isResolved: false } }),
    ]);

    // Aggregate weekly hours per faculty and per division
    const facultyHoursMap = new Map<string, number>();
    const divisionTheoryHoursMap = new Map<string, number>();
    const divisionPracticalHoursMap = new Map<string, number>();

    for (const a of assignments) {
      facultyHoursMap.set(a.facultyId, (facultyHoursMap.get(a.facultyId) ?? 0) + a.hoursPerWeek);
      if (a.batchId) {
        divisionPracticalHoursMap.set(
          a.divisionId,
          (divisionPracticalHoursMap.get(a.divisionId) ?? 0) + a.hoursPerWeek
        );
      } else {
        divisionTheoryHoursMap.set(
          a.divisionId,
          (divisionTheoryHoursMap.get(a.divisionId) ?? 0) + a.hoursPerWeek
        );
      }
    }

    const facultyWorkload = facultyList.map((f) => {
      const assignedWeeklyHours = facultyHoursMap.get(f.id) ?? 0;
      const utilisationPct = f.maxWeeklyHours > 0
        ? Math.round((assignedWeeklyHours / f.maxWeeklyHours) * 100)
        : 0;
      return {
        id: f.id,
        employeeCode: f.employeeCode ?? '—',
        fullName: `${f.firstName} ${f.lastName}`,
        email: f.email,
        designation: f.designation ?? 'Assistant Professor',
        maxDailyHours: f.maxDailyHours,
        maxWeeklyHours: f.maxWeeklyHours,
        assignedWeeklyHours,
        utilisationPct,
        hasPortalAccount: Boolean(f.userId),
      };
    });

    const latestTimetable = timetables[0] ?? null;

    const divisionsBoard = divisions.map((d) => ({
      id: d.id,
      name: d.name,
      year: d.year,
      semester: d.semester,
      strength: d.strength,
      batches: d.batches.map((b) => `${b.name} (${b.strength})`),
      assignedTheoryHours: divisionTheoryHoursMap.get(d.id) ?? 0,
      assignedPracticalHours: divisionPracticalHoursMap.get(d.id) ?? 0,
      timetableStatus: latestTimetable?.status ?? 'NOT_STARTED',
    }));

    const maxDivisionStrength = divisions.reduce((m, d) => Math.max(m, d.strength), 0);
    const suitableClassrooms = classrooms.filter((c) => c.capacity >= maxDivisionStrength).length;
    const suitableLabs = laboratories.filter((l) => l.capacity >= 20).length;

    const readiness = [
      {
        id: 'slots',
        label: 'Time Slots Configured (Mon–Sat, Lecture / Recess / Lunch)',
        passed: timeSlotCount >= 40,
        detail: `${timeSlotCount} active slots configured`,
        path: '/coordinator/time-slots',
      },
      {
        id: 'assignments',
        label: 'Teaching Assignments Mapped (Divisions A–G & E1–E3)',
        passed: assignments.length >= 100,
        detail: `${assignments.length} active assignments across ${divisions.length} divisions`,
        path: '/coordinator/teaching-assignments',
      },
      {
        id: 'rooms',
        label: 'Classroom & Laboratory Capacity Sufficient',
        passed: suitableClassrooms > 0 && suitableLabs >= 3,
        detail: `${suitableClassrooms} classrooms (≥${maxDivisionStrength} cap), ${suitableLabs} labs (≥20 cap)`,
        path: '/coordinator/rooms-labs',
      },
      {
        id: 'availability',
        label: 'Faculty Availability Submissions',
        passed: availabilityFacultyIds.length >= facultyList.length && facultyList.length > 0,
        detail: `${availabilityFacultyIds.length} of ${facultyList.length} faculty submitted (defaults to available)`,
        path: '/coordinator/availability',
      },
    ];

    res.json({
      success: true,
      data: {
        summary: {
          faculty: facultyList.length,
          subjects: subjects.length,
          divisions: divisions.length,
          batches: batchCount,
          classrooms: classrooms.length,
          laboratories: laboratories.length,
          departments: departmentCount,
          currentTerms: termCount,
          timeSlots: timeSlotCount,
          teachingAssignments: assignments.length,
          availabilitySubmitted: availabilityFacultyIds.length,
          unresolvedConflicts,
        },
        currentTerm,
        institution: {
          name: 'Zeal College of Engineering and Research, Pune',
          department: department?.name ?? 'Department of Computer Engineering',
          code: department?.code ?? 'CSE',
        },
        settings: department?.settings
          ? {
              workingDays: department.settings.workingDays,
              minStudentDailyHours: department.settings.minStudentDailyHours,
              maxStudentDailyHours: department.settings.maxStudentDailyHours,
              practicalBlockSlots: department.settings.practicalBlockSlots,
              availabilityDeadlineDays: department.settings.availabilityDeadlineDays,
            }
          : null,
        readiness,
        divisionsBoard,
        facultyWorkload,
        timetables,
      },
    });
  } catch (error) {
    next(error);
  }
};
