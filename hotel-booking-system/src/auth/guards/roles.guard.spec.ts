import { Reflector } from '@nestjs/core';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import { user_type } from '@prisma/client';
import { Roles } from './roles.decorator';
import { RolesGuard } from './roles.guard';

class TestController {
  @Roles(user_type.Admin)
  adminOnly() {}

  @Roles(user_type.Admin, user_type.Regular)
  multipleRoles() {}

  @Roles()
  noAllowedRoles() {}

  unrestricted() {}
}

describe('RolesGuard', () => {
  const guard = new RolesGuard(new Reflector());

  function canActivate(
    handler: () => void,
    user?: { role?: user_type | null },
  ): boolean {
    const context = new ExecutionContextHost([{ user }], TestController, handler);
    return guard.canActivate(context);
  }

  it('allows an Admin user on an Admin-only route', () => {
    expect(
      canActivate(TestController.prototype.adminOnly, { role: user_type.Admin }),
    ).toBe(true);
  });

  it.each([user_type.Regular, user_type.Guest])(
    'denies a %s user on an Admin-only route',
    (role) => {
      expect(canActivate(TestController.prototype.adminOnly, { role })).toBe(
        false,
      );
    },
  );

  it.each([undefined, {}, { role: null }])(
    'denies a user without a role (%j) without throwing',
    (user) => {
      expect(canActivate(TestController.prototype.adminOnly, user)).toBe(false);
    },
  );

  it.each([user_type.Admin, user_type.Regular])(
    'allows %s when multiple roles are accepted',
    (role) => {
      expect(canActivate(TestController.prototype.multipleRoles, { role })).toBe(
        true,
      );
    },
  );

  it('allows a route without role restrictions when no user is present', () => {
    expect(canActivate(TestController.prototype.unrestricted)).toBe(true);
  });

  it('denies access when an explicit role list is empty', () => {
    expect(
      canActivate(TestController.prototype.noAllowedRoles, {
        role: user_type.Admin,
      }),
    ).toBe(false);
  });
});
