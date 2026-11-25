// Public bootstrap info for the page: which services are connected. Only the Clerk publishable key (public by design) is exposed.
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const pk = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || process.env.CLERK_PUBLISHABLE_KEY || '';
  res.status(200).json({ auth: !!(pk && process.env.CLERK_SECRET_KEY), clerkPublishableKey: pk || null, db: !!(process.env.DATABASE_URL || process.env.TASK_MATTER_DATABASE_URL) });
}
