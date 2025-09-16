import { Dashboard } from '@/components/app/dashboard';
import { AppHeader } from '@/components/app/header';
import { AppSidebar } from '@/components/app/sidebar';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';

export default function Home() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <div className="flex flex-col min-h-dvh">
          <AppHeader />
          <main className="flex-1 p-6 md:p-8">
            <Dashboard />
          </main>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
