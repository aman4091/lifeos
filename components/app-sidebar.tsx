"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import {
  LayoutDashboard,
  Scale,
  Target,
  CheckSquare,
  Repeat,
  Flame,
  BookOpen,
  Wallet,
  PenLine,
  Brain,
  Clock,
  Dumbbell,
  Lightbulb,
  FlaskConical,
  Compass,
  BarChart3,
  MessageSquare,
  Settings,
  Sparkles,
  Trophy,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";

const mainNavItems = [
  { title: "Dashboard", icon: LayoutDashboard, href: "/" },
  { title: "Weight & Body", icon: Scale, href: "/weight" },
  { title: "Goals", icon: Target, href: "/goals" },
  { title: "Tasks", icon: CheckSquare, href: "/todos" },
  { title: "Habits", icon: Repeat, href: "/habits" },
];

const lifeNavItems = [
  { title: "Motivation", icon: Flame, href: "/motivation" },
  { title: "Reading", icon: BookOpen, href: "/reading" },
  { title: "Finance", icon: Wallet, href: "/finance" },
  { title: "Journal", icon: PenLine, href: "/journal" },
  { title: "Mental Health", icon: Brain, href: "/mental-health" },
];

const growthNavItems = [
  { title: "Time", icon: Clock, href: "/time" },
  { title: "Workouts", icon: Dumbbell, href: "/workouts" },
  { title: "Business Ideas", icon: Lightbulb, href: "/business" },
  { title: "Experiments", icon: FlaskConical, href: "/experiments" },
  { title: "Future Plans", icon: Compass, href: "/future" },
];

const toolsNavItems = [
  { title: "Analytics", icon: BarChart3, href: "/analytics" },
  { title: "AI Chat", icon: MessageSquare, href: "/chat" },
  { title: "Settings", icon: Settings, href: "/settings" },
];

export function AppSidebar() {
  const pathname = usePathname();

  // Mock data - will be replaced with real data
  const userStats = {
    level: 1,
    xp: 0,
    xpForNextLevel: 100,
    streak: 0,
    name: "User",
  };

  const progress = (userStats.xp / userStats.xpForNextLevel) * 100;

  return (
    <Sidebar className="border-r border-border/50">
      <SidebarHeader className="border-b border-border/50 p-4">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-purple-600">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold">Life OS</h1>
            <p className="text-xs text-muted-foreground">Personal Dashboard</p>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-2">
        {/* Main Navigation */}
        <SidebarGroup>
          <SidebarGroupLabel>Main</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNavItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === item.href}
                    className="transition-colors"
                  >
                    <Link href={item.href}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Life Navigation */}
        <SidebarGroup>
          <SidebarGroupLabel>Life</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {lifeNavItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === item.href}
                    className="transition-colors"
                  >
                    <Link href={item.href}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Growth Navigation */}
        <SidebarGroup>
          <SidebarGroupLabel>Growth</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {growthNavItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === item.href}
                    className="transition-colors"
                  >
                    <Link href={item.href}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Tools Navigation */}
        <SidebarGroup>
          <SidebarGroupLabel>Tools</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {toolsNavItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === item.href}
                    className="transition-colors"
                  >
                    <Link href={item.href}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-border/50 p-4">
        <div className="space-y-3">
          {/* Streak */}
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <Flame className={`h-4 w-4 ${userStats.streak > 0 ? 'text-orange-500 fire-animation' : 'text-muted-foreground'}`} />
              <span>{userStats.streak} day streak</span>
            </div>
          </div>

          {/* Level Progress */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-yellow-500" />
                <span>Level {userStats.level}</span>
              </div>
              <span className="text-xs text-muted-foreground">
                {userStats.xp}/{userStats.xpForNextLevel} XP
              </span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
