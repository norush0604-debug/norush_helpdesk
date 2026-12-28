export const ROLE_META = {
  user: { label: 'Customer', badgeClass: 'badge-blue' },
  seller: { label: 'Seller', badgeClass: 'badge-purple' },
  delivery_partner: { label: 'Delivery Partner', badgeClass: 'badge-amber' },
  helpdesk: { label: 'Helpdesk Associate', badgeClass: 'badge-emerald' },
  admin: { label: 'Admin', badgeClass: 'badge-emerald' },
};

export const TICKET_CATEGORIES = [
  { value: 'order_issue', label: 'Order Issue', roles: ['user', 'seller', 'delivery_partner', 'admin'] },
  { value: 'refund', label: 'Refund Request', roles: ['user', 'admin'] },
  { value: 'return', label: 'Return Request', roles: ['user', 'admin'] },
  { value: 'replacement', label: 'Replacement Request', roles: ['user', 'admin'] },
  { value: 'payment_issue', label: 'Digital Payment / Razorpay / QR', roles: ['user', 'delivery_partner', 'admin'] },
  { value: 'delivery_issue', label: 'Delivery Delay / Wrong Address', roles: ['user', 'delivery_partner', 'admin'] },
  { value: 'seller_payout', label: 'Seller Settlement & Bank Payout', roles: ['seller', 'admin'] },
  { value: 'seller_listing', label: 'Seller Catalog / Pickup OTP Issue', roles: ['seller', 'admin'] },
  { value: 'rider_payout', label: 'Rider Earnings & Payouts', roles: ['delivery_partner', 'admin'] },
  { value: 'rider_pickup', label: 'Store Pickup / Delivery OTP Issue', roles: ['delivery_partner', 'admin'] },
  { value: 'account_issue', label: 'Account / Login / Pincode Coverage', roles: ['user', 'seller', 'delivery_partner', 'admin'] },
  { value: 'general', label: 'General Inquiry', roles: ['user', 'seller', 'delivery_partner', 'admin'] },
];

export const TICKET_STATUSES = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'waiting_customer', label: 'Waiting on User' },
  { value: 'escalated', label: 'Escalated' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

export const PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

export const CANNED_RESPONSES = [
  {
    title: 'Refund Initiated (Razorpay)',
    text: 'We have initiated your refund via Razorpay to your original digital payment method. It typically reflects within 5–7 business days depending on your bank/UPI provider.',
  },
  {
    title: 'Return Pickup Approved',
    text: 'Your return request has been approved! A NoRush delivery partner will be assigned shortly to collect the item. Please keep the product in its original packaging.',
  },
  {
    title: 'Delivery OTP & Digital Payment Reminder',
    text: 'For your security, NoRush accepts digital payments only (Razorpay Checkout or Rider QR). Your 6-digit Delivery OTP unlocks immediately once payment is verified.',
  },
  {
    title: 'Seller Pickup OTP Verification',
    text: 'When the delivery partner arrives at your store, ask them for the 6-digit Pickup OTP shown in their app and enter it in your Seller App to mark the order as picked up.',
  },
  {
    title: 'Rider Reassignment Done',
    text: 'We have released the stuck delivery assignment so an available delivery partner in the serviceable pincode can accept and complete the order right away.',
  },
  {
    title: 'Escalated to Operations',
    text: 'We have escalated your case to our senior operations team with high priority. You will receive an update here shortly.',
  },
];

export const HELP_CENTER_GUIDES = {
  user: [
    {
      q: 'Why can I not see my 6-digit Delivery OTP yet?',
      a: 'NoRush is 100% digital payment enabled (no cash on delivery). Once your Razorpay online payment or delivery QR payment is verified, your 6-digit Delivery OTP unlocks automatically in the app and website.',
    },
    {
      q: 'How do Refunds, Returns, and Replacements work?',
      a: 'Sign in to NoRush Helpdesk, open the Refunds & Returns tab (or select your order in Order Lookup), and submit a request. Approved refunds are pushed back to your original Razorpay payment method within 5–7 business days.',
    },
    {
      q: 'Why were multiple orders created from my single cart?',
      a: 'Because products come from different local sellers, NoRush automatically splits multi-seller carts into one order per seller so each store and delivery partner has an independent tracking lifecycle.',
    },
    {
      q: 'Why am I only seeing products for one pincode?',
      a: 'NoRush shows inventory from verified local sellers operating in your selected delivery pincode to ensure fast, reliable delivery.',
    },
  ],
  seller: [
    {
      q: 'How do I hand over an order to a delivery partner?',
      a: 'When the rider arrives, ask for their 6-digit Pickup OTP and enter it inside your Seller App order screen. Entering the valid OTP automatically marks the order as picked up and out for delivery.',
    },
    {
      q: 'How do I request a new category or update my store details?',
      a: 'Submit a category or profile change request from the Seller App, or raise a Seller ticket here if your request needs urgent Helpdesk escalation.',
    },
    {
      q: 'What happens if a customer initiates a return or refund on my order?',
      a: 'Helpdesk agents verify the item condition and payment status before approving a return or Razorpay refund. You can track all order updates in your Seller App and raise a dispute ticket if needed.',
    },
  ],
  delivery_partner: [
    {
      q: 'Customer selected Pay on Delivery — how do I collect payment?',
      a: 'Never collect cash. Tap "Show Payment QR" inside the Delivery App to generate a live Razorpay QR code for the customer to scan via UPI/Card. Tap "Check Payment" once paid — the customer will then receive their Delivery OTP.',
    },
    {
      q: 'Why can I not mark an order as Picked Up myself?',
      a: 'For handover security, share the 6-digit Pickup OTP shown on your Delivery App with the seller. Once the seller enters it, your app updates automatically to Out for Delivery.',
    },
    {
      q: 'What if a store is closed or an order needs to be reassigned?',
      a: 'Raise a Delivery Partner ticket with the Order ID (or call the Helpdesk line). An agent can release the assignment immediately without penalizing your account.',
    },
  ],
};

export const formatINR = (val) =>
  `₹${Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

export const formatDateTime = (val) => {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const humanize = (str) =>
  String(str || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
