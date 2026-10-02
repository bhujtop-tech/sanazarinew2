import { addCustomer, TravelMode, CustomerStatus } from './crm';
import { Timestamp } from 'firebase/firestore';

export interface Lead {
  id?: string;
  name: string;
  phone: string;
  email?: string;
  location: string;
  pax: number;
  days: number;
  category: string;
  interests: string[];
  status: CustomerStatus;
  timestamp: any;
  source: 'app' | 'manual' | 'ai_quotation' | 'custom_package' | 'cab_booking' | 'hotel_booking' | 'quick_contact';
  notes?: string;
  folderId?: string;
}

/**
 * Save a new lead from any form - Now synced with CRM
 */
export async function saveLead(leadData: Omit<Lead, 'status' | 'timestamp'>) {
    try {
        return await addCustomer({
            name: leadData.name,
            whatsappNumber: leadData.phone,
            location: leadData.location,
            interestedTour: leadData.category,
            interestLevel: 'Mid',
            travelMode: 'Private' as TravelMode,
            members: String(leadData.pax),
            status: 'New' as CustomerStatus,
            followUpNeeded: true,
            source: 'app',
            notes: leadData.notes || '',
            travelDate: null
        });
    } catch (error) {
        console.error("Error saving lead to CRM:", error);
        throw error;
    }
}
