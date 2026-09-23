import { DatabaseModule } from '@/platform/database/database.module.js';
import { StorageModule } from '@/platform/storage/storage.module.js';
import { Module } from '@nestjs/common';
import { CategoriesController as AdminCategoriesController } from './admin/categories.controller.js';
import { ProductsController as AdminProductsController } from './admin/products.controller.js';
import { CatalogAdminService } from './admin/catalog.service.js';
import { CatalogService } from './catalog.service.js';
import { CategoriesController } from './categories.controller.js';
import { ProductsController } from './products.controller.js';

@Module({
  imports: [DatabaseModule, StorageModule],
  controllers: [
    AdminCategoriesController,
    AdminProductsController,
    CategoriesController,
    ProductsController,
  ],
  providers: [CatalogAdminService, CatalogService],
})
export class CatalogModule {}
