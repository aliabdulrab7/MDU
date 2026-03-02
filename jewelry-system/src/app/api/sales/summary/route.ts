import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const dateStr = searchParams.get("date");

    const targetDate = dateStr ? new Date(dateStr) : new Date();
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const sales = await prisma.sale.findMany({
      where: {
        saleDate: { gte: startOfDay, lte: endOfDay },
      },
      include: {
        item: {
          select: { itemType: true, category: true, parentFsetId: true },
        },
      },
    });

    const totalSold = sales.length;
    const totalRevenue = sales.reduce((sum, s) => sum + s.salePrice, 0);

    const byCategory: Record<string, { count: number; revenue: number }> = {};
    let fsetSold = 0;
    let singleSold = 0;

    for (const sale of sales) {
      const cat = sale.item.itemType;
      if (!byCategory[cat]) {
        byCategory[cat] = { count: 0, revenue: 0 };
      }
      byCategory[cat].count++;
      byCategory[cat].revenue += sale.salePrice;

      if (
        sale.item.itemType === "FSET" ||
        sale.item.parentFsetId
      ) {
        fsetSold++;
      } else {
        singleSold++;
      }
    }

    return NextResponse.json({
      date: targetDate.toISOString().split("T")[0],
      totalSold,
      totalRevenue,
      byCategory,
      fsetSold,
      singleSold,
    });
  } catch (error) {
    console.error("Sales summary error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
