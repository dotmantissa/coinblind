export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-6xl items-center px-6">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-muted">Exit Liquidity</p>
        <h1 className="mt-4 max-w-3xl text-5xl font-semibold tracking-[-0.05em] sm:text-7xl">
          See who already sold before you try to.
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-8 text-muted">
          A read-only Solana wallet check for exit exposure, powered by CoinGecko API.
        </p>
      </div>
    </main>
  );
}
