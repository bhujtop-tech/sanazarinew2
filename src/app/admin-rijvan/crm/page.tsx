
'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users, Building, Car, IndianRupee, ChevronRight } from 'lucide-react';
import CrmBottomNavigation from '@/components/admin/crm-bottom-navigation';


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
];

export default function AdminCrmDashboardPage() {
  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AdminHeader />
      <main className="flex-1 p-4 md:p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">CRM Dashboard</h1>
          <p className="text-muted-foreground">Select a category to manage.</p>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {crmSections.map((section) => (
            <Link href={section.href} key={section.title} className="contents">
              <Card className="hover:bg-card/90 hover:shadow-lg transition-all cursor-pointer">
                <CardHeader className="flex flex-row items-center justify-between space-y-0">
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-lg ${section.color} w-fit ${section.iconColor}`}>
                      {section.icon}
                    </div>
                    <div className="text-left">
                      <CardTitle className="text-base font-bold">{section.title}</CardTitle>
                      <CardDescription className="text-xs">{section.description}</CardDescription>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground" />
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </main>
      <CrmBottomNavigation />
    </div>
  );
}
