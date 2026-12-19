import fs from 'node:fs';

export interface Snapshot {
  tables: Record<string, Record<string, unknown>[]>;
  fieldTypes: Record<string, Record<string, number>>;
}
export function readSnapshot(file: string) {
  return JSON.parse(fs.readFileSync(file, 'utf8')) as Snapshot;
}
export function documents(snapshot: Snapshot, name: string) {
  const id =
    name === 'SignupTimeSlot'
      ? 'code'
      : name === 'SignupEmailOtp'
        ? 'email'
        : name === 'PushDevice'
          ? 'token'
          : name === 'RevokedSession'
            ? 'tokenHash'
            : name === 'FamilyPickupCard'
              ? 'number'
              : 'id';
  return snapshot.tables[name]!.map((row) => {
    const doc = { ...row };
    for (const [field, type] of Object.entries(snapshot.fieldTypes[name]!)) {
      const value = doc[field];
      if (value === null || value === undefined) continue;
      if (type === 1082) doc[field] = new Date(String(value).slice(0, 10) + 'T00:00:00.000Z');
      else if (type === 1114)
        doc[field] = new Date(
          String(value).replace(' ', 'T') + (/[zZ]$/.test(String(value)) ? '' : 'Z'),
        );
      else if (type === 1184) doc[field] = new Date(String(value));
    }
    doc._id =
      name === 'ParentLink'
        ? `${row.parentId}:${row.childId}`
        : name === 'TaskCompletion'
          ? `${row.taskId}:${row.studentId}`
          : row[id];
    delete doc[id];
    if (name === 'ParentLink') doc.revision = 0;
    if (doc._id === undefined) throw new Error('Missing document identity in ' + name);
    return doc;
  });
}
