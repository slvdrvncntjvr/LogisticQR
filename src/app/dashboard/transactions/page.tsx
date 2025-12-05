'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Download,
  Plus,
  Minus,
  MapPin,
  RefreshCw,
  Loader2,
  ClipboardList,
  Filter,
} from 'lucide-react';

interface Transaction {
  id: number;
  item_id: number;
  user_id: number;
  action_type: string;
  quantity_change: number | null;
  quantity_before: number | null;
  quantity_after: number | null;
  location_from: string | null;
  location_to: string | null;
  notes: string | null;
  created_at: string;
  user_name: string;
  item_name: string;
  item_sku: string;
}

interface User {
  id: number;
  name: string;
  email: string;
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    dateRange: 'all',
    actionType: 'all',
    userId: 'all',
  });
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      
      // Calculate date range
      if (filters.dateRange !== 'all' && filters.dateRange !== 'custom') {
        const now = new Date();
        let from: Date;
        
        switch (filters.dateRange) {
          case 'today':
            from = new Date(now.setHours(0, 0, 0, 0));
            break;
          case 'week':
            from = new Date(now.setDate(now.getDate() - 7));
            break;
          case 'month':
            from = new Date(now.setMonth(now.getMonth() - 1));
            break;
          default:
            from = new Date(0);
        }
        params.set('date_from', from.toISOString());
      } else if (filters.dateRange === 'custom') {
        if (dateFrom) params.set('date_from', new Date(dateFrom).toISOString());
        if (dateTo) params.set('date_to', new Date(dateTo + 'T23:59:59').toISOString());
      }
      
      if (filters.actionType !== 'all') {
        params.set('action', filters.actionType);
      }
      if (filters.userId !== 'all') {
        params.set('user_id', filters.userId);
      }

      const res = await fetch(`/api/transactions?${params.toString()}`);
      const data = await res.json();
      setTransactions(data.transactions || []);
      setUsers(data.users || []);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      setLoading(false);
    }
  }, [filters, dateFrom, dateTo]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const getActionIcon = (actionType: string) => {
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
  };

  const getActionBadge = (actionType: string) => {
    switch (actionType) {
      case 'add':
        return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Add</Badge>;
      case 'remove':
        return <Badge className="bg-red-100 text-red-700 hover:bg-red-100">Remove</Badge>;
      case 'move':
        return <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">Move</Badge>;
      default:
        return <Badge variant="secondary">Adjust</Badge>;
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  const exportCSV = () => {
    const headers = ['Time', 'User', 'Item', 'SKU', 'Action', 'Qty Change', 'Before', 'After'];
    const rows = transactions.map((tx) => [
      new Date(tx.created_at).toISOString(),
      tx.user_name,
      tx.item_name,
      tx.item_sku,
      tx.action_type,
      tx.quantity_change?.toString() || '',
      tx.quantity_before?.toString() || '',
      tx.quantity_after?.toString() || '',
    ]);

    const csv = [headers, ...rows].map((row) => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `transactions-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Transactions</h1>
          <p className="text-gray-500 mt-1">View and export inventory activity</p>
        </div>
        <Button onClick={exportCSV} variant="outline" className="w-full sm:w-auto">
          <Download className="w-4 h-4 mr-2" />
          Export CSV
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center">
            <Filter className="w-5 h-5 mr-2" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Date Range</Label>
              <Select
                value={filters.dateRange}
                onValueChange={(value) => setFilters({ ...filters, dateRange: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Time</SelectItem>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="week">This Week</SelectItem>
                  <SelectItem value="month">This Month</SelectItem>
                  <SelectItem value="custom">Custom</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {filters.dateRange === 'custom' && (
              <>
                <div className="space-y-2">
                  <Label>From</Label>
                  <Input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>To</Label>
                  <Input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                  />
                </div>
              </>
            )}

            <div className="space-y-2">
              <Label>Action Type</Label>
              <Select
                value={filters.actionType}
                onValueChange={(value) => setFilters({ ...filters, actionType: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Actions</SelectItem>
                  <SelectItem value="add">Add</SelectItem>
                  <SelectItem value="remove">Remove</SelectItem>
                  <SelectItem value="move">Move</SelectItem>
                  <SelectItem value="adjust">Adjust</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>User</Label>
              <Select
                value={filters.userId}
                onValueChange={(value) => setFilters({ ...filters, userId: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Users</SelectItem>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={String(user.id)}>
                      {user.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Transactions Table */}
      <Card>
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>
          <CardDescription>{transactions.length} transactions found</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
            </div>
          ) : transactions.length === 0 ? (
            <div className="text-center py-12">
              <ClipboardList className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-gray-500">No transactions found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Time</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead className="text-right">Change</TableHead>
                    <TableHead className="text-right">Before</TableHead>
                    <TableHead className="text-right">After</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((tx) => (
                    <TableRow key={tx.id}>
                      <TableCell className="whitespace-nowrap">
                        {formatDate(tx.created_at)}
                      </TableCell>
                      <TableCell>{tx.user_name}</TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{tx.item_name}</p>
                          <p className="text-sm text-gray-500">{tx.item_sku}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getActionIcon(tx.action_type)}
                          {getActionBadge(tx.action_type)}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {tx.quantity_change !== null && (
                          <span className={tx.quantity_change > 0 ? 'text-green-600' : 'text-red-600'}>
                            {tx.quantity_change > 0 ? '+' : ''}{tx.quantity_change}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right text-gray-500">
                        {tx.quantity_before ?? '-'}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {tx.quantity_after ?? '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
