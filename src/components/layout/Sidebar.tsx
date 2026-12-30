import type { ReactNode } from 'react';

interface SidebarProps {
  children: ReactNode;
}

export const Sidebar = ({ children }: SidebarProps) => {
  return (
    <aside className="flex w-[288px] shrink-0 flex-col border-r border-border/80 bg-panel/95 xl:w-[312px]">
      {children}
    </aside>
  );
};
