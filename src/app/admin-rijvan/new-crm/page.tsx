'use client';

import * as React from 'react';
import {
  LayoutDashboard,
  Users,
  Clock,
  Calculator,
  BookmarkCheck,
  Compass,
  Database,
  TrendingUp,
  Settings as SettingsIcon,
  Phone,
  MessageSquare,
  CheckCircle,
  Plus,
  Search,
  Sliders,
  DollarSign,
  MapPin,
  Calendar,
  User,
  MoreVertical,
  ChevronRight,
  Eye,
  AlertCircle,
  Award,
  Sparkles,
  Download,
  Share2,
  FileText,
  UserPlus,
  RefreshCw,
  Menu,
  X,
  Folder,
  FolderOpen,
  ArrowRight,
  Check,
  AlertTriangle,
  Send,
  HelpCircle,
  Briefcase,
  Sun,
  Moon
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  getLeads,
  addLead,
  updateLead,
  deleteLead,
  getFollowUps,
  addFollowUp,
  updateFollowUp,
  getQuotes,
  addQuote,
  getBookings,
  addBooking,
  updateBooking,
  getTours,
  addTour,
  updateTour,
  getCustomers,
  getSystemSettings,
  saveSystemSettings,
  seedNewCrmDatabase,
  getGroups,
  addGroup,
  updateGroup,
  deleteGroup,
  getGoogleContacts,
  updateGoogleContact,
  addGoogleContact,
  NewLead,
  FollowUpTask,
  Quote,
  Booking,
  Tour,
  CustomerProfile,
  SystemSettings,
  LeadStage,
  TimelineEvent,
  TourGroup,
  GoogleContact
} from '@/lib/firebase/new-crm';

