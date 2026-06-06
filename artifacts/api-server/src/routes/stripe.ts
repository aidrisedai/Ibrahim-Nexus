import { Router, type IRouter } from 'express';
import { storage } from '../storage';
import { stripeService } from '../stripeService';

const router: IRouter = Router();

// List products with prices (used by the frontend)
router.get('/stripe/products', async (_req, res) => {
  const rows = await storage.listProductsWithPrices();
  const map = new Map<string, any>();
  for (const row of rows) {
    if (!map.has(row.product_id as string)) {
      map.set(row.product_id as string, {
        id: row.product_id,
        name: row.product_name,
        description: row.product_description,
        prices: [],
      });
    }
    if (row.price_id) {
      map.get(row.product_id as string).prices.push({
        id: row.price_id,
        unit_amount: row.unit_amount,
        currency: row.currency,
        recurring: row.recurring,
      });
    }
  }
  res.json({ data: Array.from(map.values()) });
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
