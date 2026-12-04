import { Injectable, OnModuleDestroy } from '@nestjs/common';

type AnyRecord = Record<string, any>;

// Loaded lazily so unit tests (which always mock this service) never boot the
// Composer runtime: the real client comes from the service declaration.
let loadedOrm: any;
let and: any, or: any, not: any;

async function loadRuntime(): Promise<void> {
  if (loadedOrm) return;
  const combinatorModule = await import('@prisma/orm-postgres/orm-client');
  and = combinatorModule.and;
  or = combinatorModule.or;
  not = combinatorModule.not;
  const serviceModule = await import('../service.mjs');
  const { db } = (serviceModule.default as any).load() as any;
  loadedOrm = db.client.orm.public;
}

const OPERATORS = new Set([
  'contains', 'mode', 'in', 'notIn', 'lt', 'lte', 'gt', 'gte',
  'not', 'isNull', 'isNotNull', 'startsWith', 'endsWith',
]);

const escapeLike = (text: string): string =>
  text.replace(/[\\%_]/g, (c) => '\\' + c);

/** Translates a Prisma 6-style `where` object into a Prisma 8 row predicate. */
function wherePredicate(where: AnyRecord | undefined): ((row: any) => any) | undefined {
  if (!where) return undefined;
  const parts: any[] = [];
  for (const [key, value] of Object.entries(where)) {
    if (key === 'OR') {
      parts.push((row: any) =>
        or(...(value as AnyRecord[]).map((sub) => wherePredicate(sub)!(row))),
      );
    } else if (key === 'AND') {
      parts.push((row: any) =>
        and(...(value as AnyRecord[]).map((sub) => wherePredicate(sub)!(row))),
      );
    } else if (key === 'NOT') {
      const sub = wherePredicate(value as AnyRecord)!;
      parts.push((row: any) => not(sub(row)));
    } else if (
      value !== null &&
      typeof value === 'object' &&
      'some' in (value as AnyRecord)
    ) {
      const sub = wherePredicate((value as AnyRecord).some);
      parts.push((row: any) => row[key].some(sub ?? (() => true)));
    } else if (value !== null && typeof value === 'object' && 'none' in (value as AnyRecord)) {
      const sub = wherePredicate((value as AnyRecord).none);
      parts.push((row: any) => row[key].none(sub ?? (() => true)));
    } else if (value !== null && typeof value === 'object' && 'every' in (value as AnyRecord)) {
      const sub = wherePredicate((value as AnyRecord).every);
      parts.push((row: any) => row[key].every(sub ?? (() => true)));
    } else if (
      value !== null &&
      typeof value === 'object' &&
      !Object.keys(value).some((k) => OPERATORS.has(k))
    ) {
      // A nested to-one relation filter.
      const sub = wherePredicate(value as AnyRecord)!;
      parts.push((row: any) => sub(row[key]));
    } else if (value !== null && typeof value === 'object') {
      const spec = value as AnyRecord;
      parts.push((row: any) => {
        if ('contains' in spec) {
          const pattern = `%${escapeLike(String(spec.contains))}%`;
          return spec.mode === 'insensitive'
            ? row[key].ilike(pattern)
            : row[key].like(pattern);
        }
        if ('isNull' in spec) return spec.isNull ? row[key].isNull() : row[key].isNotNull();
        if ('in' in spec) return row[key].in(spec.in);
        if ('notIn' in spec) return not(row[key].in(spec.notIn));
        if ('lt' in spec) return row[key].lt(spec.lt);
        if ('lte' in spec) return row[key].lte(spec.lte);
        if ('gt' in spec) return row[key].gt(spec.gt);
        if ('gte' in spec) return row[key].gte(spec.gte);
        if ('not' in spec) return row[key].neq(spec.not);
        return row[key].eq(value);
      });
    } else {
      parts.push((row: any) => row[key].eq(value));
    }
  }
  if (parts.length === 1) return parts[0];
  return (row: any) => and(...parts.map((p) => p(row)));
}

/** Translates a Prisma 6-style `orderBy` into Prisma 8 order lambdas. */
function orderByLambdas(orderBy: any): ((row: any) => any)[] {
  if (!orderBy) return [];
  const list = Array.isArray(orderBy) ? orderBy : [orderBy];
  return list.map((entry: AnyRecord) => {
    const [key, value] = Object.entries(entry)[0]!;
    if (typeof value === 'string') {
      return (row: any) => row[key][value]();
    }
    // Nested to-one order, e.g. { category: { name: 'asc' } }.
    const inner = orderByLambdas(value)[0]!;
    return (row: any) => inner(row[key]);
  });
}

