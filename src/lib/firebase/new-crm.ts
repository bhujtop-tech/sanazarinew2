import { db } from '@/lib/firebase';
import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  getDocs, 
  getDoc,
  query, 
  where, 
  serverTimestamp, 
  Timestamp, 
  setDoc,
  arrayUnion,
  orderBy
} from 'firebase/firestore';

// ==========================================
// 1. Interfaces
// ==========================================

export type LeadStage = 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'QUOTE SENT' | 'NEGOTIATION' | 'LOST';

export interface TimelineEvent {
  type: 'incoming_msg' | 'outgoing_msg' | 'sync_log' | 'system';
  message: string;
  timestamp: Date | Timestamp;
  sender?: string;
}

export interface NewLead {
  id?: string;
  name: string;
  mobileNumber: string; // UNIQUE primary key / identifier
  destination: string;
  travelDate: string; // Format: YYYY-MM-DD or specific month
  pax: number;
  stage: LeadStage;
  budget?: string;
  hotelCategory?: string;
  transportPreference?: string;
  notes?: string;
  timeline: TimelineEvent[];
  assignedTo?: string;
  followUpAlert?: boolean;
  tripType?: 'Family' | 'Couple' | 'Group' | 'Solo';
  leadSource?: string;
  createdAt?: any;
}

export interface FollowUpTask {
  id?: string;
  leadId: string;
  customerName: string;
  mobileNumber: string;
  destination: string;
  dueTime: string; // e.g. "5:00 PM", "11:00 AM"
  dueDate: string; // YYYY-MM-DD
  currentStage: LeadStage;
  status: 'pending' | 'completed';
  type: 'Call' | 'Send Quote' | 'WhatsApp' | 'Collect' | 'Confirm';
  notes?: string;
}

export interface Quote {
  id?: string;
  leadId: string;
  mobileNumber: string;
  destination: string;
  days: number;
  pax: number;
  hotelCategory: string;
  transportType: string;
  mealPlan: string;
  costing: {
    adultCost: number;
    childCost?: number;
    markup: number;
    totalPrice: number;
  };
  createdAt: any;
}

export interface Booking {
  id?: string;
  leadId: string;
  mobileNumber: string;
  customerName: string;
  destination: string;
  travelDate: string;
  pax: number;
  stage: 'Advance Received' | 'Hotel Pending' | 'Cab Pending' | 'Voucher Pending' | 'Ready For Tour';
  hotelStatus: 'Pending' | 'Confirmed';
  cabStatus: 'Pending' | 'Confirmed';
  paymentStatus: 'Pending' | 'Advance Paid' | 'Fully Paid';
  voucherStatus: 'Pending' | 'Released';
  totalAmount: number;
  advancePaid: number;
  balanceDue: number;
  updatedAt: any;
}

export interface Tour {
  id?: string;
  bookingId: string;
  leadId: string;
  mobileNumber: string;
  tourName: string;
  destination: string;
  travelDate: string;
  totalPax: number;
  guideAssigned: string;
  hotelConfirmed: boolean;
  cabConfirmed: boolean;
  status: 'Upcoming' | 'Running' | 'Completed';
}

export interface TourGroup {
  id?: string;
  name: string;
  destination: string;
  month: string; // e.g. "2026-06"
  status: 'Opportunity' | 'Active' | 'Closed';
  assignedInquiries: string[]; // List of inquiry/lead IDs
  createdAt?: any;
}

export interface GoogleContact {
  id?: string;
  name: string;
  mobileNumber: string;
  city: string;
  synced: boolean;
  googleUpdateTime?: string;
}

export interface CustomerProfile {
  mobileNumber: string; // Unique Primary ID
  name: string;
  previousTours: string[]; // List of tour names or dates
  revenueGenerated: number;
  referralCount: number;
  reviews?: string;
  historyTimeline: string[]; // Timeline history entries
}

export interface SystemSettings {
  hotels: { id: string; name: string; category: string; destination: string; basePrice: number }[];
  vehicles: { id: string; name: string; capacity: number; pricePerDay: number }[];
  destinations: string[];
  pricingRules: {
    markupPercentage: number;
    taxPercentage: number;
  };
  googleClientId?: string;
  staffRoles: { name: string; role: 'Super Admin' | 'Lead Manager' | 'Operations' }[];
}

