export type IhsanCategory =
  | 'children'
  | 'elderly'
  | 'heroes'
  | 'medical_community'
  | 'naltqi';

export type IhsanStatus = 'open' | 'closed' | 'completed' | 'draft';

export type RegistrationStatus = 'pending' | 'approved' | 'rejected';

export interface IhsanRecord {
  id: number;
  ihsan_number: number;
  title: string;
  category: IhsanCategory;
  description: string;
  event_date: string;
  gathering_time: string;
  end_time: string | null;
  location_name: string;
  gathering_point: string | null;
  maps_url: string | null;
  transport_note: string;
  meal_note: string | null;
  max_volunteers: number;
  status: IhsanStatus;
  manual_closed: number;
  created_at: string;
  updated_at: string;
  // Computed stats
  active_count: number;
  approved_count: number;
  pending_count: number;
  rejected_count: number;
  remaining_seats: number;
  is_full: boolean;
}

export interface RegistrationRecord {
  id: number;
  ihsan_id: number;
  full_name: string;
  phone_raw: string;
  phone_normalized: string;
  status: RegistrationStatus;
  whatsapp_sent_at: string | null;
  admin_note: string | null;
  created_at: string;
  prior_approved_count?: number;
}

export interface SiteSettings {
  base_completed_ihsans: number;
  inquiry_phone: string;
  whatsapp_acceptance_template: string;
}

export interface PublicOverview {
  totalCompletedIhsans: number;
  openOrLatestIhsans: IhsanRecord[];
  inquiryPhone: string;
}
