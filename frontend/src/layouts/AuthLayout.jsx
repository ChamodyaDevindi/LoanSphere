import { Outlet } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export function AuthLayout() {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-surface-page">
      {/* Left Institutional Navy Panel */}
      <div className="hidden lg:flex lg:col-span-5 bg-navy-950 text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-navy-700 border border-white/15 flex items-center justify-center font-bold text-sm">
            LS
          </div>
          <div>
            <div className="font-semibold text-lg leading-tight tracking-tight">LoanSphere</div>
            <div className="text-xs text-slate-400">Loan Management &amp; Financial Analysis</div>
          </div>
        </div>

        <div className="space-y-4 max-w-md">
          <h2 className="text-3xl font-semibold tracking-tight leading-snug">
            Precision lending operations and portfolio intelligence.
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Built with Maker-Checker controls, real-time repayment allocation, and automated
            delinquency tracking for modern banking teams.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-navy-300" />
          <span>Protected banking console &bull; Role-based access enforced</span>
        </div>
      </div>

      {/* Right Form Container */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
