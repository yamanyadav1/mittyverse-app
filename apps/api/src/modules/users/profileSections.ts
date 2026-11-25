import type { Request, Response } from 'express';
import { Router } from 'express';
import { z } from 'zod';

import type { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../../lib/prisma.ts';
import { validate } from '../../middlewares/validate.ts';
import { ApiError } from '../../utils/ApiError.ts';
import { created, currentUser, ok, validated } from '../../utils/http.ts';
import { idParam } from './users.schema.ts';

const text = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) => z.string().trim().max(max).nullable().optional();
const isoDate = z.iso.date();
const year = z.number().int().min(1950).max(2100);
const toDate = (d: string) => new Date(`${d}T00:00:00.000Z`);

export const experienceSchema = z
  .object({
    title: text(100),
    company: text(100),
    employmentType: optionalText(40),
    location: optionalText(80),
    workMode: optionalText(20),
    startDate: isoDate,
    /** Null = current role. */
    endDate: isoDate.nullable().optional(),
    description: optionalText(2000),
  })
  .refine((v) => !v.endDate || v.endDate >= v.startDate, {
    message: 'End date must be after the start date',
    path: ['endDate'],
  });

export const educationSchema = z
  .object({
    school: text(120),
    degree: optionalText(80),
    field: optionalText(80),
    startYear: year.nullable().optional(),
    endYear: year.nullable().optional(),
    activities: optionalText(500),
  })
  .refine((v) => !v.startYear || !v.endYear || v.endYear >= v.startYear, {
    message: 'End year must be after the start year',
    path: ['endYear'],
  });

export const achievementSchema = z.object({
  title: text(120),
  issuer: optionalText(100),
  date: isoDate.nullable().optional(),
  url: z.url().max(300).nullable().optional(),
});

/** Turns ISO date strings into Date values for the DB. */
const dates = <T extends Record<string, unknown>>(input: T, keys: string[]) => {
  const out: Record<string, unknown> = { ...input };
  for (const k of keys) {
    if (typeof out[k] === 'string') out[k] = toDate(out[k] as string);
  }
  return out;
};

/**
 * Create / update / delete for one profile section, always scoped to the
 * signed-in user (`updateMany`/`deleteMany` with userId so nobody edits others).
 */
function sectionRoutes(
  path: string,
  schema: z.ZodType,
  model: 'experience' | 'education' | 'achievement',
  dateKeys: string[],
) {
  // Prisma delegates share the same create/updateMany/deleteMany shape.
  const delegate = () =>
    prisma[model] as unknown as {
      create(args: { data: Record<string, unknown> }): Promise<unknown>;
      updateMany(args: {
        where: Record<string, unknown>;
        data: Record<string, unknown>;
      }): Promise<{ count: number }>;
      findUniqueOrThrow(args: { where: { id: string } }): Promise<unknown>;
      deleteMany(args: { where: Record<string, unknown> }): Promise<{ count: number }>;
    };

  return Router()
    .post(`/me/${path}`, validate({ body: schema }), async (req: Request, res: Response) => {
      const data = dates(validated<Record<string, unknown>>(req, 'body'), dateKeys);
      created(res, await delegate().create({ data: { ...data, userId: currentUser(req).sub } }));
    })
    .patch(
      `/me/${path}/:id`,
      validate({ params: idParam, body: schema }),
      async (req: Request, res: Response) => {
        const { id } = validated<{ id: string }>(req, 'params');
        const data = dates(validated<Record<string, unknown>>(req, 'body'), dateKeys);
        const { count } = await delegate().updateMany({
          where: { id, userId: currentUser(req).sub },
          data,
        });
        if (!count) throw ApiError.notFound('Item');
        ok(res, await delegate().findUniqueOrThrow({ where: { id } }));
      },
    )
    .delete(
      `/me/${path}/:id`,
      validate({ params: idParam }),
      async (req: Request, res: Response) => {
        const { id } = validated<{ id: string }>(req, 'params');
        const { count } = await delegate().deleteMany({
          where: { id, userId: currentUser(req).sub },
        });
        if (!count) throw ApiError.notFound('Item');
        res.status(204).end();
      },
    );
}

export const profileSectionRoutes = Router()
  .use(sectionRoutes('experience', experienceSchema, 'experience', ['startDate', 'endDate']))
  .use(sectionRoutes('education', educationSchema, 'education', []))
  .use(sectionRoutes('achievements', achievementSchema, 'achievement', ['date']));

/** Ordering used on the profile page. */
export const profileSectionsSelect = {
  experiences: {
    orderBy: [{ endDate: { sort: 'desc', nulls: 'first' } }, { startDate: 'desc' }],
  },
  educations: { orderBy: [{ endYear: { sort: 'desc', nulls: 'first' } }] },
  achievements: { orderBy: [{ date: { sort: 'desc', nulls: 'last' } }] },
} satisfies Prisma.UserSelect;
