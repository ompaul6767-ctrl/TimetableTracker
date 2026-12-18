import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';

async function getCurrentTermId(): Promise<string | null> {
  const term = await prisma.academicTerm.findFirst({
    where: { isCurrent: true },
    select: { id: true },
  });
  return term?.id ?? null;
}

export const getFacultyList = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const termId = await getCurrentTermId();
    const [faculty, assignments] = await Promise.all([
      prisma.faculty.findMany({
        where: { isActive: true },
        orderBy: [{ employeeCode: 'asc' }, { firstName: 'asc' }],
        include: {
          department: { select: { code: true, name: true } },
          user: { select: { id: true, email: true, role: true, isActive: true } },
        },
      }),
      termId
        ? prisma.teachingAssignment.findMany({
            where: { termId, isActive: true },
            select: { facultyId: true, hoursPerWeek: true, batchId: true },
          })
        : Promise.resolve([]),
    ]);

    const hoursByFaculty = new Map<string, { theory: number; practical: number; count: number }>();
    for (const a of assignments) {
      const entry = hoursByFaculty.get(a.facultyId) ?? { theory: 0, practical: 0, count: 0 };
      if (a.batchId) entry.practical += a.hoursPerWeek;
      else entry.theory += a.hoursPerWeek;
      entry.count += 1;
      hoursByFaculty.set(a.facultyId, entry);
    }

    const data = faculty.map((f) => {
      const load = hoursByFaculty.get(f.id) ?? { theory: 0, practical: 0, count: 0 };
      return {
        id: f.id,
        employeeCode: f.employeeCode,
        firstName: f.firstName,
        lastName: f.lastName,
        fullName: `${f.firstName} ${f.lastName}`,
        email: f.email,
        designation: f.designation ?? 'Assistant Professor',
        maxDailyHours: f.maxDailyHours,
        maxWeeklyHours: f.maxWeeklyHours,
        assignedTheoryHours: load.theory,
        assignedPracticalHours: load.practical,
        assignedTotalHours: load.theory + load.practical,
        assignmentCount: load.count,
        department: f.department,
        hasAccount: Boolean(f.user),
      };
    });

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getSubjectsList = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const termId = await getCurrentTermId();
    const [subjects, assignments] = await Promise.all([
      prisma.subject.findMany({
        where: { isActive: true },
        orderBy: [{ semester: 'asc' }, { code: 'asc' }],
        include: { department: { select: { code: true, name: true } } },
      }),
      termId
        ? prisma.teachingAssignment.findMany({
            where: { termId, isActive: true },
            select: { subjectId: true, hoursPerWeek: true },
          })
        : Promise.resolve([]),
    ]);

    const totals = new Map<string, { totalHours: number; allocations: number }>();
    for (const a of assignments) {
      const cur = totals.get(a.subjectId) ?? { totalHours: 0, allocations: 0 };
      cur.totalHours += a.hoursPerWeek;
      cur.allocations += 1;
      totals.set(a.subjectId, cur);
    }

    const data = subjects.map((s) => {
      const t = totals.get(s.id) ?? { totalHours: 0, allocations: 0 };
      return {
        ...s,
        totalAssignedHours: t.totalHours,
        allocationCount: t.allocations,
      };
    });

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getRoomsAndLabs = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const [classrooms, laboratories] = await Promise.all([
      prisma.classroom.findMany({
        where: { isActive: true },
        orderBy: { code: 'asc' },
      }),
      prisma.laboratory.findMany({
        where: { isActive: true },
        orderBy: { code: 'asc' },
      }),
    ]);

    res.json({ success: true, data: { classrooms, laboratories } });
  } catch (error) {
    next(error);
  }
};

