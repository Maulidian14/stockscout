'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WagmiProvider, createConfig, http } from 'wagmi';
import { base } from 'wagmi/chains';
import { injected } from 'wagmi/connectors';
import { ReactNode, useState } from 'react';

/**
 * Wagmi — koneksi dompet via injected wallet (MetaMask / Coinbase Wallet /
 * dompet browser lain). TANPA WalletConnect project ID (RainbowKit butuh
 * project ID gratis dari WalletConnect Cloud — bisa ditambah nanti bila
 * pengguna membuatnya; tombol connect di bawah memakai injected dulu).
 */
const config = createConfig({
  chains: [base],
  connectors: [injected()],
  transports: { [base.id]: http('https://mainnet.base.org') },
  ssr: true,
});

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiProvider>
  );
}