/** Applies a Prisma 6-style select/include tree to a Prisma 8 collection. */
function applyProjection(chain: any, args: AnyRecord): any {
  let result = chain;
  const counts: string[] = Object.keys(args.include?._count?.select ?? args.select?._count?.select ?? {});
  const relationConfigs = (relationKey: string) => {
    const inSelect = args.select?.[relationKey];
    const inInclude = args.include?.[relationKey];
    return inSelect ?? inInclude;
  };

  if (args.select) {
    const scalars = Object.entries(args.select)
      .filter(([k, v]) => v === true && k !== '_count')
      .map(([k]) => k);
    if (scalars.length > 0) result = result.select(...scalars);
  }
  const relations = new Set([
    ...Object.keys(args.include ?? {}).filter((k) => k !== '_count'),
    ...(args.select
      ? Object.entries(args.select)
          .filter(([k, v]) => k !== '_count' && v !== true)
          .map(([k]) => k)
      : []),
  ]);

  const branch = (b: any, cfg: any): any => {
    let branchChain = b;
    const predicate = wherePredicate(cfg.where);
    if (predicate) branchChain = branchChain.where(predicate);
    const orders = orderByLambdas(cfg.orderBy);
    if (orders.length > 0) branchChain = branchChain.orderBy(orders.length === 1 ? orders[0] : orders);
    if (typeof cfg.take === 'number') branchChain = branchChain.limit(cfg.take);
    if (typeof cfg.skip === 'number') branchChain = branchChain.offset(cfg.skip);
    if (cfg.select || cfg.include) branchChain = applyProjection(branchChain, cfg);
    return branchChain;
  };

  for (const relation of relations) {
    const cfg = relationConfigs(relation);
    if (counts.includes(relation)) {
      // The relation is both listed and counted: fetch both views at once.
      result = result.include(relation, (b: any) =>
        b.combine({ __rows: branch(b, cfg ?? {}), __count: b.count() }),
      );
    } else {
      result = result.include(relation, (b: any) => (cfg === true ? b : branch(b, cfg)));
    }
  }
  for (const counter of counts) {
    if (!relations.has(counter)) {
      result = result.include(counter, (b: any) => b.count());
    }
  }
  return result;
}

/** Restores Prisma 6 result shapes: `_count` views, combined relation views. */
function reshapeRow(row: any, args: AnyRecord): any {
  if (row === null || typeof row !== 'object') return row;
  const counts = Object.keys(args.include?._count?.select ?? args.select?._count?.select ?? {});
  const relations = new Set([
    ...Object.keys(args.include ?? {}).filter((k) => k !== '_count'),
    ...(args.select ? Object.keys(args.select).filter((k) => k !== '_count') : []),
  ]);
  if (counts.length > 0) row._count = { ...row._count };
  for (const counter of counts) {
    const value = row[counter];
    if (relations.has(counter)) {
      row[counter] = value.__rows;
      row._count[counter] = value.__count;
    } else {
      row._count[counter] = value;
      delete row[counter];
    }
  }
  if (counts.length === 0) delete row._count;
  return row;
}

/** A Prisma 6-style delegate implemented over a Prisma 8 collection. */
class ModelDelegate {
  constructor(
    private readonly model: string,
    private readonly getCollection: () => Promise<any>,
  ) {}

  private async prepared(args: AnyRecord): Promise<{ chain: any; args: AnyRecord }> {
    const collection = (await this.getCollection())[this.model];
    const predicate = wherePredicate(args.where);
    let chain = predicate ? collection.where(predicate) : collection;
    if (typeof args.take === 'number') chain = chain.limit(args.take);
    if (typeof args.skip === 'number') chain = chain.offset(args.skip);
    const orders = orderByLambdas(args.orderBy);
    if (orders.length > 0) chain = chain.orderBy(orders.length === 1 ? orders[0] : orders);
    if (args.select || args.include) chain = applyProjection(chain, args);
    return { chain, args };
  }

  private static count(value: any): number {
    if (typeof value === 'number') return value;
    return value?.count ?? value?.affectedRows ?? 0;
  }

  async findUnique(args: AnyRecord) {
    const { chain, args: a } = await this.prepared(args);
    return reshapeRow(await chain.first(), a);
  }

  async findFirst(args: AnyRecord) {
    return this.findUnique(args);
  }

  async findMany(args: AnyRecord) {
    const { chain, args: a } = await this.prepared(args);
    const rows = await chain.all();
    return rows.map((row: any) => reshapeRow(row, a));
  }

  /** Splits compound unique keys (`userId_publicationId`) into field equality. */
  private static uniqueFields(where: AnyRecord): AnyRecord {
    const flat: AnyRecord = {};
    for (const [key, value] of Object.entries(where)) {
      if (key.includes('_') && value !== null && typeof value === 'object') {
        Object.assign(flat, value);
      } else {
        flat[key] = value;
      }
    }
    return flat;
  }

