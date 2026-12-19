import { env } from '../config/env.ts';
import { Prisma, PrismaClient } from '../generated/prisma/client.ts';
import { normalizeCreate, normalizeNestedWrites } from './mongo-data.ts';

const client = new PrismaClient({ datasourceUrl: env.MONGODB_URI });
const extended = client.$extends({
  query: {
    $allModels: {
      $allOperations({ model, operation, args, query }) {
        const input = args as Record<string, unknown>;
        if (operation === 'create') input.data = normalizeCreate(model, input.data);
        if (operation === 'createMany')
          input.data = Array.isArray(input.data)
            ? input.data.map((row) => normalizeCreate(model, row))
            : normalizeCreate(model, input.data);
        if (operation === 'upsert') {
          input.create = normalizeCreate(model, input.create);
          input.update = normalizeNestedWrites(model, input.update);
        }
        if (operation === 'update' || operation === 'updateMany')
          input.data = normalizeNestedWrites(model, input.data);
        return query(args);
      },
    },
  },
});

// MongoDB conflicts abort a transaction. Retry the complete DB-only callback rather
// than allowing two simultaneous pickup approvals to bypass the serialization guard.
const transaction = extended.$transaction.bind(extended);
export const prisma = new Proxy(extended, {
  get(target, key) {
    if (key === '$transaction')
      return async (...args: unknown[]) => {
        for (let attempt = 0; ; attempt++) {
          try {
            return await (transaction as (...input: unknown[]) => Promise<unknown>)(...args);
          } catch (error) {
            if (
              !(error instanceof Prisma.PrismaClientKnownRequestError) ||
              error.code !== 'P2034' ||
              attempt >= 4
            )
              throw error;
            await new Promise((resolve) => setTimeout(resolve, 20 * (attempt + 1)));
          }
        }
      };
    const value = Reflect.get(target, key);
    return typeof value === 'function' ? value.bind(target) : value;
  },
}) as unknown as PrismaClient;
