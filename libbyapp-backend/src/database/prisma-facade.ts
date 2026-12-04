/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
// A Prisma-ORM-6-shaped data facade backed by the Prisma 8 client from the
// Composer service declaration (db.client.orm.public.<Model>).
import { getDb } from './db';

// Relation names per model, from the data contract. `t` marks a to-one relation.
const RELATIONS: Record<string, Record<string, 'one' | 'many'>> = {
  User: { profile: 'one', preferences: 'one', sessions: 'many', author: 'one', creatorProfile: 'one', playlists: 'many', playlistFollows: 'many', libraryEntries: 'many', readingProgress: 'many', bookmarks: 'many', highlights: 'many', following: 'many', followers: 'many', authorFollows: 'many', reviews: 'many', reviewComments: 'many', reviewReactions: 'many', commentReactions: 'many', activities: 'many', organizationLinks: 'many', ownedClubs: 'many', clubMemberships: 'many', notifications: 'many', triggeredNotices: 'many', drafts: 'many', purchases: 'many', moderationReports: 'many', copyrightReports: 'many', auditEvents: 'many' },
  UserProfile: { user: 'one' },
  UserPreference: { user: 'one' },
  AuthSession: { user: 'one' },
  Author: { user: 'one', creatorProfile: 'one', publications: 'many', followers: 'many' },
  CreatorProfile: { user: 'one', author: 'one', drafts: 'many' },
  Language: { publications: 'many' },
  Publication: { language: 'one', authors: 'many', chapters: 'many', media: 'many', categories: 'many', tags: 'many', playlistItems: 'many', libraryEntries: 'many', readingProgress: 'many', bookmarks: 'many', highlights: 'many', reviews: 'many', activities: 'many', drafts: 'many', purchases: 'many', moderationReports: 'many', copyrightReports: 'many' },
  PublicationAuthor: { publication: 'one', author: 'one' },
  PublicationChapter: { publication: 'one', bookmarks: 'many', highlights: 'many', progress: 'many' },
  Category: { parent: 'one', children: 'many', publications: 'many' },
  Tag: { publications: 'many' },
  PublicationCategory: { publication: 'one', category: 'one' },
  PublicationTag: { publication: 'one', tag: 'one' },
  MediaAsset: { publication: 'one' },
  ReadingPlaylist: { owner: 'one', items: 'many', followers: 'many' },
  PlaylistItem: { playlist: 'one', publication: 'one' },
  PlaylistFollow: { user: 'one', playlist: 'one' },
  LibraryEntry: { user: 'one', publication: 'one' },
  ReadingProgress: { user: 'one', publication: 'one', currentChapter: 'one' },
  Bookmark: { user: 'one', publication: 'one', chapter: 'one' },
  Highlight: { user: 'one', publication: 'one', chapter: 'one' },
  UserFollow: { follower: 'one', following: 'one' },
  AuthorFollow: { user: 'one', author: 'one' },
  PublicationReview: { user: 'one', publication: 'one', comments: 'many', reactions: 'many' },
  ReviewComment: { review: 'one', user: 'one', reactions: 'many' },
  ReviewReaction: { user: 'one', review: 'one' },
  CommentReaction: { user: 'one', comment: 'one' },
  ReadingActivity: { user: 'one', publication: 'one' },
  Organization: { members: 'many', clubs: 'many' },
  OrganizationMember: { organization: 'one', user: 'one' },
  BookClub: { organization: 'one', owner: 'one', members: 'many' },
  BookClubMember: { club: 'one', user: 'one' },
  Notification: { recipient: 'one', actor: 'one' },
  CreatorDraft: { creatorProfile: 'one', user: 'one', publishedPublication: 'one' },
  Purchase: { user: 'one', publication: 'one', payment: 'one' },
  PaymentRecord: { purchase: 'one' },
  ModerationReport: { reporter: 'one', publication: 'one' },
  CopyrightReport: { reporter: 'one', publication: 'one' },
  AuditEvent: { actor: 'one' },
};