  private async createRelated(model: string, data: AnyRecord, parentId: string) {
    const pending: [string, AnyRecord][] = [];
    for (const [key, value] of Object.entries(data)) {
      if (value !== null && typeof value === 'object' && 'create' in (value as AnyRecord)) {
        pending.push([key, (value as AnyRecord).create as AnyRecord]);
        delete data[key];
      }
    }
    for (const [relation, payload] of pending) {
      const child = relation.charAt(0).toUpperCase() + relation.slice(1);
      const fk = model.charAt(0).toLowerCase() + model.slice(1) + 'Id';
      await (await this.getCollection())[child].create({ ...payload, [fk]: parentId });
    }
  }

  async create(args: AnyRecord) {
    const data = { ...args.data };
    const { chain } = await this.prepared({});
    const row = await chain.create(data);
    await this.createRelated(this.model, data, row.id);
    return reshapeRow(row, args);
  }

  async update(args: AnyRecord) {
    const { chain } = await this.prepared({ where: args.where });
    return chain.update(args.data);
  }

  async updateMany(args: AnyRecord) {
    const { chain } = await this.prepared({ where: args.where });
    return { count: ModelDelegate.count(await chain.updateAll(args.data)) };
  }

  async deleteMany(args: AnyRecord) {
    const { chain } = await this.prepared({ where: args.where });
    return { count: ModelDelegate.count(await chain.deleteAndCount()) };
  }

  async count(args: AnyRecord) {
    const { chain } = await this.prepared({ where: args.where });
    const result = await chain.aggregate((a: any) => ({ n: a.count() }));
    return result.n;
  }

  async aggregate(args: AnyRecord) {
    const { chain } = await this.prepared({ where: args.where });
    const [op, fields] = Object.entries(args).find(([k]) => k.startsWith('_')) ?? ['_max', {}];
    const method = { _max: 'max', _min: 'min', _sum: 'sum', _avg: 'avg' }[op] ?? 'max';
    const result = await chain.aggregate((a: any) => {
      const projected: AnyRecord = {};
      for (const field of Object.keys(fields)) {
        projected[field] = a[method](field);
      }
      return projected;
    });
    return { [op]: result };
  }

  async upsert(args: AnyRecord) {
    const uniqueFields = ModelDelegate.uniqueFields(args.where);
    const collection = (await this.getCollection())[this.model];
    const existing = await collection.where(uniqueFields).first();
    if (existing) {
      const { chain } = await this.prepared({ where: uniqueFields });
      await chain.update(args.update);
      const includeArgs = args.include ?? args.select;
      if (includeArgs) {
        return this.findUnique({
          where: uniqueFields,
          ...(args.include ? { include: args.include } : { select: args.select }),
        });
      }
      return collection.where(uniqueFields).first();
    }
    return this.create({ data: args.create, include: args.include, select: args.select });
  }
}

const MODEL_ACCESSORS = [
  'user', 'userProfile', 'userPreference', 'userFollow', 'authSession',
  'author', 'creatorProfile', 'language', 'publication', 'publicationAuthor',
  'publicationChapter', 'category', 'tag', 'publicationCategory', 'publicationTag',
  'mediaAsset', 'readingPlaylist', 'playlistItem', 'playlistFollow',
  'libraryEntry', 'readingProgress', 'bookmark', 'highlight', 'authorFollow',
  'publicationReview', 'reviewComment', 'reviewReaction', 'commentReaction',
  'readingActivity', 'organization', 'organizationMember', 'bookClub',
  'bookClubMember', 'notification', 'creatorDraft', 'purchase', 'paymentRecord',
  'moderationReport', 'copyrightReport', 'auditEvent',
];

@Injectable()
export class PrismaService implements OnModuleDestroy {
  [key: string]: any;
  private readonly delegates = new Map<string, ModelDelegate>();

  constructor() {
    return new Proxy(this, {
      get(target: any, property: string | symbol) {
        if (property in target) return (target as any)[property];
        if (typeof property === 'string' && MODEL_ACCESSORS.includes(property)) {
          let delegate = target.delegates.get(property);
          if (!delegate) {
            delegate = new ModelDelegate(
              property.charAt(0).toUpperCase() + property.slice(1),
              async () => {
                await loadRuntime();
                return loadedOrm;
              },
            );
            target.delegates.set(property, delegate);
          }
          return delegate;
        }
        return undefined;
      },
    });
  }

  async $transaction(operations: Promise<any>[]): Promise<any> {
    const results: any[] = [];
    for (const operation of operations) {
      results.push(await operation);
    }
    return results;
  }

  async $queryRaw(strings: TemplateStringsArray, ...values: unknown[]): Promise<any> {
    await loadRuntime();
    const client: any = (await import('../service.mjs')).default.load().db.client;
    const raw: any = client.raw;
    return client.query(raw.sql(strings, ...values));
  }

  async onModuleDestroy(): Promise<void> {
    // The service owns the pool; nothing to close here.
  }
}
