import type { AuthenticatedUser } from '@/shared/auth/authenticated-user.js';
import { CurrentUser } from '@/shared/auth/current-user.decorator.js';
import {
  ApiDataResponse,
  ApiNoContentResponse,
  ApiStandardErrors,
} from '@/shared/http/response.decorators.js';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CartService } from './cart.service.js';
import { UuidVariantParam } from '@/shared/http/uuid-param.dto.js';
import { AddCartItemDto, CartDto, UpdateCartItemDto } from './dto/cart.dto.js';

@ApiTags('cart')
@Controller('cart')
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  @ApiOperation({ summary: 'The current cart with resolved prices' })
  @ApiDataResponse(CartDto, {
    description: 'Current cart, empty when nothing was added',
  })
  @ApiStandardErrors()
  read(@CurrentUser() user: AuthenticatedUser): Promise<CartDto> {
    return this.cart.getCart(user.id);
  }

  @Post('items')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Add a variant, or increase its quantity',
    description:
      'Adding a variant that is already in the cart increments it. Prices are always read live, so the cart never shows a stale amount.',
  })
  @ApiDataResponse(CartDto, { description: 'Cart after the change' })
  @ApiStandardErrors()
  add(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: AddCartItemDto,
  ): Promise<CartDto> {
    return this.cart.addItem(user.id, body);
  }

  @Patch('items/:variantId')
  @ApiOperation({ summary: 'Set the quantity of one line' })
  @ApiDataResponse(CartDto, { description: 'Cart after the change' })
  @ApiStandardErrors()
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: UuidVariantParam,
    @Body() body: UpdateCartItemDto,
  ): Promise<CartDto> {
    return this.cart.updateItem(user.id, params.variantId, body.quantity);
  }

  @Delete('items/:variantId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Remove one line',
    description:
      'Idempotent: removing a line that is already gone is still 204.',
  })
  @ApiNoContentResponse('Line removed, no body is sent')
  @ApiStandardErrors()
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: UuidVariantParam,
  ): Promise<void> {
    return this.cart.removeItem(user.id, params.variantId);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Empty the cart' })
  @ApiNoContentResponse('Cart emptied, no body is sent')
  @ApiStandardErrors()
  clear(@CurrentUser() user: AuthenticatedUser): Promise<void> {
    return this.cart.clear(user.id);
  }
}
