import { Router, type IRouter } from 'express';
import { storage } from '../storage';
import { stripeService } from '../stripeService';
import { db, users } from '@workspace/db';
import { eq } from 'drizzle-orm';

const router: IRouter = Router();

// List products with prices — fetches live from Stripe API
router.get('/stripe/products', async (_req, res) => {
  const stripe = await (await import('../stripeClient')).getUncachableStripeClient();
  const products = await stripe.products.list({ active: true, limit: 10 });
  const result = await Promise.all(
    products.data.map(async (p) => {
      const prices = await stripe.prices.list({ product: p.id, active: true });
      return {
        id: p.id,
        name: p.name,
        description: p.description,
        prices: prices.data.map((pr) => ({
          id: pr.id,
          unit_amount: pr.unit_amount,
          currency: pr.currency,
          recurring: pr.recurring,
        })),
      };
    })
  );
  res.json({ data: result });
});

// Create a Stripe Checkout session
router.post('/stripe/checkout', async (req, res) => {
  try {
    const { priceId, email } = req.body as { priceId: string; email: string };

    if (!priceId || !email) {
      return res.status(400).json({ error: 'priceId and email are required' });
    }

    const sessionUserId: string | undefined = (req.session as any).userId;

    // 1. If the caller is already logged in, use their record
    // 2. Otherwise look up by email
    // 3. Otherwise create a fresh user
    let user = sessionUserId
      ? await storage.getUser(sessionUserId)
      : null;

    if (!user) {
      const [byEmail] = await db.select().from(users).where(eq(users.email, email.trim().toLowerCase())).limit(1);
      user = byEmail ?? null;
    }

    if (!user) {
      const [newUser] = await db.insert(users).values({
        id: crypto.randomUUID(),
        email: email.trim().toLowerCase(),
      }).returning();
      user = newUser;
    } else if (!user.email) {
      // Attach email to existing Discord-only account
      const [updated] = await db.update(users)
        .set({ email: email.trim().toLowerCase() })
        .where(eq(users.id, user.id))
        .returning();
      user = updated;
    }

    // Create or reuse Stripe customer
    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripeService.createCustomer(email.trim(), user.id);
      user = await storage.updateUserStripeInfo(user.id, { stripeCustomerId: customer.id });
      customerId = customer.id!;
    }

    const host = `${req.protocol}://${req.get('host')}`;
    const session = await stripeService.createCheckoutSession(
      customerId,
      priceId,
      `${host}/checkout/success`,
      `${host}/checkout`
    );

    res.json({ url: session.url });
  } catch (err: any) {
    res.status(500).json({ error: err?.message ?? 'Checkout failed. Please try again.' });
  }
});

// Get current user's subscription status
router.get('/stripe/status', async (req, res) => {
  try {
    const sessionUserId: string | undefined = (req.session as any).userId;
    if (!sessionUserId) return res.json({ loggedIn: false });

    const user = await storage.getUser(sessionUserId);
    if (!user) return res.json({ loggedIn: false });

    if (!user.stripeSubscriptionId) {
      return res.json({ loggedIn: true, hasSubscription: false, email: user.email ?? null });
    }

    const stripe = await (await import('../stripeClient')).getUncachableStripeClient();
    const sub = await stripe.subscriptions.retrieve(user.stripeSubscriptionId, {
      expand: ['default_payment_method'],
    });

    const onTrial = sub.status === 'trialing';
    const hasPaymentMethod = !!(sub.default_payment_method);

    res.json({ loggedIn: true, hasSubscription: true, onTrial, hasPaymentMethod, status: sub.status, email: user.email ?? null });
  } catch (err: any) {
    res.json({ loggedIn: true, hasSubscription: false });
  }
});

// Create a Stripe Billing Portal session to manage payment methods
router.post('/stripe/portal', async (req, res) => {
  try {
    const sessionUserId: string | undefined = (req.session as any).userId;
    if (!sessionUserId) return res.status(401).json({ error: 'Not authenticated.' });

    const user = await storage.getUser(sessionUserId);
    if (!user?.stripeCustomerId) return res.status(400).json({ error: 'No Stripe customer found.' });

    const host = `${req.protocol}://${req.get('host')}`;
    const session = await stripeService.createPortalSession(user.stripeCustomerId, `${host}/checkout/success`);
    res.json({ url: session.url });
  } catch (err: any) {
    res.status(500).json({ error: err?.message ?? 'Failed to open billing portal.' });
  }
});

// Debug: check what env vars the server process sees for Stripe auth
router.get('/stripe/debug-env', (_req, res) => {
  res.json({
    CONNECTORS_HOSTNAME: !!process.env.CONNECTORS_HOSTNAME,
    REPLIT_CONNECTORS_HOSTNAME: !!process.env.REPLIT_CONNECTORS_HOSTNAME,
    REPL_IDENTITY: !!process.env.REPL_IDENTITY,
    WEB_REPL_RENEWAL: !!process.env.WEB_REPL_RENEWAL,
    REPLIT_CLUSTER: process.env.REPLIT_CLUSTER,
    connectors_hostname_value: process.env.CONNECTORS_HOSTNAME,
    replit_connectors_hostname_value: process.env.REPLIT_CONNECTORS_HOSTNAME,
  });
});

// One-time seed: creates the $3/month Nexus product in Stripe if it doesn't exist
router.post('/stripe/seed', async (_req, res) => {
  const stripe = await (await import('../stripeClient')).getUncachableStripeClient();
  const existing = await stripe.products.search({ query: "name:'Nexus Monthly' AND active:'true'" });
  if (existing.data.length > 0) {
    const prices = await stripe.prices.list({ product: existing.data[0].id, active: true });
    return res.json({ message: 'Already exists', productId: existing.data[0].id, priceId: prices.data[0]?.id });
  }
  const product = await stripe.products.create({
    name: 'Nexus Monthly',
    description: 'Full access to Nexus — your custom community bot.',
  });
  const price = await stripe.prices.create({
    product: product.id,
    unit_amount: 300,
    currency: 'usd',
    recurring: { interval: 'month' },
  });
  res.json({ message: 'Created', productId: product.id, priceId: price.id });
});

export default router;
