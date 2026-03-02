import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    endOfMonth.setHours(23, 59, 59, 999);

    const [
      totalItems,
      availableItems,
      soldItems,
      reservedItems,
      todaySales,
      monthSales,
      inventoryValue,
      recentSales,
      categoryBreakdown,
    ] = await Promise.all([
      prisma.item.count(),
      prisma.item.count({ where: { status: "AVAILABLE" } }),
      prisma.item.count({ where: { status: "SOLD" } }),
      prisma.item.count({ where: { status: "RESERVED" } }),
      prisma.sale.findMany({
        where: { saleDate: { gte: startOfDay, lte: endOfDay } },
      }),
      prisma.sale.findMany({
        where: { saleDate: { gte: startOfMonth, lte: endOfMonth } },
      }),
      prisma.item.aggregate({
        where: { status: "AVAILABLE" },
        _sum: { sellingPrice: true },
      }),
      prisma.sale.findMany({
        take: 10,
        orderBy: { saleDate: "desc" },
        include: {
          item: { select: { barcode: true, itemType: true, category: true } },
          soldBy: { select: { name: true } },
        },
      }),
      prisma.item.groupBy({
        by: ["itemType"],
        _count: true,
        where: { status: "AVAILABLE" },
      }),
    ]);

    const todayRevenue = todaySales.reduce((sum, s) => sum + s.salePrice, 0);
    const monthRevenue = monthSales.reduce((sum, s) => sum + s.salePrice, 0);

    return NextResponse.json({
      stats: {
        totalItems,
        availableItems,
        soldItems,
        reservedItems,
        totalInventoryValue: inventoryValue._sum.sellingPrice || 0,
        todaySales: todaySales.length,
        todayRevenue,
        monthSales: monthSales.length,
        monthRevenue,
      },
      recentSales,
      categoryBreakdown,
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
