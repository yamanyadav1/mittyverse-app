import fs from 'node:fs';

const schema = fs.readFileSync(new URL('../../prisma/schema.prisma', import.meta.url), 'utf8');
const blocks = [...schema.matchAll(/model\s+(\w+)\s*\{([\s\S]*?)\n\}/g)];
const names = new Set(blocks.map((block) => block[1]));
const models = new Map(
  blocks.map((block) => [
    block[1],
    {
      fields: [...block[2]!.matchAll(/^\s*(\w+)\s+(\w+)(\?|\[\])?([^\n]*)/gm)].map((field) => ({
        name: field[1]!,
        type: field[2]!,
        kind: names.has(field[2]) ? 'object' : 'scalar',
        isRequired: field[3] !== '?',
        hasDefaultValue: field[4]!.includes('@default'),
        relationName: /@relation\("([^"]+)"/.exec(field[4]!)?.[1],
        relationFromFields:
          /fields:\s*\[([^\]]+)\]/
            .exec(field[4]!)?.[1]
            ?.split(',')
            .map((key) => key.trim()) ?? [],
      })),
    },
  ]),
);
const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const map = (value: unknown, convert: (row: unknown) => unknown) =>
  Array.isArray(value) ? value.map(convert) : convert(value);

/** Preserve SQL null semantics in MongoDB, including nested relation creates. */
export function normalizeCreate(
  modelName: string,
  value: unknown,
  implicitFields: string[] = [],
): unknown {
  if (!object(value)) return value;
  const model = models.get(modelName);
  if (!model) return value;
  const data = { ...value };
  const connected = new Set([
    ...implicitFields,
    ...model.fields
      .filter((field) => field.kind === 'object' && data[field.name] !== undefined)
      .flatMap((field) => field.relationFromFields ?? []),
  ]);
  for (const field of model.fields) {
    if (
      field.kind !== 'object' &&
      !field.isRequired &&
      !field.hasDefaultValue &&
      data[field.name] === undefined &&
      !connected.has(field.name)
    )
      data[field.name] = null;
  }
  return normalizeNestedWrites(modelName, data);
}

export function normalizeNestedWrites(modelName: string, value: unknown): unknown {
  if (!object(value)) return value;
  const model = models.get(modelName);
  if (!model) return value;
  const data = { ...value };
  for (const field of model.fields.filter((field) => field.kind === 'object')) {
    const nested = data[field.name];
    if (!object(nested)) continue;
    const write = { ...nested };
    const implicit =
      models
        .get(field.type)
        ?.fields.filter(
          (back) =>
            back.kind === 'object' &&
            back.type === modelName &&
            back.relationName === field.relationName,
        )
        .flatMap((back) => back.relationFromFields) ?? [];
    if (write.create)
      write.create = map(write.create, (row) => normalizeCreate(field.type, row, implicit));
    if (object(write.createMany))
      write.createMany = {
        ...write.createMany,
        data: map(write.createMany.data, (row) => normalizeCreate(field.type, row, implicit)),
      };
    for (const operation of ['connectOrCreate', 'upsert'] as const) {
      if (write[operation])
        write[operation] = map(write[operation], (row) =>
          object(row)
            ? {
                ...row,
                create: normalizeCreate(field.type, row.create, implicit),
                ...(row.update ? { update: normalizeNestedWrites(field.type, row.update) } : {}),
              }
            : row,
        );
    }
    if (write.update)
      write.update = map(write.update, (row) =>
        object(row) && 'data' in row
          ? { ...row, data: normalizeNestedWrites(field.type, row.data) }
          : normalizeNestedWrites(field.type, row),
      );
    data[field.name] = write;
  }
  return data;
}
