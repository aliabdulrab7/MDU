"use client";

import { useEffect, useState } from "react";
import {
  Package,
  DollarSign,
  ShoppingCart,
  TrendingUp,
  ArrowDown,
  ArrowUp,
  Gem,
  BarChart3,
} from "lucide-react";
import { format } from "date-fns";

interface DashboardData {
  stats: {
    totalItems: number;
    availableItems: number;
    soldItems: number;
    reservedItems: number;
    totalInventoryValue: number;
    todaySales: number;
    todayRevenue: number;
    monthSales: number;
    monthRevenue: number;
  };
  recentSales: Array<{
    id: string;
    salePrice: number;
    saleDate: string;
    paymentMethod: string;
    item: { barcode: string; itemType: string; category: string };
    soldBy: { name: string } | null;
  }>;
  categoryBreakdown: Array<{
    itemType: string;
    _count: number;
  }>;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((res) => res.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-amber-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) return <p>Error loading dashboard</p>;

  const { stats, recentSales, categoryBreakdown } = data;

  const statCards = [
    {
      title: "Total Inventory",
      value: stats.totalItems,
      icon: Package,
      color: "bg-blue-500",
      subtitle: `${stats.availableItems} available`,
    },
    {
      title: "Inventory Value",
      value: `$${stats.totalInventoryValue.toLocaleString()}`,
      icon: Gem,
      color: "bg-amber-500",
      subtitle: "Available items value",
    },
    {
      title: "Today's Sales",
      value: stats.todaySales,
      icon: ShoppingCart,
      color: "bg-green-500",
      subtitle: `$${stats.todayRevenue.toLocaleString()} revenue`,
    },
    {
      title: "Monthly Sales",
      value: stats.monthSales,
      icon: TrendingUp,
      color: "bg-purple-500",
      subtitle: `$${stats.monthRevenue.toLocaleString()} revenue`,
    },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">
          Overview of your jewelry inventory and sales
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((card) => (
          <div key={card.title} className="card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500">{card.title}</p>
                <p className="text-2xl font-bold mt-1">{card.value}</p>
                <p className="text-xs text-gray-400 mt-1">{card.subtitle}</p>
              </div>
              <div
                className={`${card.color} p-3 rounded-xl text-white`}
              >
                <card.icon className="w-5 h-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Inventory Status */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-amber-600" />
            Inventory by Status
          </h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600">Available</span>
                <span className="font-medium text-green-600">
                  {stats.availableItems}
                </span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2.5">
                <div
                  className="bg-green-500 h-2.5 rounded-full"
                  style={{
                    width: `${stats.totalItems > 0 ? (stats.availableItems / stats.totalItems) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600">Sold</span>
                <span className="font-medium text-red-600">
                  {stats.soldItems}
                </span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2.5">
                <div
                  className="bg-red-500 h-2.5 rounded-full"
                  style={{
                    width: `${stats.totalItems > 0 ? (stats.soldItems / stats.totalItems) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600">Reserved</span>
                <span className="font-medium text-yellow-600">
                  {stats.reservedItems}
                </span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2.5">
                <div
                  className="bg-yellow-500 h-2.5 rounded-full"
                  style={{
                    width: `${stats.totalItems > 0 ? (stats.reservedItems / stats.totalItems) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Category Breakdown */}
          {categoryBreakdown.length > 0 && (
            <div className="mt-6 pt-4 border-t">
              <h4 className="text-sm font-medium text-gray-500 mb-3">
                Available by Category
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {categoryBreakdown.map((cat) => (
                  <div
                    key={cat.itemType}
                    className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2"
                  >
                    <span className="text-sm text-gray-600">
                      {cat.itemType}
                    </span>
                    <span className="text-sm font-medium">{cat._count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Recent Sales */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-amber-600" />
            Recent Sales
          </h3>
          {recentSales.length === 0 ? (
            <p className="text-gray-400 text-center py-8">No sales yet</p>
          ) : (
            <div className="space-y-3">
              {recentSales.map((sale) => (
                <div
                  key={sale.id}
                  className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0"
                >
                  <div>
                    <p className="text-sm font-medium">{sale.item.barcode}</p>
                    <p className="text-xs text-gray-400">
                      {sale.item.itemType} &middot;{" "}
                      {format(new Date(sale.saleDate), "MMM d, h:mm a")}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-green-600 flex items-center gap-1">
                      <ArrowUp className="w-3 h-3" />$
                      {sale.salePrice.toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-400">
                      {sale.paymentMethod}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-8 card">
        <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
        <div className="flex gap-4 flex-wrap">
          <a href="/inventory?action=add" className="btn-primary">
            + Add New Item
          </a>
          <a href="/sales?action=sell" className="btn-primary">
            <span className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4" /> Record Sale
            </span>
          </a>
          <a
            href="/api/export?type=inventory"
            className="btn-secondary flex items-center gap-2"
          >
            <ArrowDown className="w-4 h-4" /> Export Inventory
          </a>
        </div>
      </div>
    </div>
  );
}
