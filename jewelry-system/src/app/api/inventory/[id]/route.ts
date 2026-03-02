import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const item = await prisma.item.findUnique({
      where: { id: params.id },
      include: {
        fsetChildren: {
          include: { sale: true },
        },
        parentFset: { select: { barcode: true, id: true } },
        sale: true,
      },
    });

    if (!item) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    return NextResponse.json({ item });
  } catch (error) {
    console.error("Item fetch error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role === "VIEWER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await request.json();
    const item = await prisma.item.findUnique({ where: { id: params.id } });
    if (!item) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    const updated = await prisma.item.update({
      where: { id: params.id },
      data: {
        category: body.category ?? item.category,
        weight: body.weight !== undefined ? parseFloat(body.weight) : item.weight,
        material: body.material ?? item.material,
        stoneType: body.stoneType !== undefined ? body.stoneType : item.stoneType,
        purchaseCost:
          body.purchaseCost !== undefined
            ? parseFloat(body.purchaseCost)
            : item.purchaseCost,
        sellingPrice:
          body.sellingPrice !== undefined
            ? parseFloat(body.sellingPrice)
            : item.sellingPrice,
        status: body.status ?? item.status,
        notes: body.notes !== undefined ? body.notes : item.notes,
        parentFsetId:
          body.parentFsetId !== undefined
            ? body.parentFsetId
            : item.parentFsetId,
      },
      include: {
        fsetChildren: true,
        parentFset: { select: { barcode: true, id: true } },
      },
    });

    await logAudit({
      action: "ITEM_EDITED",
      entity: "Item",
      entityId: item.id,
      details: JSON.stringify({ changes: body }),
      userId: user.userId,
    });

    return NextResponse.json({ item: updated });
  } catch (error) {
    console.error("Item update error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only admins can delete items" },
        { status: 403 }
      );
    }

    const item = await prisma.item.findUnique({
      where: { id: params.id },
      include: { sale: true, fsetChildren: true },
    });

    if (!item) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    if (item.sale) {
      return NextResponse.json(
        { error: "Cannot delete a sold item" },
        { status: 400 }
      );
    }

    // Unlink children if FSET parent
    if (item.fsetChildren.length > 0) {
      await prisma.item.updateMany({
        where: { parentFsetId: item.id },
        data: { parentFsetId: null },
      });
    }

    await prisma.item.delete({ where: { id: params.id } });

    await logAudit({
      action: "ITEM_DELETED",
      entity: "Item",
      entityId: item.id,
      details: JSON.stringify({ barcode: item.barcode }),
      userId: user.userId,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Item delete error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
