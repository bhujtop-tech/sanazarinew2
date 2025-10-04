
'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { LayoutDashboard, Users } from 'lucide-react';

const mainSections = [
  {
    title: 'App Dashboard',
    description: 'Manage trips, posts, and notifications for the main app.',
    icon: <LayoutDashboard className="w-8 h-8" />,
    href: '/admin-rijvan/app',
    color: 'bg-blue-100 dark:bg-blue-900/30',
    iconColor: 'text-blue-500',
  },
  {
    title: 'CRM Dashboard',
    description: 'Manage customer leads, hotels, cabs, and payments.',
    icon: <Users className="w-8 h-8" />,
    href: '/admin-rijvan/crm',
    color: 'bg-green-100 dark:bg-green-900/30',
    iconColor: 'text-green-500',
  },
];

export default function AdminHomePage() {
  return (
    <div className="flex flex-col min-h-screen bg-muted/40">
      <AdminHeader />
      <main className="flex-1 flex flex-col items-center justify-center p-4 md:p-6">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold">Admin Panel</h1>
          <p className="text-muted-foreground">Please select a dashboard to continue.</p>
        </div>

        <div className="w-full max-w-md space-y-6">
          {mainSections.map((section) => (
            <Link href={section.href} key={section.title} className="contents">
              <Card className="hover:bg-card/90 hover:shadow-lg transition-all cursor-pointer">
                <CardHeader className="flex flex-row items-center gap-4">
                  <div className={`p-4 rounded-lg ${section.color} w-fit ${section.iconColor}`}>
                    {section.icon}
                  </div>
                  <div>
                    <CardTitle className="text-xl font-bold">{section.title}</CardTitle>
                    <CardDescription>{section.description}</CardDescription>
                  </div>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
