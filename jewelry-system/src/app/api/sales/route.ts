import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    const paymentMethod = searchParams.get("paymentMethod");

    const where: Record<string, unknown> = {};

    if (dateFrom || dateTo) {
      where.saleDate = {};
      if (dateFrom) {
        (where.saleDate as Record<string, unknown>).gte = new Date(dateFrom);
      }
      if (dateTo) {
        const endDate = new Date(dateTo);
        endDate.setHours(23, 59, 59, 999);
        (where.saleDate as Record<string, unknown>).lte = endDate;
      }
    }

    if (paymentMethod) {
      where.paymentMethod = paymentMethod;
    }

    const [sales, total] = await Promise.all([
      prisma.sale.findMany({
        where,
        include: {
          item: {
            select: {
              barcode: true,
              itemType: true,
              category: true,
              weight: true,
            },
          },
          soldBy: { select: { name: true, username: true } },
        },
        orderBy: { saleDate: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.sale.count({ where }),
    ]);

    return NextResponse.json({
      sales,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Sales fetch error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role === "VIEWER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await request.json();
    const { barcode, salePrice, paymentMethod, invoiceNumber, customerName } =
      body;

    if (!barcode || !salePrice) {
      return NextResponse.json(
        { error: "Barcode and sale price are required" },
        { status: 400 }
      );
    }

    const item = await prisma.item.findUnique({
      where: { barcode: barcode.toUpperCase() },
      include: { parentFset: true },
    });

    if (!item) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    if (item.status === "SOLD") {
      return NextResponse.json(
        { error: "Item is already sold" },
        { status: 400 }
      );
    }

    // Create sale and update item status in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create the sale
      const sale = await tx.sale.create({
        data: {
          itemId: item.id,
          salePrice: parseFloat(String(salePrice)),
          paymentMethod: paymentMethod || "CASH",
          invoiceNumber: invoiceNumber || null,
          customerName: customerName || null,
          soldById: user.userId,
        },
      });

      // Update item status
      await tx.item.update({
        where: { id: item.id },
        data: { status: "SOLD" },
      });

      // Handle FSET logic: if this is a sub-item, update parent FSET
      if (item.parentFsetId) {
        const siblings = await tx.item.findMany({
          where: { parentFsetId: item.parentFsetId },
        });

        const allSold = siblings.every(
          (s) => s.id === item.id || s.status === "SOLD"
        );

        await tx.item.update({
          where: { id: item.parentFsetId },
          data: { status: allSold ? "SOLD" : "PARTIALLY_SOLD" },
        });
      }

      // If this is an FSET parent, mark all children as sold too
      if (item.itemType === "FSET") {
        const children = await tx.item.findMany({
          where: { parentFsetId: item.id, status: { not: "SOLD" } },
        });

        for (const child of children) {
          await tx.item.update({
            where: { id: child.id },
            data: { status: "SOLD" },
          });
          await tx.sale.create({
            data: {
              itemId: child.id,
              salePrice: 0, // Included in parent FSET price
              paymentMethod: paymentMethod || "CASH",
              invoiceNumber: invoiceNumber || null,
              customerName: customerName || null,
              soldById: user.userId,
            },
          });
        }
      }

      return sale;
    });

    await logAudit({
      action: "SALE_CREATED",
      entity: "Sale",
      entityId: result.id,
      details: JSON.stringify({
        barcode: item.barcode,
        salePrice,
        paymentMethod,
      }),
      userId: user.userId,
    });

    return NextResponse.json({ sale: result }, { status: 201 });
  } catch (error) {
    console.error("Sale create error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
