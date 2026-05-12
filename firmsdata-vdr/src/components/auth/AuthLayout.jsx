export function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen flex">
      {/* Left branding panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-brand-500 to-brand-700 flex-col justify-between p-12 text-white">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-white/20 flex items-center justify-center font-bold text-xl">
            F
          </div>
          <span className="text-xl font-bold">FirmsData VDR</span>
        </div>
        <div>
          <h2 className="text-4xl font-bold leading-tight mb-4">
            Secure. Fast.<br />Easy to use.
          </h2>
          <p className="text-brand-100 text-lg">
            A Virtual Data Room for all your data security needs during a deal.
          </p>
          <div className="mt-8 flex flex-wrap gap-4 text-sm text-brand-100">
            <span>Trusted by KPMG</span>
            <span>·</span>
            <span>Deloitte</span>
            <span>·</span>
            <span>BDO</span>
            <span>·</span>
            <span>and many more</span>
          </div>
        </div>
        <p className="text-brand-200 text-xs">
          © {new Date().getFullYear()} FirmsData. All rights reserved.
        </p>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="h-8 w-8 rounded-lg bg-brand-500 flex items-center justify-center font-bold text-white">
              F
            </div>
            <span className="font-bold text-gray-900">FirmsData VDR</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">{title}</h1>
          <p className="text-sm text-gray-500 mb-8">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
