"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Wallet,
  Plus,
  TrendingUp,
  TrendingDown,
  CreditCard,
  Banknote,
  PiggyBank,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

interface Account {
  id: number;
  name: string;
  type: string;
  balance: number;
  currency: string;
}

interface Transaction {
  id: number;
  account_id: number;
  category_id: number | null;
  amount: number;
  type: string;
  description: string | null;
  payee: string | null;
  account_name: string;
  category_name: string | null;
  transaction_date: string;
}

interface Category {
  id: number;
  name: string;
  type: string;
  icon: string | null;
}

const accountIcons: Record<string, React.ReactNode> = {
  bank: <Banknote className="h-5 w-5" />,
  cash: <Wallet className="h-5 w-5" />,
  wallet: <Wallet className="h-5 w-5" />,
  credit_card: <CreditCard className="h-5 w-5" />,
  investment: <PiggyBank className="h-5 w-5" />,
};

export default function FinancePage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [monthStats, setMonthStats] = useState({ income: 0, expense: 0 });
  const [todayStats, setTodayStats] = useState({ income: 0, expense: 0 });
  const [totalBalance, setTotalBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [addAccountOpen, setAddAccountOpen] = useState(false);
  const [addTransactionOpen, setAddTransactionOpen] = useState(false);
  const [transactionType, setTransactionType] = useState<"income" | "expense">("expense");

  // Form states
  const [newAccount, setNewAccount] = useState({ name: "", type: "bank", balance: 0 });
  const [newTransaction, setNewTransaction] = useState({
    account_id: "",
    category_id: "",
    amount: "",
    description: "",
    payee: "",
  });

  useEffect(() => {
    fetchData();
    fetchCategories();
  }, []);

  const fetchData = async () => {
    try {
      const [summaryRes, transactionsRes] = await Promise.all([
        fetch("/api/finance"),
        fetch("/api/finance?type=transactions&period=month"),
      ]);

      const summary = await summaryRes.json();
      const transData = await transactionsRes.json();

      setAccounts(summary.accounts || []);
      setTotalBalance(summary.totalBalance || 0);
      setMonthStats(summary.monthStats || { income: 0, expense: 0 });
      setTodayStats(summary.todayStats || { income: 0, expense: 0 });
      setTransactions(transData.transactions || []);
    } catch (error) {
      console.error("Error fetching finance data:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch("/api/finance?type=categories");
      const data = await res.json();
      setCategories(data.categories || []);
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  const handleAddAccount = async () => {
    if (!newAccount.name) {
      toast.error("Account name is required");
      return;
    }

    try {
      const res = await fetch("/api/finance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create_account", ...newAccount }),
      });

      if (res.ok) {
        toast.success("Account created!");
        setAddAccountOpen(false);
        setNewAccount({ name: "", type: "bank", balance: 0 });
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to create account");
    }
  };

  const handleAddTransaction = async () => {
    if (!newTransaction.account_id || !newTransaction.amount) {
      toast.error("Account and amount are required");
      return;
    }

    try {
      const res = await fetch("/api/finance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_transaction",
          ...newTransaction,
          amount: parseFloat(newTransaction.amount),
          type: transactionType,
          category_id: newTransaction.category_id || null,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(`Transaction added! +${data.xpEarned} XP`);
        setAddTransactionOpen(false);
        setNewTransaction({ account_id: "", category_id: "", amount: "", description: "", payee: "" });
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to add transaction");
    }
  };

  const handleDeleteTransaction = async (id: number) => {
    try {
      const res = await fetch(`/api/finance?type=transaction&id=${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Transaction deleted");
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to delete transaction");
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl flex items-center gap-2">
            <Wallet className="h-7 w-7 text-green-500" />
            Finance
          </h1>
          <p className="text-muted-foreground">Track your money flow</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={addAccountOpen} onOpenChange={setAddAccountOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                Add Account
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Account</DialogTitle>
                <DialogDescription>Create a new financial account to track</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Account Name</Label>
                  <Input
                    placeholder="e.g., HDFC Savings"
                    value={newAccount.name}
                    onChange={(e) => setNewAccount({ ...newAccount, name: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Account Type</Label>
                  <Select value={newAccount.type} onValueChange={(v) => setNewAccount({ ...newAccount, type: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bank">Bank Account</SelectItem>
                      <SelectItem value="cash">Cash</SelectItem>
                      <SelectItem value="wallet">Digital Wallet</SelectItem>
                      <SelectItem value="credit_card">Credit Card</SelectItem>
                      <SelectItem value="investment">Investment</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Initial Balance</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={newAccount.balance}
                    onChange={(e) => setNewAccount({ ...newAccount, balance: parseFloat(e.target.value) || 0 })}
                  />
                </div>
                <Button className="w-full" onClick={handleAddAccount}>Create Account</Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={addTransactionOpen} onOpenChange={setAddTransactionOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Transaction
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Transaction</DialogTitle>
                <DialogDescription>Record income or expense</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Button
                    variant={transactionType === "expense" ? "default" : "outline"}
                    className="flex-1"
                    onClick={() => setTransactionType("expense")}
                  >
                    <ArrowDownRight className="h-4 w-4 mr-2 text-red-500" />
                    Expense
                  </Button>
                  <Button
                    variant={transactionType === "income" ? "default" : "outline"}
                    className="flex-1"
                    onClick={() => setTransactionType("income")}
                  >
                    <ArrowUpRight className="h-4 w-4 mr-2 text-green-500" />
                    Income
                  </Button>
                </div>
                <div>
                  <Label>Account</Label>
                  <Select
                    value={newTransaction.account_id}
                    onValueChange={(v) => setNewTransaction({ ...newTransaction, account_id: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select account" />
                    </SelectTrigger>
                    <SelectContent>
                      {accounts.map((acc) => (
                        <SelectItem key={acc.id} value={acc.id.toString()}>
                          {acc.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Category</Label>
                  <Select
                    value={newTransaction.category_id}
                    onValueChange={(v) => setNewTransaction({ ...newTransaction, category_id: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories
                        .filter((c) => c.type === transactionType)
                        .map((cat) => (
                          <SelectItem key={cat.id} value={cat.id.toString()}>
                            {cat.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Amount (INR)</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={newTransaction.amount}
                    onChange={(e) => setNewTransaction({ ...newTransaction, amount: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Description (Optional)</Label>
                  <Input
                    placeholder="What was this for?"
                    value={newTransaction.description}
                    onChange={(e) => setNewTransaction({ ...newTransaction, description: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Payee (Optional)</Label>
                  <Input
                    placeholder="Who did you pay/receive from?"
                    value={newTransaction.payee}
                    onChange={(e) => setNewTransaction({ ...newTransaction, payee: e.target.value })}
                  />
                </div>
                <Button className="w-full" onClick={handleAddTransaction}>
                  Add {transactionType === "income" ? "Income" : "Expense"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-green-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Balance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-500">{formatCurrency(totalBalance)}</div>
            <p className="text-xs text-muted-foreground">{accounts.length} accounts</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">This Month Income</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-green-500" />
              {formatCurrency(monthStats.income)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">This Month Expense</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold flex items-center gap-2">
              <TrendingDown className="h-5 w-5 text-red-500" />
              {formatCurrency(monthStats.expense)}
            </div>
          </CardContent>
        </Card>

        <Card className={monthStats.income - monthStats.expense >= 0 ? "border-green-500/20" : "border-red-500/20"}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Net This Month</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${monthStats.income - monthStats.expense >= 0 ? "text-green-500" : "text-red-500"}`}>
              {formatCurrency(monthStats.income - monthStats.expense)}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="transactions">
        <TabsList>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="accounts">Accounts ({accounts.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="transactions" className="space-y-4">
          {transactions.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <Wallet className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No transactions yet</p>
                <p className="text-sm text-muted-foreground">Add your first transaction to start tracking</p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-0">
                <div className="divide-y">
                  {transactions.map((t) => (
                    <div key={t.id} className="flex items-center justify-between p-4 hover:bg-muted/50">
                      <div className="flex items-center gap-3">
                        <div className={`flex h-10 w-10 items-center justify-center rounded-full ${
                          t.type === "income" ? "bg-green-500/10" : "bg-red-500/10"
                        }`}>
                          {t.type === "income" ? (
                            <ArrowUpRight className="h-5 w-5 text-green-500" />
                          ) : (
                            <ArrowDownRight className="h-5 w-5 text-red-500" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium">{t.description || t.category_name || t.type}</p>
                          <p className="text-sm text-muted-foreground">
                            {t.account_name} {t.payee && `• ${t.payee}`}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className={`font-medium ${t.type === "income" ? "text-green-500" : "text-red-500"}`}>
                            {t.type === "income" ? "+" : "-"}{formatCurrency(t.amount)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(t.transaction_date).toLocaleDateString("en-IN")}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-red-500"
                          onClick={() => handleDeleteTransaction(t.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="accounts" className="space-y-4">
          {accounts.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <CreditCard className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No accounts yet</p>
                <Button className="mt-4" onClick={() => setAddAccountOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Account
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {accounts.map((account) => (
                <Card key={account.id} className="hover:border-green-500/50 transition-colors">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                        {accountIcons[account.type] || <Wallet className="h-5 w-5" />}
                      </div>
                      <div>
                        <p className="font-medium">{account.name}</p>
                        <p className="text-sm text-muted-foreground capitalize">{account.type.replace("_", " ")}</p>
                      </div>
                    </div>
                    <div className="text-2xl font-bold">
                      {formatCurrency(account.balance)}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