// --- MAIN CRM PAGE ---
export default function NextGenCRM() {
  const [activeTab, setActiveTab] = React.useState<
    'dashboard' | 'leads' | 'followups' | 'groups' | 'quotes' | 'bookings' | 'tours' | 'customers' | 'reports' | 'settings'
  >('dashboard');

  const todayStr = React.useMemo(() => new Date().toISOString().split('T')[0], []);
  const tomorrowStr = React.useMemo(() => new Date(Date.now() + 86400000).toISOString().split('T')[0], []);

  const [theme, setTheme] = React.useState<'dark' | 'light'>('dark');

  const classes = React.useMemo(() => {
    const isDark = theme === 'dark';
    return {
      bg: isDark ? 'bg-slate-900 text-slate-100' : 'bg-slate-50 text-slate-900',
      headerBg: isDark ? 'bg-slate-950/80 border-slate-900 text-white' : 'bg-white/95 border-slate-200 text-slate-900 shadow-sm',
      card: isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-xs',
      cardHover: isDark ? 'hover:border-emerald-600/40' : 'hover:border-emerald-600/40 hover:shadow-md',
      textMain: isDark ? 'text-white' : 'text-slate-900',
      textMuted: isDark ? 'text-slate-400' : 'text-slate-500',
      textDesc: isDark ? 'text-slate-350' : 'text-slate-600',
      border: isDark ? 'border-slate-800' : 'border-slate-200',
      borderMuted: isDark ? 'border-slate-900' : 'border-slate-100',
      input: isDark ? 'bg-slate-900 border-slate-850 text-white' : 'bg-white border-slate-200 text-slate-900',
      subBg: isDark ? 'bg-slate-900' : 'bg-slate-50',
      innerBg: isDark ? 'bg-slate-900/60 border-slate-850' : 'bg-slate-50 border-slate-100',
      drawer: isDark ? 'bg-slate-950 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-900',
      kpiCard: isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-sm',
    };
  }, [theme]);

  // Data State
  const [leads, setLeads] = React.useState<NewLead[]>([]);
  const [followUps, setFollowUps] = React.useState<FollowUpTask[]>([]);
  const [quotes, setQuotes] = React.useState<Quote[]>([]);
  const [bookings, setBookings] = React.useState<Booking[]>([]);
  const [tours, setTours] = React.useState<Tour[]>([]);
  const [customers, setCustomers] = React.useState<CustomerProfile[]>([]);
  const [groups, setGroups] = React.useState<TourGroup[]>([]);
  const [googleContacts, setGoogleContacts] = React.useState<GoogleContact[]>([]);
  const [settings, setSettings] = React.useState<SystemSettings | null>(null);

  // Drag and Drop State
  const [draggedLead, setDraggedLead] = React.useState<NewLead | null>(null);
  const [dragOverStage, setDragOverStage] = React.useState<LeadStage | null>(null);

  const [isLoading, setIsLoading] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState('');

  // Responsive sidebar toggles
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);

  // Modal / Form States
  const [isLeadModalOpen, setIsLeadModalOpen] = React.useState(false);
  const [isQuoteModalOpen, setIsQuoteModalOpen] = React.useState(false);
  const [isGroupModalOpen, setIsGroupModalOpen] = React.useState(false);
  const [isGoogleContactsModalOpen, setIsGoogleContactsModalOpen] = React.useState(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = React.useState(false);

  // Slide Drawer lead detail state
  const [selectedLead, setSelectedLead] = React.useState<NewLead | null>(null);
  const [newMessageText, setNewMessageText] = React.useState('');

  // Google Auth Simulation
  const [isGoogleLoggedIn, setIsGoogleLoggedIn] = React.useState(false);
  const [googleUser, setGoogleUser] = React.useState<{ name: string; email: string } | null>(null);

  // Contact Sync pre-fill link
  const [prefilledContact, setPrefilledContact] = React.useState<GoogleContact | null>(null);

  // Active Group Details View
  const [selectedGroup, setSelectedGroup] = React.useState<TourGroup | null>(null);
  const [groupFolderTab, setGroupFolderTab] = React.useState<'interested' | 'confirmed' | 'pending' | 'postponed' | 'cancelled'>('interested');
  const [manualInquiryToAssign, setManualInquiryToAssign] = React.useState<string>('');

  // Costing State inside Quotation modal
  const [quoteDestination, setQuoteDestination] = React.useState('');
  const [quoteDays, setQuoteDays] = React.useState<number>(5);
  const [quotePax, setQuotePax] = React.useState<number>(2);
  const [quoteHotelCategory, setQuoteHotelCategory] = React.useState('Mid-Range');
  const [quoteTransport, setQuoteTransport] = React.useState('Ertiga');

  // Migrating lead to booking state
  const [bookingLeadId, setBookingLeadId] = React.useState('');

  // Active Tour Groups View Mode state ('grid' | 'list')
  const [groupViewMode, setGroupViewMode] = React.useState<'grid' | 'list'>('grid');
  
  // Tour Groups Tab view mode ('grid' | 'list')
  const [groupsTabMode, setGroupsTabMode] = React.useState<'grid' | 'list'>('grid');

  const { toast } = useToast();

  // Load All Data
  const loadAllData = async () => {
    try {
      setIsLoading(true);
      const l = await getLeads();
      const f = await getFollowUps();
      const q = await getQuotes();
      const b = await getBookings();
      const t = await getTours();
      const c = await getCustomers();
      const g = await getGroups();
      const gc = await getGoogleContacts();
      const s = await getSystemSettings();

      setLeads(l);
      setFollowUps(f);
      setQuotes(q);
      setBookings(b);
      setTours(t);
      setCustomers(c);
      setGroups(g);
      setGoogleContacts(gc);
      setSettings(s);
    } catch (e) {
      toast({
        title: "Load Error",
        description: "Failed to connect to databases.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    loadAllData();

    // Load Google Identity Services dynamically
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);

    // Recover stored Google session
    const storedToken = localStorage.getItem('google_access_token');
    const storedUser = localStorage.getItem('google_user');
    if (storedToken && storedUser) {
      setIsGoogleLoggedIn(true);
      setGoogleUser(JSON.parse(storedUser));
    }

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  // Automatically fetch fresh Google Contacts when modal is opened and token is stored
  React.useEffect(() => {
    if (isGoogleContactsModalOpen) {
      const storedToken = localStorage.getItem('google_access_token');
      if (storedToken) {
        fetchRealGoogleContacts(storedToken);
      }
    }
  }, [isGoogleContactsModalOpen]);

  // Fetch real Google Contacts from Google People API
  const fetchRealGoogleContacts = async (accessToken: string) => {
    try {
      setIsLoading(true);
      // Request metadata field to get contact creation/update time
      const res = await fetch(
        'https://people.googleapis.com/v1/people/me/connections?personFields=names,phoneNumbers,addresses,metadata&pageSize=100',
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );
      const data = await res.json();

      // Auto handle expired sessions
      if (data.error && (data.error.status === 'UNAUTHENTICATED' || data.error.code === 401)) {
        handleGoogleLogout();
        throw new Error('Your Google session has expired. Please sign in again.');
      }

      if (data.error) {
        throw new Error(data.error.message || 'Failed to fetch contacts from Google.');
      }

      const connections = data.connections || [];
      const parsedContacts = connections
        .map((conn: any) => {
          const name = conn.names?.[0]?.displayName || 'Unknown Name';
          let mobileNumber = conn.phoneNumbers?.[0]?.value || '';
          // Strip white spaces & format numbers cleanly
          mobileNumber = mobileNumber.replace(/\s+/g, '');
          const city = conn.addresses?.[0]?.city || conn.addresses?.[0]?.formattedValue || 'Unknown City';

          // Extract Google last update time in local browser date YYYY-MM-DD
          const rawDate = conn.metadata?.sources?.[0]?.updateTime;
          let googleUpdateTime = '';
          if (rawDate) {
            const dateObj = new Date(rawDate);
            const year = dateObj.getFullYear();
            const month = String(dateObj.getMonth() + 1).padStart(2, '0');
            const day = String(dateObj.getDate()).padStart(2, '0');
            googleUpdateTime = `${year}-${month}-${day}`;
          } else {
            const dateObj = new Date();
            const year = dateObj.getFullYear();
            const month = String(dateObj.getMonth() + 1).padStart(2, '0');
            const day = String(dateObj.getDate()).padStart(2, '0');
            googleUpdateTime = `${year}-${month}-${day}`;
          }

          return { name, mobileNumber, city, synced: false, googleUpdateTime };
        })
        .filter((c: any) => c.mobileNumber);

      const existingLeads = await getLeads();
      const existingLeadMobiles = new Set(existingLeads.map(l => l.mobileNumber.trim()));

      const existingGoogleContacts = await getGoogleContacts();

      // Dynamic import firebase modules to prevent top-level clashes
      const { doc, deleteDoc } = await import('firebase/firestore');
      const { db } = await import('@/lib/firebase');

      // Clear all unsynced Google Contacts inside CRM database
      for (const gc of existingGoogleContacts) {
        if (!gc.synced) {
          const docRef = doc(db, 'new_google_contacts', gc.id!);
          await deleteDoc(docRef);
        }
      }

      let addedCount = 0;
      for (const pc of parsedContacts) {
        const isSynced = existingLeadMobiles.has(pc.mobileNumber.trim());
        const alreadyExists = existingGoogleContacts.some(
          gc => gc.mobileNumber.trim() === pc.mobileNumber.trim()
        );
        if (!alreadyExists) {
          await addGoogleContact({
            ...pc,
            synced: isSynced
          });
          addedCount++;
        }
      }

      toast({
        title: "Real Contacts Synced",
        description: `Successfully loaded and synced ${parsedContacts.length} contacts from your Google Account!`
      });
      await loadAllData();
    } catch (err: any) {
      toast({
        title: "Google Sync Error",
        description: err.message || "Failed to load Google Contacts.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Google Login Handler via GIS Token Flow
  const handleGoogleLogin = () => {
    const clientId = settings?.googleClientId;

    if (!clientId) {
      toast({
        title: "Google Client ID Missing",
        description: "Configure your custom Google Client ID in Command Center -> Master Config (settings tab) first!",
        variant: "destructive"
      });
      setActiveTab('settings');
      return;
    }

    try {
      setIsLoading(true);
      const client = (window as any).google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: 'https://www.googleapis.com/auth/contacts.readonly',
        callback: async (tokenResponse: any) => {
          if (tokenResponse && tokenResponse.access_token) {
            setIsGoogleLoggedIn(true);
            setGoogleUser({
              name: 'Sanzari Admin Hub',
              email: 'sahil.sanzari@gmail.com'
            });
            // Save session to localStorage to prevent repeated login prompt
            localStorage.setItem('google_access_token', tokenResponse.access_token);
            localStorage.setItem('google_user', JSON.stringify({
              name: 'Sanzari Admin Hub',
              email: 'sahil.sanzari@gmail.com'
            }));
            await fetchRealGoogleContacts(tokenResponse.access_token);
          } else {
            setIsLoading(false);
            toast({
              title: "Authentication Failed",
              description: "Google Auth popup was closed or access was denied.",
              variant: "destructive"
            });
          }
        },
      });
      client.requestAccessToken();
    } catch (e: any) {
      setIsLoading(false);
      toast({
        title: "OAuth Initialization Failed",
        description: "Google accounts client not loaded yet. Wait a second and try again.",
        variant: "destructive"
      });
    }
  };

  const handleGoogleLogout = () => {
    setIsGoogleLoggedIn(false);
    setGoogleUser(null);
    localStorage.removeItem('google_access_token');
    localStorage.removeItem('google_user');
    toast({
      title: "Logged Out",
      description: "Google session cleared."
    });
  };

  // Seed Data Trigger
  const handleSeedDatabase = async () => {
    if (confirm("Are you sure you want to seed the database with high fidelity mockup data? This will clear existing records in new CRM collections.")) {
      try {
        setIsLoading(true);
        await seedNewCrmDatabase();
        toast({
          title: "Seeding Complete",
          description: "Premium mock data successfully seeded!",
        });
        await loadAllData();
      } catch (e) {
        toast({
          title: "Seeding Failed",
          description: String(e),
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    }
  };

  // Follow up completion logic
  const handleCompleteTask = async (task: FollowUpTask) => {
    try {
      await updateFollowUp(task.id!, { status: 'completed' });
      toast({
        title: "Task Completed",
        description: `Successfully completed task for ${task.customerName}`
      });
      loadAllData();
    } catch (e) {
      toast({
        title: "Error",
        description: "Failed to complete task.",
        variant: "destructive"
      });
    }
  };

  // Snooze task logic (Postpone due date by X days)
  const handleSnoozeTask = async (task: FollowUpTask, days: number) => {
    try {
      const today = new Date();
      // If task is overdue, snooze from today. Otherwise, snooze from current dueDate.
      const baseDate = new Date(task.dueDate) < today ? today : new Date(task.dueDate);
      const newDueDate = new Date(baseDate.getTime() + days * 86400000).toISOString().split('T')[0];
      
      await updateFollowUp(task.id!, { dueDate: newDueDate });
      
      // Log event on lead timeline
      if (task.leadId) {
        await addTimelineEventCustom(task.leadId, `Follow-up task postponed by ${days} day(s) to ${newDueDate}`);
      }

      toast({
        title: "Task Snoozed ⏰",
        description: `Postponed by ${days} day(s) to ${newDueDate}`
      });
      loadAllData();
    } catch (e) {
      toast({
        title: "Snooze Failed",
        description: "Failed to postpone task.",
        variant: "destructive"
      });
    }
  };

  // Delete lead logic
  const handleDeleteLead = async (leadId: string) => {
    if (confirm("Are you sure you want to delete this inquiry? This action will also delete all associated follow-up tasks!")) {
      try {
        setIsLoading(true);
        await deleteLead(leadId);
        toast({
          title: "Inquiry Deleted 🗑️",
          description: "The travel inquiry has been successfully deleted from the CRM."
        });
        setSelectedLead(null);
        await loadAllData();
      } catch (e) {
        toast({
          title: "Deletion Failed",
          description: "Could not delete the inquiry from the database.",
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    }
  };

  // Regex Auto-rescheduling parser when logging timeline note
  const parseNoteAndScheduleFollowup = async (lead: NewLead, noteText: string) => {
    let daysToSchedule = 0;
    
    // Match "tomorrow"
    if (/tomorrow/i.test(noteText)) {
      daysToSchedule = 1;
    }
    // Match "next week"
    else if (/next week/i.test(noteText)) {
      daysToSchedule = 7;
    }
    // Match "after X days" or "in X days"
    else {
      const dayMatch = noteText.match(/(?:after|in)\s+(\d+)\s+day/i);
      if (dayMatch && dayMatch[1]) {
        daysToSchedule = parseInt(dayMatch[1]);
      } else {
        const weekMatch = noteText.match(/(?:after|in)\s+(\d+)\s+week/i);
        if (weekMatch && weekMatch[1]) {
          daysToSchedule = parseInt(weekMatch[1]) * 7;
        }
      }
    }

    if (daysToSchedule > 0) {
      const futureDate = new Date(Date.now() + daysToSchedule * 86400000).toISOString().split('T')[0];
      
      // 1. Mark existing pending followups of this lead as completed so we don't have duplicates
      const activeFollowups = followUps.filter(f => f.leadId === lead.id && f.status === 'pending');
      for (const oldTask of activeFollowups) {
        await updateFollowUp(oldTask.id!, { status: 'completed' });
      }

      // 2. Add the new scheduled follow-up
      await addFollowUp({
        leadId: lead.id || '',
        customerName: lead.name,
        mobileNumber: lead.mobileNumber,
        destination: lead.destination,
        dueTime: '12:00 PM',
        dueDate: futureDate,
        currentStage: lead.stage,
        status: 'pending',
        type: 'Call',
        notes: `Auto-scheduled from timeline: "${noteText}"`
      });

      toast({
        title: "Smart Rescheduling Triggered ⏰",
        description: `Next action set for ${futureDate}. Previous pending tasks completed.`
      });
    }
  };

  // Add timeline comment to lead
  const handleSendMessage = async (lead: NewLead) => {
    if (!newMessageText.trim()) return;
    try {
      const updatedTimeline: TimelineEvent[] = [
        ...(lead.timeline || []),
        {
          type: 'outgoing_msg',
          message: newMessageText,
          timestamp: new Date(),
          sender: 'Sahil (Super Admin)'
        }
      ];
      await updateLead(lead.id!, { timeline: updatedTimeline });

      // Smart follow up rescheduler check
      await parseNoteAndScheduleFollowup(lead, newMessageText);

      setNewMessageText('');

      // refresh
      const refreshedLeads = await getLeads();
      setLeads(refreshedLeads);
      const match = refreshedLeads.find(l => l.id === lead.id);
      if (match) setSelectedLead(match);

      const refreshedFollowups = await getFollowUps();
      setFollowUps(refreshedFollowups);

      toast({
        title: "Timeline Updated",
        description: "Log added to travel inquiry record."
      });
    } catch (e) {
      toast({
        title: "Error",
        description: "Could not send message log.",
        variant: "destructive"
      });
    }
  };

  // Sync Google contact into wizard pre-fill
  const handlePrefillGoogleContact = (contact: GoogleContact) => {
    setPrefilledContact(contact);
    setIsGoogleContactsModalOpen(false);
    setIsLeadModalOpen(true);
  };

  // Group Google Contacts by day (Today vs Others)
  const groupedContacts = React.useMemo(() => {
    const getLocalDateString = (date: Date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    const todayStr = getLocalDateString(new Date());

    const groups: {
      today: GoogleContact[];
      others: GoogleContact[];
    } = {
      today: [],
      others: []
    };

    // Sort contacts: Unsynced first, then by date descending
    const sorted = [...googleContacts].sort((a, b) => {
      if (a.synced !== b.synced) {
        return a.synced ? 1 : -1;
      }
      const timeA = a.googleUpdateTime || '';
      const timeB = b.googleUpdateTime || '';
      return timeB.localeCompare(timeA);
    });

    sorted.forEach(c => {
      const updateDate = c.googleUpdateTime || '';
      if (updateDate === todayStr) {
        groups.today.push(c);
      } else {
        groups.others.push(c);
      }
    });

    return groups;
  }, [googleContacts]);

  // Smart Group Opportunity Auto Detection Logic
  const groupOpportunities = React.useMemo(() => {
    const activeLeads = leads.filter(l => l.stage !== 'LOST'); // Active pipelines including NEW stage
    const counts: Record<string, { destination: string; month: string; leads: NewLead[] }> = {};

    activeLeads.forEach(l => {
      if (!l.travelDate || l.travelDate.length < 7) return;
      const month = l.travelDate.substring(0, 7); // e.g. "2026-06"
      const key = `${l.destination.toUpperCase()}_${month}`;
      if (!counts[key]) {
        counts[key] = { destination: l.destination, month, leads: [] };
      }
      counts[key].leads.push(l);
    });

    return Object.values(counts).filter(opp => {
      if (opp.leads.length < 3) return false;
      // Check if a group already exists
      const exists = groups.some(g => g.destination.toLowerCase() === opp.destination.toLowerCase() && g.month === opp.month);
      return !exists;
    });
  }, [leads, groups]);

  // Create Group Folder from Auto Opportunity Banner
  const handleCreateGroupFromOpportunity = async (opp: { destination: string; month: string; leads: NewLead[] }) => {
    try {
      setIsLoading(true);
      const groupName = `${opp.destination.toUpperCase()} ${opp.month} EXCLUSIVE GROUP`;
      const leadIds = opp.leads.map(l => l.id || '');

      await addGroup({
        name: groupName,
        destination: opp.destination,
        month: opp.month,
        status: 'Opportunity',
        assignedInquiries: leadIds
      });

      toast({
        title: "Group Folder Created",
        description: `Successfully bundled ${opp.leads.length} Goa leads into the new Group Folder.`
      });
      await loadAllData();
    } catch (e) {
      toast({
        title: "Error",
        description: "Failed to create group from opportunity.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Manual Assign Lead to Group Folder
  const handleManualAssignToGroup = async () => {
    if (!selectedGroup || !manualInquiryToAssign) return;
    try {
      setIsLoading(true);
      const updatedAssigned = [...(selectedGroup.assignedInquiries || [])];
      if (!updatedAssigned.includes(manualInquiryToAssign)) {
        updatedAssigned.push(manualInquiryToAssign);
        await updateGroup(selectedGroup.id!, { assignedInquiries: updatedAssigned });
        toast({
          title: "Lead Assigned",
          description: "Inquiry successfully assigned to this group folder."
        });
        await loadAllData();
        // Update selected group reference
        const refreshedGroups = await getGroups();
        const updatedG = refreshedGroups.find(g => g.id === selectedGroup.id);
        if (updatedG) setSelectedGroup(updatedG);
      }
      setManualInquiryToAssign('');
    } catch (e) {
      toast({
        title: "Error",
        description: "Failed to assign lead.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Convert Lead / Migrated to Confirmed Booking
  const handleConvertLeadToBooking = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const lead = leads.find(l => l.id === bookingLeadId);
    if (!lead) return;

    try {
      setIsLoading(true);
      const totalAmount = Number(formData.get('totalAmount'));
      const advancePaid = Number(formData.get('advancePaid'));

      // 1. Add Confirmed Booking
      await addBooking({
        leadId: lead.id || '',
        mobileNumber: lead.mobileNumber,
        customerName: lead.name,
        destination: lead.destination,
        travelDate: lead.travelDate,
        pax: lead.pax,
        stage: 'Advance Received',
        hotelStatus: 'Pending',
        cabStatus: 'Pending',
        paymentStatus: 'Advance Paid',
        voucherStatus: 'Pending',
        totalAmount,
        advancePaid,
        balanceDue: totalAmount - advancePaid
      });

      // 2. Update Lead Stage to Converted
      await updateLead(lead.id!, { stage: 'QUALIFIED' }); // Transitioning Stage
      await addTimelineEventCustom(lead.id!, 'Lead successfully converted to Booking! Advance payment logged.');

      toast({
        title: "Conversion Successful",
        description: `Successfully converted lead for ${lead.name} and logged advance payment.`
      });

      setIsBookingModalOpen(false);
      await loadAllData();
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to convert lead to booking.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const addTimelineEventCustom = async (leadId: string, message: string) => {
    const updated = leads.find(l => l.id === leadId);
    if (!updated) return;
    const timeline = [...(updated.timeline || []), {
      type: 'system' as const,
      message,
      timestamp: new Date()
    }];
    await updateLead(leadId, { timeline });
  };

  // Date-based follow up priority helper
  const getFollowupOverdueStatus = React.useCallback((dueDateStr: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDateStr);
    due.setHours(0, 0, 0, 0);

    const diffTime = today.getTime() - due.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) return null;
    if (diffDays === 1) {
      return { label: '🔴 OVERDUE (1 Day Overdue)', color: 'bg-rose-600/10 text-rose-400 border border-rose-500/20 font-black', priority: 1 };
    }
    if (diffDays === 2) {
      return { label: '🚨 AT RISK (2 Days Overdue)', color: 'bg-amber-600/10 text-amber-400 border border-amber-500/20 font-black', priority: 2 };
    }
    return { label: `⚠️ URGENT FOLLOW-UP (${diffDays} Days Overdue)`, color: 'bg-red-950 text-red-200 border-2 border-red-500 animate-pulse font-extrabold', priority: 3 };
  }, []);

  // Hot Leads Logic (travel date within 30 days, or requested price)
  const isHotLead = (lead: NewLead) => {
    if (!lead.travelDate) return false;
    const travel = new Date(lead.travelDate);
    const today = new Date();
    const diffTime = travel.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    const notesContainPrice = lead.notes?.toLowerCase().includes('price') || lead.notes?.toLowerCase().includes('discount') || lead.notes?.toLowerCase().includes('cost');

    return (diffDays > 0 && diffDays <= 30) || notesContainPrice || lead.pax >= 6;
  };

  // Filter items globally based on search query
  const filteredLeads = leads.filter(l =>
    l.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    l.destination.toLowerCase().includes(searchQuery.toLowerCase()) ||
    l.mobileNumber.includes(searchQuery)
  );

  // Live Costing calculation logic in Quotation constructor
  const calculatedQuotePrice = React.useMemo(() => {
    const baseHotel = quoteDays * 3500;
    const transportMultiplier = quoteTransport === 'Tempo Traveler' ? 6500 : quoteTransport === 'Innova Crysta' ? 4500 : 3000;
    const baseTransport = quoteDays * transportMultiplier;
    const subtotal = baseHotel + baseTransport;
    const markup = subtotal * 0.15; // 15% Markup
    const tax = (subtotal + markup) * 0.05; // 5% GST
    return {
      subtotal,
      markup,
      tax,
      total: subtotal + markup + tax
    };
  }, [quoteDays, quoteTransport]);

  return (
    <div className={`flex min-h-screen font-sans w-full max-w-[100vw] overflow-x-hidden ${theme === 'light' ? 'sanzari-light bg-slate-50 text-slate-900' : 'bg-slate-950 text-slate-100'}`}>

      <style dangerouslySetInnerHTML={{
        __html: `
        /* Hide all scrollbars globally across browsers */
        ::-webkit-scrollbar {
          width: 0px !important;
          height: 0px !important;
          background: transparent !important;
          display: none !important;
        }
        * {
          scrollbar-width: none !important;
          -ms-overflow-style: none !important;
        }
        
        .sanzari-light::-webkit-scrollbar,
        .sanzari-light *::-webkit-scrollbar {
          width: 0px !important;
          height: 0px !important;
          background: transparent !important;
          display: none !important;
        }
        .sanzari-light,
        .sanzari-light * {
          scrollbar-width: none !important;
          -ms-overflow-style: none !important;
        }

        .sanzari-light .bg-slate-900 {
          background-color: #f8fafc !important;
          color: #0f172a !important;
        }
        .sanzari-light .bg-slate-950 {
          background-color: #ffffff !important;
          color: #0f172a !important;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -2px rgba(0, 0, 0, 0.05) !important;
          border-color: #e2e8f0 !important;
        }
        .sanzari-light .border-slate-800,
        .sanzari-light .border-slate-900,
        .sanzari-light .border-slate-850 {
          border-color: #e2e8f0 !important;
        }
        .sanzari-light .text-white,
        .sanzari-light .text-slate-100,
        .sanzari-light .text-slate-200,
        .sanzari-light .text-slate-350 {
          color: #0f172a !important;
        }
        
        /* Targeted overrides for dark badges and buttons to maintain white text */
        .sanzari-light .bg-emerald-600,
        .sanzari-light .bg-emerald-600 *,
        .sanzari-light .bg-emerald-700,
        .sanzari-light .bg-emerald-700 *,
        .sanzari-light .bg-emerald-800,
        .sanzari-light .bg-emerald-800 *,
        .sanzari-light .bg-emerald-950,
        .sanzari-light .bg-emerald-950 *,
        .sanzari-light .bg-red-800,
        .sanzari-light .bg-red-800 *,
        .sanzari-light .bg-red-950,
        .sanzari-light .bg-red-950 *,
        .sanzari-light .bg-rose-600,
        .sanzari-light .bg-rose-600 *,
        .sanzari-light .bg-purple-600,
        .sanzari-light .bg-purple-600 *,
        .sanzari-light .bg-amber-500,
        .sanzari-light .bg-amber-500 * {
          color: #ffffff !important;
        }
        
        /* Emerald & color-curated chip contrast overrides in Light Mode */
        .sanzari-light .text-emerald-400 {
          color: #065f46 !important; /* Deep emerald-800 for high-contrast readability */
        }
        .sanzari-light .bg-emerald-950\\/30 {
          background-color: #d1fae5 !important; /* Soft emerald-100 background */
          border-color: #a7f3d0 !important; /* emerald-200 border */
        }
        .sanzari-light .text-emerald-500 {
          color: #059669 !important; /* Deepen emerald-500 to emerald-600 */
        }
        .sanzari-light .text-sky-500 {
          color: #0284c7 !important; /* Deepen sky-500 to sky-600 */
        }
        .sanzari-light .text-purple-500 {
          color: #9333ea !important; /* Deepen purple-500 to purple-600 */
        }

        .sanzari-light .text-slate-300 {
          color: #334155 !important;
        }
        .sanzari-light .text-slate-400 {
          color: #475569 !important;
        }
        .sanzari-light .text-slate-500 {
          color: #64748b !important;
        }
        .sanzari-light .bg-slate-900\\/60 {
          background-color: #f1f5f9 !important;
        }
        .sanzari-light .bg-slate-950\\/50 {
          background-color: #f1f5f9 !important; /* Premium background for followup lists */
          border-color: #cbd5e1 !important;
        }
        .sanzari-light .bg-slate-950\\/60 {
          background-color: #f1f5f9 !important; /* Premium background for Kanban Columns */
          border-color: #cbd5e1 !important;
        }
        .sanzari-light .divide-slate-900 > * + * {
          border-color: #e2e8f0 !important;
        }
        .sanzari-light .hover\\:bg-slate-900\\/40:hover {
          background-color: #f1f5f9 !important;
        }
        .sanzari-light .bg-slate-905 {
          background-color: #f1f5f9 !important;
        }
        
        /* Modals & Dialogs portalled to body */
        body:has(.sanzari-light) [role="dialog"],
        body:has(.sanzari-light) .fixed {
          background-color: #ffffff !important;
          color: #0f172a !important;
          border-color: #e2e8f0 !important;
        }
        body:has(.sanzari-light) [role="dialog"] input,
        body:has(.sanzari-light) [role="dialog"] select,
        body:has(.sanzari-light) [role="dialog"] textarea,
        body:has(.sanzari-light) .fixed input,
        body:has(.sanzari-light) .fixed select,
        body:has(.sanzari-light) .fixed textarea {
          background-color: #ffffff !important;
          color: #0f172a !important;
          border-color: #cbd5e1 !important;
        }
        body:has(.sanzari-light) [role="dialog"] label,
        body:has(.sanzari-light) .fixed label {
          color: #475569 !important;
        }
        body:has(.sanzari-light) [role="dialog"] .bg-slate-50,
        body:has(.sanzari-light) [role="dialog"] .bg-slate-950\\/80,
        body:has(.sanzari-light) .fixed .bg-slate-50,
        body:has(.sanzari-light) .fixed .bg-slate-950\\/80 {
          background-color: #f8fafc !important;
          color: #0f172a !important;
          border-color: #e2e8f0 !important;
        }
        
        /* Exclude Sidebar */
        .sanzari-light aside,
        .sanzari-light aside * {
          background-color: initial !important;
          color: initial !important;
          border-color: initial !important;
        }
        .sanzari-light aside {
          background-color: #020617 !important;
          border-color: #0f172a !important;
        }
      `}} />

      {/* 1. PREMIUM DARK METALLIC SIDEBAR NAVIGATION (EMERALD HIGHLIGHTS) */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-950 text-white flex flex-col shrink-0 border-r border-slate-900 shadow-2xl transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:h-screen ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}>
        {/* Brand Header */}
        <div className="p-4 border-b border-slate-900 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-600 shadow-md shadow-emerald-500/20 text-white flex items-center justify-center">
              <Compass className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-sm tracking-tight bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent uppercase">Sanzari Tourism</span>
              <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest leading-none">Inquiry Operating OS</span>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(false)} className="lg:hidden text-slate-400 hover:text-white h-8 w-8">
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Sidebar Nav Items (Highly Dense & Elegant) */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'leads', label: 'Inquiries', icon: Users, badge: leads.filter(l => l.stage === 'NEW').length },
            { id: 'followups', label: 'Follow-ups', icon: Clock, badge: followUps.filter(f => f.status === 'pending').length },
            { id: 'groups', label: 'Group Builder', icon: Folder, badge: groups.length },
            { id: 'quotes', label: 'Quotes', icon: Calculator },
            { id: 'bookings', label: 'Bookings', icon: BookmarkCheck },
            { id: 'tours', label: 'Tours', icon: Compass },
            { id: 'customers', label: 'Customers', icon: Database },
            { id: 'reports', label: 'Reports', icon: TrendingUp },
            { id: 'settings', label: 'Settings', icon: SettingsIcon },
          ].map((item) => {
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id as any);
                  setSelectedLead(null);
                  setSelectedGroup(null);
                  setIsSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all duration-150 group text-left ${isActive
                    ? "bg-gradient-to-r from-emerald-600 to-emerald-700 text-white font-extrabold shadow-lg shadow-emerald-600/15 border border-emerald-500/20"
                    : "text-slate-400 hover:bg-slate-900 hover:text-white"
                  }`}
              >
                <div className="flex items-center gap-3">
                  <item.icon className={`h-4.5 w-4.5 transition-transform duration-150 group-hover:scale-105 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-emerald-500'}`} />
                  <span className="text-[12.5px] font-bold tracking-wide">{item.label}</span>
                </div>
                {item.badge ? (
                  <span className={`px-2 py-0.5 rounded-lg text-[9px] font-black leading-none ${isActive ? 'bg-white text-emerald-700' : 'bg-emerald-600/20 text-emerald-400'}`}>
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Premium Help Widget */}
        <div className="mx-3 my-2 p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 flex flex-col gap-2 shadow-inner shrink-0">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-emerald-500" />
            <span className="text-[11.5px] font-extrabold text-slate-200">Sanzari Admin Hub</span>
          </div>
          <p className="text-[9.5px] text-slate-400 leading-relaxed">Exclusive pricing, smart follow-up triggers, & automated Goa group building opportunities.</p>
        </div>

        {/* Sidebar Footer */}
        <div className="p-3.5 border-t border-slate-900 space-y-2.5">
          <div className="flex items-center gap-3 px-1 pt-1">
            <div className="w-9 h-9 rounded-xl bg-emerald-800 flex items-center justify-center font-extrabold text-sm text-white shadow-md border border-emerald-500/20">
              S
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-extrabold text-white leading-tight">Sahil Sanzari</span>
              <span className="text-[9px] text-slate-400 uppercase font-black tracking-widest leading-none">Super Admin</span>
            </div>
          </div>
        </div>
      </aside>

      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-xs lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* 2. MAIN APPLICATION CONTENT AREA */}
      <main className={`flex-1 flex flex-col min-h-screen relative overflow-y-auto overflow-x-hidden transition-colors duration-250 ${classes.bg}`}>

        {/* COMPACT TOP STATUS BAR */}
        <header className={`h-16 border-b px-6 flex items-center justify-between sticky top-0 z-30 shadow-md backdrop-blur-md transition-all duration-250 ${classes.headerBg}`}>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(true)} className="lg:hidden text-slate-300 h-9 w-9">
              <Menu className="h-5 w-5" />
            </Button>
            <div className="flex flex-col">
              <h1 className={`text-sm md:text-base font-extrabold tracking-tight flex items-center gap-2 transition-colors duration-250 ${classes.textMain}`}>
                Sahil <span className="animate-bounce">👋</span>
              </h1>
              <p className="text-[10px] text-emerald-500 font-bold uppercase tracking-wider hidden md:block">Next-Gen Tour Operating System</p>
            </div>
          </div>

          {/* Google Auth Indicator & Sync Contacts Actions */}
          <div className="flex items-center gap-3">
            {/* Theme Toggle Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className={`rounded-xl h-8.5 w-8.5 border transition-all ${theme === 'dark'
                  ? 'border-slate-800 text-amber-400 hover:bg-slate-900 hover:text-amber-300'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
            >
              {theme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
            </Button>

            {isGoogleLoggedIn ? (
              <div className="flex items-center gap-2">
                <div className="hidden md:flex flex-col text-right">
                  <span className="text-xs font-bold text-slate-200">{googleUser?.name}</span>
                  <span className="text-[8.5px] text-emerald-500 font-bold leading-none">Google Account Synced</span>
                </div>
                <Button
                  onClick={() => setIsGoogleContactsModalOpen(true)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] h-8.5 rounded-xl px-3.5 gap-1.5 shadow-lg shadow-emerald-600/10"
                >
                  <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                  Sync Contacts
                </Button>
                <Button variant="ghost" size="sm" onClick={handleGoogleLogout} className="text-slate-400 hover:text-white text-[10px] font-bold">
                  Disconnect
                </Button>
              </div>
            ) : (
              <Button
                onClick={handleGoogleLogin}
                className="bg-slate-900 border border-slate-800 hover:bg-slate-800 text-white font-bold text-[11px] h-8.5 rounded-xl px-3.5 gap-2"
              >
                {/* SVG for Google G */}
                <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.9h6.69c-.29 1.5-.1.84-2.43 2.96v2.45h3.9c2.3-2.12 3.58-5.24 3.58-9.24z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.9-2.45c-1.08.72-2.48 1.15-4.03 1.15-3.1 0-5.72-2.1-6.66-4.9H1.31v2.53C3.26 21.05 7.31 24 12 24z" />
                  <path fill="#FBBC05" d="M5.34 14.89c-.24-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V7.78H1.31C.47 9.47 0 11.3 0 13.2s.47 3.73 1.31 5.42l4.03-3.13z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.95 1.31 6.88l4.03 3.13c.94-2.8 3.56-4.9 6.66-4.9z" />
                </svg>
                Sign In Google
              </Button>
            )}

            <Button
              onClick={() => setIsLeadModalOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] h-8.5 rounded-xl gap-1 shadow-lg shadow-emerald-600/10 active:scale-95 px-3.5"
            >
              <Plus className="h-4 w-4" />
              Add Lead
            </Button>

            <Button
              onClick={() => {
                // Initialize default quote form values
                setQuoteDestination('');
                setQuoteDays(5);
                setQuotePax(2);
                setQuoteHotelCategory('Mid-Range');
                setQuoteTransport('Ertiga');
                setIsQuoteModalOpen(true);
              }}
              className="bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-slate-800 font-extrabold text-[11px] h-8.5 rounded-xl gap-1.5 px-3.5"
            >
              <Calculator className="h-3.5 w-3.5 text-emerald-500" />
              Quote
            </Button>
          </div>
        </header>

        {/* CONTAINER FOR ACTIVE MODULES */}
        <div className="p-6 flex-1 w-full max-w-full space-y-6">

          {/* pulsating Smart Group Alert Banner */}
          {activeTab === 'dashboard' && groupOpportunities.length > 0 && (
            <div className="animate-pulse bg-gradient-to-r from-emerald-950 via-emerald-900 to-slate-950 border border-emerald-500/30 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl shadow-emerald-950/20">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div className="text-left">
                  <span className="text-[9px] font-black uppercase text-emerald-400 tracking-widest leading-none bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">Auto Group Opportunity</span>
                  <h4 className="font-extrabold text-sm text-white mt-1">
                    NEW GROUP OPPORTUNITY: {groupOpportunities[0].destination.toUpperCase()} ({groupOpportunities[0].leads.length} Inquiries detected for Travel Month: {groupOpportunities[0].month})
                  </h4>
                  <p className="text-xs text-slate-400">Bundle these duplicate Goa destination inquiries into a clean collaborative Group Folder folder now.</p>
                </div>
              </div>
              <Button
                onClick={() => handleCreateGroupFromOpportunity(groupOpportunities[0])}
                className="bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs h-9.5 rounded-xl px-5 gap-1.5 shadow-lg active:scale-95 shrink-0"
              >
                <FolderOpen className="h-4 w-4" />
                Create Group Folder
              </Button>
            </div>
          )}

          {isLoading ? (
            <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
              <RefreshCw className="h-8 w-8 text-emerald-500 animate-spin" />
              <p className="text-xs font-black uppercase tracking-widest text-slate-400">Loading Travel Inquiry OS...</p>
            </div>
          ) : (
            <>
              {/* Tab: CommandCenter Dashboard */}
              {activeTab === 'dashboard' && (
                <div className="space-y-6 animate-in fade-in duration-200">
 
                   {/* KPI Metrics Dashboard Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
                    {[
                      { title: 'FOLLOW-UPS DUE', count: followUps.filter(f => f.status === 'pending').length, detail: 'Pending calling tasks', color: theme === 'light' ? 'bg-white border-slate-200/80 text-slate-800 shadow-sm' : 'bg-slate-950 border-slate-900 text-white' },
                      { title: 'OVERDUE', count: followUps.filter(f => f.status === 'pending' && f.dueDate < todayStr).length, detail: 'Missed actions', color: theme === 'light' ? 'bg-rose-50/50 border-rose-150 text-rose-700 shadow-sm' : 'border-red-950/40 border-red-900/30 text-rose-455 bg-slate-950' },
                      { title: 'HOT LEADS', count: leads.filter(l => l.stage !== 'LOST' && isHotLead(l)).length, detail: 'High priority bookings', color: theme === 'light' ? 'bg-white border-slate-200/80 text-slate-800 shadow-sm' : 'bg-slate-950 border-slate-900 text-white' },
                      { title: 'GROUP OPPORTUNITIES', count: groupOpportunities.length, detail: 'Auto destination bundles', color: theme === 'light' ? 'bg-white border-slate-200/80 text-slate-800 shadow-sm' : 'bg-slate-950 border-slate-900 text-white' },
                      { title: 'EXPECTED PAX', count: leads.filter(l => l.stage !== 'LOST').reduce((sum, l) => sum + (l.pax || 0), 0) + bookings.reduce((sum, b) => sum + (b.pax || 0), 0), detail: 'Pipeline potential travel', color: theme === 'light' ? 'bg-white border-slate-200/80 text-slate-800 shadow-sm' : 'bg-slate-950 border-slate-900 text-white' },
                      { title: 'CONFIRMED PAX', count: bookings.filter(b => b.paymentStatus === 'Advance Paid' || b.stage === 'Voucher Sent').reduce((sum, b) => sum + (b.pax || 0), 0), detail: 'Registered traveling pax', color: theme === 'light' ? 'bg-white border-slate-200/80 text-slate-800 shadow-sm' : 'bg-slate-950 border-slate-900 text-white' },
                    ].map((card, idx) => (
                      <div key={idx} className={`border rounded-2xl shadow-md p-4 transition-all hover:border-emerald-600/40 relative overflow-hidden ${card.color}`}>
                        <div className="absolute right-0 top-0 h-10 w-10 bg-emerald-500/5 rounded-bl-full" />
                        <span className={`block text-[9.5px] font-black uppercase tracking-widest leading-none ${theme === 'light' ? 'text-slate-400' : 'text-slate-500'}`}>{card.title}</span>
                        <span className="block text-2xl font-black tracking-tight mt-2.5">{card.count}</span>
                        <span className={`block text-[9.5px] font-bold mt-1 leading-tight ${theme === 'light' ? 'text-slate-500' : 'text-slate-455'}`}>{card.detail}</span>
                      </div>
                    ))}
                  </div>
 
                   {/* Dynamic Triple-Column Dashboard Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
 
                     {/* COLUMN 1: NEXT ACTION QUEUE */}
                    <div className="space-y-3.5">
                      <h2 className={`text-xs font-black uppercase tracking-widest flex items-center gap-1.5 ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>
                        <Award className="h-4 w-4 text-emerald-500" />
                        Next Action Queue (Prioritized Missions)
                      </h2>
 
                       <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
                        {/* Sort by urgency rules first: priority 3 -> priority 2 -> priority 1 */}
                        {[...followUps.filter(f => f.status === 'pending')].sort((a, b) => {
                          const statusA = getFollowupOverdueStatus(a.dueDate);
                          const statusB = getFollowupOverdueStatus(b.dueDate);
                          const pA = statusA ? statusA.priority : 0;
                          const pB = statusB ? statusB.priority : 0;
                          return pB - pA; // Descending
                        }).map((task) => {
                          const statusInfo = getFollowupOverdueStatus(task.dueDate);
                          const lead = leads.find(l => l.id === task.leadId);
                          const isHot = lead && isHotLead(lead);
 
                           return (
                            <div
                              key={task.id}
                              className={`p-4 rounded-2xl border transition-all hover:border-emerald-600/40 flex flex-col gap-3.5 relative shadow-md ${
                                statusInfo?.priority === 3 
                                  ? theme === 'light' 
                                    ? 'bg-rose-50/10 border-rose-250 shadow-rose-100/30' 
                                    : 'border-red-500/30 bg-red-950/5 shadow-red-950/5' 
                                  : theme === 'light' 
                                    ? 'bg-white border-slate-200' 
                                    : 'bg-slate-950 border-slate-900'
                              }`}
                            >
                              {/* Badges Container */}
                              <div className="flex items-center justify-between gap-2 shrink-0">
                                <div className="flex items-center gap-1.5">
                                  {statusInfo && (
                                    <span className={`px-2 py-0.5 rounded text-[8.5px] font-black uppercase tracking-wider ${statusInfo.color}`}>
                                      {statusInfo.label}
                                    </span>
                                  )}
                                  {isHot && (
                                    <span className={`px-2 py-0.5 rounded text-[8.5px] font-black uppercase tracking-wider border ${
                                      theme === 'light' 
                                        ? 'bg-amber-50 text-amber-700 border-amber-200' 
                                        : 'bg-amber-500/10 text-amber-400 border-amber-500/25'
                                    }`}>
                                      HOT PIPELINE
                                    </span>
                                  )}
                                </div>
                                <span className={`text-[9.5px] font-bold uppercase border px-2 py-0.5 rounded ${
                                  theme === 'light' 
                                    ? 'bg-slate-50 border-slate-200 text-slate-655' 
                                    : 'bg-slate-900 border-slate-850 text-slate-400'
                                }`}>
                                  {task.dueTime}
                                </span>
                              </div>
 
                               <div className="flex items-start gap-3">
                                <div className={`p-2.5 rounded-xl flex items-center justify-center shrink-0 ${
                                  task.type === 'Call' 
                                    ? theme === 'light' 
                                      ? 'bg-purple-50 text-purple-700 border border-purple-200'
                                      : 'bg-purple-500/10 text-purple-400 border border-purple-500/20' 
                                    : task.type === 'Send Quote' 
                                      ? theme === 'light'
                                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                        : 'bg-blue-500/10 text-blue-400 border border-blue-500/20' 
                                      : theme === 'light'
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                }`}>
                                  {task.type === 'Call' ? <Phone className="h-4.5 w-4.5" /> :
                                    task.type === 'Send Quote' ? <Calculator className="h-4.5 w-4.5" /> :
                                      <MessageSquare className="h-4.5 w-4.5" />}
                                </div>
                                <div className="flex flex-col text-left space-y-0.5 min-w-0">
                                  <span className={`font-extrabold text-[14.5px] leading-snug ${theme === 'light' ? 'text-slate-800' : 'text-white'}`}>{task.customerName}</span>
                                  <span className={`text-[10px] font-bold leading-normal ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>{task.type} • {task.destination} • Pax: {lead?.pax || 'N/A'}</span>
                                  <p className={`text-[11.5px] font-medium mt-2.5 p-3 rounded-xl border leading-relaxed italic ${
                                    theme === 'light' 
                                      ? 'bg-slate-50 border-slate-150 text-slate-655' 
                                      : 'bg-slate-900/60 border-slate-900 text-slate-350'
                                  }`}>
                                    "{task.notes || 'No description'}"
                                  </p>
                                </div>
                              </div>
 
                               <div className={`h-px ${theme === 'light' ? 'bg-slate-100' : 'bg-slate-900'}`} />
 
                               {/* ELEGANT SIMPLIFIED ACTION ROW */}
                              <div className="flex items-center justify-between gap-2.5 flex-wrap">
                                <div className="flex items-center gap-1.5">
                                  <a 
                                    href={`tel:${task.mobileNumber}`} 
                                    className={`p-2 rounded-lg border hover:bg-emerald-600 hover:text-white transition-all shadow-xs shrink-0 ${
                                      theme === 'light' ? 'bg-slate-50 border-slate-200 text-slate-600' : 'bg-slate-900 border-slate-850 text-slate-350'
                                    }`} 
                                    title="Call Client"
                                  >
                                    <Phone className="h-3.5 w-3.5" />
                                  </a>
                                  <a 
                                    href={`https://wa.me/${task.mobileNumber.replace(/\D/g, '')}`} 
                                    target="_blank" 
                                    rel="noopener noreferrer" 
                                    className={`p-2 rounded-lg border hover:bg-emerald-600 hover:text-white transition-all shadow-xs shrink-0 ${
                                      theme === 'light' ? 'bg-slate-50 border-slate-200 text-emerald-600' : 'bg-slate-900 border-slate-850 text-emerald-400'
                                    }`} 
                                    title="WhatsApp Message"
                                  >
                                    <MessageSquare className="h-3.5 w-3.5" />
                                  </a>
                                </div>
                                
                                 <div className="flex items-center gap-1">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleSnoozeTask(task, 1)}
                                    className={`text-[10px] font-black h-8 px-2 rounded-lg border ${
                                      theme === 'light' 
                                        ? 'bg-slate-50 border-slate-200 text-amber-700 hover:bg-slate-100' 
                                        : 'bg-slate-900 border-slate-850 text-amber-500 hover:bg-slate-800'
                                    }`}
                                    title="Snooze 1 Day"
                                  >
                                    +1d Snooze
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleSnoozeTask(task, 3)}
                                    className={`text-[10px] font-black h-8 px-2 rounded-lg border ${
                                      theme === 'light' 
                                        ? 'bg-slate-50 border-slate-200 text-amber-700 hover:bg-slate-100' 
                                        : 'bg-slate-900 border-slate-850 text-amber-500 hover:bg-slate-800'
                                    }`}
                                    title="Snooze 3 Days"
                                  >
                                    +3d Snooze
                                  </Button>
                                </div>
 
                                 <div className="flex items-center gap-1.5 ml-auto">
                                  {lead && (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => setSelectedLead(lead)}
                                      className={`text-[10px] font-extrabold h-8 rounded-lg px-2.5 ${
                                        theme === 'light' ? 'text-slate-500 hover:text-slate-800 hover:bg-slate-100' : 'text-slate-400 hover:text-white hover:bg-slate-900'
                                      }`}
                                    >
                                      History ({lead.timeline?.length || 0})
                                    </Button>
                                  )}
                                  
                                   <Button
                                    size="sm"
                                    onClick={() => handleCompleteTask(task)}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-extrabold rounded-lg px-3 h-8 gap-1.5 transition-all active:scale-95 shadow-md shadow-emerald-600/10 cursor-pointer"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    Complete
                                  </Button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                        {followUps.filter(f => f.status === 'pending').length === 0 && (
                          <div className={`p-8 text-center border border-dashed rounded-2xl font-extrabold text-xs uppercase tracking-widest ${
                            theme === 'light' 
                              ? 'border-slate-200 bg-white text-slate-500' 
                              : 'border-slate-800 bg-slate-950/30 text-slate-500'
                          }`}>
                            🏆 All missions completed! Good job.
                          </div>
                        )}
                      </div>
                    </div>
 
                     {/* COLUMN 2: MULTI-TABBED FOLLOW-UP LIST */}
                    <div className="space-y-3.5">
                      <h2 className={`text-xs font-black uppercase tracking-widest flex items-center justify-between ${
                        theme === 'light' ? 'text-slate-500' : 'text-slate-400'
                      }`}>
                        <span>Follow-up Folders</span>
                        <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-lg border ${
                          theme === 'light' 
                            ? 'bg-emerald-50 border-emerald-100 text-emerald-700' 
                            : 'bg-emerald-950/30 border-emerald-500/15 text-emerald-400'
                        }`}>Today & Overdue: {followUps.filter(f => f.status === 'pending' && f.dueDate <= todayStr).length}</span>
                      </h2>
 
                       <Card className={`rounded-2xl border overflow-hidden shadow-md ${
                        theme === 'light' ? 'bg-white border-slate-200/80' : 'bg-slate-950 border-slate-800'
                      }`}>
                        <div className={`p-4 border-b flex justify-between items-center flex-wrap gap-2.5 ${
                          theme === 'light' ? 'bg-slate-50/50 border-slate-100' : 'bg-slate-950/50 border-slate-900'
                        }`}>
                          <span className={`text-xs font-extrabold ${theme === 'light' ? 'text-slate-855' : 'text-slate-200'}`}>Daily Follow-up Mission Control</span>
                          <span className={`text-[10px] font-bold uppercase ${theme === 'light' ? 'text-slate-455' : 'text-slate-400'}`}>Dynamic Day-to-Day generation</span>
                        </div>
                        <div className={`divide-y max-h-[440px] overflow-y-auto pr-0.5 ${
                          theme === 'light' ? 'divide-slate-100' : 'divide-slate-900'
                        }`}>
                          {leads.filter(l => l.stage !== 'LOST').map((lead) => {
                            const leadFollowups = followUps.filter(f => f.leadId === lead.id && f.status === 'pending');
                            const isHot = isHotLead(lead);
 
                             return (
                              <div key={lead.id} className={`p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 transition-colors ${
                                theme === 'light' ? 'hover:bg-slate-50/50' : 'hover:bg-slate-900/40'
                              }`}>
                                <div className="flex items-center gap-3">
                                  <div className={`w-8.5 h-8.5 rounded-xl flex items-center justify-center font-extrabold text-xs shrink-0 border ${
                                    theme === 'light' 
                                      ? 'bg-slate-50 border-slate-200 text-slate-700' 
                                      : 'bg-slate-900 border-slate-800 text-slate-200'
                                  }`}>
                                    {lead.name.charAt(0).toUpperCase()}
                                  </div>
                                  <div className="flex flex-col text-left">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className={`font-extrabold text-sm ${theme === 'light' ? 'text-slate-800' : 'text-slate-100'}`}>{lead.name}</span>
                                      {isHot && (
                                        <span className={`px-1.5 py-0.5 rounded border text-[8px] font-black uppercase tracking-wider animate-pulse shrink-0 ${
                                          theme === 'light' 
                                            ? 'bg-amber-50 border-amber-200 text-amber-700' 
                                            : 'bg-amber-500/10 border-amber-500/20 text-amber-500'
                                        }`}>
                                          🔥 HOT
                                        </span>
                                      )}
                                      {leadFollowups.length > 0 && (
                                        <span className={`px-2 py-0.5 rounded border text-[8px] font-black uppercase tracking-wider ${
                                          theme === 'light' 
                                            ? 'bg-purple-50 border-purple-150 text-purple-700' 
                                            : 'bg-purple-950/40 border-purple-500/20 text-purple-400'
                                        }`}>
                                          {leadFollowups[0].type} pending
                                        </span>
                                      )}
                                    </div>
                                    <span className={`text-[10px] font-bold ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>{lead.destination} • travel: {lead.travelDate || 'Flexible'}</span>
                                  </div>
                                </div>
                                
                                 <div className="flex items-center gap-2">
                                  <Button
                                    size="sm"
                                    onClick={() => setSelectedLead(lead)}
                                    className={`border font-bold text-[10.5px] rounded-lg px-2.5 h-7.5 transition-all ${
                                      theme === 'light' 
                                        ? 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100' 
                                        : 'bg-slate-900 border-slate-800 text-slate-200 hover:bg-slate-800'
                                    }`}
                                  >
                                    History log ({lead.timeline?.length || 0})
                                  </Button>
                                  {lead.stage !== 'QUALIFIED' && (
                                    <Button
                                      size="sm"
                                      onClick={() => {
                                        setBookingLeadId(lead.id || '');
                                        setIsBookingModalOpen(true);
                                      }}
                                      className={`border font-extrabold text-[10.5px] rounded-lg px-2.5 h-7.5 transition-all active:scale-95 ${
                                        theme === 'light' 
                                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-600 hover:text-white' 
                                          : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400 hover:bg-emerald-550 hover:text-white'
                                      }`}
                                    >
                                      Convert
                                    </Button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </Card>
                    </div>
 
                     {/* COLUMN 3: ANALYTICS PREVIEW & DESTINATION CHARTS */}
                    <div className="space-y-3.5 text-left">
                      <h2 className={`text-xs font-black uppercase tracking-widest ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>Active Stats overview</h2>
 
                       <Card className={`rounded-2xl border p-4 space-y-4 shadow-md ${
                        theme === 'light' ? 'bg-white border-slate-200/80' : 'bg-slate-950 border-slate-800'
                      }`}>
                        <div className="space-y-2">
                          <span className={`text-[9.5px] font-black uppercase tracking-wider ${theme === 'light' ? 'text-slate-400' : 'text-slate-500'}`}>Travel Hotspot Ratios</span>
                          <div className={`h-px ${theme === 'light' ? 'bg-slate-100' : 'bg-slate-900'}`} />
                          <div className="space-y-3 pt-1">
                            {[
                              { dest: 'Kashmir', count: leads.filter(l => l.destination.toLowerCase() === 'kashmir').length, color: 'bg-emerald-500' },
                              { dest: 'Goa', count: leads.filter(l => l.destination.toLowerCase() === 'goa').length, color: 'bg-blue-500' },
                              { dest: 'Kerala', count: leads.filter(l => l.destination.toLowerCase() === 'kerala').length, color: 'bg-teal-500' },
                              { dest: 'Himachal', count: leads.filter(l => l.destination.toLowerCase() === 'himachal').length, color: 'bg-amber-500' },
                            ].map((row, i) => {
                              const pct = leads.length > 0 ? ((row.count / leads.length) * 100).toFixed(0) : 0;
                              return (
                                <div key={i} className="space-y-1">
                                  <div className={`flex justify-between text-[11px] font-bold ${theme === 'light' ? 'text-slate-700' : 'text-slate-200'}`}>
                                    <span>{row.dest}</span>
                                    <span>{row.count} ({pct}%)</span>
                                  </div>
                                  <div className={`w-full h-1.5 rounded-full overflow-hidden border ${
                                    theme === 'light' ? 'bg-slate-100 border-slate-200/50' : 'bg-slate-900 border-slate-800'
                                  }`}>
                                    <div className={`${row.color} h-full rounded-full`} style={{ width: `${pct}%` }} />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </Card>
 
                        <Card className={`rounded-2xl border p-4 space-y-3.5 shadow-md ${
                        theme === 'light' ? 'bg-white border-slate-200/80' : 'bg-slate-950 border-slate-800'
                      }`}>
                        <span className={`block text-[9.5px] font-black uppercase tracking-wider ${theme === 'light' ? 'text-slate-400' : 'text-slate-500'}`}>Quick Actions Portal</span>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => {
                              setPrefilledContact(null);
                              setIsLeadModalOpen(true);
                            }}
                            className={`p-3.5 rounded-xl border text-left transition-all group flex flex-col items-start gap-2 ${
                              theme === 'light' 
                                ? 'bg-slate-50 border-slate-200 hover:border-emerald-500 hover:bg-white' 
                                : 'bg-slate-900 border-slate-800 hover:border-emerald-600 hover:bg-slate-950'
                            }`}
                          >
                            <UserPlus className="h-5 w-5 text-emerald-500 group-hover:scale-105 transition-transform" />
                            <p className={`text-[11.5px] font-black uppercase mt-1 ${theme === 'light' ? 'text-slate-800' : 'text-white'}`}>Add Lead</p>
                          </button>
                          <button
                            onClick={() => setIsGroupModalOpen(true)}
                            className={`p-3.5 rounded-xl border text-left transition-all group flex flex-col items-start gap-2 ${
                              theme === 'light' 
                                ? 'bg-slate-50 border-slate-200 hover:border-emerald-500 hover:bg-white' 
                                : 'bg-slate-900 border-slate-800 hover:border-emerald-600 hover:bg-slate-950'
                            }`}
                          >
                            <Folder className="h-5 w-5 text-purple-500 group-hover:scale-105 transition-transform" />
                            <p className={`text-[11.5px] font-black uppercase mt-1 ${theme === 'light' ? 'text-slate-800' : 'text-white'}`}>Build Group</p>
                          </button>
                          <button
                            onClick={() => {
                              setQuoteDestination('');
                              setQuoteDays(5);
                              setQuotePax(2);
                              setQuoteHotelCategory('Mid-Range');
                              setQuoteTransport('Ertiga');
                              setIsQuoteModalOpen(true);
                            }}
                            className={`p-3.5 rounded-xl border text-left transition-all group flex flex-col items-start gap-2 ${
                              theme === 'light' 
                                ? 'bg-slate-50 border-slate-200 hover:border-emerald-500 hover:bg-white' 
                                : 'bg-slate-900 border-slate-800 hover:border-emerald-600 hover:bg-slate-950'
                            }`}
                          >
                            <Calculator className="h-5 w-5 text-amber-500 group-hover:scale-105 transition-transform" />
                            <p className={`text-[11.5px] font-black uppercase mt-1 ${theme === 'light' ? 'text-slate-800' : 'text-white'}`}>Create Quote</p>
                          </button>
                          <button
                            onClick={() => {
                              setBookingLeadId('');
                              setIsBookingModalOpen(true);
                            }}
                            className={`p-3.5 rounded-xl border text-left transition-all group flex flex-col items-start gap-2 ${
                              theme === 'light' 
                                ? 'bg-slate-50 border-slate-200 hover:border-emerald-500 hover:bg-white' 
                                : 'bg-slate-900 border-slate-800 hover:border-emerald-600 hover:bg-slate-950'
                            }`}
                          >
                            <BookmarkCheck className="h-5 w-5 text-sky-500 group-hover:scale-105 transition-transform" />
                            <p className={`text-[11.5px] font-black uppercase mt-1 ${theme === 'light' ? 'text-slate-800' : 'text-white'}`}>Log Booking</p>
                          </button>
                        </div>
                      </Card>

                      {/* Active Tour Groups Overview Panel */}
                      <Card className={`rounded-2xl border p-4 space-y-4 shadow-md text-left ${
                        theme === 'light' ? 'bg-white border-slate-200/80' : 'bg-slate-950 border-slate-800'
                      }`}>
                        <div className="flex items-center justify-between">
                          <span className={`text-[9.5px] font-black uppercase tracking-wider ${theme === 'light' ? 'text-slate-400' : 'text-slate-500'}`}>
                            Active Tour Groups Overview
                          </span>
                          <div className="flex items-center gap-2">
                            {/* Grid/List View Toggles */}
                            <div className="flex items-center gap-1 border border-slate-200/40 dark:border-slate-850 p-0.5 rounded-lg">
                              <button
                                onClick={() => setGroupViewMode('grid')}
                                className={`px-2 py-0.5 rounded-md transition-all text-[8.5px] font-black uppercase tracking-wider border cursor-pointer ${
                                  groupViewMode === 'grid'
                                    ? theme === 'light'
                                      ? 'bg-emerald-50 border-emerald-250 text-emerald-700 font-extrabold shadow-sm'
                                      : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 font-extrabold'
                                    : 'bg-transparent border-transparent text-slate-400 hover:text-slate-200 dark:hover:text-slate-200'
                                }`}
                                title="Grid View"
                              >
                                Grid
                              </button>
                              <button
                                onClick={() => setGroupViewMode('list')}
                                className={`px-2 py-0.5 rounded-md transition-all text-[8.5px] font-black uppercase tracking-wider border cursor-pointer ${
                                  groupViewMode === 'list'
                                    ? theme === 'light'
                                      ? 'bg-emerald-50 border-emerald-250 text-emerald-700 font-extrabold shadow-sm'
                                      : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 font-extrabold'
                                    : 'bg-transparent border-transparent text-slate-400 hover:text-slate-200 dark:hover:text-slate-200'
                                }`}
                                title="List View"
                              >
                                List
                              </button>
                            </div>
                            <span className="flex items-center gap-1.5 text-[9px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 shrink-0">
                              📁 {groups.length} Built
                            </span>
                          </div>
                        </div>
                        <div className={`h-px ${theme === 'light' ? 'bg-slate-100' : 'bg-slate-900'}`} />
                        
                        {groupViewMode === 'grid' ? (
                          /* GRID VIEW: 2-Column Card layout */
                          <div className="grid grid-cols-2 gap-2 max-h-[220px] overflow-y-auto pr-0.5 custom-scrollbar">
                            {groups.length === 0 ? (
                              <div className={`col-span-2 text-center py-6 font-semibold text-[11px] ${theme === 'light' ? 'text-slate-400' : 'text-slate-500'}`}>
                                No active travel groups created yet.
                              </div>
                            ) : (
                              groups.map((group) => {
                                const groupLeads = leads.filter(l => group.leads?.includes(l.id || ''));
                                const totalPax = groupLeads.reduce((sum, l) => sum + (l.pax || 0), 0);
                                
                                return (
                                  <div 
                                    key={group.id} 
                                    className={`p-3.5 rounded-xl border flex flex-col justify-between items-start transition-all hover:scale-[1.01] gap-2 ${
                                      theme === 'light' 
                                        ? 'bg-slate-50/50 border-slate-200/80 hover:bg-slate-50 hover:border-emerald-500/40 shadow-xs' 
                                        : 'bg-slate-900/20 border-slate-850 hover:bg-slate-900/40 hover:border-emerald-600/40 shadow-inner'
                                    }`}
                                  >
                                    <div className="min-w-0 w-full text-left">
                                      <p className={`text-[12px] font-black truncate leading-tight ${theme === 'light' ? 'text-slate-855' : 'text-slate-100'}`}>
                                        📁 {group.name}
                                      </p>
                                      <p className={`text-[9.5px] font-bold mt-1.5 truncate ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>
                                        📍 {group.destination}
                                      </p>
                                      <p className={`text-[9.5px] font-extrabold mt-0.5 truncate ${theme === 'light' ? 'text-slate-400' : 'text-slate-500'}`}>
                                        📅 {group.month}
                                      </p>
                                    </div>
                                    <div className={`mt-1.5 px-2.5 py-1 rounded-lg border text-[10px] font-black shrink-0 ${
                                      theme === 'light' 
                                        ? 'bg-emerald-50 border-emerald-200/60 text-emerald-700' 
                                        : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                                    }`}>
                                      👥 {totalPax} Pax
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        ) : (
                          /* LIST VIEW: Full-Width detailed row layout */
                          <div className="space-y-2 max-h-[220px] overflow-y-auto pr-0.5 custom-scrollbar">
                            {groups.length === 0 ? (
                              <div className={`text-center py-6 font-semibold text-[11px] ${theme === 'light' ? 'text-slate-400' : 'text-slate-500'}`}>
                                No active travel groups created yet.
                              </div>
                            ) : (
                              groups.map((group) => {
                                const groupLeads = leads.filter(l => group.leads?.includes(l.id || ''));
                                const totalPax = groupLeads.reduce((sum, l) => sum + (l.pax || 0), 0);
                                
                                return (
                                  <div 
                                    key={group.id} 
                                    className={`p-3 rounded-xl border flex justify-between items-center transition-all hover:scale-[1.01] ${
                                      theme === 'light' 
                                        ? 'bg-slate-50/50 border-slate-200/80 hover:bg-slate-50 hover:border-emerald-500/40 shadow-xs' 
                                        : 'bg-slate-900/20 border-slate-850 hover:bg-slate-900/40 hover:border-emerald-600/40 shadow-inner'
                                    }`}
                                  >
                                    <div className="min-w-0 pr-2 text-left">
                                      <p className={`text-[12.5px] font-black truncate leading-tight ${theme === 'light' ? 'text-slate-855' : 'text-slate-100'}`}>
                                        📁 {group.name}
                                      </p>
                                      <p className={`text-[9.5px] font-bold mt-1 truncate ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>
                                        📍 {group.destination} • 📅 {group.month}
                                      </p>
                                    </div>
                                    <div className={`px-2.5 py-1 rounded-lg border text-[10px] font-black shrink-0 ${
                                      theme === 'light' 
                                        ? 'bg-emerald-50 border-emerald-200/60 text-emerald-700' 
                                        : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                                    }`}>
                                      👥 {totalPax} Pax
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        )}
                      </Card>
                    </div>
 
                   </div>
                </div>
              )}

              {/* Tab: Leads Pipeline */}
              {activeTab === 'leads' && (
                <div className="space-y-6 animate-in fade-in duration-200 text-left">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-black tracking-widest uppercase text-slate-400">Leads Kanban Pipeline</h2>
                  </div>

                  {/* Kanban stages (Responsive Grid) */}
                  {(() => {
                    const getStageLeftBorderColor = (s: LeadStage) => {
                      switch (s) {
                        case 'NEW': return 'border-l-blue-500';
                        case 'CONTACTED': return 'border-l-indigo-500';
                        case 'QUALIFIED': return 'border-l-purple-500';
                        case 'QUOTE SENT': return 'border-l-amber-500';
                        case 'NEGOTIATION': return 'border-l-teal-500';
                        case 'LOST': return 'border-l-rose-500';
                        default: return 'border-l-emerald-500';
                      }
                    };

                    return (
                      <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-none md:grid md:grid-cols-3 lg:grid-cols-6 md:gap-3 items-start snap-x snap-mandatory">
                        {(['NEW', 'CONTACTED', 'QUALIFIED', 'QUOTE SENT', 'NEGOTIATION', 'LOST'] as LeadStage[]).map((stage) => {
                          const stageLeads = filteredLeads.filter(l => l.stage === stage);
                          return (
                            <div
                              key={stage}
                              onDragOver={(e) => {
                                e.preventDefault();
                                if (dragOverStage !== stage) {
                                  setDragOverStage(stage);
                                }
                              }}
                              onDragLeave={() => {
                                if (dragOverStage === stage) {
                                  setDragOverStage(null);
                                }
                              }}
                              onDrop={async (e) => {
                                e.preventDefault();
                                const leadId = e.dataTransfer.getData('text/plain') || draggedLead?.id;
                                if (!leadId) return;
                                const leadToUpdate = leads.find(l => l.id === leadId);
                                if (leadToUpdate && leadToUpdate.stage !== stage) {
                                  try {
                                    const oldStage = leadToUpdate.stage;
                                    // Optimistic UI update
                                    setLeads(prev => prev.map(l => l.id === leadId ? { ...l, stage } : l));

                                    await updateLead(leadId, { stage });
                                    await addTimelineEventCustom(leadId, `Stage changed from ${oldStage} to ${stage} via Drag-and-Drop.`);

                                    toast({
                                      title: "Stage Updated",
                                      description: `Successfully moved ${leadToUpdate.name} to ${stage}`,
                                    });
                                    await loadAllData();
                                  } catch (err) {
                                    toast({
                                      title: "Update Failed",
                                      description: "Failed to update lead stage.",
                                      variant: "destructive"
                                    });
                                    await loadAllData();
                                  }
                                }
                                setDraggedLead(null);
                                setDragOverStage(null);
                              }}
                              className={`border rounded-2xl p-3.5 space-y-4.5 min-w-[250px] md:min-w-0 h-[520px] flex flex-col snap-start shadow-inner transition-all duration-200 ${dragOverStage === stage
                                  ? 'border-dashed border-emerald-500 bg-emerald-500/10 scale-[1.01]'
                                  : theme === 'light' ? 'bg-slate-100 border-slate-200 shadow-xs' : 'bg-slate-950/60 border-slate-900 shadow-inner'
                                }`}
                            >
                              <div className="flex justify-between items-center px-1.5 shrink-0">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{stage}</span>
                                <span className="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-800 text-[9px] font-black text-emerald-400">{stageLeads.length}</span>
                              </div>

                              <div className="space-y-2.5 overflow-y-auto flex-1 pr-1.5 scrollbar-none">
                                {stageLeads.map((lead) => {
                                  const isHot = isHotLead(lead);
                                  const isDraggingThis = draggedLead?.id === lead.id;
                                  const stageBorderColor = getStageLeftBorderColor(stage);

                                  return (
                                    <Card
                                      key={lead.id}
                                      onClick={() => setSelectedLead(lead)}
                                      draggable
                                      onDragStart={(e) => {
                                        setDraggedLead(lead);
                                        e.dataTransfer.setData('text/plain', lead.id || '');
                                        e.dataTransfer.effectAllowed = 'move';
                                      }}
                                      onDragEnd={() => {
                                        setDraggedLead(null);
                                        setDragOverStage(null);
                                      }}
                                      className={`rounded-2xl border-y border-r border-l-[4px] shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer overflow-hidden group select-none ${stageBorderColor} ${isDraggingThis
                                          ? 'opacity-40 border-dashed border-emerald-500 scale-[0.98]'
                                          : theme === 'light'
                                            ? 'bg-white border-slate-200 hover:border-slate-300 hover:-translate-y-0.5'
                                            : 'bg-slate-950 border-slate-900 hover:border-slate-800 hover:-translate-y-0.5'
                                        }`}
                                    >
                                      <div className="p-3.5 space-y-2.5">
                                        <div className="flex items-start justify-between gap-1.5">
                                          <div className="space-y-0.5 text-left">
                                            <h4 className={`font-extrabold text-[13px] leading-tight break-words transition-colors ${theme === 'light'
                                                ? 'text-slate-800 group-hover:text-emerald-600'
                                                : 'text-slate-100 group-hover:text-emerald-400'
                                              }`}>
                                              {lead.name}
                                            </h4>
                                            <div className="flex items-center gap-1">
                                              <span className={`text-[9px] font-bold ${theme === 'light' ? 'text-slate-400' : 'text-slate-500'}`}>
                                                {lead.mobileNumber}
                                              </span>
                                            </div>
                                          </div>
                                          {isHot && (
                                            <span className="px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20 text-[8px] font-black uppercase tracking-wider animate-pulse shrink-0">
                                              🔥 HOT
                                            </span>
                                          )}
                                        </div>

                                        {/* Horizontal color-curated micro-chips */}
                                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/25 max-w-[110px] truncate" title={lead.destination}>
                                            📍 {lead.destination}
                                          </span>
                                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-sky-500/10 text-sky-500 border border-sky-500/25 shrink-0">
                                            📅 {lead.travelDate}
                                          </span>
                                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-purple-500/10 text-purple-500 border border-purple-500/25 shrink-0">
                                            👤 {lead.pax} Pax
                                          </span>
                                        </div>

                                        <div className={`h-[1px] ${theme === 'light' ? 'bg-slate-100' : 'bg-slate-900'}`} />

                                        <div className="flex items-center justify-between">
                                          <span className="text-[9.5px] font-extrabold uppercase tracking-wide text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                                            {lead.tripType || 'Family'}
                                          </span>
                                          <span className={`text-[9px] font-bold transition-colors flex items-center gap-0.5 ${theme === 'light'
                                              ? 'text-slate-400 group-hover:text-emerald-600'
                                              : 'text-slate-500 group-hover:text-emerald-400'
                                            }`}>
                                            View Details <ChevronRight className="h-3 w-3" />
                                          </span>
                                        </div>
                                      </div>
                                    </Card>
                                  );
                                })}
                                {stageLeads.length === 0 && (
                                  <div className="text-center py-10 text-[10.5px] font-bold text-slate-500 uppercase tracking-widest border border-dashed border-slate-900 rounded-xl bg-slate-950/20">
                                    Column Empty
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Tab: Action Follow-ups */}
              {activeTab === 'followups' && (
                <div className="space-y-6 animate-in fade-in duration-200 text-left">
                  <h2 className="text-xs font-black tracking-widest uppercase text-slate-400">Action Follow-ups Workspace</h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4.5">
                    {[
                      { id: 'today', title: 'Today\'s Duties' },
                      { id: 'overdue', title: 'Overdue Alerts' },
                      { id: 'tomorrow', title: 'Tomorrow\'s Schedule' },
                      { id: 'week', title: 'This Week\'s Pipeline' }
                    ].map((col) => {
                      const tasks = followUps.filter(f => {
                        if (f.status === 'completed') return false;
                        if (col.id === 'today') return f.dueDate === todayStr;
                        if (col.id === 'overdue') return f.dueDate < todayStr;
                        if (col.id === 'tomorrow') return f.dueDate === tomorrowStr;
                        return f.dueDate > tomorrowStr;
                      });

                      return (
                        <div key={col.id} className="bg-slate-950/50 border border-slate-900 rounded-2xl p-4 space-y-4">
                          <h3 className="font-extrabold text-xs text-slate-200 flex justify-between uppercase tracking-wider">
                            {col.title}
                            <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 border border-slate-800 text-[10px] font-black text-emerald-400">{tasks.length}</span>
                          </h3>

                          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                            {tasks.map((task) => {
                              const statusInfo = getFollowupOverdueStatus(task.dueDate);
                              return (
                                <Card key={task.id} className="rounded-2xl border bg-slate-950 p-4.5 space-y-3 border-slate-900">
                                  <div className="flex items-start justify-between gap-1.5">
                                    <div>
                                      <h4 className="font-extrabold text-[13.5px] leading-tight text-white">{task.customerName}</h4>
                                      <p className="text-[10px] text-slate-400 font-bold mt-0.5">{task.destination} • Due {task.dueTime}</p>
                                    </div>
                                    {statusInfo && (
                                      <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider ${statusInfo.color}`}>
                                        {statusInfo.label}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11.5px] text-slate-300 font-medium leading-relaxed italic bg-slate-900 p-2 rounded-xl">"{task.notes || 'Inquiry followup'}"</p>

                                  <div className="h-px bg-slate-900" />

                                  <div className="flex items-center justify-between gap-2.5">
                                    <div className="flex gap-2">
                                      <a href={`tel:${task.mobileNumber}`} className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 hover:bg-purple-500 hover:text-white transition-all">
                                        <Phone className="h-3.5 w-3.5" />
                                      </a>
                                      <a href={`https://wa.me/${task.mobileNumber.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500 hover:text-white transition-all">
                                        <MessageSquare className="h-3.5 w-3.5" />
                                      </a>
                                    </div>
                                    <Button
                                      size="sm"
                                      onClick={() => handleCompleteTask(task)}
                                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-black rounded-lg h-7 px-3.5"
                                    >
                                      Done
                                    </Button>
                                  </div>
                                </Card>
                              );
                            })}
                            {tasks.length === 0 && (
                              <div className="text-center py-8 text-[10px] font-bold text-slate-500 uppercase tracking-widest border border-dashed border-slate-900 rounded-2xl bg-slate-950/20">
                                Column Empty
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Tab: Tour Groups (Module 3: Group Builder) */}
              {activeTab === 'groups' && (
                <div className="space-y-6 animate-in fade-in duration-200 text-left">
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <h2 className="text-xs font-black tracking-widest uppercase text-slate-400">Group Tour Builder Workspace</h2>
                    
                    <div className="flex items-center gap-3 flex-wrap">
                      {/* Grid/List Toggle for Workspace */}
                      <div className="flex items-center gap-1 border border-slate-200/40 dark:border-slate-850 p-0.5 rounded-lg bg-slate-900">
                        <button
                          onClick={() => setGroupsTabMode('grid')}
                          className={`px-3 py-1 rounded-lg transition-all text-[10px] font-black uppercase tracking-wider cursor-pointer ${
                            groupsTabMode === 'grid'
                              ? theme === 'light'
                                ? 'bg-emerald-50 text-emerald-700 font-extrabold shadow-sm'
                                : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 font-extrabold'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          Grid View
                        </button>
                        <button
                          onClick={() => setGroupsTabMode('list')}
                          className={`px-3 py-1 rounded-lg transition-all text-[10px] font-black uppercase tracking-wider cursor-pointer ${
                            groupsTabMode === 'list'
                              ? theme === 'light'
                                ? 'bg-emerald-50 text-emerald-700 font-extrabold shadow-sm'
                                : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 font-extrabold'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          Workspace / List
                        </button>
                      </div>

                      <Button onClick={() => setIsGroupModalOpen(true)} className="bg-emerald-600 text-white font-extrabold text-[11px] h-8.5 rounded-xl px-4 gap-1.5 shadow-lg">
                        <Folder className="h-3.5 w-3.5" /> Create Group Folder
                      </Button>
                    </div>
                  </div>

                  {groupsTabMode === 'grid' ? (
                    /* GRID VIEW: Responsive cards showing all groups full-screen */
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-in fade-in duration-200">
                      {groups.map((group) => {
                        const groupLeads = leads.filter(l => group.leads?.includes(l.id || ''));
                        const confirmedPax = bookings.filter(b => group.assignedInquiries?.includes(b.leadId)).reduce((sum, curr) => sum + curr.pax, 0);
                        const totalPax = leads.filter(l => group.assignedInquiries?.includes(l.id || '')).reduce((sum, curr) => sum + curr.pax, 0);
                        const interestedPax = leads.filter(l => group.assignedInquiries?.includes(l.id || '') && (l.stage === 'CONTACTED' || l.stage === 'QUALIFIED' || l.stage === 'QUOTE SENT')).reduce((sum, curr) => sum + curr.pax, 0);
                        
                        return (
                          <Card 
                            key={group.id} 
                            className={`rounded-2xl border transition-all hover:scale-[1.01] flex flex-col justify-between ${
                              selectedGroup?.id === group.id
                                ? 'bg-slate-900 border-emerald-600 shadow-md shadow-emerald-950/35 text-white'
                                : theme === 'light'
                                  ? 'bg-white border-slate-200 text-slate-900 shadow-xs'
                                  : 'bg-slate-950 border-slate-800 text-white'
                            }`}
                          >
                            <div className="p-5 space-y-4">
                              <div className="flex items-center gap-3">
                                <div className={`p-3 rounded-2xl ${selectedGroup?.id === group.id ? 'bg-emerald-600 text-white shadow-lg' : theme === 'light' ? 'bg-slate-100 text-slate-700' : 'bg-slate-900 text-slate-400 border border-slate-850'}`}>
                                  <Folder className="h-5 w-5" />
                                </div>
                                <div className="min-w-0 text-left">
                                  <h3 className={`font-black text-sm truncate ${theme === 'light' && selectedGroup?.id !== group.id ? 'text-slate-800' : 'text-white'}`}>{group.name}</h3>
                                  <p className={`text-[10.5px] font-bold mt-0.5 ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>📍 {group.destination} • 📅 {group.month}</p>
                                </div>
                              </div>
                              
                              <div className={`h-px ${theme === 'light' ? 'bg-slate-100' : 'bg-slate-900'}`} />
                              
                              {/* dynamic mini stats */}
                              <div className="grid grid-cols-3 gap-2">
                                <div className={`p-2 rounded-xl text-center border ${theme === 'light' ? 'bg-slate-50 border-slate-100' : 'bg-slate-900/60 border-slate-850/60'}`}>
                                  <span className={`block text-[8px] font-black uppercase tracking-wider ${theme === 'light' ? 'text-slate-400' : 'text-slate-500'}`}>Total Pax</span>
                                  <span className={`block text-xs font-black mt-1 ${theme === 'light' ? 'text-slate-800' : 'text-white'}`}>{totalPax}</span>
                                </div>
                                <div className="p-2 rounded-xl text-center bg-emerald-500/10 border border-emerald-500/20">
                                  <span className="block text-[8px] font-black uppercase tracking-wider text-emerald-400">Confirmed</span>
                                  <span className="block text-xs font-black mt-1 text-emerald-400">{confirmedPax}</span>
                                </div>
                                <div className={`p-2 rounded-xl text-center border ${theme === 'light' ? 'bg-slate-50 border-slate-100' : 'bg-slate-900/60 border-slate-850/60'}`}>
                                  <span className={`block text-[8px] font-black uppercase tracking-wider ${theme === 'light' ? 'text-slate-400' : 'text-slate-500'}`}>Leads</span>
                                  <span className={`block text-xs font-black mt-1 ${theme === 'light' ? 'text-slate-800' : 'text-white'}`}>{group.assignedInquiries?.length || 0}</span>
                                </div>
                              </div>
                            </div>
                            
                            <div className={`p-3 rounded-b-2xl flex gap-2 border-t ${theme === 'light' ? 'bg-slate-50/50 border-slate-100' : 'bg-slate-900/30 border-slate-900'}`}>
                              <Button
                                onClick={() => {
                                  setSelectedGroup(group);
                                  setGroupFolderTab('interested');
                                  setGroupsTabMode('list');
                                }}
                                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[10px] h-8 rounded-lg"
                              >
                                Open Workspace Details
                              </Button>
                              <Button
                                variant="ghost"
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  if (confirm("Delete this group folder? Inquiries inside will remain intact.")) {
                                    await deleteGroup(group.id!);
                                    toast({ title: "Group Deleted" });
                                    if (selectedGroup?.id === group.id) setSelectedGroup(null);
                                    await loadAllData();
                                  }
                                }}
                                className="text-rose-400 hover:bg-rose-950/20 text-[10px] h-8 px-2 rounded-lg font-black"
                              >
                                Delete
                              </Button>
                            </div>
                          </Card>
                        );
                      })}
                      {groups.length === 0 && (
                        <div className="col-span-full p-12 text-center text-slate-500 border border-slate-800 border-dashed rounded-3xl text-xs font-bold uppercase tracking-widest bg-slate-950/20">
                          No active group folders built yet.
                        </div>
                      )}
                    </div>
                  ) : (
                    /* LIST / SPLIT WORKSPACE VIEW */
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-200">

                      {/* Groups List */}
                      <div className="lg:col-span-1 space-y-3.5">
                        <span className="block text-[10.5px] font-black text-slate-400 uppercase tracking-wider">Active Group Folders</span>
                        <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
                          {groups.map((group) => {
                            const isActive = selectedGroup?.id === group.id;
                            return (
                              <div
                                key={group.id}
                                onClick={() => {
                                  setSelectedGroup(group);
                                  setGroupFolderTab('interested');
                                }}
                                className={`p-4 rounded-2xl border transition-all cursor-pointer text-left relative ${isActive
                                    ? 'bg-slate-900 border-emerald-600 shadow-md shadow-emerald-950/35'
                                    : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                                  }`}
                              >
                                <div className="flex items-center gap-3">
                                  <div className={`p-2.5 rounded-xl ${isActive ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/20' : 'bg-slate-900 text-slate-400 border border-slate-800'}`}>
                                    <Folder className="h-4.5 w-4.5" />
                                  </div>
                                  <div className="flex flex-col">
                                    <span className="font-extrabold text-sm text-white">{group.name}</span>
                                    <span className="text-[10px] text-slate-400 font-bold mt-0.5">{group.destination} • {group.month}</span>
                                  </div>
                                </div>
                                <div className="h-px bg-slate-900 my-3" />
                                <div className="flex items-center justify-between text-[10.5px] font-bold text-slate-400">
                                  <span>Assigned Inquiries</span>
                                  <span className="text-emerald-400 font-extrabold">{group.assignedInquiries?.length || 0}</span>
                                </div>
                              </div>
                            );
                          })}
                          {groups.length === 0 && (
                            <div className="p-8 text-center text-slate-500 border border-slate-800 border-dashed rounded-2xl text-xs font-bold uppercase tracking-widest bg-slate-950/20">
                              No group folders built.
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Active Group Details (Folder View & Inquiries) */}
                      <div className="lg:col-span-2 space-y-3.5">
                        {selectedGroup ? (
                          <div className="space-y-4">
                            <Card className="rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden shadow-md p-5 text-left">
                              <div className="flex justify-between items-start flex-wrap gap-4 border-b border-slate-900 pb-4">
                                <div className="flex items-center gap-3">
                                  <div className="p-3 rounded-2xl bg-emerald-600/10 text-emerald-400 border border-emerald-500/20">
                                    <FolderOpen className="h-6 w-6" />
                                  </div>
                                  <div>
                                    <h3 className="text-base font-extrabold text-white">{selectedGroup.name}</h3>
                                    <p className="text-xs text-slate-400 font-semibold mt-0.5">Destination: {selectedGroup.destination} • Travel Month: {selectedGroup.month}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Button
                                    variant="ghost"
                                    onClick={async () => {
                                      if (confirm("Delete this group folder? Inquiries inside will remain intact.")) {
                                        await deleteGroup(selectedGroup.id!);
                                        toast({ title: "Group Deleted" });
                                        setSelectedGroup(null);
                                        await loadAllData();
                                      }
                                    }}
                                    className="text-rose-400 hover:bg-rose-950/20 text-xs font-bold px-3"
                                  >
                                    Delete Folder
                                  </Button>
                                </div>
                              </div>

                              {/* Dynamic Live Pax Counters */}
                              <div className="grid grid-cols-2 sm:grid-cols-6 gap-3.5 my-5">
                                {[
                                  { label: 'Interested Pax', count: leads.filter(l => selectedGroup.assignedInquiries?.includes(l.id || '') && (l.stage === 'CONTACTED' || l.stage === 'QUALIFIED' || l.stage === 'QUOTE SENT')).reduce((sum, curr) => sum + curr.pax, 0), color: 'border-slate-800 bg-slate-900' },
                                  { label: 'Confirmed Pax', count: bookings.filter(b => selectedGroup.assignedInquiries?.includes(b.leadId)).reduce((sum, curr) => sum + curr.pax, 0), color: 'border-slate-800 bg-emerald-950/20 text-emerald-400 border border-emerald-500/10' },
                                  { label: 'Pending Pax', count: leads.filter(l => selectedGroup.assignedInquiries?.includes(l.id || '') && l.stage === 'NEW').reduce((sum, curr) => sum + curr.pax, 0), color: 'border-slate-800 bg-slate-900' },
                                  { label: 'Postponed Pax', count: leads.filter(l => selectedGroup.assignedInquiries?.includes(l.id || '') && l.stage === 'NEGOTIATION').reduce((sum, curr) => sum + curr.pax, 0), color: 'border-slate-800 bg-slate-900' },
                                  { label: 'Cancelled Pax', count: leads.filter(l => selectedGroup.assignedInquiries?.includes(l.id || '') && l.stage === 'LOST').reduce((sum, curr) => sum + curr.pax, 0), color: 'border-slate-800 bg-slate-900' },
                                  { label: 'Total Pax', count: leads.filter(l => selectedGroup.assignedInquiries?.includes(l.id || '')).reduce((sum, curr) => sum + curr.pax, 0), color: 'border-slate-800 bg-slate-900 font-extrabold text-white' }
                                ].map((ctr, i) => (
                                  <div key={i} className={`border rounded-xl p-3 text-center ${ctr.color}`}>
                                    <span className="block text-[8.5px] font-black uppercase text-slate-400 tracking-wider leading-none">{ctr.label}</span>
                                    <span className="block text-lg font-black mt-1.5">{ctr.count}</span>
                                  </div>
                                ))}
                              </div>

                              {/* Assign Inquiries to this Group Folder */}
                              <div className="bg-slate-900/60 p-3 rounded-2xl border border-slate-800 flex items-center justify-between flex-wrap gap-3">
                                <div className="flex flex-col text-left">
                                  <span className="text-[10px] font-black text-slate-200 uppercase tracking-wider">Assign Inquiries to Folder</span>
                                  <span className="text-[9px] text-slate-400">Assign duplicate destination inquiries manually</span>
                                </div>
                                <div className="flex items-center gap-2.5">
                                  <select
                                    value={manualInquiryToAssign}
                                    onChange={(e) => setManualInquiryToAssign(e.target.value)}
                                    className="rounded-xl h-8.5 border border-slate-800 bg-slate-950 px-3 text-[11px] font-extrabold text-slate-300 outline-none"
                                  >
                                    <option value="">Select active lead...</option>
                                    {leads.filter(l => !selectedGroup.assignedInquiries?.includes(l.id || '')).map(l => (
                                      <option key={l.id} value={l.id}>{l.name} ({l.destination} - {l.travelDate})</option>
                                    ))}
                                  </select>
                                  <Button
                                    onClick={handleManualAssignToGroup}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] h-8.5 rounded-xl px-3"
                                  >
                                    Assign
                                  </Button>
                                </div>
                              </div>

                              {/* Filter Tabs Inside Folder */}
                              <div className="flex gap-2 border-b border-slate-900 mt-5 pb-2 overflow-x-auto">
                                {[
                                  { id: 'interested', label: 'Interested' },
                                  { id: 'confirmed', label: 'Confirmed' },
                                  { id: 'pending', label: 'Pending' },
                                  { id: 'postponed', label: 'Postponed' },
                                  { id: 'cancelled', label: 'Cancelled' }
                                ].map((t) => (
                                  <button
                                    key={t.id}
                                    onClick={() => setGroupFolderTab(t.id as any)}
                                    className={`px-3 py-1.5 text-[11.5px] font-extrabold rounded-lg transition-all shrink-0 ${groupFolderTab === t.id
                                        ? 'bg-emerald-600/10 text-emerald-400 border border-emerald-500/15'
                                        : 'text-slate-400 hover:text-white'
                                      }`}
                                  >
                                    {t.label}
                                  </button>
                                ))}
                              </div>

                              {/* Tab Content */}
                              <div className="space-y-2 mt-4.5 max-h-[300px] overflow-y-auto">
                                {groupFolderTab === 'interested' && (
                                  leads.filter(l => selectedGroup.assignedInquiries?.includes(l.id || '') && (l.stage === 'CONTACTED' || l.stage === 'QUALIFIED' || l.stage === 'QUOTE SENT')).map(lead => (
                                    <div key={lead.id} className="p-3 rounded-xl border border-slate-800 bg-slate-900/50 flex justify-between items-center text-xs">
                                      <div className="text-left">
                                        <span className="font-extrabold text-white text-sm">{lead.name}</span>
                                        <p className="text-[10px] text-slate-400 mt-0.5">Mobile: {lead.mobileNumber} • {lead.pax} Pax • Stage: {lead.stage}</p>
                                      </div>
                                      <Button size="sm" onClick={() => setSelectedLead(lead)} className="bg-slate-950 text-slate-300 hover:text-white border border-slate-800">
                                        Log note
                                      </Button>
                                    </div>
                                  ))
                                )}

                                {groupFolderTab === 'confirmed' && (
                                  bookings.filter(b => selectedGroup.assignedInquiries?.includes(b.leadId)).map(b => (
                                    <div key={b.id} className="p-3 rounded-xl border border-slate-800 bg-emerald-950/10 flex justify-between items-center text-xs">
                                      <div className="text-left">
                                        <span className="font-extrabold text-emerald-400 text-sm">{b.customerName}</span>
                                        <p className="text-[10px] text-slate-400 mt-0.5">Mobile: {b.mobileNumber} • Pax: {b.pax} • Stage: {b.stage}</p>
                                      </div>
                                      <span className="font-black text-emerald-400">₹ {b.totalAmount.toLocaleString('en-IN')}</span>
                                    </div>
                                  ))
                                )}

                                {groupFolderTab === 'pending' && (
                                  leads.filter(l => selectedGroup.assignedInquiries?.includes(l.id || '') && l.stage === 'NEW').map(lead => (
                                    <div key={lead.id} className="p-3 rounded-xl border border-slate-800 bg-slate-900/50 flex justify-between items-center text-xs">
                                      <div className="text-left">
                                        <span className="font-extrabold text-white text-sm">{lead.name}</span>
                                        <p className="text-[10px] text-slate-400 mt-0.5">Mobile: {lead.mobileNumber} • Travel Date: {lead.travelDate} • {lead.pax} Pax</p>
                                      </div>
                                      <Button size="sm" onClick={() => setSelectedLead(lead)} className="bg-slate-950 text-slate-300 hover:text-white border border-slate-800">
                                        Open details
                                      </Button>
                                    </div>
                                  ))
                                )}

                                {groupFolderTab === 'postponed' && (
                                  leads.filter(l => selectedGroup.assignedInquiries?.includes(l.id || '') && l.stage === 'NEGOTIATION').map(lead => (
                                    <div key={lead.id} className="p-3 rounded-xl border border-slate-800 bg-slate-900/50 flex justify-between items-center text-xs">
                                      <div className="text-left">
                                        <span className="font-extrabold text-white text-sm">{lead.name}</span>
                                        <p className="text-[10px] text-slate-400 mt-0.5">Mobile: {lead.mobileNumber} • {lead.pax} Pax • Negotiation</p>
                                      </div>
                                      <Button size="sm" onClick={() => setSelectedLead(lead)} className="bg-slate-950 text-slate-300 hover:text-white border border-slate-800">
                                        Open details
                                      </Button>
                                    </div>
                                  ))
                                )}

                                {groupFolderTab === 'cancelled' && (
                                  leads.filter(l => selectedGroup.assignedInquiries?.includes(l.id || '') && l.stage === 'LOST').map(lead => (
                                    <div key={lead.id} className="p-3 rounded-xl border border-slate-800 bg-slate-900/50 flex justify-between items-center text-xs text-slate-400">
                                      <div className="text-left">
                                        <span className="font-bold">{lead.name}</span>
                                        <p className="text-[10px] mt-0.5">Mobile: {lead.mobileNumber} • Lost • {lead.pax} Pax</p>
                                      </div>
                                    </div>
                                  ))
                                )}

                                {((groupFolderTab === 'interested' && leads.filter(l => selectedGroup.assignedInquiries?.includes(l.id || '') && (l.stage === 'CONTACTED' || l.stage === 'QUALIFIED' || l.stage === 'QUOTE SENT')).length === 0) ||
                                  (groupFolderTab === 'confirmed' && bookings.filter(b => selectedGroup.assignedInquiries?.includes(b.leadId)).length === 0) ||
                                  (groupFolderTab === 'pending' && leads.filter(l => selectedGroup.assignedInquiries?.includes(l.id || '') && l.stage === 'NEW').length === 0) ||
                                  (groupFolderTab === 'postponed' && leads.filter(l => selectedGroup.assignedInquiries?.includes(l.id || '') && l.stage === 'NEGOTIATION').length === 0) ||
                                  (groupFolderTab === 'cancelled' && leads.filter(l => selectedGroup.assignedInquiries?.includes(l.id || '') && l.stage === 'LOST').length === 0)) && (
                                    <div className="text-center py-8 text-[11px] font-bold text-slate-500 uppercase tracking-widest bg-slate-900/30 border border-dashed border-slate-800 rounded-xl">
                                      No records found in this category
                                    </div>
                                  )}
                              </div>

                            </Card>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center py-20 border border-slate-800 border-dashed rounded-3xl bg-slate-950/20 text-slate-500">
                            <FolderOpen className="h-10 w-10 mb-3 text-slate-600" />
                            <p className="text-xs font-black uppercase tracking-wider">Select a Group Folder to view metrics and filter pipelines</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Tab: Quote Constructor */}
              {activeTab === 'quotes' && (
                <div className="space-y-6 animate-in fade-in duration-200 text-left">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-black tracking-widest uppercase text-slate-400">Quotation Archive</h2>
                    <Button onClick={() => setIsQuoteModalOpen(true)} className="bg-emerald-600 text-white font-extrabold text-[11px] h-8.5 rounded-xl px-4 gap-1">
                      <Plus className="h-4 w-4" /> Create Quote
                    </Button>
                  </div>

                  <Card className="rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden shadow-md">
                    <div className="divide-y divide-slate-900">
                      {quotes.map((quote) => (
                        <div key={quote.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between hover:bg-slate-900/40 transition-colors gap-4">
                          <div className="flex items-center gap-3.5">
                            <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-emerald-400 shrink-0">
                              <Calculator className="h-5 w-5" />
                            </div>
                            <div className="flex flex-col">
                              <span className="font-extrabold text-[13.5px] text-white leading-tight">{quote.destination} ({quote.days} Days / {quote.days - 1} Nights)</span>
                              <span className="text-[10px] text-slate-400 font-bold mt-0.5">{quote.pax} Pax • Hotel rating: {quote.hotelCategory} • Transport preference: {quote.transportType}</span>
                            </div>
                          </div>
                          <div className="flex items-center justify-between sm:justify-end gap-5">
                            <div className="text-left sm:text-right">
                              <span className="block font-black text-sm text-emerald-400">₹ {quote.costing.totalPrice.toLocaleString('en-IN')}</span>
                              <span className="text-[8.5px] text-slate-500 font-bold uppercase tracking-wider">Incl. Markups & GST Tax</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  alert(`Downloading PDF package for ${quote.destination} trip...`);
                                }}
                                className="rounded-lg text-[10.5px] font-black h-8 px-3 gap-1 border-slate-800 text-slate-300 hover:text-white"
                              >
                                <Download className="h-3.5 w-3.5" /> PDF
                              </Button>
                              <a
                                href={`https://wa.me/${quote.mobileNumber.replace(/\D/g, '')}?text=Hi!%20Here%20is%20your%20custom%20quotation%20for%20${quote.destination}%20trip%20with%20Sanzari%20Tourism.%20Cost:%20Rs%20${quote.costing.totalPrice.toLocaleString('en-IN')}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10.5px] font-black h-8 px-3 gap-1 flex items-center justify-center transition-all"
                              >
                                <Share2 className="h-3.5 w-3.5" /> Share
                              </a>
                            </div>
                          </div>
                        </div>
                      ))}
                      {quotes.length === 0 && (
                        <div className="p-8 text-center text-xs font-black text-slate-500 uppercase tracking-widest bg-slate-950/20">
                          No Quotes Built Yet.
                        </div>
                      )}
                    </div>
                  </Card>
                </div>
              )}

              {/* Tab: Bookings Checklists */}
              {activeTab === 'bookings' && (
                <div className="space-y-6 animate-in fade-in duration-200 text-left">
                  <h2 className="text-xs font-black tracking-widest uppercase text-slate-400">Booking checklists Tracker</h2>

                  <div className="grid grid-cols-1 gap-4">
                    {bookings.map((booking) => (
                      <Card key={booking.id} className="rounded-2xl border border-slate-800 bg-slate-950 p-5 hover:border-emerald-600/40 transition-all shadow-md">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                          <div className="space-y-1">
                            <span className="text-[8.5px] font-black uppercase bg-emerald-950 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/15">
                              {booking.stage}
                            </span>
                            <h3 className="font-extrabold text-sm text-white mt-1.5">{booking.customerName} ({booking.destination})</h3>
                            <p className="text-[10px] text-slate-400 font-bold">Travel Date: {booking.travelDate} • {booking.pax} Pax • Balance Due: ₹ {booking.balanceDue.toLocaleString('en-IN')}</p>
                          </div>

                          {/* Checklist Status */}
                          <div className="flex flex-wrap items-center gap-5 py-2.5 border-y border-slate-900 lg:border-none">
                            <div className="flex flex-col items-center">
                              <span className="text-[8.5px] font-black uppercase text-slate-500">Hotel Booking</span>
                              <Button
                                size="sm"
                                onClick={async () => {
                                  const hotelStatus = booking.hotelStatus === 'Confirmed' ? 'Pending' : 'Confirmed';
                                  await updateBooking(booking.id!, { hotelStatus });
                                  toast({ title: "Hotel Status Saved" });
                                  await loadAllData();
                                }}
                                className={`text-[10.5px] font-extrabold mt-1 px-3.5 h-7.5 rounded-lg border ${booking.hotelStatus === 'Confirmed'
                                    ? 'bg-emerald-950 text-emerald-400 border-emerald-500/15'
                                    : 'bg-rose-950 text-rose-400 border-rose-500/15'
                                  }`}
                              >
                                {booking.hotelStatus}
                              </Button>
                            </div>
                            <div className="flex flex-col items-center">
                              <span className="text-[8.5px] font-black uppercase text-slate-500">Cab / Transport</span>
                              <Button
                                size="sm"
                                onClick={async () => {
                                  const cabStatus = booking.cabStatus === 'Confirmed' ? 'Pending' : 'Confirmed';
                                  await updateBooking(booking.id!, { cabStatus });
                                  toast({ title: "Cab Status Saved" });
                                  await loadAllData();
                                }}
                                className={`text-[10.5px] font-extrabold mt-1 px-3.5 h-7.5 rounded-lg border ${booking.cabStatus === 'Confirmed'
                                    ? 'bg-emerald-950 text-emerald-400 border-emerald-500/15'
                                    : 'bg-rose-950 text-rose-400 border-rose-500/15'
                                  }`}
                              >
                                {booking.cabStatus}
                              </Button>
                            </div>
                            <div className="flex flex-col items-center">
                              <span className="text-[8.5px] font-black uppercase text-slate-500">Voucher Release</span>
                              <Button
                                size="sm"
                                onClick={async () => {
                                  const voucherStatus = booking.voucherStatus === 'Released' ? 'Pending' : 'Released';
                                  await updateBooking(booking.id!, { voucherStatus });
                                  toast({ title: "Voucher Status Saved" });
                                  await loadAllData();
                                }}
                                className={`text-[10.5px] font-extrabold mt-1 px-3.5 h-7.5 rounded-lg border ${booking.voucherStatus === 'Released'
                                    ? 'bg-emerald-950 text-emerald-400 border-emerald-500/15'
                                    : 'bg-rose-950 text-rose-400 border-rose-500/15'
                                  }`}
                              >
                                {booking.voucherStatus}
                              </Button>
                            </div>
                          </div>

                          <div className="text-left lg:text-right shrink-0">
                            <span className="block font-black text-sm text-emerald-400">Total: ₹ {booking.totalAmount.toLocaleString('en-IN')}</span>
                            <span className="text-[9.5px] font-bold text-slate-400">Advance Paid: ₹ {booking.advancePaid.toLocaleString('en-IN')}</span>
                          </div>
                        </div>
                      </Card>
                    ))}
                    {bookings.length === 0 && (
                      <div className="p-8 text-center text-xs font-black text-slate-500 border border-dashed border-slate-900 rounded-2xl bg-slate-950/20">
                        No active bookings logged.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab: Tours Operations */}
              {activeTab === 'tours' && (
                <div className="space-y-6 animate-in fade-in duration-200 text-left">
                  <h2 className="text-xs font-black tracking-widest uppercase text-slate-400">Running & Upcoming Tours</h2>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {['Upcoming', 'Running', 'Completed'].map((status) => {
                      const filteredTours = tours.filter(t => t.status === status);
                      return (
                        <div key={status} className="space-y-3.5">
                          <h3 className="font-extrabold text-xs text-slate-200 border-b border-slate-900 pb-2 flex justify-between items-center uppercase tracking-wider">
                            {status} Tours
                            <span className="px-2 py-0.5 rounded-lg bg-slate-950 border border-slate-800 text-[10px] font-black text-emerald-400">{filteredTours.length}</span>
                          </h3>

                          <div className="space-y-2.5">
                            {filteredTours.map((tour) => (
                              <Card key={tour.id} className="rounded-2xl border shadow-md p-4 bg-slate-950 space-y-3 border-slate-900">
                                <h4 className="font-extrabold text-[13px] leading-tight text-white">{tour.tourName}</h4>
                                <p className="text-[10px] text-slate-400 font-bold">{tour.destination} • travel: {tour.travelDate} • {tour.totalPax} Pax</p>
                                <div className="h-px bg-slate-900" />
                                <div className="flex justify-between items-center text-[10px] font-bold text-slate-400">
                                  <span>Guide: {tour.guideAssigned}</span>
                                  <span className={tour.hotelConfirmed && tour.cabConfirmed ? 'text-emerald-400 font-black' : 'text-amber-500 font-black'}>
                                    {tour.hotelConfirmed && tour.cabConfirmed ? '● Ready for Tour' : '● Setup Pending'}
                                  </span>
                                </div>
                              </Card>
                            ))}
                            {filteredTours.length === 0 && (
                              <div className="text-center py-8 text-[10px] font-bold text-slate-500 uppercase tracking-widest border border-dashed border-slate-900 rounded-2xl bg-slate-950/20">
                                Empty Category
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Tab: Customer Lifetime DB */}
              {activeTab === 'customers' && (
                <div className="space-y-6 animate-in fade-in duration-200 text-left">
                  <h2 className="text-xs font-black tracking-widest uppercase text-slate-400">Lifetime Customer Database</h2>

                  <Card className="rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden shadow-md">
                    <div className="divide-y divide-slate-900">
                      {customers.map((c) => (
                        <div key={c.mobileNumber} className="p-4.5 flex items-center justify-between hover:bg-slate-900/40 transition-colors">
                          <div className="flex items-center gap-3.5">
                            <div className="w-10 h-10 rounded-xl bg-slate-900 text-emerald-400 flex items-center justify-center font-extrabold text-sm shadow-inner border border-slate-850">
                              {c.name.charAt(0)}
                            </div>
                            <div className="flex flex-col text-left">
                              <span className="font-extrabold text-[13.5px] text-white leading-tight">{c.name}</span>
                              <span className="text-[10px] text-slate-400 font-bold mt-0.5">{c.mobileNumber}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-6 md:gap-10 text-right">
                            <div>
                              <span className="block text-[8.5px] font-black text-slate-500 uppercase">Tours Converted</span>
                              <span className="text-sm font-extrabold text-white">{c.previousTours?.length || 1}</span>
                            </div>
                            <div>
                              <span className="block text-[8.5px] font-black text-slate-500 uppercase">LTV Revenue</span>
                              <span className="text-sm font-extrabold text-emerald-400">₹ {c.revenueGenerated?.toLocaleString('en-IN') || 0}</span>
                            </div>
                            <div className="hidden sm:block">
                              <span className="block text-[8.5px] font-black text-slate-500 uppercase">Referrals</span>
                              <span className="text-sm font-extrabold text-amber-500">★ {c.referralCount || 0}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                      {customers.length === 0 && (
                        <div className="p-8 text-center text-xs font-black text-slate-500 uppercase tracking-widest bg-slate-950/20">
                          No Lifetime Customers Logged.
                        </div>
                      )}
                    </div>
                  </Card>
                </div>
              )}

              {/* Tab: Analytics Reports */}
              {activeTab === 'reports' && (
                <div className="space-y-6 animate-in fade-in duration-200 text-left">
                  <h2 className="text-xs font-black tracking-widest uppercase text-slate-400 flex items-center gap-1.5">
                    <TrendingUp className="h-4 w-4 text-emerald-500" />
                    Visual Analytics Reports
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

                    {/* SVG Line Chart Simulation */}
                    <Card className="rounded-2xl border border-slate-800 p-5 bg-slate-950 shadow-md space-y-4 md:col-span-2">
                      <div className="flex justify-between items-center">
                        <h3 className="text-xs font-black text-slate-200 uppercase tracking-widest leading-none">Expected Revenue Growth (2026)</h3>
                        <span className="text-[10px] text-emerald-400 font-extrabold uppercase">Overall pipeline ₹ 4,50,000</span>
                      </div>

                      {/* Premium Custom SVG graph */}
                      <div className="w-full h-48 border border-slate-900/60 rounded-xl p-2 relative overflow-hidden bg-slate-950">
                        <svg className="w-full h-full" viewBox="0 0 500 180" preserveAspectRatio="none">
                          <defs>
                            <linearGradient id="gradient" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#10b981" stopOpacity="0.4" />
                              <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                            </linearGradient>
                          </defs>
                          {/* Grid Lines */}
                          <line x1="0" y1="30" x2="500" y2="30" stroke="#1e293b" strokeWidth="1" strokeDasharray="3,3" />
                          <line x1="0" y1="90" x2="500" y2="90" stroke="#1e293b" strokeWidth="1" strokeDasharray="3,3" />
                          <line x1="0" y1="150" x2="500" y2="150" stroke="#1e293b" strokeWidth="1" strokeDasharray="3,3" />

                          {/* Data Area */}
                          <path d="M 0 150 Q 80 120 150 90 T 300 40 T 500 10 L 500 180 L 0 180 Z" fill="url(#gradient)" />
                          {/* Line */}
                          <path d="M 0 150 Q 80 120 150 90 T 300 40 T 500 10" fill="none" stroke="#10b981" strokeWidth="3" />

                          {/* Dots */}
                          <circle cx="150" cy="90" r="5" fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />
                          <circle cx="300" cy="40" r="5" fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />
                        </svg>

                        {/* Legend */}
                        <div className="absolute bottom-2 left-4 right-4 flex justify-between text-[8px] font-black text-slate-500 uppercase tracking-widest">
                          <span>Jan</span>
                          <span>Mar</span>
                          <span>Jun (Goa peak)</span>
                          <span>Sep</span>
                          <span>Dec</span>
                        </div>
                      </div>
                    </Card>

                    <Card className="rounded-2xl border border-slate-800 p-5 bg-slate-950 shadow-md space-y-4">
                      <h3 className="text-xs font-black text-slate-200 uppercase tracking-widest leading-none">Inquiry Source Share</h3>
                      <div className="space-y-3 pt-2">
                        {[
                          { label: 'WhatsApp', pct: 45, color: 'bg-emerald-500' },
                          { label: 'Website Integration', pct: 30, color: 'bg-blue-500' },
                          { label: 'Instagram Leads', pct: 25, color: 'bg-purple-500' },
                        ].map((row, i) => (
                          <div key={i} className="space-y-1">
                            <div className="flex justify-between text-[11px] font-bold text-slate-300">
                              <span>{row.label}</span>
                              <span>{row.pct}%</span>
                            </div>
                            <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden border border-slate-800">
                              <div className={`${row.color} h-full rounded-full`} style={{ width: `${row.pct}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </Card>
                  </div>
                </div>
              )}

              {/* Tab: Master Configuration Settings */}
              {activeTab === 'settings' && (
                <div className="space-y-6 animate-in fade-in duration-200 text-left">
                  <h2 className="text-xs font-black tracking-widest uppercase text-slate-400">System Master Configuration</h2>

                  {settings && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <Card className="rounded-2xl p-5 bg-slate-950 border border-slate-800 space-y-4 shadow-md text-left">
                        <h3 className="font-extrabold text-sm text-white">Pricing Calculation Formula Rules</h3>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="text-[8.5px] font-black uppercase tracking-wider text-slate-400">Profit Markup (%)</label>
                            <Input
                              type="number"
                              value={settings.pricingRules.markupPercentage}
                              onChange={(e) => setSettings({
                                ...settings,
                                pricingRules: { ...settings.pricingRules, markupPercentage: Number(e.target.value) }
                              })}
                              className="mt-1 rounded-xl h-9.5 border-slate-800 bg-slate-900 text-xs font-bold text-white focus-visible:ring-emerald-500 shadow-inner"
                            />
                          </div>
                          <div>
                            <label className="text-[8.5px] font-black uppercase tracking-wider text-slate-400">GST / Tax (%)</label>
                            <Input
                              type="number"
                              value={settings.pricingRules.taxPercentage}
                              onChange={(e) => setSettings({
                                ...settings,
                                pricingRules: { ...settings.pricingRules, taxPercentage: Number(e.target.value) }
                              })}
                              className="mt-1 rounded-xl h-9.5 border-slate-800 bg-slate-900 text-xs font-bold text-white focus-visible:ring-emerald-500 shadow-inner"
                            />
                          </div>
                        </div>

                        <div className="pt-2">
                          <label className="text-[8.5px] font-black uppercase tracking-wider text-slate-400 block">Google OAuth Client ID</label>
                          <span className="text-[9px] text-slate-400 font-semibold block leading-relaxed mb-1">
                            Paste Client ID from Google Cloud Console to enable real active Google Contacts Sync.
                          </span>
                          <Input
                            type="text"
                            placeholder="e.g. xxxxxxxx-xxxxxxx.apps.googleusercontent.com"
                            value={settings.googleClientId || ''}
                            onChange={(e) => setSettings({
                              ...settings,
                              googleClientId: e.target.value
                            })}
                            className="rounded-xl h-9.5 border-slate-800 bg-slate-900 text-xs font-bold text-white focus-visible:ring-emerald-500 shadow-inner w-full"
                          />
                        </div>

                        <Button
                          onClick={async () => {
                            await saveSystemSettings(settings);
                            toast({ title: "Settings Saved", description: "System configuration updated successfully." });
                          }}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs h-9 rounded-xl px-5 uppercase tracking-wider shadow-lg shadow-emerald-600/10"
                        >
                          Save Changes
                        </Button>
                      </Card>

                      <Card className="rounded-2xl p-5 bg-slate-950 border border-slate-800 space-y-4 shadow-md text-left">
                        <h3 className="font-extrabold text-sm text-white">Active Hotel Base costings (/night)</h3>
                        <div className="divide-y divide-slate-900 max-h-[220px] overflow-y-auto pr-1 text-xs">
                          {settings.hotels.map((hotel) => (
                            <div key={hotel.id} className="py-2.5 flex justify-between items-center font-bold text-slate-400">
                              <span>{hotel.name} ({hotel.destination})</span>
                              <span className="text-white font-extrabold">₹ {hotel.basePrice} / night</span>
                            </div>
                          ))}
                        </div>
                      </Card>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* ==========================================
          3. COMPACT LEAD ENTRY FORM MODAL (WITH GOOGLE CONTACTS WIZARD LINK)
          ========================================== */}
      {isLeadModalOpen && (
        <div className="fixed inset-0 z-[60] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-2xl rounded-3xl border border-slate-800/80 shadow-[0_0_60px_-15px_rgba(16,185,129,0.2)] bg-slate-950 text-white overflow-hidden flex flex-col max-h-[90vh] transform scale-100 transition-all duration-200">

            <div className="flex justify-between items-center p-5 border-b border-slate-900/60 bg-slate-950/40 shrink-0">
              <div className="flex items-center gap-3">
                {prefilledContact ? (
                  <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 shadow-inner flex items-center justify-center">
                    <img
                      src="https://upload.wikimedia.org/wikipedia/commons/b/b7/Google_Contacts_logo.png"
                      alt="Google Contacts"
                      className="h-6 w-6 object-contain"
                    />
                  </div>
                ) : (
                  <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                    <UserPlus className="h-5 w-5" />
                  </div>
                )}
                <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                    {prefilledContact ? 'Sync Google Contact' : 'Add New Inquiry'}
                    {prefilledContact && (
                      <span className="text-[9px] bg-emerald-500/10 text-emerald-400 font-extrabold px-2 py-0.5 rounded-full border border-emerald-500/20 tracking-normal uppercase">
                        Google Verified
                      </span>
                    )}
                  </h3>
                  <p className="text-[10px] text-slate-400 font-bold mt-0.5">Assigns active pipeline stages for tour operations</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsLeadModalOpen(false);
                  setPrefilledContact(null);
                }}
                className="rounded-full w-8 h-8 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800 transition-all duration-200 active:scale-90"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={async (e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const name = formData.get('name') as string;
              const mobileNumber = formData.get('mobileNumber') as string;

              // Validate duplicate check
              const isDuplicate = leads.some(l => l.mobileNumber.trim() === mobileNumber.trim());
              if (isDuplicate) {
                toast({
                  title: "Duplicate Lead Check Failed",
                  description: `Inquiry with Mobile Number ${mobileNumber} already exists in CRM!`,
                  variant: "destructive"
                });
                return;
              }

              const leadData: Omit<NewLead, 'id'> = {
                name,
                mobileNumber,
                destination: formData.get('destination') as string,
                travelDate: formData.get('travelDate') as string,
                pax: Number(formData.get('pax')),
                stage: 'NEW',
                budget: formData.get('budget') as string || '₹ 45k',
                hotelCategory: formData.get('hotelCategory') as string,
                transportPreference: formData.get('transportPreference') as string,
                notes: formData.get('notes') as string || 'New inquiry created',
                timeline: [{ type: 'system', message: 'Lead added to new CRM operating pipeline.', timestamp: new Date() }],
                tripType: formData.get('tripType') as any || 'Family',
                leadSource: formData.get('leadSource') as string || 'Google contacts sync'
              };

              try {
                setIsLoading(true);
                const newId = await addLead(leadData);

                // Auto create follower-up mission for Day 2
                const tomorrowDate = new Date(Date.now() + 86400000).toISOString().split('T')[0];
                await addFollowUp({
                  leadId: newId,
                  customerName: leadData.name,
                  mobileNumber: leadData.mobileNumber,
                  destination: leadData.destination,
                  dueTime: '12:00 PM',
                  dueDate: tomorrowDate, // day-based generation due next day
                  currentStage: 'NEW',
                  status: 'pending',
                  type: 'Call',
                  notes: `Day 2 follow-up checklist call for ${leadData.name}. Discuss destinations package.`
                });

                // Update google contact synced status if prefilled
                if (prefilledContact) {
                  // We simulate marking it synced in local array / firestore
                  const matchedC = googleContacts.find(c => c.mobileNumber === prefilledContact.mobileNumber);
                  if (matchedC) {
                    await updateGoogleContact(matchedC.id!, { synced: true });
                  }
                }

                toast({
                  title: "Inquiry Created",
                  description: `Successfully added ${leadData.name} and scheduled Day 2 Follow-up call.`
                });

                setIsLeadModalOpen(false);
                setPrefilledContact(null);
                await loadAllData();
              } catch (err: any) {
                toast({ title: "Error", description: "Failed to create lead.", variant: "destructive" });
              } finally {
                setIsLoading(false);
              }
            }} className="p-6 space-y-5 overflow-y-auto flex-1 text-xs custom-scrollbar">

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4.5">
                <div>
                  <label className="text-[9px] font-black uppercase tracking-wider text-slate-400">Customer Name *</label>
                  <div className="relative mt-1.5">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                    <input
                      type="text"
                      name="name"
                      required
                      defaultValue={prefilledContact ? prefilledContact.name : ''}
                      placeholder="Enter full name"
                      className="w-full rounded-xl h-10 border border-slate-800 bg-slate-900/30 pl-10 pr-3.5 text-xs font-semibold text-white outline-none hover:border-slate-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 transition-all duration-200 placeholder:text-slate-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[9px] font-black uppercase tracking-wider text-slate-400">Mobile Number *</label>
                  <div className="relative mt-1.5">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                    <input
                      type="text"
                      name="mobileNumber"
                      required
                      defaultValue={prefilledContact ? prefilledContact.mobileNumber : ''}
                      placeholder="+91 XXXXX XXXXX"
                      className="w-full rounded-xl h-10 border border-slate-800 bg-slate-900/30 pl-10 pr-3.5 text-xs font-semibold text-white outline-none hover:border-slate-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 transition-all duration-200 placeholder:text-slate-500"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4.5">
                <div>
                  <label className="text-[9px] font-black uppercase tracking-wider text-slate-400">Destination *</label>
                  <div className="relative mt-1.5">
                    <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                    <input
                      type="text"
                      name="destination"
                      required
                      placeholder="Kashmir / Goa / Kerala"
                      className="w-full rounded-xl h-10 border border-slate-800 bg-slate-900/30 pl-10 pr-3.5 text-xs font-semibold text-white outline-none hover:border-slate-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 transition-all duration-200 placeholder:text-slate-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[9px] font-black uppercase tracking-wider text-slate-400">Trip Type</label>
                  <div className="relative mt-1.5">
                    <Briefcase className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
                    <select
                      name="tripType"
                      className="w-full rounded-xl h-10 border border-slate-800 bg-slate-900/30 pl-10 pr-10 text-xs font-semibold text-slate-300 outline-none hover:border-slate-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 transition-all duration-200 appearance-none cursor-pointer"
                    >
                      <option value="Family">Family Package</option>
                      <option value="Couple">Couple / Honeymoon</option>
                      <option value="Group">Group tour</option>
                      <option value="Solo">Solo backpacker</option>
                    </select>
                    <ChevronRight className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 rotate-90 pointer-events-none" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-[9px] font-black uppercase tracking-wider text-slate-400">Travel Date *</label>
                  <div className="relative mt-1.5">
                    <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
                    <input
                      type="date"
                      name="travelDate"
                      required
                      className="w-full rounded-xl h-10 border border-slate-800 bg-slate-900/30 pl-10 pr-3.5 text-xs font-semibold text-white outline-none hover:border-slate-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 transition-all duration-200"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[9px] font-black uppercase tracking-wider text-slate-400">Total Pax *</label>
                  <div className="relative mt-1.5">
                    <Users className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
                    <input
                      type="number"
                      name="pax"
                      required
                      placeholder="4"
                      className="w-full rounded-xl h-10 border border-slate-800 bg-slate-900/30 pl-10 pr-3.5 text-xs font-semibold text-white outline-none hover:border-slate-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 transition-all duration-200 placeholder:text-slate-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[9px] font-black uppercase tracking-wider text-slate-400">Budget Limit</label>
                  <div className="relative mt-1.5">
                    <DollarSign className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
                    <input
                      type="text"
                      name="budget"
                      placeholder="₹ 45k"
                      className="w-full rounded-xl h-10 border border-slate-800 bg-slate-900/30 pl-10 pr-3.5 text-xs font-semibold text-white outline-none hover:border-slate-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 transition-all duration-200 placeholder:text-slate-500"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4.5">
                <div>
                  <label className="text-[9px] font-black uppercase tracking-wider text-slate-400">Hotel Category</label>
                  <div className="relative mt-1.5">
                    <Compass className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                    <input
                      type="text"
                      name="hotelCategory"
                      placeholder="Premium / Mid-Range / Budget"
                      className="w-full rounded-xl h-10 border border-slate-800 bg-slate-900/30 pl-10 pr-3.5 text-xs font-semibold text-white outline-none hover:border-slate-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 transition-all duration-200 placeholder:text-slate-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[9px] font-black uppercase tracking-wider text-slate-400">Transport preferences</label>
                  <div className="relative mt-1.5">
                    <Sliders className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                    <input
                      type="text"
                      name="transportPreference"
                      placeholder="Innova Crysta / Ertiga / Tempo"
                      className="w-full rounded-xl h-10 border border-slate-800 bg-slate-900/30 pl-10 pr-3.5 text-xs font-semibold text-white outline-none hover:border-slate-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 transition-all duration-200 placeholder:text-slate-500"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-[9px] font-black uppercase tracking-wider text-slate-400">Customer City Location (Prefills from Google Contacts)</label>
                <div className="relative mt-1.5">
                  <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    name="leadSource"
                    defaultValue={prefilledContact ? prefilledContact.city : ''}
                    placeholder="e.g. Mumbai"
                    className="w-full rounded-xl h-10 border border-slate-800 bg-slate-900/30 pl-10 pr-3.5 text-xs font-semibold text-white outline-none hover:border-slate-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 transition-all duration-200 placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-[9px] font-black uppercase tracking-wider text-slate-400">Notes (Inclusions / Exclusions)</label>
                <div className="relative mt-1.5">
                  <FileText className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    name="notes"
                    placeholder="e.g. Needs veg food, customized houseboats stay..."
                    className="w-full rounded-xl h-10 border border-slate-800 bg-slate-900/30 pl-10 pr-3.5 text-xs font-semibold text-white outline-none hover:border-slate-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 transition-all duration-200 placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-900/60 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setIsLeadModalOpen(false);
                    setPrefilledContact(null);
                  }}
                  className="flex items-center justify-center h-10 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 hover:border-slate-700 font-extrabold text-xs uppercase tracking-wider transition-all duration-200 active:scale-95 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center justify-center h-10 px-6 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs uppercase tracking-wider transition-all duration-200 active:scale-95 shadow-lg shadow-emerald-950/40 border border-emerald-500/20 cursor-pointer"
                >
                  {prefilledContact ? 'Sync & Create' : 'Create Inquiry'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          4. COSTING QUOTATION MODAL (LIVE CALCULATION breakdowns)
          ========================================== */}
      {isQuoteModalOpen && (
        <div className="fixed inset-0 z-[60] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 animate-in fade-in duration-150">
          <Card className="w-full max-w-xl rounded-2xl border border-slate-850 shadow-2xl bg-slate-950 text-white overflow-hidden p-5 space-y-4 max-h-[90vh] flex flex-col text-left">
            <div className="flex justify-between items-center border-b border-slate-900 pb-3 shrink-0 bg-slate-950/80 -mx-5 -mt-5 px-5 py-3">
              <div>
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2 uppercase tracking-wider">
                  <Calculator className="h-4.5 w-4.5 text-emerald-500" />
                  Costing Quotation Builder
                </h3>
                <p className="text-[10px] text-slate-400 font-bold mt-0.5">Calculates base hotels, markup and taxes dynamically</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setIsQuoteModalOpen(false)} className="rounded-full w-7 h-7 p-0 text-slate-400 hover:text-white">
                ✕
              </Button>
            </div>

            <form onSubmit={async (e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);

              const quoteData: Omit<Quote, 'id' | 'createdAt'> = {
                leadId: 'manual',
                mobileNumber: formData.get('mobileNumber') as string || '+91 99999 88888',
                destination: quoteDestination,
                days: quoteDays,
                pax: quotePax,
                hotelCategory: quoteHotelCategory,
                transportType: quoteTransport,
                mealPlan: formData.get('mealPlan') as string,
                costing: {
                  adultCost: calculatedQuotePrice.subtotal / quotePax,
                  markup: calculatedQuotePrice.markup,
                  totalPrice: calculatedQuotePrice.total
                }
              };

              try {
                setIsLoading(true);
                await addQuote(quoteData);
                toast({
                  title: "Quote Constructed",
                  description: `Quotation constructed successfully. Total Package cost: ₹ ${calculatedQuotePrice.total.toLocaleString('en-IN')}`
                });
                setIsQuoteModalOpen(false);
                await loadAllData();
              } catch (e) {
                toast({ title: "Error", description: "Failed to generate quote.", variant: "destructive" });
              } finally {
                setIsLoading(false);
              }
            }} className="space-y-3.5 overflow-y-auto flex-1 text-xs">

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4.5">
                <div>
                  <label className="text-[8.5px] font-black uppercase tracking-wider text-slate-400">Destination *</label>
                  <Input
                    name="destination"
                    value={quoteDestination}
                    onChange={(e) => setQuoteDestination(e.target.value)}
                    required
                    placeholder="e.g. Goa"
                    className="mt-0.5 rounded-xl h-9.5 border-slate-800 bg-slate-900 text-xs font-semibold text-white focus-visible:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-[8.5px] font-black uppercase tracking-wider text-slate-400">Mobile Number (Customer link)</label>
                  <Input name="mobileNumber" placeholder="+91 XXXXX XXXXX" className="mt-0.5 rounded-xl h-9.5 border-slate-800 bg-slate-900 text-xs font-semibold text-white focus-visible:ring-emerald-500" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[8.5px] font-black uppercase tracking-wider text-slate-400">Days / Nights</label>
                  <Input
                    name="days"
                    type="number"
                    value={quoteDays}
                    onChange={(e) => setQuoteDays(Number(e.target.value))}
                    required
                    placeholder="5"
                    className="mt-0.5 rounded-xl h-9.5 border-slate-800 bg-slate-900 text-xs font-bold text-white focus-visible:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-[8.5px] font-black uppercase tracking-wider text-slate-400">Total Pax</label>
                  <Input
                    name="pax"
                    type="number"
                    value={quotePax}
                    onChange={(e) => setQuotePax(Number(e.target.value))}
                    required
                    placeholder="2"
                    className="mt-0.5 rounded-xl h-9.5 border-slate-800 bg-slate-900 text-xs font-bold text-white focus-visible:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-[8.5px] font-black uppercase tracking-wider text-slate-400">Meal Plan</label>
                  <select name="mealPlan" className="w-full mt-0.5 rounded-xl h-9.5 border border-slate-800 bg-slate-900 px-3 text-xs font-bold text-slate-300 outline-none">
                    <option value="MAP (Breakfast + Dinner)">MAP (Dinner Included)</option>
                    <option value="CP (Breakfast Only)">CP (Breakfast Only)</option>
                    <option value="AP (All Meals)">AP (All Meals)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4.5">
                <div>
                  <label className="text-[8.5px] font-black uppercase tracking-wider text-slate-400">Hotel Category</label>
                  <select
                    name="hotelCategory"
                    value={quoteHotelCategory}
                    onChange={(e) => setQuoteHotelCategory(e.target.value)}
                    className="w-full mt-0.5 rounded-xl h-9.5 border border-slate-800 bg-slate-900 px-3 text-xs font-bold text-slate-300 outline-none"
                  >
                    <option value="Premium">Premium Hotels</option>
                    <option value="Mid-Range">Mid-Range Hotels</option>
                    <option value="Budget">Budget Guesthouses</option>
                  </select>
                </div>
                <div>
                  <label className="text-[8.5px] font-black uppercase tracking-wider text-slate-400">Transport Vehicle</label>
                  <select
                    name="transportType"
                    value={quoteTransport}
                    onChange={(e) => setQuoteTransport(e.target.value)}
                    className="w-full mt-0.5 rounded-xl h-9.5 border border-slate-800 bg-slate-900 px-3 text-xs font-bold text-slate-300 outline-none"
                  >
                    <option value="Ertiga">Ertiga (6 pax capacity)</option>
                    <option value="Innova Crysta">Innova Crysta (Luxury 7 pax)</option>
                    <option value="Tempo Traveler">Tempo Traveler (12 pax group)</option>
                  </select>
                </div>
              </div>

              {/* Dynamic cost breakdown */}
              <div className="bg-slate-900 p-4.5 rounded-2xl border border-slate-800 text-[11px] font-semibold text-slate-400 space-y-2">
                <span className="block font-black text-[9px] uppercase tracking-wider text-emerald-400 leading-none">🔒 Live Quote Costings Breakdowns</span>
                <div className="flex justify-between">
                  <span>Base Hotels & Transport subtotal:</span>
                  <span className="text-white font-extrabold">₹ {calculatedQuotePrice.subtotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span>Profit Margins (15% Markup):</span>
                  <span className="text-white font-extrabold">₹ {calculatedQuotePrice.markup.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span>GST / Tourism Tax (5%):</span>
                  <span className="text-white font-extrabold">₹ {calculatedQuotePrice.tax.toLocaleString('en-IN')}</span>
                </div>
                <div className="h-px bg-slate-800 my-1" />
                <div className="flex justify-between text-xs font-black text-emerald-400">
                  <span>TOTAL ESTIMATED PACKAGE PRICE:</span>
                  <span>₹ {calculatedQuotePrice.total.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-3.5 border-t border-slate-900 shrink-0">
                <Button type="button" variant="outline" onClick={() => setIsQuoteModalOpen(false)} className="rounded-xl h-9.5 text-xs font-black uppercase tracking-wider px-4 border-slate-800 text-slate-300 hover:text-white">
                  Cancel
                </Button>
                <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs h-9.5 rounded-xl px-5 uppercase tracking-wider shadow-lg">
                  Save & Generate Quote
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* ==========================================
          5. MANUAL TOUR GROUP FOLDER MODAL
          ========================================== */}
      {isGroupModalOpen && (
        <div className="fixed inset-0 z-[60] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 animate-in fade-in duration-150">
          <Card className="w-full max-w-md rounded-2xl border border-slate-850 shadow-2xl bg-slate-950 text-white overflow-hidden p-5 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-900 pb-2">
              <h3 className="font-extrabold text-sm text-white flex items-center gap-2 uppercase tracking-wider">
                <Folder className="h-4.5 w-4.5 text-purple-500" />
                Manual Group Folder Creation
              </h3>
              <Button variant="ghost" size="icon" onClick={() => setIsGroupModalOpen(false)} className="rounded-full w-7 h-7 p-0 text-slate-400">
                ✕
              </Button>
            </div>

            <form onSubmit={async (e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const destination = formData.get('destination') as string;
              const month = formData.get('month') as string;

              try {
                setIsLoading(true);
                await addGroup({
                  name: formData.get('name') as string,
                  destination,
                  month,
                  status: 'Active',
                  assignedInquiries: []
                });

                toast({
                  title: "Group Folder Created",
                  description: "Manual group folder created. You can now assign active inquiries manually."
                });
                setIsGroupModalOpen(false);
                await loadAllData();
              } catch (e) {
                toast({ title: "Error", description: "Failed to create group." });
              } finally {
                setIsLoading(false);
              }
            }} className="space-y-4 text-xs">
              <div>
                <label className="text-[8.5px] font-black uppercase text-slate-400">Group Folder Title *</label>
                <Input name="name" required placeholder="e.g. KASHMIR JULY EXCLUSIVE GROUP" className="mt-1 rounded-xl h-9.5 border-slate-800 bg-slate-900 text-xs font-semibold text-white focus-visible:ring-emerald-500" />
              </div>
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="text-[8.5px] font-black uppercase text-slate-400">Destination *</label>
                  <Input name="destination" required placeholder="e.g. Kashmir" className="mt-1 rounded-xl h-9.5 border-slate-800 bg-slate-900 text-xs font-semibold text-white focus-visible:ring-emerald-500" />
                </div>
                <div>
                  <label className="text-[8.5px] font-black uppercase text-slate-400">Travel Month (YYYY-MM)</label>
                  <Input name="month" required placeholder="e.g. 2026-07" className="mt-1 rounded-xl h-9.5 border-slate-800 bg-slate-900 text-xs font-bold text-white focus-visible:ring-emerald-500" />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-900">
                <Button type="button" variant="outline" onClick={() => setIsGroupModalOpen(false)} className="rounded-xl h-9 text-xs font-bold px-4 border-slate-800 text-slate-400">
                  Cancel
                </Button>
                <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs h-9 rounded-xl px-5 uppercase tracking-wider shadow-lg">
                  Create Folder
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* ==========================================
          6. CONVERT LEAD TO BOOKING MODAL
          ========================================== */}
      {isBookingModalOpen && (
        <div className="fixed inset-0 z-[60] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 animate-in fade-in duration-150">
          <Card className="w-full max-w-md rounded-2xl border border-slate-850 shadow-2xl bg-slate-950 text-white overflow-hidden p-5 space-y-4 text-left">
            <div className="flex justify-between items-center border-b border-slate-900 pb-2">
              <h3 className="font-extrabold text-sm text-white flex items-center gap-2 uppercase tracking-wider">
                <BookmarkCheck className="h-4.5 w-4.5 text-emerald-500" />
                Convert Lead to Confirmed Booking
              </h3>
              <Button variant="ghost" size="icon" onClick={() => setIsBookingModalOpen(false)} className="rounded-full w-7 h-7 p-0 text-slate-400">
                ✕
              </Button>
            </div>

            <form onSubmit={handleConvertLeadToBooking} className="space-y-4 text-xs">
              <div>
                <label className="text-[8.5px] font-black uppercase text-slate-400">Select Active Lead *</label>
                <select
                  value={bookingLeadId}
                  onChange={(e) => setBookingLeadId(e.target.value)}
                  required
                  className="w-full mt-1 rounded-xl h-9.5 border border-slate-800 bg-slate-900 px-3 text-xs font-bold text-slate-300 outline-none"
                >
                  <option value="">Select warm inquiry...</option>
                  {leads.filter(l => l.stage !== 'LOST' && l.stage !== 'QUALIFIED').map(l => (
                    <option key={l.id} value={l.id}>{l.name} ({l.destination})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="text-[8.5px] font-black uppercase text-slate-400">Total Agreed Package cost *</label>
                  <Input name="totalAmount" type="number" required placeholder="75000" className="mt-1 rounded-xl h-9.5 border-slate-800 bg-slate-900 text-xs font-bold text-white focus-visible:ring-emerald-500" />
                </div>
                <div>
                  <label className="text-[8.5px] font-black uppercase text-slate-400">Advance Paid *</label>
                  <Input name="advancePaid" type="number" required placeholder="25000" className="mt-1 rounded-xl h-9.5 border-slate-800 bg-slate-900 text-xs font-bold text-white focus-visible:ring-emerald-500" />
                </div>
              </div>

              <div className="bg-emerald-950/20 border border-emerald-500/10 p-3.5 rounded-xl text-[10px] font-semibold text-slate-400">
                <span className="block font-black text-emerald-400 uppercase tracking-wider mb-1">Booking checklists active</span>
                Migration will automatically setup booking operations checklist (hotel pending, transport pending, voucher checklist).
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-900">
                <Button type="button" variant="outline" onClick={() => setIsBookingModalOpen(false)} className="rounded-xl h-9 text-xs font-bold px-4 border-slate-800 text-slate-400">
                  Cancel
                </Button>
                <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs h-9 rounded-xl px-5 uppercase tracking-wider shadow-lg">
                  Confirm booking conversion
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* ==========================================
          7. GOOGLE CONTACTS WIZARD DIALOG
          ========================================== */}
      {isGoogleContactsModalOpen && (
        <div className="fixed inset-0 z-[60] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 animate-in fade-in duration-150">
          <Card className="w-full max-w-2xl rounded-2xl border border-slate-850 shadow-2xl bg-slate-950 text-white overflow-hidden p-5 space-y-4 max-h-[85vh] flex flex-col text-left">
            <div className="flex justify-between items-center border-b border-slate-900 pb-3 shrink-0">
              <div className="flex items-center gap-3">
                {/* Google Contacts brand logo (Wikimedia Commons) */}
                <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center shadow-xs shrink-0 overflow-hidden p-1">
                  <img
                    src="https://upload.wikimedia.org/wikipedia/commons/b/b7/Google_Contacts_logo.png"
                    alt="Google Contacts Logo"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-white uppercase tracking-wider leading-none">
                    Google Contacts Sync
                  </h3>
                  <p className="text-[10px] text-slate-400 font-bold mt-1">Import fresh customer profiles directly from Google Account</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const storedToken = localStorage.getItem('google_access_token');
                    if (storedToken) {
                      fetchRealGoogleContacts(storedToken);
                    } else {
                      handleGoogleLogin();
                    }
                  }}
                  className="flex items-center gap-1.5 h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[10px] uppercase tracking-wider transition-all duration-150 active:scale-95 shadow-md shadow-emerald-950/20 border border-emerald-500/20 cursor-pointer"
                >
                  <RefreshCw className={`h-3 w-3 shrink-0 ${isLoading ? 'animate-spin' : ''}`} />
                  {isLoading ? 'Syncing...' : 'Sync Now'}
                </button>
                <Button variant="ghost" size="icon" onClick={() => setIsGoogleContactsModalOpen(false)} className="rounded-full w-8 h-8 p-0 text-slate-400 hover:text-white hover:bg-slate-900">
                  ✕
                </Button>
              </div>
            </div>

            {/* Unified Clean List Panel */}
            <div className={`flex-1 overflow-y-auto rounded-2xl border ${theme === 'light' ? 'bg-white border-slate-200 shadow-xs' : 'bg-slate-950/40 border-slate-900 shadow-inner'
              }`}>
              {isLoading ? (
                <div className="p-16 text-center flex flex-col items-center justify-center space-y-4">
                  <div className="relative w-12 h-12 flex items-center justify-center">
                    <div className="absolute inset-0 rounded-full border-4 border-slate-850 animate-pulse"></div>
                    <div className="absolute inset-0 rounded-full border-4 border-t-emerald-500 border-r-transparent border-b-transparent border-l-transparent animate-spin"></div>
                    <svg className="h-5 w-5 text-emerald-400 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 7.89M9 11l3 3L22 4" />
                    </svg>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-black text-emerald-400 uppercase tracking-widest animate-pulse">Syncing Google Contacts...</p>
                    <p className="text-[10px] text-slate-400 font-bold">Checking for live updates from Google People API</p>
                  </div>
                </div>
              ) : googleContacts.length === 0 ? (
                <div className="p-12 text-center text-slate-500 border border-slate-800 border-dashed rounded-2xl font-extrabold text-xs uppercase tracking-widest bg-slate-950/20 m-4">
                  📭 No active contacts fetched.
                </div>
              ) : (
                <div className="space-y-4 p-2">
                  {/* Today Section (Always Visible) */}
                  <div className={`rounded-xl border overflow-hidden ${
                    theme === 'light' ? 'border-slate-200 bg-slate-50/50' : 'border-slate-900 bg-slate-950/40'
                  }`}>
                    <div className={`px-4 py-2.5 text-[10px] font-black uppercase tracking-wider flex items-center justify-between border-b ${
                      theme === 'light' ? 'bg-slate-100/70 text-slate-600 border-slate-200' : 'bg-slate-900/60 text-slate-400 border-slate-900'
                    }`}>
                      <span className="flex items-center gap-1.5 text-emerald-500 font-extrabold">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                        </span>
                        ⚡ Today's Contacts ({groupedContacts.today.length})
                      </span>
                      <span className="text-[9px] text-slate-500 tracking-widest font-black uppercase">Day View</span>
                    </div>
                    {groupedContacts.today.length > 0 ? (
                      <div className={`divide-y ${theme === 'light' ? 'divide-slate-150' : 'divide-slate-900'}`}>
                        {groupedContacts.today.map((contact) => (
                          <div 
                            key={contact.id} 
                            className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                              theme === 'light' ? 'hover:bg-slate-50/40' : 'hover:bg-slate-900/20'
                            }`}
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs shrink-0 shadow-md ${
                                contact.synced 
                                  ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/25' 
                                  : theme === 'light'
                                    ? 'bg-gradient-to-tr from-slate-100 to-slate-200 text-slate-700 border border-slate-200' 
                                    : 'bg-gradient-to-tr from-slate-900 to-slate-800 text-slate-300 border border-slate-800'
                              }`}>
                                {contact.name.charAt(0).toUpperCase()}
                              </div>
                              <div className="flex flex-col text-left min-w-0">
                                <span className={`text-[13px] font-bold leading-tight tracking-wide ${
                                  theme === 'light' ? 'text-slate-800' : 'text-slate-100'
                                }`}>
                                  {contact.name}
                                </span>
                                <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 mt-1.5 text-[11px] font-semibold text-slate-400">
                                  <span className="flex items-center gap-1.5">
                                    <Phone className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                                    {contact.mobileNumber}
                                  </span>
                                  {contact.city && contact.city !== 'Unknown City' && (
                                    <span className="flex items-center gap-1">
                                      <MapPin className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                                      {contact.city}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                              <span className={`px-2.5 py-0.5 rounded-full text-[8.5px] font-bold uppercase tracking-wider shrink-0 border ${
                                contact.synced 
                                  ? 'bg-emerald-500/10 text-emerald-450 border-emerald-500/20' 
                                  : 'bg-rose-500/10 text-rose-450 border-rose-500/20'
                              }`}>
                                {contact.synced ? 'Synced' : 'Unsynced'}
                              </span>
                              {contact.synced ? (
                                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-455 w-[140px] justify-end pr-2 shrink-0">
                                  <Check className="h-4 w-4 text-emerald-555 shrink-0" />
                                  <span>CRM Record</span>
                                </div>
                              ) : (
                                <button 
                                  onClick={() => handlePrefillGoogleContact(contact)}
                                  className="flex items-center justify-center gap-1.5 w-[140px] h-8.5 rounded-xl bg-emerald-600 hover:bg-emerald-550 active:scale-95 text-white font-extrabold text-[10.5px] uppercase tracking-wider transition-all shadow-md shadow-emerald-950/20 border border-emerald-500/20 cursor-pointer text-center shrink-0"
                                >
                                  <UserPlus className="h-3.5 w-3.5 shrink-0" />
                                  <span>Prefill inquiry</span>
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-8 text-center text-[10.5px] font-bold text-slate-500 uppercase tracking-widest bg-slate-950/10 animate-pulse border-t border-slate-900">
                        ✨ No new contacts imported today
                      </div>
                    )}
                  </div>

                  {/* Other Contacts Section */}
                  {groupedContacts.others.length > 0 && (
                    <div className={`rounded-xl border overflow-hidden ${
                      theme === 'light' ? 'border-slate-200 bg-slate-50/50' : 'border-slate-900 bg-slate-950/40'
                    }`}>
                      <div className={`px-4 py-2.5 text-[10px] font-black uppercase tracking-wider flex items-center justify-between border-b ${
                        theme === 'light' ? 'bg-slate-100/70 text-slate-600 border-slate-200' : 'bg-slate-900/60 text-slate-400 border-slate-900'
                      }`}>
                        <span className="flex items-center gap-1.5 text-slate-400 font-extrabold">
                          📁 Other Contacts ({groupedContacts.others.length})
                        </span>
                        <span className="text-[9px] text-slate-500 tracking-widest font-black uppercase">All Connections</span>
                      </div>
                      <div className={`divide-y ${theme === 'light' ? 'divide-slate-150' : 'divide-slate-900'}`}>
                        {groupedContacts.others.map((contact) => {
                          // Beautiful date label inside the contact details to show their update date
                          let displayDate = '';
                          if (contact.googleUpdateTime) {
                            try {
                              const d = new Date(contact.googleUpdateTime);
                              displayDate = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                            } catch (e) {
                              displayDate = contact.googleUpdateTime;
                            }
                          }

                          return (
                            <div 
                              key={contact.id} 
                              className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                                theme === 'light' ? 'hover:bg-slate-50/40' : 'hover:bg-slate-900/20'
                              }`}
                            >
                              <div className="flex items-center gap-3.5 min-w-0">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs shrink-0 shadow-md ${
                                  contact.synced 
                                    ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/25' 
                                    : theme === 'light'
                                      ? 'bg-gradient-to-tr from-slate-100 to-slate-200 text-slate-700 border border-slate-200' 
                                      : 'bg-gradient-to-tr from-slate-900 to-slate-800 text-slate-350 border border-slate-800'
                                }`}>
                                  {contact.name.charAt(0).toUpperCase()}
                                </div>
                                <div className="flex flex-col text-left min-w-0">
                                  <span className={`text-[13px] font-bold leading-tight truncate tracking-wide ${
                                    theme === 'light' ? 'text-slate-800' : 'text-slate-100'
                                  }`}>
                                    {contact.name}
                                  </span>
                                  <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 mt-1.5 text-[11px] font-semibold text-slate-400">
                                    <span className="flex items-center gap-1.5">
                                      <Phone className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                                      {contact.mobileNumber}
                                    </span>
                                    {contact.city && contact.city !== 'Unknown City' && (
                                      <span className="flex items-center gap-1">
                                        <MapPin className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                                        {contact.city}
                                      </span>
                                    )}
                                    {displayDate && (
                                      <span className="flex items-center gap-1 text-[10px] text-slate-500">
                                        📅 {displayDate}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                                <span className={`px-2.5 py-0.5 rounded-full text-[8.5px] font-bold uppercase tracking-wider shrink-0 border ${
                                  contact.synced 
                                    ? 'bg-emerald-500/10 text-emerald-450 border-emerald-500/20' 
                                    : 'bg-rose-500/10 text-rose-450 border-rose-500/20'
                                }`}>
                                  {contact.synced ? 'Synced' : 'Unsynced'}
                                </span>
                                {contact.synced ? (
                                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-455 w-[140px] justify-end pr-2 shrink-0">
                                    <Check className="h-4 w-4 text-emerald-555 shrink-0" />
                                    <span>CRM Record</span>
                                  </div>
                                ) : (
                                  <button 
                                    onClick={() => handlePrefillGoogleContact(contact)}
                                    className="flex items-center justify-center gap-1.5 w-[140px] h-8.5 rounded-xl bg-emerald-600 hover:bg-emerald-550 active:scale-95 text-white font-extrabold text-[10.5px] uppercase tracking-wider transition-all shadow-md shadow-emerald-950/20 border border-emerald-500/20 cursor-pointer text-center shrink-0"
                                  >
                                    <UserPlus className="h-3.5 w-3.5 shrink-0" />
                                    <span>Prefill inquiry</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-900 shrink-0">
              <Button onClick={() => setIsGoogleContactsModalOpen(false)} className="bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 font-extrabold text-xs h-9.5 rounded-xl px-5 uppercase">
                Close Wizard
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* ==========================================
          8. PREMIUM THEME-ADAPTIVE CENTERED POPUP LEAD DETAIL MODAL (TIMELINE LOGS)
          ========================================== */}
      {selectedLead && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6 text-left animate-in fade-in duration-200">
          {/* Backdrop Overlay - Sibling element decoupling prevents Chrome/Safari text subpixel blur rendering bugs */}
          <div 
            className={`absolute inset-0 transition-opacity duration-300 ${
              theme === 'light' ? 'bg-slate-900/40 backdrop-blur-[6px]' : 'bg-slate-950/70 backdrop-blur-md'
            }`} 
            onClick={() => setSelectedLead(null)}
          />

          {/* Razor-Sharp Premium Modal Container */}
          <div className={`relative w-full max-w-lg rounded-[28px] border-2 shadow-2xl overflow-hidden flex flex-col max-h-[85vh] transform scale-100 transition-all duration-300 animate-in zoom-in-95 ${
            theme === 'light' 
              ? 'bg-white border-slate-200 text-slate-800 shadow-slate-350/50' 
              : 'bg-slate-950 border-slate-850 text-white shadow-black/90'
          }`}>
            {/* Modal Header */}
            <div className={`p-5 sm:p-6 border-b flex justify-between items-center shrink-0 ${
              theme === 'light' ? 'border-slate-100 bg-slate-50/40' : 'border-slate-900 bg-slate-950/40'
            }`}>
              <div>
                <span className={`text-[8.5px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md border ${
                  selectedLead.stage === 'NEW'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200/50 dark:bg-emerald-500/10 dark:text-emerald-500 dark:border-emerald-500/20'
                    : selectedLead.stage === 'HOT'
                      ? 'bg-amber-50 text-amber-700 border-amber-200/50 dark:bg-amber-500/10 dark:text-amber-500 dark:border-amber-500/20'
                      : selectedLead.stage === 'NEGOTIATION'
                        ? 'bg-violet-50 text-violet-700 border-violet-200/50 dark:bg-violet-500/10 dark:text-violet-50 dark:border-violet-500/20'
                        : 'bg-slate-50 text-slate-700 border-slate-200/50 dark:bg-slate-500/10 dark:text-slate-500 dark:border-slate-500/20'
                }`}>
                  {selectedLead.stage}
                </span>
                <h3 className={`font-black text-xl mt-3 leading-tight tracking-tight ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>
                  {selectedLead.name}
                </h3>
                <p className={`text-[11px] font-extrabold mt-1.5 flex items-center gap-1 ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>
                  <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>{selectedLead.mobileNumber}</span>
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleDeleteLead(selectedLead.id!)}
                  className="text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 active:scale-95 transition-all rounded-full h-9.5 w-9.5 flex items-center justify-center border border-transparent hover:border-rose-200/20"
                  title="Delete Lead Inquiry"
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => setSelectedLead(null)} 
                  className={`rounded-full w-9.5 h-9.5 flex items-center justify-center transition-all border active:scale-95 ${
                    theme === 'light' 
                      ? 'text-slate-400 hover:text-slate-700 hover:bg-slate-100 border-slate-100 hover:border-slate-200' 
                      : 'text-slate-455 hover:text-white hover:bg-slate-900 border-slate-850 hover:border-slate-800'
                  }`}
                >
                  ✕
                </Button>
              </div>
            </div>

            {/* Modal Body - Scrollable Timeline logs */}
            <div className="flex-1 p-5 sm:p-6 overflow-y-auto space-y-5.5 text-xs custom-scrollbar">

              {/* Quick Trip stats Grid */}
              <div className={`grid grid-cols-2 gap-4 rounded-2xl border p-4 shadow-sm ${
                theme === 'light' ? 'bg-slate-50/50 border-slate-200/60' : 'bg-slate-900/40 border-slate-900'
              }`}>
                <div className="flex gap-2.5 items-start">
                  <div className={`p-1.5 rounded-lg border shrink-0 ${theme === 'light' ? 'bg-white border-slate-200/80 text-slate-500' : 'bg-slate-950 border-slate-850 text-slate-400'}`}>
                    <MapPin className="h-4 w-4 shrink-0 text-emerald-500" />
                  </div>
                  <div className="min-w-0">
                    <span className={`text-[8.5px] font-black uppercase tracking-wider block ${theme === 'light' ? 'text-slate-400' : 'text-slate-550'}`}>
                      Destination
                    </span>
                    <p className={`text-[12.5px] font-extrabold mt-0.5 truncate leading-snug ${theme === 'light' ? 'text-slate-750' : 'text-slate-200'}`}>
                      {selectedLead.destination || 'Not Specified'}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2.5 items-start">
                  <div className={`p-1.5 rounded-lg border shrink-0 ${theme === 'light' ? 'bg-white border-slate-200/80 text-slate-500' : 'bg-slate-950 border-slate-850 text-slate-400'}`}>
                    <Calendar className="h-4 w-4 shrink-0 text-emerald-500" />
                  </div>
                  <div className="min-w-0">
                    <span className={`text-[8.5px] font-black uppercase tracking-wider block ${theme === 'light' ? 'text-slate-400' : 'text-slate-550'}`}>
                      Inquiry Date & Pax
                    </span>
                    <p className={`text-[12.5px] font-extrabold mt-0.5 truncate leading-snug ${theme === 'light' ? 'text-slate-750' : 'text-slate-200'}`}>
                      {selectedLead.travelDate || 'Flexible'} • {selectedLead.pax || 0} Pax
                    </p>
                  </div>
                </div>
              </div>

              {/* Notes block - Beautiful Left Border Accent blockquote */}
              <div className="space-y-1.5">
                <span className={`text-[8.5px] font-black uppercase tracking-wider block ${theme === 'light' ? 'text-slate-400' : 'text-slate-550'}`}>
                  Travel Inquiry Notes
                </span>
                <p className={`text-xs font-semibold p-4 rounded-r-2xl border-y border-r leading-relaxed border-l-4 border-l-emerald-500 shadow-sm ${
                  theme === 'light' 
                    ? 'bg-slate-50/50 border-slate-200/60 text-slate-700' 
                    : 'bg-slate-900/10 border-slate-900 text-slate-300'
                }`}>
                  {selectedLead.notes || 'No custom notes logged on inquiry setup.'}
                </p>
              </div>

              {/* Smart Reminder Scheduler Info Hint - Modern Indigo AI copilot styling */}
              <div className={`p-4 rounded-2xl border text-[9.5px] font-semibold leading-relaxed flex gap-3 items-start shadow-sm ${
                theme === 'light' 
                  ? 'bg-indigo-50/40 border-indigo-150/70 text-indigo-950' 
                  : 'bg-indigo-950/10 border-indigo-900/25 text-indigo-300'
              }`}>
                <div className={`p-1.5 rounded-lg border shrink-0 ${theme === 'light' ? 'bg-white border-indigo-200 text-indigo-500' : 'bg-slate-950 border-indigo-950 text-indigo-400'}`}>
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                </div>
                <div>
                  <span className={`font-black uppercase tracking-wider block mb-0.5 ${theme === 'light' ? 'text-indigo-800' : 'text-indigo-400'}`}>
                    AI Smart Scheduler
                  </span>
                  Write expressions like <span className={`font-black underline ${theme === 'light' ? 'text-indigo-900' : 'text-indigo-100'}`}>"Call after 3 days"</span> or <span className={`font-black underline ${theme === 'light' ? 'text-indigo-900' : 'text-indigo-100'}`}>"Followup tomorrow"</span> to auto-schedule the next follow-up.
                </div>
              </div>

              {/* Timeline Logs */}
              <div className="space-y-3">
                <span className={`text-[8.5px] font-black uppercase tracking-wider block ${theme === 'light' ? 'text-slate-400' : 'text-slate-550'}`}>
                  Communication & Event Timeline
                </span>

                <div className="space-y-3.5 max-h-[220px] overflow-y-auto pr-1 custom-scrollbar flex flex-col">
                  {!selectedLead.timeline || selectedLead.timeline.length === 0 ? (
                    <div className={`text-center py-6 font-semibold text-[11px] ${theme === 'light' ? 'text-slate-400' : 'text-slate-550'}`}>
                      No logs recorded for this travel inquiry yet.
                    </div>
                  ) : (
                    selectedLead.timeline.map((evt, idx) => {
                      // Safe timezone-robust date formatter inside mapping scope to prevent "Invalid Date" bugs
                      let displayTime = '';
                      try {
                        if (evt.timestamp) {
                          let d: Date;
                          if (typeof (evt.timestamp as any).toDate === 'function') {
                            d = (evt.timestamp as any).toDate();
                          } else if ((evt.timestamp as any).seconds) {
                            d = new Date((evt.timestamp as any).seconds * 1000);
                          } else {
                            d = new Date(evt.timestamp);
                          }
                          if (!isNaN(d.getTime())) {
                            displayTime = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' • ' + d.toLocaleDateString([], { month: 'short', day: 'numeric' });
                          }
                        }
                      } catch (e) {
                        displayTime = '';
                      }

                      if (evt.type === 'system') {
                        return (
                          <div 
                            key={idx} 
                            className={`text-center text-[10px] font-bold text-slate-400 dark:text-slate-550 my-2 flex items-center justify-center gap-2.5 before:content-[''] before:h-px before:flex-1 ${
                              theme === 'light'
                                ? 'before:bg-slate-100 after:bg-slate-100 text-slate-450'
                                : 'before:bg-slate-900 after:bg-slate-900 text-slate-500'
                            } after:content-[''] after:h-px after:flex-1`}
                          >
                            <span className={`px-2 py-0.5 rounded-full text-[9px] ${theme === 'light' ? 'bg-slate-50' : 'bg-slate-950'}`}>
                              ⚙️ {evt.message} {displayTime ? `(${displayTime.split(' • ')[0]})` : ''}
                            </span>
                          </div>
                        );
                      }

                      return (
                        <div 
                          key={idx} 
                          className={`p-3 rounded-2xl border max-w-[85%] shadow-sm ${
                            evt.type === 'incoming_msg' 
                              ? `self-start rounded-tl-sm text-left ${
                                  theme === 'light' 
                                    ? 'bg-slate-50 border-slate-200/80 text-slate-800' 
                                    : 'bg-slate-900 border-slate-850 text-slate-100'
                                }` 
                              : `ml-auto text-left rounded-tr-sm bg-emerald-600 text-white border-emerald-500 shadow-emerald-500/10`
                          }`}
                        >
                          <span className={`block text-[8px] font-black mb-1.5 tracking-wider uppercase ${
                            evt.type === 'incoming_msg' ? 'text-blue-500 dark:text-blue-400' : 'text-emerald-200'
                          }`}>
                            {evt.type === 'incoming_msg' ? 'Incoming WhatsApp' : 'Outgoing Note log'}
                          </span>
                          <p className="text-[11.5px] font-semibold leading-relaxed break-words">
                            {evt.message}
                          </p>
                          {displayTime && (
                            <span className={`block text-[8px] opacity-75 font-bold mt-2 ${
                              evt.type === 'incoming_msg' ? 'text-slate-400' : 'text-emerald-100'
                            }`}>
                              {displayTime}
                            </span>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

            </div>

            {/* Modal Footer - Typing box */}
            <div className={`p-4 border-t flex gap-3 items-center shrink-0 ${
              theme === 'light' ? 'bg-slate-50 border-slate-150' : 'bg-slate-900/30 border-slate-900'
            }`}>
              <Input
                placeholder="Log message (e.g. Call after 3 days)..."
                value={newMessageText}
                onChange={(e) => setNewMessageText(e.target.value)}
                className={`flex-1 rounded-xl h-11 text-xs font-semibold focus-visible:ring-emerald-500 ${
                  theme === 'light' ? 'bg-white border-slate-200 text-slate-700 shadow-inner' : 'bg-slate-950 border-slate-850 text-white'
                }`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSendMessage(selectedLead);
                  }
                }}
              />
              <Button 
                onClick={() => handleSendMessage(selectedLead)} 
                className="bg-emerald-600 hover:bg-emerald-550 hover:shadow-lg hover:shadow-emerald-500/20 active:scale-95 transition-all text-white rounded-xl h-11 px-5 text-xs font-extrabold uppercase tracking-wider shrink-0 cursor-pointer"
              >
                Log Note
              </Button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
