/** Products in an order, as listed in the cart and on the success screen. */
export default function CartProducts({
  products,
}: {
  products: Record<string, number>;
}) {
  const ordered = Object.entries(products).filter(([, n]) => n > 0);
  if (ordered.length === 0) return null;
  return (
    <section className='my-4'>
      <p className='text-xl font-serif font-black'>Also in your order:</p>
      {ordered.map(([name, quantity]) => (
        <p className='text-lg' key={name}>
          {quantity} x {name}
        </p>
      ))}
    </section>
  );
}