// ==========================================
// 2. Database Helper Methods
// ==========================================

// Leads Operations
export async function getLeads(): Promise<NewLead[]> {
  try {
    const q = query(collection(db, 'new_leads'), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as NewLead));
  } catch (error) {
    console.error("Error getting leads:", error);
    return [];
  }
}

export async function addLead(lead: Omit<NewLead, 'id' | 'createdAt'>): Promise<string> {
  try {
    // Validate unique mobile number
    const q = query(collection(db, 'new_leads'), where('mobileNumber', '==', lead.mobileNumber));
    const snap = await getDocs(q);
    if (!snap.empty) {
      throw new Error(`Lead with mobile number ${lead.mobileNumber} already exists.`);
    }

    const docRef = await addDoc(collection(db, 'new_leads'), {
      ...lead,
      createdAt: serverTimestamp()
    });

    // Automatically sync customer profile when a lead is created
    await syncCustomerProfile(lead.mobileNumber, lead.name);

    return docRef.id;
  } catch (error) {
    console.error("Error adding lead:", error);
    throw error;
  }
}

export async function updateLead(leadId: string, lead: Partial<Omit<NewLead, 'id' | 'createdAt'>>): Promise<void> {
  try {
    const docRef = doc(db, 'new_leads', leadId);
    await updateDoc(docRef, lead);
  } catch (error) {
    console.error("Error updating lead:", error);
    throw error;
  }
}

export async function deleteLead(leadId: string): Promise<void> {
  try {
    const docRef = doc(db, 'new_leads', leadId);
    await deleteDoc(docRef);
    
    // Clean up associated followups
    const followupsSnap = await getDocs(query(collection(db, 'new_followups'), where('leadId', '==', leadId)));
    for (const d of followupsSnap.docs) {
      await deleteDoc(doc(db, 'new_followups', d.id));
    }
  } catch (error) {
    console.error("Error deleting lead:", error);
    throw error;
  }
}

export async function addTimelineEvent(leadId: string, event: Omit<TimelineEvent, 'timestamp'>): Promise<void> {
  try {
    const docRef = doc(db, 'new_leads', leadId);
    const newEvent: TimelineEvent = {
      ...event,
      timestamp: new Date()
    };
    await updateDoc(docRef, {
      timeline: arrayUnion(newEvent)
    });
  } catch (error) {
    console.error("Error adding timeline event:", error);
    throw error;
  }
}

// Follow-ups Operations
export async function getFollowUps(): Promise<FollowUpTask[]> {
  try {
    const snapshot = await getDocs(collection(db, 'new_followups'));
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as FollowUpTask));
  } catch (error) {
    console.error("Error getting followups:", error);
    return [];
  }
}

export async function addFollowUp(task: Omit<FollowUpTask, 'id'>): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, 'new_followups'), task);
    return docRef.id;
  } catch (error) {
    console.error("Error adding followup task:", error);
    throw error;
  }
}

export async function updateFollowUp(taskId: string, task: Partial<Omit<FollowUpTask, 'id'>>): Promise<void> {
  try {
    const docRef = doc(db, 'new_followups', taskId);
    await updateDoc(docRef, task);
  } catch (error) {
    console.error("Error updating followup task:", error);
    throw error;
  }
}

// Quotes Operations
export async function getQuotes(): Promise<Quote[]> {
  try {
    const snapshot = await getDocs(collection(db, 'new_quotes'));
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Quote));
  } catch (error) {
    console.error("Error getting quotes:", error);
    return [];
  }
}

export async function addQuote(quote: Omit<Quote, 'id' | 'createdAt'>): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, 'new_quotes'), {
      ...quote,
      createdAt: serverTimestamp()
    });
    return docRef.id;
  } catch (error) {
    console.error("Error adding quote:", error);
    throw error;
  }
}

// Bookings Operations
export async function getBookings(): Promise<Booking[]> {
  try {
    const snapshot = await getDocs(collection(db, 'new_bookings'));
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
  } catch (error) {
    console.error("Error getting bookings:", error);
    return [];
  }
}

