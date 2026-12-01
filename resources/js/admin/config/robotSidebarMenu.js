import {
  LayoutDashboard,
  Layers,
  BookOpenText,
  BrainCircuit,
} from "lucide-react";
export const robotSidebarGroup = {
  title: "Smart Care Robot",
  items: [
    {
      label: "Robot Dashboard",
      href: "/admin/robot/dashboard",
      icon: LayoutDashboard,
      color: "text-indigo-500",
      permission: "robot.dashboard.view",
    },
    {
      label: "แหล่งข้อมูล",
      href: "/admin/robot/data-sources",
      icon: Layers,
      color: "text-indigo-500",
      permission: "robot.data-sources.view",
    },
    {
      label: "องค์ความรู้",
      href: "/admin/robot/knowledge",
      icon: BookOpenText,
      color: "text-indigo-500",
      permission: "robot.knowledge.view",
    },
    {
      label: "AI Lab",
      href: "/admin/robot/ai-lab",
      icon: BrainCircuit,
      color: "text-indigo-500",
      permission: "robot.ai-lab.use",
    },
  ],
};
