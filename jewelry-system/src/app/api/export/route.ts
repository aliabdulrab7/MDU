import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

function escapeCsv(value: unknown): string {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "inventory";

    if (type === "inventory") {
      const items = await prisma.item.findMany({
        include: {
          parentFset: { select: { barcode: true } },
        },
        orderBy: { createdAt: "desc" },
      });

      const headers = [
        "Barcode",
        "Type",
        "Category",
        "Weight",
        "Material",
        "Stone",
        "Purchase Cost",
        "Selling Price",
        "Status",
        "Parent FSET",
        "Notes",
        "Created",
      ];

      const rows = items.map((item) => [
        item.barcode,
        item.itemType,
        item.category,
        item.weight,
        item.material,
        item.stoneType || "",
        item.purchaseCost,
        item.sellingPrice,
        item.status,
        item.parentFset?.barcode || "",
        item.notes || "",
        item.createdAt.toISOString(),
      ]);

      const csv =
        headers.map(escapeCsv).join(",") +
        "\n" +
        rows.map((row) => row.map(escapeCsv).join(",")).join("\n");

      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": `attachment; filename="inventory_${new Date().toISOString().split("T")[0]}.csv"`,
        },
      });
    }

    if (type === "sales") {
      const sales = await prisma.sale.findMany({
        include: {
          item: {
            select: { barcode: true, itemType: true, category: true },
          },
          soldBy: { select: { name: true } },
        },
        orderBy: { saleDate: "desc" },
      });

      const headers = [
        "Barcode",
        "Type",
        "Category",
        "Sale Price",
        "Payment Method",
        "Invoice",
        "Customer",
        "Sold By",
        "Sale Date",
      ];

      const rows = sales.map((sale) => [
        sale.item.barcode,
        sale.item.itemType,
        sale.item.category,
        sale.salePrice,
        sale.paymentMethod,
        sale.invoiceNumber || "",
        sale.customerName || "",
        sale.soldBy?.name || "",
        sale.saleDate.toISOString(),
      ]);

      const csv =
        headers.map(escapeCsv).join(",") +
        "\n" +
        rows.map((row) => row.map(escapeCsv).join(",")).join("\n");

      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": `attachment; filename="sales_${new Date().toISOString().split("T")[0]}.csv"`,
        },
      });
    }

    if (type === "fset") {
      const fsets = await prisma.item.findMany({
        where: { itemType: "FSET" },
        include: {
          fsetChildren: {
            select: { barcode: true, itemType: true, status: true },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      const headers = [
        "FSET Barcode",
        "Status",
        "Selling Price",
        "Children Count",
        "Children Barcodes",
        "Children Statuses",
        "Created",
      ];

      const rows = fsets.map((fset) => [
        fset.barcode,
        fset.status,
        fset.sellingPrice,
        fset.fsetChildren.length,
        fset.fsetChildren.map((c) => c.barcode).join("; "),
        fset.fsetChildren.map((c) => `${c.barcode}:${c.status}`).join("; "),
        fset.createdAt.toISOString(),
      ]);

      const csv =
        headers.map(escapeCsv).join(",") +
        "\n" +
        rows.map((row) => row.map(escapeCsv).join(",")).join("\n");

      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": `attachment; filename="fset_report_${new Date().toISOString().split("T")[0]}.csv"`,
        },
      });
    }

    return NextResponse.json({ error: "Invalid export type" }, { status: 400 });
  } catch (error) {
    console.error("Export error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
