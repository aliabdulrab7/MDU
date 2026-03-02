"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import {
  ShoppingCart,
  Search,
  Calendar,
  DollarSign,
  TrendingUp,
  Download,
} from "lucide-react";
import Pagination from "@/components/Pagination";
import Modal from "@/components/Modal";
import { format } from "date-fns";

interface Sale {
  id: string;
  salePrice: number;
  saleDate: string;
  paymentMethod: string;
  invoiceNumber: string | null;
  customerName: string | null;
  item: {
    barcode: string;
    itemType: string;
    category: string;
    weight: number;
  };
  soldBy: { name: string; username: string } | null;
}

interface SalesSummary {
  date: string;
  totalSold: number;
  totalRevenue: number;
  byCategory: Record<string, { count: number; revenue: number }>;
  fsetSold: number;
  singleSold: number;
}

interface PaginationData {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export default function SalesPage() {
  const searchParams = useSearchParams();
  const [sales, setSales] = useState<Sale[]>([]);
  const [pagination, setPagination] = useState<PaginationData>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });
  const [summary, setSummary] = useState<SalesSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [showSellModal, setShowSellModal] = useState(
    searchParams.get("action") === "sell"
  );
  const [error, setError] = useState("");
  const [sellForm, setSellForm] = useState({
    barcode: "",
    salePrice: "",
    paymentMethod: "CASH",
    invoiceNumber: "",
    customerName: "",
  });
  const [dateFilter, setDateFilter] = useState(
    new Date().toISOString().split("T")[0]
  );

  const fetchSales = useCallback(async (page = 1) => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      limit: "20",
      dateFrom: dateFilter,
      dateTo: dateFilter,
    });
    const res = await fetch(`/api/sales?${params}`);
    const data = await res.json();
    setSales(data.sales);
    setPagination(data.pagination);
    setLoading(false);
  }, [dateFilter]);

  const fetchSummary = useCallback(async () => {
    const res = await fetch(`/api/sales/summary?date=${dateFilter}`);
    const data = await res.json();
    setSummary(data);
  }, [dateFilter]);

  useEffect(() => {
    fetchSales();
    fetchSummary();
  }, [fetchSales, fetchSummary]);

  const handleSell = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sellForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        return;
      }
      setShowSellModal(false);
      setSellForm({
        barcode: "",
        salePrice: "",
        paymentMethod: "CASH",
        invoiceNumber: "",
        customerName: "",
      });
      fetchSales(1);
      fetchSummary();
    } catch {
      setError("Failed to record sale");
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Sales</h1>
          <p className="text-gray-500 mt-1">
            Record sales and view daily summaries
          </p>
        </div>
        <div className="flex gap-3">
          <a href="/api/export?type=sales" className="btn-secondary flex items-center gap-2">
            <Download className="w-4 h-4" /> Export CSV
          </a>
          <button
            onClick={() => {
              setError("");
              setShowSellModal(true);
            }}
            className="btn-primary flex items-center gap-2"
          >
            <ShoppingCart className="w-4 h-4" /> Record Sale
          </button>
        </div>
      </div>

      {/* Daily Summary */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="card">
            <div className="flex items-center gap-3">
              <div className="bg-green-100 p-2 rounded-lg">
                <ShoppingCart className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Items Sold</p>
                <p className="text-xl font-bold">{summary.totalSold}</p>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="flex items-center gap-3">
              <div className="bg-amber-100 p-2 rounded-lg">
                <DollarSign className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Revenue</p>
                <p className="text-xl font-bold">
                  ${summary.totalRevenue.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="flex items-center gap-3">
              <div className="bg-purple-100 p-2 rounded-lg">
                <TrendingUp className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">FSET Sales</p>
                <p className="text-xl font-bold">{summary.fsetSold}</p>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="flex items-center gap-3">
              <div className="bg-blue-100 p-2 rounded-lg">
                <TrendingUp className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Single Item Sales</p>
                <p className="text-xl font-bold">{summary.singleSold}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Category Breakdown */}
      {summary && Object.keys(summary.byCategory).length > 0 && (
        <div className="card mb-6">
          <h3 className="text-sm font-medium text-gray-500 mb-3">
            Sales by Category
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Object.entries(summary.byCategory).map(([cat, data]) => (
              <div key={cat} className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-400">{cat}</p>
                <p className="font-semibold">
                  {data.count} items &middot; ${data.revenue.toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Date Filter */}
      <div className="card mb-6">
        <div className="flex items-center gap-4">
          <Calendar className="w-5 h-5 text-gray-400" />
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="input-field max-w-xs"
          />
        </div>
      </div>

      {/* Sales Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="w-8 h-8 border-4 border-amber-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : sales.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <ShoppingCart className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No sales for this date</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b">
                  <th className="text-left px-4 py-3 font-medium text-gray-500">
                    Barcode
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">
                    Type
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">
                    Sale Price
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">
                    Payment
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">
                    Customer
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">
                    Sold By
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">
                    Time
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {sales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono font-medium">
                      {sale.item.barcode}
                    </td>
                    <td className="px-4 py-3">{sale.item.itemType}</td>
                    <td className="px-4 py-3 font-semibold text-green-600">
                      ${sale.salePrice.toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100">
                        {sale.paymentMethod}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {sale.customerName || "-"}
                    </td>
                    <td className="px-4 py-3">
                      {sale.soldBy?.name || "-"}
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {format(new Date(sale.saleDate), "h:mm a")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={(p) => fetchSales(p)}
        />
      </div>

      {/* Sell Modal */}
      <Modal
        isOpen={showSellModal}
        onClose={() => setShowSellModal(false)}
        title="Record a Sale"
      >
        <form onSubmit={handleSell} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Barcode *
            </label>
            <input
              type="text"
              value={sellForm.barcode}
              onChange={(e) =>
                setSellForm({
                  ...sellForm,
                  barcode: e.target.value.toUpperCase(),
                })
              }
              className="input-field"
              placeholder="Scan or enter barcode"
              required
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Sale Price ($) *
            </label>
            <input
              type="number"
              step="0.01"
              value={sellForm.salePrice}
              onChange={(e) =>
                setSellForm({ ...sellForm, salePrice: e.target.value })
              }
              className="input-field"
              placeholder="0.00"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Payment Method
            </label>
            <select
              value={sellForm.paymentMethod}
              onChange={(e) =>
                setSellForm({ ...sellForm, paymentMethod: e.target.value })
              }
              className="input-field"
            >
              <option value="CASH">Cash</option>
              <option value="CARD">Card</option>
              <option value="TRANSFER">Transfer</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Invoice Number
            </label>
            <input
              type="text"
              value={sellForm.invoiceNumber}
              onChange={(e) =>
                setSellForm({ ...sellForm, invoiceNumber: e.target.value })
              }
              className="input-field"
              placeholder="Optional"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Customer Name
            </label>
            <input
              type="text"
              value={sellForm.customerName}
              onChange={(e) =>
                setSellForm({ ...sellForm, customerName: e.target.value })
              }
              className="input-field"
              placeholder="Optional"
            />
          </div>
          <button type="submit" className="btn-primary w-full">
            Confirm Sale
          </button>
        </form>
      </Modal>
    </div>
  );
}
