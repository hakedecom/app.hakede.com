import { relations } from 'drizzle-orm/relations';
import { businesses, businessMembers, users } from './schema';

export const businessMembersRelations = relations(businessMembers, ({ one }) => ({
  business: one(businesses, {
    fields: [businessMembers.businessId],
    references: [businesses.id]
  }),
  user: one(users, {
    fields: [businessMembers.userId],
    references: [users.id]
  })
}));

export const businessesRelations = relations(businesses, ({ many }) => ({
  businessMembers: many(businessMembers)
}));

export const usersRelations = relations(users, ({ many }) => ({
  businessMembers: many(businessMembers)
}));
