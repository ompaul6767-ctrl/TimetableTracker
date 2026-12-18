import { Request, Response, NextFunction } from 'express';
import { AvailabilityStatus, SlotPreference } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';

const availabilityUpdateSchema = z.object({
  weekDate: z.string().optional(),
  entries: z.array(
    z.object({
      timeSlotId: z.string().uuid(),
      status: z.nativeEnum(AvailabilityStatus),
      reason: z.string().max(200).optional(),
    })
  ),
});

const preferencesUpdateSchema = z.object({
  entries: z.array(
    z.object({
      timeSlotId: z.string().uuid(),
      preference: z.nativeEnum(SlotPreference),
    })
  ),
});

function getCurrentMondayIso(): Date {
  const now = new Date();
  const day = now.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + diff));
  return monday;
}

async function resolveFacultyForUser(userId: string) {
  return prisma.faculty.findFirst({
    where: { userId, isActive: true },
    include: {
      department: { include: { settings: true } },
    },
  });
}

export const getMyFacultyPortalData = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const faculty = await resolveFacultyForUser(req.user.id);
    const [currentTerm, timeSlots, batches, settings] = await Promise.all([
      prisma.academicTerm.findFirst({ where: { isCurrent: true }, select: { id: true, year: true, semester: true } }),
      prisma.timeSlot.findMany({ where: { isActive: true }, orderBy: [{ day: 'asc' }, { slotNumber: 'asc' }] }),
      prisma.batch.findMany({ where: { isActive: true }, select: { id: true, name: true } }),
      prisma.departmentSettings.findFirst(),
    ]);

    if (!faculty) {
      res.json({
        success: true,
        data: {
          faculty: null,
          currentTerm,
          settings,
          timeSlots,
          assignments: [],
          availability: [],
          preferences: [],
          publishedTimetable: null,
          timetableEntries: [],
          weekDate: getCurrentMondayIso().toISOString(),
        },
      });
      return;
    }

    const weekDate = getCurrentMondayIso();
    const batchMap = new Map(batches.map((b) => [b.id, b]));

    const [assignments, availability, preferences, publishedTimetable] = await Promise.all([
      currentTerm
        ? prisma.teachingAssignment.findMany({
            where: { facultyId: faculty.id, termId: currentTerm.id, isActive: true },
            include: {
              subject: { select: { id: true, code: true, name: true, type: true } },
              division: { select: { id: true, name: true, year: true, semester: true } },
            },
          })
        : Promise.resolve([]),
      prisma.facultyAvailability.findMany({
        where: { facultyId: faculty.id, weekDate },
        select: { timeSlotId: true, status: true, reason: true },
      }),
      prisma.facultyPreference.findMany({
        where: { facultyId: faculty.id },
        select: { timeSlotId: true, preference: true },
      }),
      currentTerm
        ? prisma.timetable.findFirst({
            where: { departmentId: faculty.departmentId, termId: currentTerm.id, status: 'PUBLISHED' },
            orderBy: { publishedAt: 'desc' },
          })
        : Promise.resolve(null),
    ]);

    const timetableEntries = publishedTimetable
      ? await prisma.timetableEntry.findMany({
          where: { timetableId: publishedTimetable.id, facultyId: faculty.id },
          include: {
            subject: { select: { code: true, name: true } },
            division: { select: { name: true, semester: true } },
            batch: { select: { name: true } },
            classroom: { select: { code: true, name: true } },
            laboratory: { select: { code: true, name: true } },
            timeSlot: true,
          },
        })
      : [];

    res.json({
      success: true,
      data: {
        faculty: {
          id: faculty.id,
          employeeCode: faculty.employeeCode,
          fullName: `${faculty.firstName} ${faculty.lastName}`,
          email: faculty.email,
          designation: faculty.designation ?? 'Assistant Professor',
          maxDailyHours: faculty.maxDailyHours,
          maxWeeklyHours: faculty.maxWeeklyHours,
          department: { code: faculty.department.code, name: faculty.department.name },
        },
        currentTerm,
        settings: faculty.department.settings ?? settings,
        timeSlots,
        assignments: assignments.map((a) => ({
          id: a.id,
          hoursPerWeek: a.hoursPerWeek,
          subject: a.subject,
          division: a.division,
          batch: a.batchId ? batchMap.get(a.batchId) ?? null : null,
        })),
        availability,
        preferences,
        publishedTimetable,
        timetableEntries,
        weekDate: weekDate.toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const saveMyAvailability = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const faculty = await resolveFacultyForUser(req.user.id);
    if (!faculty) {
      res.status(404).json({ success: false, error: 'Faculty profile not linked to user' });
      return;
    }

    const body = availabilityUpdateSchema.parse(req.body);
    const weekDate = body.weekDate ? new Date(body.weekDate) : getCurrentMondayIso();

    // Enforce SRS FP-03: RECESS and LUNCH slots cannot be marked
    const lectureSlots = await prisma.timeSlot.findMany({
      where: { type: 'LECTURE', isActive: true },
      select: { id: true },
    });
    const lectureSlotIds = new Set(lectureSlots.map((s) => s.id));
    const validEntries = body.entries.filter((e) => lectureSlotIds.has(e.timeSlotId));

    await prisma.$transaction(
      validEntries.map((entry) =>
        prisma.facultyAvailability.upsert({
          where: {
            facultyId_timeSlotId_weekDate: {
              facultyId: faculty.id,
              timeSlotId: entry.timeSlotId,
              weekDate,
            },
          },
          update: { status: entry.status, reason: entry.reason ?? null },
          create: {
            facultyId: faculty.id,
            timeSlotId: entry.timeSlotId,
            weekDate,
            status: entry.status,
            reason: entry.reason ?? null,
          },
        })
      )
    );

    res.json({ success: true, message: 'Availability saved successfully', data: { count: validEntries.length } });
  } catch (error) {
    next(error);
  }
};

export const saveMyPreferences = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const faculty = await resolveFacultyForUser(req.user.id);
    if (!faculty) {
      res.status(404).json({ success: false, error: 'Faculty profile not linked to user' });
      return;
    }

    const body = preferencesUpdateSchema.parse(req.body);

    // Enforce SRS FP-04: maximum 10 AVOID slots to keep problem solvable
    const avoidCount = body.entries.filter((e) => e.preference === SlotPreference.AVOID).length;
    if (avoidCount > 10) {
      res.status(422).json({
        success: false,
        error: 'You can mark at most 10 slots as AVOID so timetable generation remains feasible.',
      });
      return;
    }

    const lectureSlots = await prisma.timeSlot.findMany({
      where: { type: 'LECTURE', isActive: true },
      select: { id: true },
    });
    const lectureSlotIds = new Set(lectureSlots.map((s) => s.id));
    const validEntries = body.entries.filter((e) => lectureSlotIds.has(e.timeSlotId));

    await prisma.$transaction(
      validEntries.map((entry) =>
        prisma.facultyPreference.upsert({
          where: {
            facultyId_timeSlotId: {
              facultyId: faculty.id,
              timeSlotId: entry.timeSlotId,
            },
          },
          update: { preference: entry.preference },
          create: {
            facultyId: faculty.id,
            timeSlotId: entry.timeSlotId,
            preference: entry.preference,
          },
        })
      )
    );

    res.json({ success: true, message: 'Slot preferences saved successfully', data: { count: validEntries.length } });
  } catch (error) {
    next(error);
  }
};