function like(term: string): string {
  return `%${String(term).replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Date);
}

function translateWhere(where: any): any {
  const { and } = require('@prisma/orm-postgres/orm-client');
  const parts: any[] = [];
  for (const [key, cond] of Object.entries(where ?? {})) {
    if (key === 'OR') parts.push(or_(...(cond as any[]).map(translateWhere)));
    else if (key === 'AND') parts.push(and(...(cond as any[]).map(translateWhere)));
    else if (key === 'NOT') parts.push(not_(translateWhere(cond as any)));
    else parts.push(fieldCondition(key, cond as any));
  }
  return parts.length === 1 ? parts[0] : and(...parts);
}

// Free combinators, imported lazily from the ORM client.
let combinators: any;
function combinatorsOf(): any {
  if (!combinators) combinators = require('@prisma/orm-postgres/orm-client');
  return combinators;
}
function or_(...args: any[]): any {
  return combinatorsOf().or(...args);
}
function not_(arg: any): any {
  return combinatorsOf().not(arg);
}

function fieldCondition(field: string, cond: any): any {
  return (row: any) => applyCondition(getField(row, field), cond);
}

// Reads a field through the row accessor, following to-one relations.
function getField(row: any, path: string): any {
  let value = row;
  for (const segment of path.split('.')) value = value[segment];
  return value;
}

function applyCondition(accessor: any, cond: any): any {
  if (cond === null) return accessor.isNull();
  if (isPlainObject(cond)) {
    const { some, none, every, contains, mode, equals, in: inList, not, gte, gt, lte, lt, ...rest } = cond as any;
    if (some !== undefined) return accessor.some((r: any) => translateWhere(some)(r));
    if (none !== undefined) return accessor.none((r: any) => translateWhere(none)(r));
    if (every !== undefined) return accessor.every((r: any) => translateWhere(every)(r));
    if (contains !== undefined) {
      const term = mode === 'insensitive' ? accessor.ilike(like(String(contains))) : accessor.like(like(String(contains)));
      return term;
    }
    if (inList !== undefined) return accessor.in(inList);
    if (not !== undefined) return combinatorsOf().not(applyCondition(accessor, not));
    if (equals !== undefined) return condValue(accessor, equals);
    if (gte !== undefined) return accessor.gte(gte);
    if (gt !== undefined) return accessor.gt(gt);
    if (lte !== undefined) return accessor.lte(lte);
    if (lt !== undefined) return accessor.lt(lt);
    // A nested to-one relation condition: { publication: { status: 'PUBLISHED' } }.
    return combinatorsOf().and(...Object.entries(rest).map(([k, v]) => applyCondition(accessor[k], v)));
  }
  return condValue(accessor, cond);
}

function condValue(accessor: any, value: any): any {
  return accessor.eq(value);
}

function translateOrderBy(orderBy: any): any {
  if (Array.isArray(orderBy)) return orderBy.map(translateOrderBy);
  if (isPlainObject(orderBy)) {
    return (row: any) => {
      const [key, direction] = Object.entries(orderBy)[0] as [string, any];
      if (isPlainObject(direction)) {
        const [subKey, subDir] = Object.entries(direction)[0] as [string, any];
        return getField(row, `${key}.${subKey}`)[subDir === 'desc' ? 'desc' : 'asc']();
      }
      return row[key][direction === 'desc' ? 'desc' : 'asc']();
    };
  }
  return undefined;
}

interface SelectNode {
  selects: string[];
  includes: { relation: string; node?: SelectNode; count?: boolean; combine?: { node?: SelectNode; count?: boolean } }[];
}

function buildSelectNode(model: string, config: Record<string, unknown>): SelectNode {
  const relations = RELATIONS[model] ?? {};
  const node: SelectNode = { selects: [], includes: [] };
  for (const [key, value] of Object.entries(config)) {
    if (key === '_count') {
      const select = (value as any)?.select ?? {};
      for (const counted of Object.keys(select)) {
        const existing = node.includes.find((i) => i.relation === counted);
        if (existing) existing.combine = { node: existing.node, count: true };
        else node.includes.push({ relation: counted, count: true });
      }
      continue;
    }
    if (value === true || value === undefined) {
      if (relations[key]) node.includes.push({ relation: key });
      else node.selects.push(key);
      continue;
    }
    if (isPlainObject(value)) {
      const relationModel = Object.keys(relations).includes(key)
        ? relationModelOf(model, key)
        : undefined;
      if (relationModel || relations[key]) {
        node.includes.push({ relation: key, node: buildSelectNode(relationModel ?? key, value as Record<string, unknown>) });
      } else {
        node.selects.push(key);
      }
    }
  }
  return node;
}

// Model name a relation of `model` points at, from the contract's FK shape.
function relationModelOf(model: string, relation: string): string {
  const tableOf: Record<string, string> = {
    profile: 'UserProfile', preferences: 'UserPreference', sessions: 'AuthSession', user: 'User',
    author: 'Author', creatorProfile: 'CreatorProfile', publications: 'PublicationAuthor', chapters: 'PublicationChapter',
    media: 'MediaAsset', categories: 'PublicationCategory', tags: 'PublicationTag', playlistItems: 'PlaylistItem',
    libraryEntries: 'LibraryEntry', readingProgress: 'ReadingProgress', bookmarks: 'Bookmark', highlights: 'Highlight',
    reviews: 'PublicationReview', activities: 'ReadingActivity', drafts: 'CreatorDraft', purchases: 'Purchase',
    moderationReports: 'ModerationReport', copyrightReports: 'CopyrightReport', followers: 'AuthorFollow',
    owner: 'User', items: 'PlaylistItem', currentChapter: 'PublicationChapter', follower: 'User', following: 'User',
    review: 'PublicationReview', comments: 'ReviewComment', reactions: 'ReviewReaction', comment: 'ReviewComment',
    recipient: 'User', actor: 'User', payment: 'PaymentRecord', parent: 'Category', children: 'Category',
    organization: 'Organization', members: 'OrganizationMember', clubs: 'BookClub', club: 'BookClub',
    playlist: 'ReadingPlaylist', reportedBy: 'User', reporter: 'User', auditEvents: 'AuditEvent',
    language: 'Language', publishedPublication: 'Publication', authorFollows: 'AuthorFollow',
    playlistFollows: 'PlaylistFollow', triggeredNotices: 'Notification', organizationLinks: 'OrganizationMember',
    ownedClubs: 'BookClub', clubMemberships: 'BookClubMember', notifications: 'Notification', followingUser: 'UserFollow',
  };
  return tableOf[relation] ?? relation;
}

function applySelect(collection: any, model: string, node: SelectNode): any {
  if (node.selects.length > 0) collection = collection.select(...node.selects);
  for (const inc of node.includes) {
    if (inc.combine) {
      collection = collection.include(inc.relation, (branch: any) =>
        branch.combine({
          rows: inc.combine!.node ? applySelect(branch, model, inc.combine!.node) : branch,
          total: inc.combine!.count ? branch.count() : undefined,
        } as any),
      );
    } else if (inc.count) {
      collection = collection.include(inc.relation, (branch: any) => branch.count());
    } else if (inc.node) {
      collection = collection.include(inc.relation, (branch: any) =>
        refineBranch(branch, relationModelOf(model, inc.relation), inc.node!),
      );
    } else {
      collection = collection.include(inc.relation);
    }
  }
  return collection;
}

// Applies one include branch's where/orderBy/include config (Prisma 6 shape).
function refineBranch(branch: any, model: string, config: any): any {
  const relations = RELATIONS[model] ?? {};
  let result = branch;
  const { where, orderBy, skip, take, select, include, ...rest } = config ?? {};
  const merged: Record<string, unknown> = { ...(select ?? {}), ...(include ?? {}), ...rest };
  if (where !== undefined) result = result.where(translateWhere(where));
  if (orderBy !== undefined) result = result.orderBy(translateOrderBy(orderBy));
  if (skip !== undefined) result = result.offset(skip);
  if (take !== undefined) result = result.limit(take);
  const node = buildSelectNode(model, merged);
  result = applySelect(result, model, node);
  return result;
}

// Reshapes Prisma 8 include results back to the Prisma 6 shapes the API returns.
function postProcess(rows: any, model: string, node: SelectNode): any {
  if (rows === null || rows === undefined) return rows;
  if (Array.isArray(rows)) return rows.map((row) => postProcessRow(row, model, node));
  return postProcessRow(rows, model, node);
}

function postProcessRow(row: any, model: string, node: SelectNode): any {
  if (!isPlainObject(row)) return row;
  const counts: Record<string, unknown> = {};
  for (const inc of node.includes) {
    const value = row[inc.relation];
    if (inc.combine) {
      const combined = value as any;
      counts[inc.relation] = combined?.total;
      row[inc.relation] = combined?.rows;
      if (inc.combine.node) row[inc.relation] = postProcess(row[inc.relation], relationModelOf(model, inc.relation), inc.combine.node);
      continue;
    }
    if (inc.count) {
      counts[inc.relation] = value;
      delete row[inc.relation];
      continue;
    }
    if (inc.node) {
      row[inc.relation] = postProcess(value, relationModelOf(model, inc.relation), inc.node);
    }
  }
  if (Object.keys(counts).length > 0) row._count = { ...counts, ...(isPlainObject(row._count) ? row._count : {}) };
  return row;
}

function translateCreateData(model: string, data: any): any {
  const relations = RELATIONS[model] ?? {};
  const out: any = {};
  for (const [key, value] of Object.entries(data ?? {})) {
    if (isPlainObject(value) && relations[key] && typeof (value as any).create !== 'undefined') {
      const nested = (value as any).create;
      if (isPlainObject(nested) && Object.keys(nested).length === 1 && 'upsert' in (nested as any)) {
        // Nested upsert: unsupported shape, keep as-is and let the runtime refuse loudly.
        out[key] = (m: any) => m.create([translateCreateData(relationModelOf(model, key), (nested as any).upsert.create)]);
        continue;
      }
      out[key] = (m: any) =>
        relations[key] === 'many'
          ? m.create([translateCreateData(relationModelOf(model, key), nested)])
          : m.create(translateCreateData(relationModelOf(model, key), nested));
      continue;
    }
    out[key] = value;
  }
  return out;
}

function uniqueCriterion(where: any): any {
  const out: any = {};
  for (const [key, value] of Object.entries(where ?? {})) {
    if (key.includes('_') && isPlainObject(value)) Object.assign(out, value);
    else out[key] = value;
  }
  return out;
}

function toP2002(error: unknown): unknown {
  const err = error as { code?: string; message?: string; cause?: { code?: string } };
  if (err?.code === 'P2002') return err;
  if (err?.cause?.code === 'P2002') return err.cause;
  const text = `${err?.message ?? ''}`;
  if (text.includes('duplicate key value') || text.includes('unique constraint')) {
    return Object.assign(new Error(text), { code: 'P2002' });
  }
  return error;
}

export class ModelFacade {
  private readonly model: string;
  constructor(model: string) {
    this.model = model;
  }
  private collection(): any {
    return getDb().client.orm.public[this.model];
  }
  findMany(args: any = {}): any {
    const node = buildSelectNode(this.model, { ...(args.select ?? {}), ...(args.include ?? {}) });
    let c = this.collection();
    if (args.where !== undefined) c = c.where(translateWhere(args.where));
    if (args.orderBy !== undefined) c = c.orderBy(translateOrderBy(args.orderBy));
    if (args.skip !== undefined) c = c.offset(args.skip);
    if (args.take !== undefined) c = c.limit(args.take);
    c = applySelect(c, this.model, node);
    return Promise.resolve(c.all()).then((rows) => postProcess(rows, this.model, node));
  }
  findFirst(args: any = {}): any {
    const node = buildSelectNode(this.model, { ...(args.select ?? {}), ...(args.include ?? {}) });
    let c = this.collection();
    if (args.where !== undefined) c = c.where(translateWhere(args.where));
    c = applySelect(c, this.model, node);
    return Promise.resolve(c.first()).then((row) => postProcess(row, this.model, node));
  }
  findUnique(args: any = {}): any {
    const where = args.where ?? {};
    const node = buildSelectNode(this.model, { ...(args.select ?? {}), ...(args.include ?? {}) });
    let c = applySelect(this.collection(), this.model, node);
    const criterion = uniqueCriterion(where);
    const keys = Object.keys(criterion);
    if (keys.length === 1 && keys[0] === 'id') return Promise.resolve(c.first({ id: criterion.id })).then((row) => postProcess(row, this.model, node));
    return Promise.resolve(c.where(translateWhere(criterion)).first()).then((row) => postProcess(row, this.model, node));
  }
  async count(args: any = {}): Promise<number> {
    let c = this.collection();
    if (args?.where !== undefined) c = c.where(translateWhere(args.where));
    const result = await c.aggregate((a: any) => ({ total: a.count() }));
    return result.total;
  }
  async create(args: any): Promise<any> {
    const hasShape = args.select !== undefined || args.include !== undefined;
    let row: any;
    try {
      row = await this.collection().create(translateCreateData(this.model, args.data));
    } catch (error) {
      throw toP2002(error);
    }
    if (hasShape) return this.refetch(row.id, args);
    return row;
  }
  async createMany(args: any): Promise<{ count: number }> {
    let count = 0;
    for (const data of args?.data ?? []) {
      try {
        await this.collection().create(translateCreateData(this.model, data));
        count += 1;
      } catch (error) {
        if (args?.skipDuplicates && (toP2002(error) as any)?.['code'] === 'P2002') continue;
        throw error;
      }
    }
    return { count };
  }
  async update(args: any): Promise<any> {
    const hasShape = args.select !== undefined || args.include !== undefined;
    let row: any;
    try {
      row = await this.collection().where(translateWhere(uniqueCriterion(args.where))).update(args.data);
    } catch (error) {
      throw toP2002(error);
    }
    if (row && hasShape) return this.refetch(row.id, args);
    return row;
  }
  async updateMany(args: any): Promise<{ count: number }> {
    const count = await this.collection().where(translateWhere(args.where)).updateAndCount(args.data);
    return { count };
  }
  async deleteMany(args: any = {}): Promise<{ count: number }> {
    let c = this.collection();
    if (args?.where !== undefined) c = c.where(translateWhere(args.where));
    const count = await c.deleteAndCount();
    return { count };
  }
  async upsert(args: any): Promise<any> {
    const hasShape = args.select !== undefined || args.include !== undefined;
    let row: any;
    try {
      row = await this.collection().upsert({
        create: translateCreateData(this.model, args.create),
        update: args.update ?? {},
        conflictOn: uniqueCriterion(args.where),
      });
    } catch (error) {
      throw toP2002(error);
    }
    if (hasShape) return this.refetch(row.id, args);
    return row;
  }
  async aggregate(args: any): Promise<any> {
    let c = this.collection();
    if (args?.where !== undefined) c = c.where(translateWhere(args.where));
    const spec: any = {};
    if (args?._max) for (const field of Object.keys(args._max)) spec[field] = (a: any) => a.max(field);
    if (args?._min) for (const field of Object.keys(args._min)) spec[field] = (a: any) => a.min(field);
    const result = await c.aggregate((a: any) => {
      const out: any = {};
      for (const [field, build] of Object.entries(spec)) out[field] = (build as any)(a);
      return out;
    });
    const out: any = { _max: {}, _min: {} };
    for (const [field, value] of Object.entries(result)) {
      if (args?._max?.[field] !== undefined) out._max[field] = value;
      if (args?._min?.[field] !== undefined) out._min[field] = value;
    }
    return out;
  }
  private refetch(id: string, args: any): any {
    const node = buildSelectNode(this.model, { ...(args.select ?? {}), ...(args.include ?? {}) });
    let c = applySelect(this.collection(), this.model, node);
    return Promise.resolve(c.first({ id })).then((row: any) => postProcess(row, this.model, node));
  }
}

export function createFacade(db: any): Record<string, ModelFacade> & { $transaction: any; $queryRaw: any; $disconnect: any } {
  const facade: any = {
    $transaction: (tasks: any[]) => Promise.all(tasks),
    $queryRaw: (strings: TemplateStringsArray, ...values: unknown[]) => getRawDb().query(getRawDb().raw.sql(strings, ...values)),
    $disconnect: async () => {
      const client = getRawDb().client;
      if (client && typeof client.$disconnect === 'function') await client.$disconnect();
    },
  };
  for (const [name, kind] of Object.entries({
    user: 'User', authSession: 'AuthSession', publication: 'Publication', publicationChapter: 'PublicationChapter',
    publicationAuthor: 'PublicationAuthor', publicationCategory: 'PublicationCategory', publicationTag: 'PublicationTag',
    mediaAsset: 'MediaAsset', author: 'Author', category: 'Category', tag: 'Tag', language: 'Language',
    readingPlaylist: 'ReadingPlaylist', playlistItem: 'PlaylistItem', playlistFollow: 'PlaylistFollow',
    libraryEntry: 'LibraryEntry', readingProgress: 'ReadingProgress', userProfile: 'UserProfile',
    userPreference: 'UserPreference', userFollow: 'UserFollow', readingActivity: 'ReadingActivity',
  })) {
    facade[name] = new ModelFacade(kind as string);
  }
  void db;
  return facade;
}

// The db binding is read lazily through the same memo as getDb().
function getRawDb(): any {
  return getDb();
}
