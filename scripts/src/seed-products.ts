import { getUncachableStripeClient } from './stripeClient';

async function createProducts() {
  try {
    const stripe = await getUncachableStripeClient();
    console.log('Checking for existing Nexus subscription product...');

    const existing = await stripe.products.search({
      query: "name:'Nexus Monthly' AND active:'true'"
    });

    if (existing.data.length > 0) {
      console.log('Product already exists:', existing.data[0].id);
      const prices = await stripe.prices.list({ product: existing.data[0].id, active: true });
      console.log('Existing price:', prices.data[0]?.id, `$${(prices.data[0]?.unit_amount ?? 0) / 100}/month`);
      return;
    }

    console.log('Creating Nexus Monthly product...');
    const product = await stripe.products.create({
      name: 'Nexus Monthly',
      description: 'Full access to Nexus — your custom community bot. Moderation, commands, welcome messages, and more.',
    });
    console.log('Created product:', product.id);

    const price = await stripe.prices.create({
      product: product.id,
      unit_amount: 300, // $3.00
      currency: 'usd',
      recurring: { interval: 'month' },
    });
    console.log('Created price:', price.id, '— $3.00/month');
    console.log('Done! Webhooks will sync this to your database.');
  } catch (err: any) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

createProducts();
