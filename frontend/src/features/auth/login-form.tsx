"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ErrorAlert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { ApiError, session } from "@/lib/api-client";

const loginSchema = z.object({
  email: z.string().trim().min(1, "Enter your email").pipe(z.email("Enter a valid email")),
  password: z.string().min(1, "Enter your password"),
});

type LoginValues = z.infer<typeof loginSchema>;

export function LoginForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const sessionExpired = useSearchParams().has("expired");
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isSubmitSuccessful, isSubmitted },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginValues) {
    try {
      await session.start(values);
      // Do not show data that was loaded for the previous user.
      queryClient.clear();
      router.replace("/dashboard");
    } catch (error) {
      const message =
        error instanceof ApiError ? (error.fields.email ?? error.message) : "Try again.";
      setError("root", { message });
    }
  }

  const busy = isSubmitting || isSubmitSuccessful;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      {errors.root && <ErrorAlert>{errors.root.message}</ErrorAlert>}
      {sessionExpired && !isSubmitted && (
        <p role="status" className="rounded-md bg-accent px-3.5 py-2.5 text-accent-foreground">
          Your session has ended. Log in again to continue.
        </p>
      )}
      <FormField id="email" label="Email" error={errors.email?.message}>
        {(control) => (
          <Input {...control} {...register("email")} type="email" autoComplete="username" />
        )}
      </FormField>
      <FormField id="password" label="Password" error={errors.password?.message}>
        {(control) => (
          <Input
            {...control}
            {...register("password")}
            type="password"
            autoComplete="current-password"
          />
        )}
      </FormField>
      <Button type="submit" disabled={busy} className="mt-1 h-11">
        {busy ? "Logging in…" : "Log in"}
      </Button>
    </form>
  );
}
