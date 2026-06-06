import { Router, type IRouter } from 'express';
import { storage } from '../storage';
import { stripeService } from '../stripeService';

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
  const { priceId, email } = req.body as { priceId: string; email: string };

  if (!priceId || !email) {
    return res.status(400).json({ error: 'priceId and email are required' });
  }

  // Upsert a user record keyed by email
  const userId = Buffer.from(email).toString('base64');
  let user = await storage.upsertUser({ id: userId, email });

  // Create or reuse Stripe customer
  let customerId = user.stripeCustomerId;
  if (!customerId) {
    const customer = await stripeService.createCustomer(email, userId);
    user = await storage.updateUserStripeInfo(userId, { stripeCustomerId: customer.id });
    customerId = customer.id;
  }

  const host = `${req.protocol}://${req.get('host')}`;
  const session = await stripeService.createCheckoutSession(
    customerId,
    priceId,
    `${host}/checkout/success`,
    `${host}/`
  );

  res.json({ url: session.url });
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
