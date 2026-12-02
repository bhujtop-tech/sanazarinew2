
'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users, Building, Car, IndianRupee, ChevronRight, Ticket, Smartphone } from 'lucide-react';
import CrmBottomNavigation from '@/components/admin/crm-bottom-navigation';
import { cn } from '@/lib/utils';


const crmSections = [
  {
    title: 'Customers',
    description: 'Manage all your customer leads.',
    icon: <Users className="w-6 h-6 text-primary" />,
    href: '/admin-rijvan/crm/customers',
    color: 'bg-blue-100 dark:bg-blue-900/30',
    iconColor: 'text-blue-500',
  },
  {
    title: 'Hotels',
    description: 'Manage hotel partnerships.',
    icon: <Building className="w-6 h-6" />,
    href: '/admin-rijvan/crm/hotels',
    color: 'bg-orange-100 dark:bg-orange-900/30',
    iconColor: 'text-orange-500',
  },
  {
    title: 'Cabs',
    description: 'Manage cab vendors & bookings.',
    icon: <Car className="w-6 h-6" />,
    href: '/admin-rijvan/crm/cabs',
    color: 'bg-green-100 dark:bg-green-900/30',
    iconColor: 'text-green-500',
  },
  {
    title: 'Payments',
    description: 'Track all payment accounts.',
    icon: <IndianRupee className="w-6 h-6" />,
    href: '/admin-rijvan/crm/payments',
    color: 'bg-purple-100 dark:bg-purple-900/30',
    iconColor: 'text-purple-500',
  },
  {
    title: 'App Tickets',
    description: 'Train ticket PDFs for the customer app.',
    icon: <Ticket className="w-6 h-6" />,
    href: '/admin-rijvan/crm/app-tickets',
    color: 'bg-emerald-100 dark:bg-emerald-900/30',
    iconColor: 'text-emerald-600',
  },
  {
    title: 'App Trips',
    description: 'Mobile number to group, date and seat for the customer app.',
    icon: <Smartphone className="w-6 h-6" />,
    href: '/admin-rijvan/crm/app-trips',
    color: 'bg-orange-100 dark:bg-orange-900/30',
    iconColor: 'text-orange-600',
  },
];

export default function AdminCrmDashboardPage() {
  return (
    <div className="flex flex-col min-h-screen bg-muted/20 pb-20 lg:pb-10">
      <AdminHeader />
      <main className="flex-1 p-4 md:p-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
                <h1 className="text-3xl font-black tracking-tight tracking-tight">CRM Dashboard</h1>
                <p className="text-muted-foreground font-medium">Manage leads and vendor relationships.</p>
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {crmSections.map((section) => (
            <Link href={section.href} key={section.title} className="contents">
              <Card className="hover:bg-card/90 transition-all cursor-pointer border-white/10 rounded-[1.5rem] shadow-sm hover:shadow-xl hover:shadow-primary/5 group">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 p-6">
                  <div className="flex items-center gap-5">
                    <div className={cn("p-4 rounded-2xl w-fit transition-transform group-hover:scale-110", section.color, section.iconColor)}>
                      {section.icon}
                    </div>
                    <div className="text-left">
                      <CardTitle className="text-xl font-black">{section.title}</CardTitle>
                      <CardDescription className="text-sm font-medium">{section.description}</CardDescription>
                    </div>
                  </div>
                  <ChevronRight className="w-6 h-6 text-muted-foreground group-hover:text-primary transition-colors" />
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </main>
      <div className="lg:hidden">
        <CrmBottomNavigation />
      </div>
    </div>
  );
}