export async function addBooking(booking: Omit<Booking, 'id' | 'updatedAt'>): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, 'new_bookings'), {
      ...booking,
      updatedAt: serverTimestamp()
    });

    // Update customer revenue
    await updateCustomerRevenue(booking.mobileNumber, booking.totalAmount);

    return docRef.id;
  } catch (error) {
    console.error("Error adding booking:", error);
    throw error;
  }
}

export async function updateBooking(bookingId: string, booking: Partial<Omit<Booking, 'id' | 'updatedAt'>>): Promise<void> {
  try {
    const docRef = doc(db, 'new_bookings', bookingId);
    await updateDoc(docRef, {
      ...booking,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error("Error updating booking:", error);
    throw error;
  }
}

// Tours Operations
export async function getTours(): Promise<Tour[]> {
  try {
    const snapshot = await getDocs(collection(db, 'new_tours'));
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Tour));
  } catch (error) {
    console.error("Error getting tours:", error);
    return [];
  }
}

export async function addTour(tour: Omit<Tour, 'id'>): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, 'new_tours'), tour);
    return docRef.id;
  } catch (error) {
    console.error("Error adding tour:", error);
    throw error;
  }
}

export async function updateTour(tourId: string, tour: Partial<Omit<Tour, 'id'>>): Promise<void> {
  try {
    const docRef = doc(db, 'new_tours', tourId);
    await updateDoc(docRef, tour);
  } catch (error) {
    console.error("Error updating tour:", error);
    throw error;
  }
}

// Tour Groups Operations
export async function getGroups(): Promise<TourGroup[]> {
  try {
    const snap = await getDocs(collection(db, 'new_groups'));
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as TourGroup));
  } catch (error) {
    console.error("Error getting groups:", error);
    return [];
  }
}

export async function addGroup(group: Omit<TourGroup, 'id' | 'createdAt'>): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, 'new_groups'), {
      ...group,
      createdAt: serverTimestamp()
    });
    return docRef.id;
  } catch (error) {
    console.error("Error adding group:", error);
    throw error;
  }
}

export async function updateGroup(groupId: string, data: Partial<Omit<TourGroup, 'id' | 'createdAt'>>): Promise<void> {
  try {
    const docRef = doc(db, 'new_groups', groupId);
    await updateDoc(docRef, data);
  } catch (error) {
    console.error("Error updating group:", error);
    throw error;
  }
}

export async function deleteGroup(groupId: string): Promise<void> {
  try {
    const docRef = doc(db, 'new_groups', groupId);
    await deleteDoc(docRef);
  } catch (error) {
    console.error("Error deleting group:", error);
    throw error;
  }
}

// Google Contacts Operations
export async function getGoogleContacts(): Promise<GoogleContact[]> {
  try {
    const snapshot = await getDocs(collection(db, 'new_google_contacts'));
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as GoogleContact));
  } catch (error) {
    console.error("Error getting google contacts:", error);
    return [];
  }
}

export async function addGoogleContact(contact: Omit<GoogleContact, 'id'>): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, 'new_google_contacts'), contact);
    return docRef.id;
  } catch (error) {
    console.error("Error adding google contact:", error);
    throw error;
  }
}

export async function updateGoogleContact(contactId: string, data: Partial<Omit<GoogleContact, 'id'>>): Promise<void> {
  try {
    const docRef = doc(db, 'new_google_contacts', contactId);
    await updateDoc(docRef, data);
  } catch (error) {
    console.error("Error updating google contact:", error);
    throw error;
  }
}

// Customers Operations
export async function getCustomers(): Promise<CustomerProfile[]> {
  try {
    const snapshot = await getDocs(collection(db, 'new_customers'));
    return snapshot.docs.map(doc => ({ ...doc.data() } as CustomerProfile));
  } catch (error) {
    console.error("Error getting customers:", error);
    return [];
  }
}

export async function syncCustomerProfile(mobileNumber: string, name: string): Promise<void> {
  try {
    const docRef = doc(db, 'new_customers', mobileNumber);
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      const newProfile: CustomerProfile = {
        mobileNumber,
        name,
        previousTours: [],
        revenueGenerated: 0,
        referralCount: 0,
        historyTimeline: [`Customer profile initialized during Lead Creation.`]
      };
      await setDoc(docRef, newProfile);
    }
  } catch (error) {
    console.error("Error syncing customer profile:", error);
  }
}