export const getDivisionsList = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const termId = await getCurrentTermId();
    const [divisions, assignments] = await Promise.all([
      prisma.division.findMany({
        where: { isActive: true },
        orderBy: [{ semester: 'asc' }, { name: 'asc' }],
        include: {
          department: { select: { code: true, name: true } },
          batches: {
            where: { isActive: true },
            orderBy: { name: 'asc' },
          },
        },
      }),
      termId
        ? prisma.teachingAssignment.findMany({
            where: { termId, isActive: true },
            select: { divisionId: true, batchId: true, hoursPerWeek: true },
          })
        : Promise.resolve([]),
    ]);

    const divTotals = new Map<string, { theoryHours: number; practicalHours: number }>();
    for (const a of assignments) {
      const cur = divTotals.get(a.divisionId) ?? { theoryHours: 0, practicalHours: 0 };
      if (a.batchId) cur.practicalHours += a.hoursPerWeek;
      else cur.theoryHours += a.hoursPerWeek;
      divTotals.set(a.divisionId, cur);
    }

    const data = divisions.map((d) => ({
      ...d,
      ...(divTotals.get(d.id) ?? { theoryHours: 0, practicalHours: 0 }),
    }));

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getTimeSlotsList = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const [timeSlots, settings] = await Promise.all([
      prisma.timeSlot.findMany({
        where: { isActive: true },
        orderBy: [{ day: 'asc' }, { slotNumber: 'asc' }],
      }),
      prisma.departmentSettings.findFirst(),
    ]);

    res.json({ success: true, data: { timeSlots, settings } });
  } catch (error) {
    next(error);
  }
};

export const getTeachingAssignments = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const termId = await getCurrentTermId();
    if (!termId) {
      res.json({ success: true, data: { assignments: [], divisions: [], subjects: [] } });
      return;
    }

    const divisionId = typeof req.query.divisionId === 'string' ? req.query.divisionId : undefined;

    const [assignments, batches, divisions, subjects] = await Promise.all([
      prisma.teachingAssignment.findMany({
        where: {
          termId,
          isActive: true,
          ...(divisionId ? { divisionId } : {}),
        },
        include: {
          faculty: { select: { id: true, employeeCode: true, firstName: true, lastName: true } },
          subject: { select: { id: true, code: true, name: true, type: true } },
          division: { select: { id: true, name: true, year: true, semester: true } },
        },
      }),
      prisma.batch.findMany({ where: { isActive: true }, select: { id: true, name: true, divisionId: true } }),
      prisma.division.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        include: { batches: { where: { isActive: true }, orderBy: { name: 'asc' } } },
      }),
      prisma.subject.findMany({
        where: { isActive: true },
        orderBy: [{ type: 'asc' }, { code: 'asc' }],
      }),
    ]);

    const batchMap = new Map(batches.map((b) => [b.id, b]));
    const enriched = assignments.map((a) => ({
      id: a.id,
      hoursPerWeek: a.hoursPerWeek,
      faculty: {
        ...a.faculty,
        fullName: `${a.faculty.firstName} ${a.faculty.lastName}`,
      },
      subject: a.subject,
      division: a.division,
      batch: a.batchId ? batchMap.get(a.batchId) ?? null : null,
    }));

    res.json({ success: true, data: { assignments: enriched, divisions, subjects } });
  } catch (error) {
    next(error);
  }
};

export const getAvailabilityOverview = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const [faculty, timeSlots, availabilities, settings] = await Promise.all([
      prisma.faculty.findMany({
        where: { isActive: true },
        orderBy: { employeeCode: 'asc' },
        select: { id: true, employeeCode: true, firstName: true, lastName: true, email: true },
      }),
      prisma.timeSlot.findMany({
        where: { isActive: true },
        orderBy: [{ day: 'asc' }, { slotNumber: 'asc' }],
      }),
      prisma.facultyAvailability.findMany({
        select: { facultyId: true, timeSlotId: true, status: true, weekDate: true },
      }),
      prisma.departmentSettings.findFirst(),
    ]);

    res.json({
      success: true,
      data: {
        faculty: faculty.map((f) => ({
          ...f,
          fullName: `${f.firstName} ${f.lastName}`,
        })),
        timeSlots,
        availabilities,
        settings,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAuditLogs = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        user: { select: { email: true, role: true } },
      },
    });

    res.json({ success: true, data: logs });
  } catch (error) {
    next(error);
  }
};
