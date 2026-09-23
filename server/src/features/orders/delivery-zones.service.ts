import type { Database } from '@/platform/database/database.tokens.js';
import { DATABASE } from '@/platform/database/database.tokens.js';
import { isUniqueViolation } from '@/platform/database/postgres.errors.js';
import { deliveryZones } from '@/platform/database/schema/delivery-zones.js';
import { ApiException } from '@/shared/http/exception.js';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq } from 'drizzle-orm';
import type {
  CreateDeliveryZoneDto,
  DeliveryZoneDto,
  UpdateDeliveryZoneDto,
} from './dto/delivery-zone.dto.js';

@Injectable()
export class DeliveryZonesService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  listActive(): Promise<DeliveryZoneDto[]> {
    return this.db
      .select({
        id: deliveryZones.id,
        name: deliveryZones.name,
        fee: deliveryZones.fee,
        isActive: deliveryZones.isActive,
        sortOrder: deliveryZones.sortOrder,
      })
      .from(deliveryZones)
      .where(eq(deliveryZones.isActive, true))
      .orderBy(asc(deliveryZones.sortOrder), asc(deliveryZones.name));
  }

  listAll(): Promise<DeliveryZoneDto[]> {
    return this.db
      .select({
        id: deliveryZones.id,
        name: deliveryZones.name,
        fee: deliveryZones.fee,
        isActive: deliveryZones.isActive,
        sortOrder: deliveryZones.sortOrder,
      })
      .from(deliveryZones)
      .orderBy(asc(deliveryZones.sortOrder), asc(deliveryZones.name));
  }

  async create(input: CreateDeliveryZoneDto): Promise<DeliveryZoneDto> {
    try {
      const [created] = await this.db
        .insert(deliveryZones)
        .values({
          name: input.name,
          fee: input.fee,
          isActive: input.isActive ?? true,
          sortOrder: input.sortOrder ?? 0,
        })
        .returning({
          id: deliveryZones.id,
          name: deliveryZones.name,
          fee: deliveryZones.fee,
          isActive: deliveryZones.isActive,
          sortOrder: deliveryZones.sortOrder,
        });

      if (!created) {
        throw new Error('insert into delivery_zones returned no row');
      }

      return created;
    } catch (error) {
      throw isUniqueViolation(error)
        ? ApiException.conflict('A delivery zone with that name already exists')
        : error;
    }
  }

  async update(
    id: string,
    input: UpdateDeliveryZoneDto,
  ): Promise<DeliveryZoneDto> {
    let updated: DeliveryZoneDto | undefined;

    try {
      [updated] = await this.db
        .update(deliveryZones)
        .set({
          ...(input.name === undefined ? {} : { name: input.name }),
          ...(input.fee === undefined ? {} : { fee: input.fee }),
          ...(input.isActive === undefined ? {} : { isActive: input.isActive }),
          ...(input.sortOrder === undefined
            ? {}
            : { sortOrder: input.sortOrder }),
          updatedAt: new Date(),
        })
        .where(eq(deliveryZones.id, id))
        .returning({
          id: deliveryZones.id,
          name: deliveryZones.name,
          fee: deliveryZones.fee,
          isActive: deliveryZones.isActive,
          sortOrder: deliveryZones.sortOrder,
        });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw ApiException.conflict(
          'A delivery zone with that name already exists',
        );
      }

      throw error;
    }

    if (!updated) {
      throw ApiException.notFound(`No delivery zone with the id ${id}`);
    }

    return updated;
  }

  /**
   * Orders keep the zone name and fee they were placed with, so deleting a zone
   * never rewrites history: the foreign key is `set null` and the snapshot stays.
   */
  async remove(id: string): Promise<void> {
    const deleted = await this.db
      .delete(deliveryZones)
      .where(eq(deliveryZones.id, id))
      .returning({ id: deliveryZones.id });

    if (deleted.length === 0) {
      throw ApiException.notFound(`No delivery zone with the id ${id}`);
    }
  }

  /** Active only: checkout must not price a zone that was switched off. */
  async findActive(id: string): Promise<DeliveryZoneDto | undefined> {
    const [zone] = await this.db
      .select({
        id: deliveryZones.id,
        name: deliveryZones.name,
        fee: deliveryZones.fee,
        isActive: deliveryZones.isActive,
        sortOrder: deliveryZones.sortOrder,
      })
      .from(deliveryZones)
      .where(and(eq(deliveryZones.id, id), eq(deliveryZones.isActive, true)))
      .limit(1);

    return zone;
  }
}