export async function updateCustomerRevenue(mobileNumber: string, amount: number): Promise<void> {
  try {
    const docRef = doc(db, 'new_customers', mobileNumber);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const current = snap.data() as CustomerProfile;
      await updateDoc(docRef, {
        revenueGenerated: (current.revenueGenerated || 0) + amount,
        historyTimeline: arrayUnion(`Received payment of ₹${amount.toLocaleString('en-IN')}. Updated revenue.`)
      });
    }
  } catch (error) {
    console.error("Error updating customer revenue:", error);
  }
}

// Settings Operations
export async function getSystemSettings(): Promise<SystemSettings> {
  try {
    const docRef = doc(db, 'new_settings', 'config');
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as SystemSettings;
    } else {
      // Default initial settings
      const defaultSettings: SystemSettings = {
        hotels: [
          { id: 'h1', name: 'Grand Palace Resorts', category: 'Premium', destination: 'Kashmir', basePrice: 6500 },
          { id: 'h2', name: 'Valley View Inn', category: 'Mid-Range', destination: 'Kashmir', basePrice: 3500 },
          { id: 'h3', name: 'Sea Breeze Luxury', category: 'Premium', destination: 'Goa', basePrice: 8000 },
          { id: 'h4', name: 'Beach Cottage Stay', category: 'Budget', destination: 'Goa', basePrice: 2000 }
        ],
        vehicles: [
          { id: 'v1', name: 'Innova Crysta', capacity: 7, pricePerDay: 4500 },
          { id: 'v2', name: 'Ertiga', capacity: 6, pricePerDay: 3000 },
          { id: 'v3', name: 'Tempo Traveler', capacity: 12, pricePerDay: 7500 }
        ],
        destinations: ['Kashmir', 'Goa', 'Himachal', 'Manali', 'Kerala', 'Laddakh'],
        pricingRules: {
          markupPercentage: 15,
          taxPercentage: 5
        },
        staffRoles: [
          { name: 'Sahil', role: 'Super Admin' },
          { name: 'Rijvan', role: 'Lead Manager' },
          { name: 'Ravi', role: 'Operations' }
        ]
      };
      await setDoc(docRef, defaultSettings);
      return defaultSettings;
    }
  } catch (error) {
    console.error("Error getting settings:", error);
    return {
      hotels: [],
      vehicles: [],
      destinations: [],
      pricingRules: { markupPercentage: 15, taxPercentage: 5 },
      staffRoles: []
    };
  }
}

export async function saveSystemSettings(settings: SystemSettings): Promise<void> {
  try {
    const docRef = doc(db, 'new_settings', 'config');
    await setDoc(docRef, settings);
  } catch (error) {
    console.error("Error saving settings:", error);
    throw error;
  }
}

