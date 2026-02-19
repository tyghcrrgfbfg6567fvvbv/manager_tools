import { useMemo } from "react";
import { useTools } from "@/hooks/use-tools";
import { useEntries } from "@/hooks/use-entries";
import { PageHeader } from "@/components/PageHeader";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  ResponsiveContainer,
  AreaChart,
  Area,
  Tooltip as RechartsTooltip
} from "recharts";
import { 
  ChartContainer, 
  ChartTooltip, 
  ChartTooltipContent 
} from "@/components/ui/chart";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Activity, Wrench, Calendar, Zap } from "lucide-react";
import { format, parseISO, subDays, isAfter } from "date-fns";

export default function Stats() {
  const { data: tools, isLoading: isLoadingTools } = useTools();
  const { data: entries, isLoading: isLoadingEntries } = useEntries();

  const isLoading = isLoadingTools || isLoadingEntries;

  const stats = useMemo(() => {
    if (!tools || !entries) return null;

    // 1. Tool Popularity (Usage count per tool)
    const usageCounts: Record<number, number> = {};
    tools.forEach(t => usageCounts[t.id] = 0);
    
    entries.forEach(entry => {
      entry.usages.forEach(u => {
        if (u.used) usageCounts[u.toolId] = (usageCounts[u.toolId] || 0) + 1;
      });
    });

    const popularityData = tools.map(t => ({
      name: t.name,
      usage: usageCounts[t.id] || 0,
      fill: `var(--color-usage)`
    })).sort((a, b) => b.usage - a.usage).slice(0, 10);

    // 2. Usage Trend (Daily total tools used)
    const trendData = [...entries]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(entry => ({
        date: format(parseISO(entry.date), "MMM d"),
        count: entry.usages.filter(u => u.used).length
      }))
      .slice(-14); // Last 14 days

    // 3. Summary Stats
    const totalUsages = Object.values(usageCounts).reduce((a, b) => a + b, 0);
    const avgUsage = entries.length > 0 ? (totalUsages / entries.length).toFixed(1) : 0;
    const mostUsedTool = popularityData[0]?.name || "None";
    
    // Growth calculation (compare last 7 days vs previous 7 days)
    const last7Days = subDays(new Date(), 7);
    const recentEntries = entries.filter(e => isAfter(parseISO(e.date), last7Days));
    const recentCount = recentEntries.reduce((sum, e) => sum + e.usages.filter(u => u.used).length, 0);

    return {
      popularityData,
      trendData,
      totalUsages,
      avgUsage,
      mostUsedTool,
      recentCount
    };
  }, [tools, entries]);

  if (isLoading) {
    return (
      <div className="p-8 space-y-6">
        <div className="h-12 bg-muted rounded-xl w-1/4 animate-pulse mb-8"></div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => <div key={i} className="h-32 bg-muted rounded-2xl animate-pulse"></div>)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-96 bg-muted rounded-2xl animate-pulse"></div>
          <div className="h-96 bg-muted rounded-2xl animate-pulse"></div>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="p-6 md:p-8 space-y-8 pb-20 md:pb-8">
      <PageHeader 
        title="Analytics Dashboard" 
        description="Data-driven insights into workshop tool utilization and performance."
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-none shadow-sm bg-gradient-to-br from-blue-500 to-indigo-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-blue-100 flex items-center gap-2">
              <Zap className="w-4 h-4" />
              Total Usages
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.totalUsages}</div>
            <p className="text-xs text-blue-100 mt-1">Lifetime tool interactions</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" />
              Daily Average
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">{stats.avgUsage}</div>
            <p className="text-xs text-muted-foreground mt-1">Tools used per day</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Wrench className="w-4 h-4 text-emerald-500" />
              Top Tool
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-foreground truncate">{stats.mostUsedTool}</div>
            <p className="text-xs text-muted-foreground mt-1">Most frequently utilized</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Calendar className="w-4 h-4 text-orange-500" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">{stats.recentCount}</div>
            <p className="text-xs text-muted-foreground mt-1">Last 7 days total</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Popularity Chart */}
        <Card className="border-border/50 shadow-sm overflow-hidden">
          <CardHeader className="bg-muted/30">
            <CardTitle className="text-lg font-display">Tool Popularity</CardTitle>
            <CardDescription>Frequency of use for top 10 tools</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <ChartContainer config={{ usage: { label: "Usages", color: "hsl(var(--primary))" } }}>
              <BarChart data={stats.popularityData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis 
                  dataKey="name" 
                  tickLine={false} 
                  axisLine={false} 
                  tick={{ fontSize: 12 }} 
                />
                <YAxis 
                  tickLine={false} 
                  axisLine={false} 
                  tick={{ fontSize: 12 }} 
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar 
                  dataKey="usage" 
                  radius={[4, 4, 0, 0]} 
                  fill="var(--color-usage)" 
                />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Trend Chart */}
        <Card className="border-border/50 shadow-sm overflow-hidden">
          <CardHeader className="bg-muted/30">
            <CardTitle className="text-lg font-display">Usage Trend</CardTitle>
            <CardDescription>Number of tools utilized daily (Last 14 days)</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <ChartContainer config={{ count: { label: "Tools Used", color: "hsl(var(--primary))" } }}>
              <AreaChart data={stats.trendData}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis 
                  dataKey="date" 
                  tickLine={false} 
                  axisLine={false} 
                  tick={{ fontSize: 12 }} 
                />
                <YAxis 
                  tickLine={false} 
                  axisLine={false} 
                  tick={{ fontSize: 12 }} 
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area 
                  type="monotone" 
                  dataKey="count" 
                  stroke="hsl(var(--primary))" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorCount)" 
                />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
