import { lazy, Suspense, type ReactNode } from 'react';
import BrandMark from '../../components/BrandMark';

// The form never waits for the picture behind it.
const AuthPlanet = lazy(() => import('./AuthPlanet'));

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

/**
 * Shared shell for the login and register screens. Starts from the top, not
 * the middle: the heading belongs in the sky, and a short form centred on the
 * page would put it over land.
 */
function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="scroll-page bg-globe-sky">
      <div className="relative min-h-full overflow-hidden flex flex-col px-4 pt-12 pb-10">
      <Suspense fallback={null}>
        <AuthPlanet />
      </Suspense>
      <div className="relative w-full max-w-md mx-auto">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#f6a06b] text-[#2a1405] mb-4">
            <BrandMark className="w-8 h-8" />
          </div>
          <h1 className="font-display font-normal text-4xl leading-tight text-[#fdf3e3]">{title}</h1>
          <p className="text-[#cfe0d9] mt-1">{subtitle}</p>
        </div>

        <div className="bg-surface rounded-2xl shadow-lg p-6">
          {children}
        </div>

        <p className="w-fit mx-auto mt-5 rounded-full bg-[#0f3d3e] px-5 py-3 text-center text-sm text-[#cfe0d9] [&_a]:text-white [&_a]:underline">
          {footer}
        </p>
      </div>
      </div>
    </div>
  );
}

export default AuthLayout;
