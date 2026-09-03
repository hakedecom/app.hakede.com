import {
  pgTable,
  uniqueIndex,
  uuid,
  varchar,
  timestamp,
  foreignKey,
  text,
  integer
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const businesses = pgTable(
  'businesses',
  {
    id: uuid().defaultRandom().primaryKey().notNull(),
    clerkId: varchar('clerk_id', { length: 255 }).notNull(),
    businessType: varchar('business_type', { length: 32 }),
    websiteUrl: text('website_url'),
    productCategory: varchar('product_category', { length: 255 }),
    countryCode: varchar('country_code', { length: 2 }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull()
  },
  (table) => [
    uniqueIndex('businesses_clerk_id_idx').using(
      'btree',
      table.clerkId.asc().nullsLast().op('text_ops')
    )
  ]
);

export const businessMembers = pgTable(
  'business_members',
  {
    id: uuid().defaultRandom().primaryKey().notNull(),
    businessId: uuid('business_id').notNull(),
    userId: uuid('user_id').notNull(),
    role: text().default('member').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull()
  },
  (table) => [
    uniqueIndex('business_members_business_user_idx').using(
      'btree',
      table.businessId.asc().nullsLast().op('uuid_ops'),
      table.userId.asc().nullsLast().op('uuid_ops')
    ),
    foreignKey({
      columns: [table.businessId],
      foreignColumns: [businesses.id],
      name: 'business_members_business_id_businesses_id_fk'
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'business_members_user_id_users_id_fk'
    }).onDelete('cascade')
  ]
);

export const users = pgTable(
  'users',
  {
    id: uuid().defaultRandom().primaryKey().notNull(),
    clerkId: varchar('clerk_id', { length: 255 }).notNull(),
    verifiedPhase: integer('verified_phase').default(0).notNull(),
    referralSource: varchar('referral_source', { length: 255 }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull()
  },
  (table) => [
    uniqueIndex('users_clerk_id_idx').using('btree', table.clerkId.asc().nullsLast().op('text_ops'))
  ]
);
