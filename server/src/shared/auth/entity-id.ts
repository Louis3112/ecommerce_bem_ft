/**
 * Branded IDs. A bare `string` lets an order id flow where a user id belongs
 * and the compiler stays silent; these brands make that a type error.
 * Adopted where IDs cross domains (orders, checkout, sweep); auth, cart and
 * users keep bare strings inside their own boundary. Controllers everywhere
 * keep `string`: validation stays at the edge, branding starts at entry.
 */

export type UserId = string & { readonly __brand: 'UserId' };
export type OrderId = string & { readonly __brand: 'OrderId' };

export function toUserId(id: string): UserId {
  return id as UserId;
}

export function toOrderId(id: string): OrderId {
  return id as OrderId;
}
