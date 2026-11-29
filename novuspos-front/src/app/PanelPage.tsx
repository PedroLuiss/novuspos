import { BackupOverview } from '@/features/backups/components/BackupOverview'
import { DashboardSection } from '@/features/dashboard/components/DashboardSection'
import { NotificationsPage } from '@/features/notifications/components/NotificationsPage'
import { PanelSidebar } from '@/features/panel/components/PanelSidebar'
import { ProfileOverview } from '@/features/profile/components/ProfileOverview'
import { SubscriptionOverview } from '@/features/subscription/components/SubscriptionOverview'
import { SupportOverview } from '@/features/support/components/SupportOverview'

export type PanelSection = 'general' | 'subscription' | 'backups' | 'support' | 'profile' | 'notifications'

/** Panel de Control de Clientes: portada y tres módulos conectados a la API. */
export function PanelPage({ section = 'general' }: { section?: PanelSection }) {
  return (
    <div className="w-full bg-surface font-body-md text-on-surface antialiased min-h-screen">
      <PanelSidebar />
      <div className="pl-0 lg:pl-64 transition-all">
        <main className="relative pt-16 bg-surface w-full min-h-screen">
          <div className="flex flex-col w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 gap-6">
            {section === 'subscription' ? (
              <SubscriptionOverview />
            ) : section === 'backups' ? (
              <BackupOverview />
            ) : section === 'support' ? (
              <SupportOverview />
            ) : section === 'profile' ? (
              <ProfileOverview />
            ) : section === 'notifications' ? (
              <NotificationsPage />
            ) : (
              <DashboardSection />
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
