"use client";

import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import Link from "next/link";
import { AuthLayout } from "@/components/auth/AuthLayout";

export default function ForgotPasswordPage() {
  const { register, handleSubmit, formState: { errors, isSubmitting, isSubmitSuccessful } } = useForm();

  const onSubmit = async (data) => {
    // In production: send reset email. For SQLite dev, just show success.
    toast.success("If that email exists, a reset link has been sent.");
  };

  return (
    <AuthLayout title="Reset your password" subtitle="Enter your email and we'll send a reset link">
      {isSubmitSuccessful ? (
        <div className="rounded-lg bg-green-50 border border-green-200 p-4 text-sm text-green-800">
          Check your email for a password reset link.
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label">Email address</label>
            <input type="email" className="input" placeholder="you@company.com" {...register("email", { required: "Email is required" })} />
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
          </div>
          <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
            {isSubmitting ? "Sending…" : "Send reset link"}
          </button>
        </form>
      )}
      <p className="mt-6 text-center text-sm text-gray-500">
        <Link href="/login" className="text-brand-600 hover:underline">Back to sign in</Link>
      </p>
    </AuthLayout>
  );
}