// Seeder function for Sanzari Tourism Next Gen CRM
export async function seedNewCrmDatabase(): Promise<void> {
  try {
    // 1. Setup default settings
    const defaultSettings: SystemSettings = {
      hotels: [
        { id: 'h1', name: 'Grand Palace Resorts', category: 'Premium', destination: 'Kashmir', basePrice: 6500 },
        { id: 'h2', name: 'Valley View Inn', category: 'Mid-Range', destination: 'Kashmir', basePrice: 3500 },
        { id: 'h3', name: 'Sea Breeze Luxury', category: 'Premium', destination: 'Goa', basePrice: 8000 },
        { id: 'h4', name: 'Beach Cottage Stay', category: 'Budget', destination: 'Goa', basePrice: 2000 }
      ],
      vehicles: [
        { id: 'v1', name: 'Innova Crysta', capacity: 7, pricePerDay: 4500 },
        { id: 'v2', name: 'Ertiga', capacity: 6, pricePerDay: 3000 },
        { id: 'v3', name: 'Tempo Traveler', capacity: 12, pricePerDay: 7500 }
      ],
      destinations: ['Kashmir', 'Goa', 'Himachal', 'Manali', 'Kerala', 'Laddakh'],
      pricingRules: {
        markupPercentage: 15,
        taxPercentage: 5
      },
      staffRoles: [
        { name: 'Sahil', role: 'Super Admin' },
        { name: 'Rijvan', role: 'Lead Manager' },
        { name: 'Ravi', role: 'Operations' }
      ]
    };
    await setDoc(doc(db, 'new_settings', 'config'), defaultSettings);

    // 2. Clear new_groups and new_google_contacts
    const groupsSnap = await getDocs(collection(db, 'new_groups'));
    for (const d of groupsSnap.docs) {
      await deleteDoc(doc(db, 'new_groups', d.id));
    }

    const contactsSnap = await getDocs(collection(db, 'new_google_contacts'));
    for (const d of contactsSnap.docs) {
      await deleteDoc(doc(db, 'new_google_contacts', d.id));
    }

    // 3. Clear old test data in new collections
    const mockLeads: Omit<NewLead, 'id'>[] = [
      {
        name: 'Nitesh Maheshwari',
        mobileNumber: '+91 9876543210',
        destination: 'Goa',
        travelDate: '2026-06-15',
        pax: 4,
        stage: 'QUOTE SENT',
        budget: '₹ 50,000',
        hotelCategory: 'Premium',
        transportPreference: 'Innova Crysta',
        notes: 'Needs family package. Prefers beachside hotel stay.',
        timeline: [
          { type: 'system', message: 'Lead created under "NEW" stage.', timestamp: new Date() },
          { type: 'outgoing_msg', message: 'Hi Nitesh, thank you for reaching out to Sanzari Tourism. We are preparing your Goa quotation.', timestamp: new Date() },
          { type: 'system', message: 'Stage updated to "QUOTE SENT".', timestamp: new Date() }
        ],
        assignedTo: 'Sahil',
        followUpAlert: true,
        tripType: 'Family',
        leadSource: 'WhatsApp'
      },
      {
        name: 'Amit Sharma',
        mobileNumber: '+91 9988776655',
        destination: 'Goa',
        travelDate: '2026-06-12',
        pax: 4,
        stage: 'NEW',
        budget: '₹ 40,000',
        hotelCategory: 'Mid-Range',
        transportPreference: 'Ertiga',
        notes: 'Family trip. Wants to explore South Goa beaches.',
        timeline: [
          { type: 'system', message: 'Lead created from WhatsApp sync.', timestamp: new Date() }
        ],
        assignedTo: 'Sahil',
        followUpAlert: true,
        tripType: 'Family',
        leadSource: 'WhatsApp'
      },
      {
        name: 'Rajesh Patel',
        mobileNumber: '+91 9876543222',
        destination: 'Goa',
        travelDate: '2026-06-18',
        pax: 6,
        stage: 'CONTACTED',
        budget: '₹ 60,000',
        hotelCategory: 'Premium',
        transportPreference: 'Innova Crysta',
        notes: 'Friends trip. Dynamic night clubs and beach side resorts preferred.',
        timeline: [
          { type: 'system', message: 'Lead created.', timestamp: new Date() },
          { type: 'system', message: 'First contact call established.', timestamp: new Date() }
        ],
        assignedTo: 'Rijvan',
        followUpAlert: true,
        tripType: 'Group',
        leadSource: 'Instagram'
      },
      {
        name: 'Ravi Chaya',
        mobileNumber: '+91 9898989898',
        destination: 'Kashmir',
        travelDate: '2026-06-20',
        pax: 2,
        stage: 'CONTACTED',
        budget: '₹ 75,000',
        hotelCategory: 'Premium',
        transportPreference: 'Ertiga',
        notes: 'Honeymoon couple trip. Private cab wanted.',
        timeline: [
          { type: 'system', message: 'Lead created.', timestamp: new Date() },
          { type: 'incoming_msg', message: 'Need private package with 4-star houseboats.', timestamp: new Date() }
        ],
        assignedTo: 'Rijvan',
        followUpAlert: true,
        tripType: 'Couple',
        leadSource: 'Website'
      },
      {
        name: 'Faizal Khafi',
        mobileNumber: '+91 9797979797',
        destination: 'Kashmir',
        travelDate: '2026-07-10',
        pax: 3,
        stage: 'QUALIFIED',
        budget: '₹ 45,000',
        hotelCategory: 'Mid-Range',
        transportPreference: 'Ertiga',
        notes: 'Friends group trip.',
        timeline: [
          { type: 'system', message: 'Lead qualified by phone call.', timestamp: new Date() }
        ],
        assignedTo: 'Ravi',
        followUpAlert: false,
        tripType: 'Group',
        leadSource: 'Instagram'
      },
      {
        name: 'Avesh Lead',
        mobileNumber: '+91 9696969696',
        destination: 'Manali',
        travelDate: '2026-08-01',
        pax: 5,
        stage: 'NEW',
        budget: '₹ 35,000',
        hotelCategory: 'Budget',
        transportPreference: 'Tempo Traveler',
        notes: 'Adventure tour, prefers low budget options.',
        timeline: [
          { type: 'system', message: 'Lead imported.', timestamp: new Date() }
        ],
        assignedTo: 'Sahil',
        followUpAlert: false,
        tripType: 'Family',
        leadSource: 'App'
      }
    ];

    const leadsSnap = await getDocs(collection(db, 'new_leads'));
    for (const d of leadsSnap.docs) {
      await deleteDoc(doc(db, 'new_leads', d.id));
    }
    const leadIds: string[] = [];
    for (const lead of mockLeads) {
      const docRef = await addDoc(collection(db, 'new_leads'), {
        ...lead,
        createdAt: serverTimestamp()
      });
      leadIds.push(docRef.id);
    }

    // 4. Seed Follow-up Tasks (Today, 1d overdue, 2d overdue, 5d overdue)
    const followupsSnap = await getDocs(collection(db, 'new_followups'));
    for (const d of followupsSnap.docs) {
      await deleteDoc(doc(db, 'new_followups', d.id));
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    const twoDaysAgoStr = new Date(Date.now() - 2 * 86400000).toISOString().split('T')[0];
    const fiveDaysAgoStr = new Date(Date.now() - 5 * 86400000).toISOString().split('T')[0];
    const tomorrowStr = new Date(Date.now() + 86400000).toISOString().split('T')[0];

    const mockFollowups: Omit<FollowUpTask, 'id'>[] = [
      {
        leadId: leadIds[0], // Nitesh
        customerName: 'Nitesh Maheshwari',
        mobileNumber: '+91 9876543210',
        destination: 'Goa',
        dueTime: '5:00 PM',
        dueDate: todayStr,
        currentStage: 'QUOTE SENT',
        status: 'pending',
        type: 'Call',
        notes: 'Follow up on the premium villa quotation.'
      },
      {
        leadId: leadIds[1], // Amit
        customerName: 'Amit Sharma',
        mobileNumber: '+91 9988776655',
        destination: 'Goa',
        dueTime: '11:30 AM',
        dueDate: yesterdayStr, // 1 day overdue -> OVERDUE red badge
        currentStage: 'NEW',
        status: 'pending',
        type: 'Call',
        notes: 'Introductory call to explain hotel options.'
      },
      {
        leadId: leadIds[2], // Rajesh
        customerName: 'Rajesh Patel',
        mobileNumber: '+91 9876543222',
        destination: 'Goa',
        dueTime: '2:00 PM',
        dueDate: twoDaysAgoStr, // 2 days overdue -> AT RISK dark red badge
        currentStage: 'CONTACTED',
        status: 'pending',
        type: 'Send Quote',
        notes: 'Compile premium transport and party hubs inclusions.'
      },
      {
        leadId: leadIds[5], // Avesh
        customerName: 'Avesh Lead',
        mobileNumber: '+91 9696969696',
        destination: 'Manali',
        dueTime: '9:00 AM',
        dueDate: fiveDaysAgoStr, // 5 days overdue -> URGENT ACTION REQUIRED badge
        currentStage: 'NEW',
        status: 'pending',
        type: 'Call',
        notes: 'Extremely high delay in client response follow-up.'
      },
      {
        leadId: leadIds[3], // Ravi Chaya
        customerName: 'Ravi Chaya',
        mobileNumber: '+91 9898989898',
        destination: 'Kashmir',
        dueTime: '11:00 AM',
        dueDate: tomorrowStr, // Tomorrow
        currentStage: 'CONTACTED',
        status: 'pending',
        type: 'Send Quote',
        notes: 'Send 5N/6D honeymoon package quotation.'
      },
      {
        leadId: leadIds[4], // Faizal
        customerName: 'Faizal Khafi',
        mobileNumber: '+91 9797979797',
        destination: 'Kashmir',
        dueTime: '3:00 PM',
        dueDate: todayStr,
        currentStage: 'QUALIFIED',
        status: 'pending',
        type: 'Call',
        notes: 'Discuss houseboat category and flight dates.'
      }
    ];

    for (const f of mockFollowups) {
      await addDoc(collection(db, 'new_followups'), f);
    }

    // 5. Seed Bookings
    const bookingsSnap = await getDocs(collection(db, 'new_bookings'));
    for (const d of bookingsSnap.docs) {
      await deleteDoc(doc(db, 'new_bookings', d.id));
    }
    const mockBookings: Omit<Booking, 'id' | 'updatedAt'>[] = [
      {
        leadId: leadIds[0],
        customerName: 'Himat Vaghela',
        mobileNumber: '+91 9999111122',
        destination: 'Manali',
        travelDate: '2026-06-25',
        pax: 5,
        stage: 'Advance Received',
        hotelStatus: 'Pending',
        cabStatus: 'Confirmed',
        paymentStatus: 'Advance Paid',
        voucherStatus: 'Pending',
        totalAmount: 75000,
        advancePaid: 25000,
        balanceDue: 50000
      },
      {
        leadId: leadIds[1],
        customerName: 'Nilav Patel',
        mobileNumber: '+91 9999333344',
        destination: 'Kerala',
        travelDate: '2026-06-05',
        pax: 4,
        stage: 'Ready For Tour',
        hotelStatus: 'Confirmed',
        cabStatus: 'Confirmed',
        paymentStatus: 'Fully Paid',
        voucherStatus: 'Released',
        totalAmount: 120000,
        advancePaid: 120000,
        balanceDue: 0
      }
    ];

    const bookingIds: string[] = [];
    for (const b of mockBookings) {
      const docRef = await addDoc(collection(db, 'new_bookings'), {
        ...b,
        updatedAt: serverTimestamp()
      });
      bookingIds.push(docRef.id);
    }

    // 6. Seed Tours
    const toursSnap = await getDocs(collection(db, 'new_tours'));
    for (const d of toursSnap.docs) {
      await deleteDoc(doc(db, 'new_tours', d.id));
    }
    const mockTours: Omit<Tour, 'id'>[] = [
      {
        bookingId: bookingIds[1],
        leadId: leadIds[1],
        mobileNumber: '+91 9999333344',
        tourName: 'Nilav Patel - 4 Pax Kerala Honeymoon',
        destination: 'Kerala',
        travelDate: '2026-06-05',
        totalPax: 4,
        guideAssigned: 'Ravi',
        hotelConfirmed: true,
        cabConfirmed: true,
        status: 'Upcoming'
      },
      {
        bookingId: 'b_mock2',
        leadId: 'l_mock2',
        mobileNumber: '+91 9123456789',
        tourName: 'Muzamil Bhai Kashmir Tour',
        destination: 'Kashmir',
        travelDate: '2026-05-28',
        totalPax: 3,
        guideAssigned: 'Ravi',
        hotelConfirmed: true,
        cabConfirmed: true,
        status: 'Running'
      }
    ];

    for (const t of mockTours) {
      await addDoc(collection(db, 'new_tours'), t);
    }

    // 7. Seed Customers
    const custSnap = await getDocs(collection(db, 'new_customers'));
    for (const d of custSnap.docs) {
      await deleteDoc(doc(db, 'new_customers', d.id));
    }

    const mockCustomers: CustomerProfile[] = [
      {
        mobileNumber: '+91 9876543210',
        name: 'Nitesh Maheshwari',
        previousTours: ['Kashmir Family Tour 2024'],
        revenueGenerated: 85000,
        referralCount: 2,
        reviews: 'Excellent tour packages. Superb management by Sahil.',
        historyTimeline: ['Completed Kashmir tour successfully on May 2024. Generated revenue ₹85,000.']
      },
      {
        mobileNumber: '+91 9999333344',
        name: 'Nilav Patel',
        previousTours: [],
        revenueGenerated: 120000,
        referralCount: 1,
        reviews: '',
        historyTimeline: ['Booked Kerala tour package. Paid full amount ₹1,20,000.']
      }
    ];

    for (const c of mockCustomers) {
      await setDoc(doc(db, 'new_customers', c.mobileNumber), c);
    }

    console.log("Successfully seeded Next Gen CRM mock database.");
  } catch (error) {
    console.error("Error seeding new database:", error);
    throw error;
  }
}

