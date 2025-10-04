
'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import AdminBottomNavigation from '@/components/admin/admin-bottom-navigation';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users, Building, Car, IndianRupee, ChevronRight } from 'lucide-react';
import Link from 'next/link';

const crmSections = [
  {
    title: 'Customers',
    description: 'Manage all your customer leads and inquiries.',
    icon: <Users className="w-8 h-8 text-primary" />,
    href: '/admin-rijvan/crm/customers',
    color: 'bg-blue-100 dark:bg-blue-900/30',
  },
  {
    title: 'Hotels',
    description: 'Coming Soon',
    icon: <Building className="w-8 h-8 text-orange-500" />,
    href: '/admin-rijvan/crm/hotels',
    color: 'bg-orange-100 dark:bg-orange-900/30',
  },
  {
    title: 'Cabs',
    description: 'Coming Soon',
    icon: <Car className="w-8 h-8 text-green-500" />,
    href: '/admin-rijvan/crm/cabs',
    color: 'bg-green-100 dark:bg-green-900/30',
  },
  {
    title: 'Payments',
    description: 'Coming Soon',
    icon: <IndianRupee className="w-8 h-8 text-purple-500" />,
    href: '/admin-rijvan/crm/payments',
    color: 'bg-purple-100 dark:bg-purple-900/30',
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

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {crmSections.map((section) => (
            <Link href={section.href} key={section.title} className="contents">
              <Card className="hover:bg-card/90 hover:shadow-lg transition-all cursor-pointer">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className={`p-4 rounded-lg ${section.color}`}>
                      {section.icon}
                    </div>
                  </div>
                  <div className="pt-4">
                    <CardTitle className="text-lg">{section.title}</CardTitle>
                    <CardDescription>{section.description}</CardDescription>
                  </div>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </main>
      <AdminBottomNavigation />
    </div>
  );
}
