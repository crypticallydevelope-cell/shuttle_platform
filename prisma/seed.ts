import { PrismaClient, Role, SubscriptionPlan, SubscriptionStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('Passw0rd!', 12);

  // Platform Owner (organizationId = null → spans all tenants)
  await prisma.user.upsert({
    where: { email: 'owner@shuttleplatform.com' },
    update: {},
    create: {
      email: 'owner@shuttleplatform.com',
      passwordHash,
      firstName: 'Platform',
      lastName: 'Owner',
      role: Role.PLATFORM_OWNER,
    },
  });

  // Demo tenant organization
  const org = await prisma.organization.upsert({
    where: { slug: 'demo-hotel' },
    update: {},
    create: {
      name: 'Demo Grand Hotel',
      slug: 'demo-hotel',
      country: 'Pakistan',
      city: 'Karachi',
      timezone: 'Asia/Karachi',
      currency: 'PKR',
      contactEmail: 'admin@demo-hotel.com',
      subscription: {
        create: {
          plan: SubscriptionPlan.TRIAL,
          status: SubscriptionStatus.TRIALING,
          expiryDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          seatsAllowed: 25,
        },
      },
    },
  });

  await prisma.user.upsert({
    where: { email: 'admin@demo-hotel.com' },
    update: {},
    create: {
      email: 'admin@demo-hotel.com',
      passwordHash,
      firstName: 'Org',
      lastName: 'Admin',
      role: Role.ORG_ADMIN,
      organizationId: org.id,
    },
  });

  // eslint-disable-next-line no-console
  console.log('Seed complete.');
  console.log('Platform owner login: owner@shuttleplatform.com / Passw0rd!');
  console.log('Org admin login:      admin@demo-hotel.com / Passw0rd!');
  console.log(`Demo organization id: ${org.id}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
