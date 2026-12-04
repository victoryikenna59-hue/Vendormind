export interface ChatLogRow {
  id: string;
  session_id: string;
  role: "user" | "agent";
  message: string;
  product_name: string | null;
  final_price: number | null;
  original_price: number | null;
  discount_percent: number | null;
  created_at: string;
}

export interface SaleRow {
  id: string;
  session_id: string;
  product_name: string;
  original_price: number;
  discount_percent: number;
  final_price: number;
  delivery_address: string | null;
  created_at: string;
}

export interface SystemSettingsRow {
  id: number;
  max_discount_percent: number;
  agent_active: boolean;
  admin_password: string;
  developer_password: string;
  updated_at: string;
}

export interface RenterRow {
  id: string;
  store_name: string;
  email: string | null;
  password: string | null;
  auth_user_id: string | null;
  is_trial: boolean;
  store_address: string | null;
  phone: string | null;
  delivery_policy: string | null;
  access_granted: boolean;
  access_fee_paid: boolean;
  device_id: string | null;
  subscription_plan: string | null;
  subscription_price: number | null;
  store_slug: string | null;
  subscription_start: string | null;
  subscription_end: string | null;
  max_discount_percent: number;
  promo_code: string | null;
  promo_discount_percent: number;
  min_order_value: number;
  bulk_discount_threshold: number;
  bulk_discount_percent: number;
  student_discount_percent: number;
  payment_reference: string | null;
  payment_method: string | null;
  verification_status: string | null;
  business_category: string;
  trial_ends_at: string | null;
  whatsapp_number: string | null;
  created_at: string;
  updated_at: string;
}

export interface RenterPortfolioItemRow {
  id: string;
  renter_id: string;
  title: string;
  description: string;
  image: string;
  created_at: string;
}

export const BUSINESS_CATEGORIES = [
  "Gadget Store",
  "Computer Repair & Engineering",
  "Phone Repair",
  "Barber & Salon",
  "Mechanic & Auto Repair",
  "Electrician",
  "Plumbing",
  "Tailoring & Fashion",
  "Other",
] as const;

export const TRIAL_DAYS = 5;

export interface DeveloperPayoutRow {
  id: number;
  bank_name: string | null;
  account_number: string | null;
  account_name: string | null;
  updated_at: string;
}

export interface RenterProductRow {
  id: string;
  renter_id: string;
  name: string;
  price: number;
  category: string;
  image: string;
  description: string;
  specs: string[];
  stock: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface RenterPaymentSettingsRow {
  id: string;
  renter_id: string;
  payment_method: string;
  payment_email: string | null;
  bank_name: string | null;
  account_number: string | null;
  account_name: string | null;
  is_configured: boolean;
  created_at: string;
  updated_at: string;
}

export interface RenterSocialLinkRow {
  id: string;
  renter_id: string;
  platform: string;
  url: string;
  created_at: string;
}

export interface DeveloperLogRow {
  id: string;
  action: string;
  renter_id: string | null;
  details: string | null;
  created_at: string;
}

export interface SubscriptionPlan {
  id: string;
  label: string;
  price: number;
  durationDays: number;
  description: string;
}

export interface SupportTicketRow {
  id: string;
  renter_id: string | null;
  store_name: string;
  customer_name: string;
  customer_contact: string;
  issue_category: string;
  message: string;
  status: string;
  admin_reply: string | null;
  replied_at: string | null;
  created_at: string;
  updated_at: string;
}

export const SUPPORT_CATEGORIES = [
  "Payment Problem",
  "Product Inquiry",
  "Order Status",
  "Delivery Issue",
  "Other",
] as const;

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  { id: "weekly", label: "Weekly", price: 10000, durationDays: 7, description: "1 to 2 weeks access" },
  { id: "monthly", label: "Monthly", price: 25000, durationDays: 30, description: "30 days access" },
  { id: "yearly", label: "Yearly", price: 250000, durationDays: 365, description: "365 days access" },
];
