import { db } from './index.js';
import { users, roles, userRoles } from './schema.js';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { eq } from 'drizzle-orm';

async function seedAdmin() {
  const adminEmail = 'admin@driverelay.com';
  const adminPassword = 'AdminPassword123!';
  
  console.log('Checking for existing ADMIN role...');
  let adminRoleId;
  const existingRole = await db.select().from(roles).where(eq(roles.name, 'ADMIN')).limit(1);
  
  if (existingRole.length > 0) {
    adminRoleId = existingRole[0].id;
  } else {
    adminRoleId = crypto.randomUUID();
    await db.insert(roles).values({
      id: adminRoleId,
      name: 'ADMIN',
      description: 'System Administrator',
    });
    console.log('Created ADMIN role.');
  }

  const existingUser = await db.select().from(users).where(eq(users.email, adminEmail)).limit(1);
  if (existingUser.length > 0) {
    console.log(`Admin user ${adminEmail} already exists.`);
    process.exit(0);
  }

  console.log(`Creating admin user: ${adminEmail}...`);
  const userId = crypto.randomUUID();
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await db.transaction(async (tx) => {
    await tx.insert(users).values({
      id: userId,
      email: adminEmail,
      firstName: 'System',
      lastName: 'Administrator',
      passwordHash,
    });

    await tx.insert(userRoles).values({
      id: crypto.randomUUID(),
      userId,
      roleId: adminRoleId,
    });
  });

  console.log('Admin user seeded successfully!');
  console.log('Email:', adminEmail);
  console.log('Password:', adminPassword);
  process.exit(0);
}

seedAdmin().catch(err => {
  console.error(err);
  process.exit(1);
});
