import { applyDecorators, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard';
import { Roles } from './roles.decorator';
import { RolesGuard } from './roles.guard';

/** Shorthand for admin-only controllers: signed in AND role ADMIN. */
export const AdminOnly = () => applyDecorators(Roles('ADMIN'), UseGuards(JwtAuthGuard, RolesGuard));
