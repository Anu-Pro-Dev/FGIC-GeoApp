"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { getRandomInt } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useRouter } from "next/navigation";
import { IoMdRefresh } from "react-icons/io";
import { IoEye, IoEyeOff } from "react-icons/io5";
import toast from "react-hot-toast";

const formSchema = z.object({
  username: z.string().min(1, { message: "Username is required." }).max(100),
  password: z.string().min(1, { message: "Password is required." }).max(100),
  captcha_result: z.string().min(1, { message: "CAPTCHA is invalid, please try again!" }),
  captcha_1: z.number(),
  captcha_2: z.number(),
  remember_me: z.boolean().default(false),
});

export default function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false); // Add loading state
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    mode: "onSubmit",
    defaultValues: {
      username: "",
      password: "",
      captcha_result: "",
      captcha_1: 0,
      captcha_2: 0,
      remember_me: false,
    },
  });
  
  const router = useRouter();

  useEffect(() => {
    form.setValue("captcha_1", getRandomInt(1, 9));
    form.setValue("captcha_2", getRandomInt(1, 9));
  
    const storedUsername = localStorage.getItem("rememberedUsername");
    const remembered = localStorage.getItem("rememberMe") === "true";
  
    if (storedUsername && remembered) {
      form.setValue("username", storedUsername);
      form.setValue("remember_me", true);
    }
  }, [form]); 
  
  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (isSubmitting) return; // Prevent double submission
    
    if (values.captcha_1 + values.captcha_2 !== Number(values.captcha_result)) {
      form.setError("captcha_result", { type: "custom", message: "Incorrect Captcha Result" });
      return;
    }

    setIsSubmitting(true); // Set loading state

    // Prepare JSON payload for the API
    const payload = {
      login: values.username, // API expects 'login' field
      password: values.password,
      rememberMe: values.remember_me // API expects 'rememberMe'
    };

    try {
      const response = await fetch("http://localhost:8000/auth/login", {
        method: "POST",
        headers: {
          'accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      console.log("Login User Data:", data);

      form.clearErrors();

      if (response.ok) {
        toast.success(data.message || "Login successful!");

        // Store the auth token
        if (data.token) {
          localStorage.setItem("authToken", data.token);
        }

        // Set login time
        localStorage.setItem("login-time", Date.now().toString());

        // Store user data in the format expected by ProfileDropdown and PunchInOutMap
        const { employeename: nameObj, ...otherUserData } = data.user || {};
        
        const userData = {
          employeename: nameObj?.firsteng || nameObj?.firstarb || values.username, // Use first English name or Arabic name as fallback
          username: values.username, // Use the login username
          employeenumber: data.user?.employeenumber,
          // Store geofence data for punch in/out
          scheduledgeocoordinates: data.user?.scheduledgeocoordinates,
          radius: data.user?.radius,
          isGeofence: data.user?.isGeofence,
          email: data.user?.email,
          lastTransaction: data.user?.lastTransaction,
          // Store the full name object as well for reference
          fullNameObject: nameObj,
          ...otherUserData // Include other user fields (excluding the original employeename object)
        };
        localStorage.setItem("userData", JSON.stringify(userData));

        // Remember Me logic
        if (values.remember_me) {
          localStorage.setItem("rememberedUsername", values.username);
          localStorage.setItem("rememberMe", "true");
        } else {
          localStorage.removeItem("rememberedUsername");
          localStorage.setItem("rememberMe", "false");
        }

        form.reset();
        
        // Add a small delay before navigation to ensure localStorage is set
        setTimeout(() => {
          // Use replace instead of push to prevent back navigation to login
          router.replace("/dashboard");
        }, 100);
      } else {
        toast.error(data.message || data.error || "Login failed");
      }
    } catch (error) {
      console.error("Login error:", error);
      toast.error("Server not reachable.");
    } finally {
      setIsSubmitting(false); // Reset loading state
    }
  }
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="w-full">
        {/* Username Field */}
        <FormField
          control={form.control}
          name="username"
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <Input placeholder="Enter your username" type="text" {...field} disabled={isSubmitting} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Password Field with Eye Icon */}
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <div className="relative">
                <FormControl>
                  <Input
                    placeholder="Enter your password"
                    type={showPassword ? "text" : "password"}
                    {...field}
                    className="pr-10"
                    disabled={isSubmitting}
                  />
                </FormControl>
                <button
                  type="button"
                  className="absolute right-3 top-3 text-primary"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={isSubmitting}
                >
                  {showPassword ? <IoEyeOff className="w-5 h-5" /> : <IoEye className="w-5 h-5" />}
                </button>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* CAPTCHA Field */}
        <FormField
          control={form.control}
          name="captcha_result"
          render={({ field }) => (
            <FormItem>
              <div className="flex justify-between items-center mb-3">
                <div className="flex justify-center items-center gap-4 text-sm">
                  <div className="border border-border-grey rounded-lg flex items-center justify-center w-10 h-10">
                    <h1 className="">{form.watch("captcha_1") ?? "0"}</h1>
                  </div>
                  <h1>+</h1>
                  <div className="border border-border-grey rounded-lg flex items-center justify-center w-10 h-10">
                    <h1>{form.watch("captcha_2") ?? "0"}</h1>
                  </div>
                </div>
                <IoMdRefresh
                  onClick={() => {
                    if (!isSubmitting) {
                      form.setValue("captcha_1", getRandomInt(1, 9));
                      form.setValue("captcha_2", getRandomInt(1, 9));
                    }
                  }}
                  className={`text-primary text-2xl cursor-pointer mr-3 ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                />
              </div>
              <FormControl>
                <Input placeholder="Enter captcha" type="number" min="0" {...field} disabled={isSubmitting} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Remember Me Checkbox */}
        <div className="flex items-center justify-between">
          <FormField
            control={form.control}
            name="remember_me"
            render={({ field }) => (
              <FormItem className="my-0">
                <FormControl>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="remember_me"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={isSubmitting}
                    />
                    <FormLabel htmlFor="remember_me" className="text-sm text-secondary font-semibold">
                      Remember me
                    </FormLabel>
                  </div>
                </FormControl>
              </FormItem>
            )}
          />
        </div>

        {/* Submit Button */}
        <Button type="submit" size={"lg"} className="w-full mx-auto my-5" disabled={isSubmitting}>
          {isSubmitting ? "Logging in..." : "Login"}
        </Button>
      </form>
    </Form>
  );
}