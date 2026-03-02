import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { validateBarcode, isFsetSubItem } from "@/lib/barcode";
import { logAudit } from "@/lib/audit";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const itemType = searchParams.get("itemType") || "";
    const fsetOnly = searchParams.get("fsetOnly") === "true";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";

    const where: Record<string, unknown> = {};

    if (search) {
      where.barcode = { contains: search.toUpperCase() };
    }
    if (status) {
      where.status = status;
    }
    if (itemType) {
      where.itemType = itemType;
    }
    if (fsetOnly) {
      where.itemType = "FSET";
    }

    const [items, total] = await Promise.all([
      prisma.item.findMany({
        where,
        include: {
          fsetChildren: true,
          parentFset: { select: { barcode: true, id: true } },
          sale: true,
        },
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.item.count({ where }),
    ]);

    return NextResponse.json({
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Inventory fetch error:", error);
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
    const {
      barcode,
      category,
      weight,
      material,
      stoneType,
      purchaseCost,
      sellingPrice,
      parentFsetId,
      notes,
    } = body;

    // Validate barcode
    const validation = validateBarcode(barcode);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    // Check for duplicate barcode
    const existing = await prisma.item.findUnique({
      where: { barcode: barcode.toUpperCase() },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Barcode already exists" },
        { status: 400 }
      );
    }

    // Validate FSET sub-item parent
    if (isFsetSubItem(validation.itemType!) && parentFsetId) {
      const parent = await prisma.item.findUnique({
        where: { id: parentFsetId },
      });
      if (!parent || parent.itemType !== "FSET") {
        return NextResponse.json(
          { error: "Invalid parent FSET" },
          { status: 400 }
        );
      }
    }

    const item = await prisma.item.create({
      data: {
        barcode: barcode.toUpperCase(),
        itemType: validation.itemType!,
        category: category || "Gold",
        weight: parseFloat(weight) || 0,
        material: material || "Gold",
        stoneType: stoneType || null,
        purchaseCost: parseFloat(purchaseCost) || 0,
        sellingPrice: parseFloat(sellingPrice) || 0,
        status: "AVAILABLE",
        parentFsetId: parentFsetId || null,
        notes: notes || null,
      },
      include: {
        fsetChildren: true,
        parentFset: { select: { barcode: true, id: true } },
      },
    });

    await logAudit({
      action: "ITEM_CREATED",
      entity: "Item",
      entityId: item.id,
      details: JSON.stringify({
        barcode: item.barcode,
        itemType: item.itemType,
        sellingPrice: item.sellingPrice,
      }),
      userId: user.userId,
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    console.error("Inventory create error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
