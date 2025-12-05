import { getStats, getCategoryStats, getLowStockItems, getRecentTransactions } from '@/lib/db';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Package, AlertTriangle, BarChart3, Users, Plus, Minus, MapPin, RefreshCw } from 'lucide-react';
import { CategoryChart } from '@/components/category-chart';

function formatRelativeTime(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
}

function getActionIcon(actionType: string) {
  switch (actionType) {
    case 'add':
      return <Plus className="w-4 h-4 text-green-600" />;
    case 'remove':
      return <Minus className="w-4 h-4 text-red-600" />;
    case 'move':
      return <MapPin className="w-4 h-4 text-blue-600" />;
    default:
      return <RefreshCw className="w-4 h-4 text-gray-600" />;
  }
}

export default function DashboardPage() {
  const stats = getStats();
  const categoryStats = getCategoryStats();
  const lowStockItems = getLowStockItems();
  const recentTransactions = getRecentTransactions(10);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Welcome to your inventory management system</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-0">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm font-medium">Total Items</p>
                <p className="text-3xl font-bold mt-1">{stats.total_items}</p>
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <Package className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-amber-500 to-orange-500 text-white border-0">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-amber-100 text-sm font-medium">Low Stock</p>
                <p className="text-3xl font-bold mt-1">{stats.low_stock_count}</p>
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <AlertTriangle className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-500 to-emerald-500 text-white border-0">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 text-sm font-medium">Scans Today</p>
                <p className="text-3xl font-bold mt-1">{stats.scans_today}</p>
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <BarChart3 className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500 to-indigo-500 text-white border-0">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm font-medium">Active Users</p>
                <p className="text-3xl font-bold mt-1">{stats.active_users}</p>
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <Users className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Low Stock Alerts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <AlertTriangle className="w-5 h-5 text-amber-500 mr-2" />
              Low Stock Alerts
            </CardTitle>
            <CardDescription>Items that need restocking</CardDescription>
          </CardHeader>
          <CardContent>
            {lowStockItems.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Package className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>🎉 All items are well stocked!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {lowStockItems.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div>
                      <p className="font-medium text-gray-900">{item.name}</p>
                      <p className="text-sm text-gray-500">{item.sku}</p>
                    </div>
                    <div className="text-right">
                      <Badge variant="destructive" className="mb-1">
                        {item.quantity} / {item.reorder_threshold}
                      </Badge>
                      <Button size="sm" variant="outline" className="ml-2">
                        Reorder
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Category Breakdown Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <BarChart3 className="w-5 h-5 text-blue-500 mr-2" />
              Category Breakdown
            </CardTitle>
            <CardDescription>Items by category</CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryChart data={categoryStats} />
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>Latest inventory transactions</CardDescription>
        </CardHeader>
        <CardContent>
          {recentTransactions.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <BarChart3 className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>No recent activity</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center p-3 bg-gray-50 rounded-lg"
                >
                  <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm">
                    {getActionIcon(tx.action_type)}
                  </div>
                  <div className="ml-4 flex-1">
                    <p className="text-sm text-gray-900">
                      <span className="font-medium">{tx.user_name}</span>
                      {' '}
                      {tx.action_type === 'add' && 'added'}
                      {tx.action_type === 'remove' && 'removed'}
                      {tx.action_type === 'move' && 'moved'}
                      {tx.action_type === 'adjust' && 'adjusted'}
                      {' '}
                      {tx.quantity_change && (
                        <span className="font-medium">
                          {Math.abs(tx.quantity_change)} unit{Math.abs(tx.quantity_change) !== 1 ? 's' : ''}
                        </span>
                      )}
                      {tx.action_type !== 'move' && ' to '}
                      <span className="font-medium">{tx.item_name}</span>
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {formatRelativeTime(tx.created_at)}
                    </p>
                  </div>
                  <Badge
                    variant={tx.action_type === 'add' ? 'default' : tx.action_type === 'remove' ? 'destructive' : 'secondary'}
                    className="ml-2"
                  >
                    {tx.action_type}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
