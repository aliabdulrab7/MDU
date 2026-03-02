import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Create default admin user
  const hashedPassword = await bcrypt.hash("admin123", 12);

  await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      password: hashedPassword,
      name: "System Admin",
      role: "ADMIN",
    },
  });

  // Create default settings
  const defaultSettings = [
    { key: "currency", value: "USD" },
    { key: "enableFsetLogic", value: "true" },
    { key: "vatEnabled", value: "false" },
    { key: "vatRate", value: "0" },
    { key: "paymentMethods", value: "CASH,CARD,TRANSFER" },
    { key: "storeName", value: "Jewelry Store" },
  ];

  for (const setting of defaultSettings) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }

  console.log("Seed completed successfully");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
